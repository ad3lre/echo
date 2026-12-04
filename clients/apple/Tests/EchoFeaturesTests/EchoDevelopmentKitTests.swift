import Foundation
import Testing

@testable import EchoFeatures

#if DEBUG
  @MainActor
  struct EchoDevelopmentKitTests {
    @Test func fixturesHaveUniqueIdentitiesAndSupportedRenderers() throws {
      let catalog = try EchoDevelopmentScenario.catalog()
      #expect(catalog.count >= 5)
      #expect(Set(catalog.map(\.id)).count == catalog.count)
      let supported: Set<String> = ["welcome", "error", "markdown", "controls"]
      #expect(catalog.allSatisfy { supported.contains($0.kind) })
      #expect(catalog.first { $0.id == "markdown-long" }?.rows == 200)
    }

    @Test func diagnosticsRequireAnExplicitValidSession() {
      #expect(!EchoDevelopmentRecorder(environment: [:]).enabled)
      #expect(!EchoDevelopmentRecorder(environment: ["ECHO_DEV_SESSION": "../invalid"]).enabled)
    }

    #if os(macOS)
      @Test func diagnosticsAreBoundedAndContainRuntimeIdentity() async throws {
        let directory = FileManager.default.temporaryDirectory.appendingPathComponent(
          UUID().uuidString)
        defer { try? FileManager.default.removeItem(at: directory) }
        let session = UUID().uuidString
        let recorder = EchoDevelopmentRecorder(environment: [
          "ECHO_DEV_SESSION": session, "ECHO_DEV_OUTPUT": directory.path,
          "ECHO_DEV_BUILD_ID": "test-build", "ECHO_DEV_SCENARIO": "controls",
          "UNRELATED_SECRET": "must-not-be-exported",
        ])
        for index in 0..<1005 { recorder.event("test.event", values: ["count": Double(index)]) }
        recorder.frame("test.container", rect: CGRect(x: 0, y: 10, width: 100, height: 0))
        await recorder.flush()
        let data = try Data(contentsOf: directory.appendingPathComponent("state.json"))
        let state = try #require(JSONSerialization.jsonObject(with: data) as? [String: Any])
        #expect(state["sessionID"] as? String == session)
        #expect(state["buildID"] as? String == "test-build")
        #expect(state["eventCount"] as? Int == 1000)
        #expect(state["droppedEvents"] as? Int == 6)
        let events = try String(
          contentsOf: directory.appendingPathComponent("events.jsonl"), encoding: .utf8)
        #expect(events.split(separator: "\n").count == 1000)
        #expect(!events.contains("must-not-be-exported"))
        #expect(!String(decoding: data, as: UTF8.self).contains("UNRELATED_SECRET"))
      }
    #endif
  }
#endif
