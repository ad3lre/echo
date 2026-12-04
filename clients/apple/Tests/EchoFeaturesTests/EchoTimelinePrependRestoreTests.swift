import Foundation
import Testing

@testable import EchoFeatures

struct EchoTimelinePrependRestoreTests {
  @Test func pinsOnlyWhenAddedAndStillNearTop() {
    #expect(EchoTimelinePrependRestore.shouldPinAnchor(added: true, nearTop: true))
    #expect(!EchoTimelinePrependRestore.shouldPinAnchor(added: true, nearTop: false))
    #expect(!EchoTimelinePrependRestore.shouldPinAnchor(added: false, nearTop: true))
    #expect(!EchoTimelinePrependRestore.shouldPinAnchor(added: false, nearTop: false))
  }
}
