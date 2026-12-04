import Foundation

/// Whether to pin the pre-fetch first message after `loadOlder` merges older rows.
/// Skip when the user left the top zone mid-fetch so an absolute `scrollTo(.top)`
/// does not cancel a downward scroll.
enum EchoTimelinePrependRestore {
  static func shouldPinAnchor(added: Bool, nearTop: Bool) -> Bool {
    added && nearTop
  }
}
