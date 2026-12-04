import SwiftUI

/// Passive viewport measurement: observing the top must never control the scroll offset.
struct EchoTimelineNearTopKey: PreferenceKey {
  static let defaultValue = true

  static func reduce(value: inout Bool, nextValue: () -> Bool) {
    value = nextValue()
  }
}
