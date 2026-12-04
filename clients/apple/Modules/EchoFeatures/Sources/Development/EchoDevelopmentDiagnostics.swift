import Foundation

#if DEBUG
  import os

  /// Opt-in, bounded diagnostics. Callers supply static labels and numeric values only.
  @MainActor
  enum EchoDevelopmentDiagnostics {
    static let recorder = EchoDevelopmentRecorder()
    static let signposter = OSSignposter(subsystem: "com.echo.development", category: "Operations")

    static func event(_ name: StaticString, values: [String: Double] = [:]) {
      recorder.event(String(describing: name), values: values)
    }

    static func begin(_ name: StaticString) -> OSSignpostIntervalState? {
      guard recorder.enabled else { return nil }
      event(name)
      return signposter.beginInterval(name, id: signposter.makeSignpostID())
    }

    static func end(_ name: StaticString, _ interval: OSSignpostIntervalState?) {
      guard let interval else { return }
      signposter.endInterval(name, interval)
    }
  }

  @MainActor
  final class EchoDevelopmentRecorder {
    private let environment: [String: String]
    private let started = ProcessInfo.processInfo.systemUptime
    private var events: [[String: Any]] = []
    private var frames: [String: [String: Double]] = [:]
    private var flushTask: Task<Void, Never>?
    private let writer = EchoDevelopmentWriter()
    private let logger = Logger(subsystem: "com.echo.development", category: "Diagnostics")
    private(set) var droppedEvents = 0

    init(environment: [String: String] = ProcessInfo.processInfo.environment) {
      self.environment = environment
    }

    var enabled: Bool { directory != nil }

    var directory: URL? {
      guard let session = environment["ECHO_DEV_SESSION"], UUID(uuidString: session) != nil else {
        return nil
      }
      #if os(macOS)
        if let path = environment["ECHO_DEV_OUTPUT"] {
          return URL(fileURLWithPath: path, isDirectory: true)
        }
      #endif
      return FileManager.default.urls(for: .cachesDirectory, in: .userDomainMask).first?
        .appendingPathComponent("EchoDevelopment/\(session)", isDirectory: true)
    }

    func event(_ name: String, values: [String: Double] = [:]) {
      guard directory != nil else { return }
      events.append([
        "name": name, "elapsedMs": (ProcessInfo.processInfo.systemUptime - started) * 1000,
        "values": values.filter { $0.value.isFinite },
      ])
      if events.count > 1000 {
        events.removeFirst()
        droppedEvents += 1
      }
      scheduleFlush()
    }

    func frame(_ name: String, rect: CGRect) {
      guard directory != nil else { return }
      let next = [
        "x": Double(rect.minX), "y": Double(rect.minY),
        "width": Double(rect.width), "height": Double(rect.height),
      ]
      guard frames[name] != next else { return }
      frames[name] = next
      event("layout.\(name)", values: next)
    }

    private func scheduleFlush() {
      // One bounded write per burst; never do file IO in a view update or on every scroll tick.
      guard flushTask == nil else { return }
      flushTask = Task { @MainActor [weak self] in
        try? await Task.sleep(for: .milliseconds(200))
        guard !Task.isCancelled, let self else { return }
        flushTask = nil
        await flush()
      }
    }

    func flush() async {
      flushTask?.cancel()
      flushTask = nil
      guard let directory else { return }
      var metrics: [String: [String: Double]] = [:]
      for event in events {
        if let name = event["name"] as? String, let values = event["values"] as? [String: Double] {
          metrics[name] = values
        }
      }
      let snapshot: [String: Any] = [
        "schemaVersion": 1, "configuration": "Debug", "locale": Locale.current.identifier,
        "metrics": metrics, "sessionID": environment["ECHO_DEV_SESSION"] ?? "",
        "buildID": environment["ECHO_DEV_BUILD_ID"] ?? "unmanaged",
        "scenario": environment["ECHO_DEV_SCENARIO"] ?? "app",
        "pid": ProcessInfo.processInfo.processIdentifier,
        "executable": Bundle.main.executableURL?.path ?? "",
        "os": ProcessInfo.processInfo.operatingSystemVersionString,
        "updatedAt": ISO8601DateFormatter().string(from: Date()),
        "frames": frames, "eventCount": events.count, "droppedEvents": droppedEvents,
      ]
      do {
        let state = try JSONSerialization.data(withJSONObject: snapshot, options: [.sortedKeys])
        let lines = try events.map {
          try JSONSerialization.data(withJSONObject: $0, options: [.sortedKeys]) + Data([10])
        }.reduce(into: Data()) { $0.append($1) }
        try await writer.write(state: state, events: lines, directory: directory)
      } catch {
        logger.error("Development diagnostics could not be written: \(error.localizedDescription)")
      }
    }
  }

  private actor EchoDevelopmentWriter {
    func write(state: Data, events: Data, directory: URL) throws {
      try FileManager.default.createDirectory(at: directory, withIntermediateDirectories: true)
      try state.write(to: directory.appendingPathComponent("state.json"), options: .atomic)
      try events.write(to: directory.appendingPathComponent("events.jsonl"), options: .atomic)
    }
  }
#endif
