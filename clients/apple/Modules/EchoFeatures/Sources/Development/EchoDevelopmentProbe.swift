import SwiftUI

extension View {
  /// Attach to meaningful screen/container boundaries, not every cell in a scrolling list.
  /// Compiles to the original view in Release and is inactive without a devkit session.
  func echoDevelopmentProbe(_ name: StaticString) -> some View {
    #if DEBUG
      modifier(EchoDevelopmentProbe(name: String(describing: name)))
    #else
      self
    #endif
  }
}

#if DEBUG
  private struct EchoDevelopmentProbe: ViewModifier {
    let name: String

    func body(content: Content) -> some View {
      if EchoDevelopmentDiagnostics.recorder.enabled {
        content.background {
          GeometryReader { geometry in
            Color.clear
              .onAppear {
                EchoDevelopmentDiagnostics.recorder.frame(name, rect: geometry.frame(in: .global))
              }
              .onChange(of: geometry.frame(in: .global)) { _, rect in
                EchoDevelopmentDiagnostics.recorder.frame(name, rect: rect)
              }
          }
        }
      } else {
        content
      }
    }
  }
#endif
