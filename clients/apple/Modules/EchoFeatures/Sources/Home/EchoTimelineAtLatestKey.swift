import SwiftUI

/// Passive viewport measurement: observing the tail must never control the scroll offset.
struct EchoTimelineAtLatestKey: PreferenceKey {
  static let defaultValue = true

  static func reduce(value: inout Bool, nextValue: () -> Bool) {
    value = nextValue()
  }
}
