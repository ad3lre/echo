#if DEBUG
  import Foundation
  import SwiftUI

  struct EchoDevelopmentScenario: Decodable {
    let id: String
    let kind: String
    let title: String
    let description: String
    let rows: Int?

    static func catalog() throws -> [Self] {
      guard let url = Bundle.module.url(forResource: "scenarios", withExtension: "json") else {
        throw CocoaError(.fileNoSuchFile)
      }
      return try JSONDecoder().decode([Self].self, from: Data(contentsOf: url))
    }
  }

  struct EchoDevelopmentScenarioView: View {
    let scenarioID: String
    @State private var preferences = EchoDisplayPreferences()
    @State private var counter = 0
    private let scenarios = (try? EchoDevelopmentScenario.catalog()) ?? []

    var body: some View {
      Group {
        if let scenario = scenarios.first(where: { $0.id == scenarioID }) {
          fixture(scenario)
        } else {
          Text(verbatim: "Unknown development scenario: \(scenarioID)")
            .accessibilityIdentifier("development.scenario.invalid")
        }
      }
      .frame(maxWidth: .infinity, maxHeight: .infinity)
      .environment(preferences)
      .accessibilityIdentifier("development.scenario.\(scenarioID)")
      .echoDevelopmentProbe("development.scenario")
    }

    @ViewBuilder
    private func fixture(_ scenario: EchoDevelopmentScenario) -> some View {
      switch scenario.kind {
      case "welcome":
        EchoWelcomeView { _ in EchoDevelopmentDiagnostics.event("fixture.welcome.selected") }
      case "error":
        EchoConversationErrorView(message: "Development fixture: request failed") {
          EchoDevelopmentDiagnostics.event("fixture.error.retry")
        }
      case "markdown":
        ScrollView {
          LazyVStack(alignment: .leading, spacing: 16) {
            ForEach(0..<max(1, scenario.rows ?? 1), id: \.self) { index in
              EchoMarkdownView(markdown: Self.markdown)
                .accessibilityIdentifier("development.markdown.row.\(index)")
            }
          }
          .padding(24)
        }
        .accessibilityIdentifier("development.markdown.scroll")
      case "controls":
        VStack(spacing: 20) {
          Text(verbatim: "Count: \(counter)")
            .accessibilityIdentifier("development.controls.count")
          Button {
            counter += 1
            EchoDevelopmentDiagnostics.event(
              "fixture.controls.increment", values: ["count": Double(counter)])
          } label: {
            Text(verbatim: "Increment fixture")
          }
          .accessibilityIdentifier("development.controls.increment")
          ProgressView().accessibilityIdentifier("development.controls.loading")
        }
      default:
        Text(verbatim: "Unsupported fixture kind: \(scenario.kind)")
      }
    }

    private static let markdown = """
      ## Native development fixture
      A stable paragraph with **bold**, *italic*, `code`, and ~~strikethrough~~.

      > A quote whose layout can be inspected at different window widths.

      - First list item
      - Second list item

      ```swift
      let state = "ready"
      ```
      """
  }
#endif
