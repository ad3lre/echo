import SwiftUI

/// Shared app entry wrapper; development routing and diagnostics are absent in Release.
public struct EchoDevelopmentRoot<Content: View>: View {
  private let content: Content
  @Environment(\.scenePhase) private var scenePhase

  public init(@ViewBuilder content: () -> Content) {
    self.content = content()
  }

  public var body: some View {
    #if DEBUG
      Group {
        if let scenario = ProcessInfo.processInfo.environment["ECHO_DEV_SCENARIO"],
          scenario != "app"
        {
          EchoDevelopmentScenarioView(scenarioID: scenario)
        } else {
          content
        }
      }
      .echoDevelopmentProbe("application.root")
      .task {
        EchoDevelopmentDiagnostics.event("application.ready")
        await EchoDevelopmentDiagnostics.recorder.flush()
      }
      .onChange(of: scenePhase) { _, phase in
        EchoDevelopmentDiagnostics.event(
          "application.phase", values: ["active": phase == .active ? 1 : 0])
      }
    #else
      content
    #endif
  }
}
