import EchoNetworking
import Foundation
import Security
import WebKit

/// Runs the bundled ts-mls prepare script inside an offscreen WKWebView so we
/// get WebCrypto (X25519 / Ed25519) — bare JSContext has none on Apple platforms.
@MainActor
final class EchoMlsJsRuntime: NSObject, WKNavigationDelegate, WKScriptMessageHandler {
  static let shared = EchoMlsJsRuntime()

  private var webView: WKWebView?
  private var ready = false
  private var readyWaiters: [CheckedContinuation<Void, Error>] = []
  private var prepareWaiters: [UUID: CheckedContinuation<EchoVoiceE2EEPrepareResult, Error>] = [:]
  private var jsonWaiters: [UUID: CheckedContinuation<String?, Error>] = [:]
  private var bootedBaseURL: URL?
  private var currentAccessToken: String = ""

  func prepareDM(
    channelID: String,
    accessToken: String,
    viewerUserID: String,
    deviceID: String,
    peerUserID: String?,
    authorizedUserIDs: [String] = [],
    baseURL: URL,
    serverID: String? = nil
  ) async throws -> EchoVoiceE2EEPrepareResult {
    return try await withTaskCancellationHandler {
      try Task.checkCancellation()
      return try await prepareUncancelled(
        channelID: channelID, accessToken: accessToken, viewerUserID: viewerUserID,
        deviceID: deviceID, peerUserID: peerUserID, authorizedUserIDs: authorizedUserIDs,
        baseURL: baseURL, serverID: serverID)
    } onCancel: {
      Task { @MainActor in self.cancelPreparation() }
    }
  }

  private func prepareUncancelled(
    channelID: String, accessToken: String, viewerUserID: String, deviceID: String,
    peerUserID: String?, authorizedUserIDs: [String], baseURL: URL, serverID: String?
  ) async throws -> EchoVoiceE2EEPrepareResult {
    try await ensureReady(baseURL: baseURL)
    try Task.checkCancellation()
    currentAccessToken = accessToken
    var authorized = authorizedUserIDs
    if let peer = peerUserID { authorized.append(peer) }
    authorized.append(viewerUserID)
    var seen = Set<String>()
    let uniqueAuthorized = authorized.compactMap { raw -> String? in
      let id = raw.trimmingCharacters(in: .whitespacesAndNewlines)
      guard !id.isEmpty, seen.insert(id).inserted else { return nil }
      return id
    }
    var input: [String: Any] = [
      "channelId": channelID,
      "token": accessToken,
      "viewerUserId": viewerUserID,
      "deviceId": deviceID,
      "authorizedUserIds": uniqueAuthorized,
    ]
    if let serverID, !serverID.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty {
      input["serverId"] = serverID
    }
    let inputData = try JSONSerialization.data(withJSONObject: input)
    let inputJSON = String(data: inputData, encoding: .utf8) ?? "{}"
    let requestID = UUID()

    return try await withCheckedThrowingContinuation { continuation in
      prepareWaiters[requestID] = continuation
      evaluate(
        """
        (async function() {
          try {
            const result = await new Promise((resolve, reject) => {
              __echoMlsPrepareDm(\(Self.jsStringLiteral(inputJSON)), (err, json) => {
                if (err) reject(new Error(String(err)));
                else resolve(json);
              });
            });
            window.webkit.messageHandlers.echoMls.postMessage({
              type: 'prepareResult',
              id: '\(requestID.uuidString)',
              result: result
            });
          } catch (e) {
            window.webkit.messageHandlers.echoMls.postMessage({
              type: 'prepareResult',
              id: '\(requestID.uuidString)',
              error: String(e && e.message ? e.message : e)
            });
          }
        })();
        """)
    }
  }

  private func cancelPreparation() {
    webView?.stopLoading()
    webView?.configuration.userContentController.removeScriptMessageHandler(forName: "echoMls")
    webView?.navigationDelegate = nil
    webView = nil
    ready = false
    bootedBaseURL = nil
    let readyPending = readyWaiters
    let preparePending = prepareWaiters
    let jsonPending = jsonWaiters
    readyWaiters = []
    prepareWaiters = [:]
    jsonWaiters = [:]
    readyPending.forEach { $0.resume(throwing: CancellationError()) }
    preparePending.values.forEach { $0.resume(throwing: CancellationError()) }
    jsonPending.values.forEach { $0.resume(throwing: CancellationError()) }
  }

  /// Pull MLS delivery-log updates for the active call; returns new media keys
  /// when the epoch advanced.
  func syncActive() async throws -> EchoCallMediaEncryption? {
    try await invokeJSON("__echoMlsSync")
  }

  func reconcileActive() async throws -> EchoCallMediaEncryption? {
    try await invokeJSON("__echoMlsReconcile")
  }

  func stopActive() async {
    _ = try? await invokeJSON("__echoMlsStop")
  }

  /// Update the live MLS authorized roster (group-DM membership / leave reconcile).
  func setAuthorizedUserIDs(_ ids: [String]) {
    guard ready else { return }
    guard JSONSerialization.isValidJSONObject(ids),
      let data = try? JSONSerialization.data(withJSONObject: ids),
      let json = String(data: data, encoding: .utf8)
    else { return }
    evaluate("__echoMlsSetAuthorized(\(Self.jsStringLiteral(json)));")
  }

  private func invokeJSON(_ globalName: String) async throws -> EchoCallMediaEncryption? {
    guard ready else { return nil }
    let requestID = UUID()
    let json: String? = try await withCheckedThrowingContinuation { continuation in
      jsonWaiters[requestID] = continuation
      evaluate(
        """
        (async function() {
          try {
            const result = await new Promise((resolve, reject) => {
              \(globalName)(function(err, json) {
                if (err) reject(new Error(String(err)));
                else resolve(json);
              });
            });
            window.webkit.messageHandlers.echoMls.postMessage({
              type: 'jsonResult',
              id: '\(requestID.uuidString)',
              result: result
            });
          } catch (e) {
            window.webkit.messageHandlers.echoMls.postMessage({
              type: 'jsonResult',
              id: '\(requestID.uuidString)',
              error: String(e && e.message ? e.message : e)
            });
          }
        })();
        """)
    }
    guard let json, json != "null",
      let data = json.data(using: .utf8),
      let payload = try? JSONSerialization.jsonObject(with: data) as? [String: Any]
    else { return nil }
    return EchoVoiceE2EEPrepareJSON.encryption(from: payload)
  }

  private func ensureReady(baseURL: URL) async throws {
    if ready, bootedBaseURL == baseURL { return }
    if webView == nil || bootedBaseURL != baseURL {
      ready = false
    }
    try bootWebView(baseURL: baseURL)
    try await withCheckedThrowingContinuation { (continuation: CheckedContinuation<Void, Error>) in
      if ready {
        continuation.resume()
      } else {
        readyWaiters.append(continuation)
      }
    }
  }

  private func bootWebView(baseURL: URL) throws {
    guard
      let url = Bundle.module.url(forResource: "EchoMlsBridge", withExtension: "js"),
      let source = try? String(contentsOf: url, encoding: .utf8)
    else {
      throw EchoCallTransportError.encryptedMediaUnavailable
    }

    if let existing = webView {
      existing.configuration.userContentController.removeScriptMessageHandler(forName: "echoMls")
      existing.navigationDelegate = nil
      webView = nil
    }

    let controller = WKUserContentController()
    controller.add(self, name: "echoMls")
    let config = WKWebViewConfiguration()
    config.websiteDataStore = .nonPersistent()
    config.userContentController = controller
    let view = WKWebView(frame: .zero, configuration: config)
    view.navigationDelegate = self
    webView = view
    bootedBaseURL = baseURL

    let echoBase = baseURL.appendingPathComponent("api/v1/echo").absoluteString
    let seedJSON = EchoMlsJS.objectLiteral(EchoMlsKeychain.allEntries())
    let html = """
      <!doctype html><html><head><meta charset="utf-8"></head><body><script>
      \(EchoMlsJsSupport.textEncoderPolyfill)
      var __echoMlsMemStore = Object.create(null);
      (function() {
        var seed = \(seedJSON);
        try {
          for (var k in seed) {
            if (Object.prototype.hasOwnProperty.call(seed, k) && seed[k] != null) {
              __echoMlsMemStore[k] = String(seed[k]);
            }
          }
        } catch (e) {}
      })();
      var __echoMlsFetchSeq = 0;
      globalThis.__echoMlsHost = {
        storageGet: function(key) {
          return Object.prototype.hasOwnProperty.call(__echoMlsMemStore, key) ? __echoMlsMemStore[key] : null;
        },
        storageSet: function(key, value) {
          __echoMlsMemStore[key] = String(value);
          window.webkit.messageHandlers.echoMls.postMessage({type:'storageSet', key:key, value:String(value)});
        },
        storageRemove: function(key) {
          delete __echoMlsMemStore[key];
          window.webkit.messageHandlers.echoMls.postMessage({type:'storageRemove', key:key});
        },
        storageKeysWithPrefix: function(prefix) {
          var out = [];
          for (var k in __echoMlsMemStore) {
            if (Object.prototype.hasOwnProperty.call(__echoMlsMemStore, k) && k.indexOf(prefix) === 0) out.push(k);
          }
          return out;
        },
        fetch: function(method, path, token, body) {
          return new Promise(function(resolve, reject) {
            var id = String(Date.now()) + '_' + (++__echoMlsFetchSeq);
            window.__echoMlsFetchWaiters = window.__echoMlsFetchWaiters || {};
            var timer = setTimeout(function() {
              if (window.__echoMlsFetchWaiters && window.__echoMlsFetchWaiters[id]) {
                delete window.__echoMlsFetchWaiters[id];
                reject(new Error('MLS fetch timed out'));
              }
            }, 30000);
            window.__echoMlsFetchWaiters[id] = {
              resolve: function(v) { clearTimeout(timer); resolve(v); },
              reject: function(e) { clearTimeout(timer); reject(e); }
            };
            window.webkit.messageHandlers.echoMls.postMessage({
              type:'fetch', id:id, method:method, path:path, token:token, body:body || null,
              echoBase: \(EchoMlsJS.stringLiteral(echoBase))
            });
          });
        }
      };
      \(source)
      window.webkit.messageHandlers.echoMls.postMessage({ type: 'ready' });
      </script></body></html>
      """
    view.loadHTMLString(html, baseURL: baseURL)
  }

  private func evaluate(_ script: String) {
    webView?.evaluateJavaScript(script) { _, error in
      if let error {
        // Continuations are failed via messageHandlers; log-only here.
        _ = error
      }
    }
  }

  func userContentController(
    _ userContentController: WKUserContentController, didReceive message: WKScriptMessage
  ) {
    guard message.frameInfo.isMainFrame else { return }
    guard let body = message.body as? [String: Any], let type = body["type"] as? String else {
      return
    }
    switch type {
    case "ready":
      ready = true
      let waiters = readyWaiters
      readyWaiters = []
      waiters.forEach { $0.resume() }
    case "storageSet":
      if let key = body["key"] as? String, let value = body["value"] as? String {
        EchoMlsKeychain.set(key, value: value)
      }
    case "storageRemove":
      if let key = body["key"] as? String { EchoMlsKeychain.remove(key) }
    case "fetch":
      handleFetch(body)
    case "prepareResult":
      handlePrepareResult(body)
    case "jsonResult":
      handleJSONResult(body)
    default:
      break
    }
  }

  private func handleFetch(_ body: [String: Any]) {
    guard let id = body["id"] as? String,
      let methodRaw = body["method"] as? String,
      let path = body["path"] as? String,
      let bootedBase = bootedBaseURL
    else { return }
    let method = methodRaw.trimmingCharacters(in: .whitespacesAndNewlines).uppercased()
    let allowedMethods: Set<String> = ["GET", "POST", "PUT", "PATCH", "DELETE"]
    let base = bootedBase.appendingPathComponent("api/v1/echo")
    let token = !currentAccessToken.isEmpty ? currentAccessToken : ((body["token"] as? String) ?? "")
    guard allowedMethods.contains(method), !token.isEmpty else {
      let script = """
        (function(){
          var w = (window.__echoMlsFetchWaiters || {})[\(Self.jsStringLiteral(id))];
          if (!w) return;
          delete window.__echoMlsFetchWaiters[\(Self.jsStringLiteral(id))];
          w.reject(new Error('Disallowed MLS fetch request'));
        })();
        """
      evaluate(script)
      return
    }
    let requestBody = body["body"] as? String
    Task { [weak requestWebView = webView] in
      do {
        let (status, text) = try await Self.http(
          base: base, method: method, path: path, token: token, body: requestBody)
        let script = """
          (function(){
            var w = (window.__echoMlsFetchWaiters || {})[\(Self.jsStringLiteral(id))];
            if (!w) return;
            delete window.__echoMlsFetchWaiters[\(Self.jsStringLiteral(id))];
            w.resolve({ status: \(status), bodyText: \(Self.jsStringLiteral(text)) });
          })();
          """
        await MainActor.run { requestWebView?.evaluateJavaScript(script, completionHandler: nil) }
      } catch {
        let script = """
          (function(){
            var w = (window.__echoMlsFetchWaiters || {})[\(Self.jsStringLiteral(id))];
            if (!w) return;
            delete window.__echoMlsFetchWaiters[\(Self.jsStringLiteral(id))];
            w.reject(new Error(\(Self.jsStringLiteral(error.localizedDescription))));
          })();
          """
        await MainActor.run { requestWebView?.evaluateJavaScript(script, completionHandler: nil) }
      }
    }
  }

  private func handlePrepareResult(_ body: [String: Any]) {
    guard let idString = body["id"] as? String, let id = UUID(uuidString: idString) else { return }
    if let error = body["error"] as? String {
      failPrepare(id: id, message: error)
      return
    }
    guard let waiter = prepareWaiters.removeValue(forKey: id) else { return }
    do {
      waiter.resume(returning: try EchoVoiceE2EEPrepareJSON.decode(body["result"]))
    } catch {
      waiter.resume(throwing: error)
    }
  }

  private func handleJSONResult(_ body: [String: Any]) {
    guard let idString = body["id"] as? String, let id = UUID(uuidString: idString),
      let waiter = jsonWaiters.removeValue(forKey: id)
    else { return }
    if let error = body["error"] as? String {
      waiter.resume(
        throwing: NSError(
          domain: "EchoMls", code: 1, userInfo: [NSLocalizedDescriptionKey: error]))
      return
    }
    waiter.resume(returning: body["result"] as? String)
  }

  private func failPrepare(id: UUID, message: String) {
    guard let waiter = prepareWaiters.removeValue(forKey: id) else { return }
    waiter.resume(
      throwing: NSError(
        domain: "EchoMls", code: 1,
        userInfo: [NSLocalizedDescriptionKey: EchoMlsJS.userFacingError(message)]))
  }

  private static func http(
    base: URL, method: String, path: String, token: String, body: String?
  ) async throws -> (Int, String) {
    // Paths from mlsGroupClient are root-absolute (`/e2ee/...`). Joining with
    // `URL(string:relativeTo:)` would replace `/api/v1/echo` and hit the SPA
    // HTML document — which then fails as `JSON Parse error: Unrecognized token '<'`.
    guard let url = EchoMlsJS.echoAPIURL(base: base, path: path) else {
      throw EchoHomeClientError.invalidResponse
    }
    var request = URLRequest(url: url)
    request.httpMethod = method
    request.setValue("Bearer \(token)", forHTTPHeaderField: "Authorization")
    request.setValue("application/json", forHTTPHeaderField: "Accept")
    #if os(iOS)
      request.setValue("ios", forHTTPHeaderField: "X-Echo-Client")
    #else
      request.setValue("desktop", forHTTPHeaderField: "X-Echo-Client")
    #endif
    if let body {
      request.httpBody = Data(body.utf8)
      request.setValue("application/json", forHTTPHeaderField: "Content-Type")
    }
    let (data, response) = try await EchoHTTPClient.data(
      for: request, session: EchoHTTPClient.session)
    return (
      (response as? HTTPURLResponse)?.statusCode ?? 0, String(data: data, encoding: .utf8) ?? ""
    )
  }

  private static func jsStringLiteral(_ value: String) -> String {
    EchoMlsJS.stringLiteral(value)
  }
}
