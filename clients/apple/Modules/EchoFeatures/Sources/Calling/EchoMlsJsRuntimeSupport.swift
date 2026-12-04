import Foundation
import Security

/// Decodes the WKWebView voice-E2EE prepare callback into LiveKit key material.
///
/// JSON `null` / empty `senderKeys` means the server has voice E2EE disabled —
/// that is a successful "no material" result, not a hard failure. The old MLS
/// path treated null as `Invalid MLS prepare result` and blocked plain calls.
enum EchoVoiceE2EEPrepareJSON {
  static func decode(_ raw: Any?) throws -> EchoVoiceE2EEPrepareResult {
    if raw == nil || raw is NSNull {
      return EchoVoiceE2EEPrepareResult(encryption: nil, deviceID: nil)
    }
    guard let json = raw as? String else {
      throw Self.invalidResultError
    }
    let trimmed = json.trimmingCharacters(in: .whitespacesAndNewlines)
    if trimmed.isEmpty || trimmed == "null" {
      return EchoVoiceE2EEPrepareResult(encryption: nil, deviceID: nil)
    }
    guard let data = trimmed.data(using: .utf8),
      let payload = try? JSONSerialization.jsonObject(with: data) as? [String: Any]
    else {
      throw Self.invalidResultError
    }
    return prepareResult(from: payload)
  }

  static func prepareResult(from payload: [String: Any], fallbackDeviceID: String = "")
    -> EchoVoiceE2EEPrepareResult
  {
    let resolved =
      (payload["deviceId"] as? String)?.trimmingCharacters(in: .whitespacesAndNewlines) ?? ""
    let deviceID = resolved.isEmpty ? fallbackDeviceID : resolved
    return EchoVoiceE2EEPrepareResult(
      encryption: encryption(from: payload),
      deviceID: deviceID.isEmpty ? nil : deviceID)
  }

  static func encryption(from payload: [String: Any]) -> EchoCallMediaEncryption? {
    let keyIndex: Int = {
      if let value = payload["keyIndex"] as? Int { return value }
      if let value = payload["keyIndex"] as? Double { return Int(value) }
      if let value = payload["keyIndex"] as? NSNumber { return value.intValue }
      return 0
    }()
    let keysObject = payload["senderKeys"] as? [String: String] ?? [:]
    var senderKeys: [String: Data] = [:]
    for (identity, b64) in keysObject {
      guard let data = Data(base64Encoded: b64), !data.isEmpty else { continue }
      senderKeys[identity] = data
    }
    if let sharedB64 = payload["sharedKey"] as? String,
      let shared = Data(base64Encoded: sharedB64), !shared.isEmpty
    {
      return EchoCallMediaEncryption(
        keyIndex: keyIndex, sharedKey: shared, senderKeys: senderKeys)
    }
    guard !senderKeys.isEmpty else { return nil }
    return EchoCallMediaEncryption(keyIndex: keyIndex, senderKeys: senderKeys)
  }

  private static var invalidResultError: NSError {
    NSError(
      domain: "EchoMls", code: 1,
      userInfo: [
        NSLocalizedDescriptionKey: "Couldn’t prepare encrypted call. Please try again."
      ])
  }
}

/// JSON helpers for embedding values into the MLS WKWebView bootstrap script.
enum EchoMlsJS {
  /// Escapes `value` as a JS string literal (including surrounding quotes).
  ///
  /// Do **not** pass a bare `String` to `JSONSerialization.data(withJSONObject:)` —
  /// Foundation raises an uncaught `NSException` (`Invalid top-level type in JSON
  /// write`) that Swift `try` / `try?` cannot catch. That abort is what killed
  /// Echo when a call started MLS prepare (`Echo-2026-09-20-233546.ips`).
  /// `JSONEncoder` encodes a `String` as a JSON string fragment safely.
  static func stringLiteral(_ value: String) -> String {
    guard let data = try? JSONEncoder().encode(value),
      let encoded = String(data: data, encoding: .utf8)
    else { return "\"\"" }
    return encoded
  }

  /// Encode a JSON-object dictionary for embedding in bootstrap JS.
  /// Returns `"{}"` when the value is not a valid JSON object.
  static func objectLiteral(_ value: [String: String]) -> String {
    guard JSONSerialization.isValidJSONObject(value),
      let data = try? JSONSerialization.data(withJSONObject: value),
      let encoded = String(data: data, encoding: .utf8)
    else { return "{}" }
    return encoded
  }

  /// Join `path` under the Echo API base without RFC absolute-path replacement.
  ///
  /// Root-absolute paths like `/e2ee/...` must not use `URL(string:relativeTo:)`
  /// against `…/api/v1/echo` — that replaces the API prefix and returns SPA HTML.
  static func echoAPIURL(base: URL, path: String) -> URL? {
    let relative = path.trimmingCharacters(in: CharacterSet(charactersIn: "/"))
    guard !relative.isEmpty else { return base }
    if relative.contains("..") || relative.contains("://") || relative.hasPrefix("\\") {
      return nil
    }
    var baseString = base.absoluteString
    if !baseString.hasSuffix("/") { baseString += "/" }
    guard let baseWithSlash = URL(string: baseString) else { return nil }
    guard let candidate = URL(string: relative, relativeTo: baseWithSlash)?.absoluteURL else {
      return nil
    }
    guard candidate.host?.lowercased() == base.host?.lowercased(),
      candidate.scheme?.lowercased() == base.scheme?.lowercased()
    else {
      return nil
    }
    return candidate
  }

  /// Drop JS stacks / HTML snippets from user-visible call errors.
  static func userFacingError(_ message: String) -> String {
    let firstLine =
      message.split(whereSeparator: \.isNewline).first.map(String.init)?
      .trimmingCharacters(in: .whitespacesAndNewlines) ?? message
    if firstLine.localizedCaseInsensitiveContains("Unrecognized token")
      || firstLine.localizedCaseInsensitiveContains("JSON Parse")
    {
      return "Couldn’t prepare encrypted call. Please try again."
    }
    if firstLine.count > 180 {
      return String(firstLine.prefix(180)).trimmingCharacters(in: .whitespacesAndNewlines)
    }
    return firstLine.isEmpty ? "Couldn’t prepare encrypted call." : firstLine
  }
}

enum EchoMlsJsSupport {
  static let textEncoderPolyfill = """
    (function() {
      if (typeof TextEncoder === 'undefined') {
        globalThis.TextEncoder = function TextEncoder() {};
        TextEncoder.prototype.encode = function(str) {
          str = String(str == null ? '' : str);
          var utf8 = unescape(encodeURIComponent(str));
          var out = new Uint8Array(utf8.length);
          for (var i = 0; i < utf8.length; i++) out[i] = utf8.charCodeAt(i);
          return out;
        };
      }
      if (typeof TextDecoder === 'undefined') {
        globalThis.TextDecoder = function TextDecoder() {};
        TextDecoder.prototype.decode = function(bytes) {
          bytes = bytes || new Uint8Array();
          var binary = '';
          for (var i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
          try { return decodeURIComponent(escape(binary)); }
          catch (e) { return binary; }
        };
      }
    })();
    """
}

enum EchoMlsKeychain {
  private static let service = "com.echo.mls.kv"

  static func get(_ key: String) -> String? {
    let query: [String: Any] = [
      kSecClass as String: kSecClassGenericPassword,
      kSecAttrService as String: service,
      kSecAttrAccount as String: key,
      kSecReturnData as String: true,
      kSecMatchLimit as String: kSecMatchLimitOne,
    ]
    var item: CFTypeRef?
    let status = SecItemCopyMatching(query as CFDictionary, &item)
    guard status == errSecSuccess, let data = item as? Data else { return nil }
    return String(data: data, encoding: .utf8)
  }

  static func set(_ key: String, value: String) {
    let data = Data(value.utf8)
    let query: [String: Any] = [
      kSecClass as String: kSecClassGenericPassword,
      kSecAttrService as String: service,
      kSecAttrAccount as String: key,
    ]
    let attributes: [String: Any] = [
      kSecValueData as String: data,
      kSecAttrAccessible as String: kSecAttrAccessibleAfterFirstUnlockThisDeviceOnly,
    ]
    let status = SecItemUpdate(query as CFDictionary, attributes as CFDictionary)
    if status == errSecItemNotFound {
      var add = query
      add[kSecValueData as String] = data
      add[kSecAttrAccessible as String] = kSecAttrAccessibleAfterFirstUnlockThisDeviceOnly
      SecItemAdd(add as CFDictionary, nil)
    }
  }

  static func remove(_ key: String) {
    let query: [String: Any] = [
      kSecClass as String: kSecClassGenericPassword,
      kSecAttrService as String: service,
      kSecAttrAccount as String: key,
    ]
    SecItemDelete(query as CFDictionary)
  }

  static func allEntries() -> [String: String] {
    let query: [String: Any] = [
      kSecClass as String: kSecClassGenericPassword,
      kSecAttrService as String: service,
      kSecReturnAttributes as String: true,
      kSecReturnData as String: true,
      kSecMatchLimit as String: kSecMatchLimitAll,
    ]
    var item: CFTypeRef?
    let status = SecItemCopyMatching(query as CFDictionary, &item)
    guard status == errSecSuccess, let rows = item as? [[String: Any]] else { return [:] }
    var out: [String: String] = [:]
    for row in rows {
      guard let account = row[kSecAttrAccount as String] as? String,
        let data = row[kSecValueData as String] as? Data,
        let value = String(data: data, encoding: .utf8)
      else { continue }
      out[account] = value
    }
    return out
  }

  static func deviceID(forUserID userID: String) -> String {
    let key = "echo_mls_device_id:\(userID)"
    if let existing = get(key), !existing.isEmpty { return existing }
    let id = UUID().uuidString.lowercased()
    set(key, value: id)
    return id
  }
}
