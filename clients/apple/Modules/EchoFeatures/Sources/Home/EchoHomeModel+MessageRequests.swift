import EchoDomain
import EchoNetworking
import Foundation

/// DM message requests on the Messages rail (web `DMPanel` + `selectedMessageRequestId`).
extension EchoHomeModel {
  /// Rail badge / pinned-row count — wait for load, require a hydrated sender (web
  /// `requestsWithUser`), and hide channels already present in the DM list.
  var visibleMessageRequestCount: Int {
    guard messageRequestsLoaded else { return 0 }
    let openChannelIDs = Set(snapshot?.conversations.map(\.channelID) ?? [])
    return EchoMessageRequestListFilter.visible(
      messageRequests, excludingChannelIDs: openChannelIDs
    ).count
  }

  func loadMessageRequests() async {
    guard let messageRequestClient else {
      messageRequestsLoaded = true
      return
    }
    messageRequestError = nil
    do {
      messageRequests = try await auth.withAccessTokenRetry { token in
        try await messageRequestClient.loadMessageRequests(accessToken: token)
      }
    } catch {
      messageRequestError = error.localizedDescription
    }
    messageRequestsLoaded = true
  }

  /// Accepts the request and upserts the DM into the home snapshot.
  @discardableResult
  func acceptMessageRequest(_ request: EchoMessageRequest) async -> EchoDirectMessage? {
    guard let messageRequestClient,
      respondingMessageRequestIDs.insert(request.id).inserted
    else { return nil }
    defer { respondingMessageRequestIDs.remove(request.id) }
    do {
      let accepted = try await auth.withAccessTokenRetry { token in
        try await messageRequestClient.acceptMessageRequest(id: request.id, accessToken: token)
      }
      messageRequests.removeAll { $0.id == request.id }
      let conversation = EchoMessageRequest(
        id: request.id, channelID: accepted.channelID, fromUserID: accepted.peerUserID,
        preview: request.preview, sender: request.sender
      ).conversation
      upsertConversation(conversation)
      return conversation
    } catch {
      messageRequestError = error.localizedDescription
      return nil
    }
  }

  @discardableResult
  func ignoreMessageRequest(_ request: EchoMessageRequest) async -> Bool {
    guard let messageRequestClient,
      respondingMessageRequestIDs.insert(request.id).inserted
    else { return false }
    defer { respondingMessageRequestIDs.remove(request.id) }
    do {
      try await auth.withAccessTokenRetry { token in
        try await messageRequestClient.ignoreMessageRequest(id: request.id, accessToken: token)
      }
      messageRequests.removeAll { $0.id == request.id }
      return true
    } catch {
      messageRequestError = error.localizedDescription
      return false
    }
  }

}

enum EchoMessageRequestListFilter {
  /// Web `requestsWithUser`: only rows with a resolved sender, minus open DMs.
  static func visible(
    _ requests: [EchoMessageRequest], excludingChannelIDs: Set<String> = []
  ) -> [EchoMessageRequest] {
    requests.filter { request in
      request.sender != nil && !excludingChannelIDs.contains(request.channelID)
    }
  }

  static func filtered(
    _ requests: [EchoMessageRequest], query: String,
    excludingChannelIDs: Set<String> = []
  ) -> [EchoMessageRequest] {
    let base = visible(requests, excludingChannelIDs: excludingChannelIDs)
    let trimmed = query.trimmingCharacters(in: .whitespacesAndNewlines)
    guard !trimmed.isEmpty else { return base }
    return base.filter { request in
      request.senderName.localizedCaseInsensitiveContains(trimmed)
        || request.preview.localizedCaseInsensitiveContains(trimmed)
        || (request.sender?.username?.localizedCaseInsensitiveContains(trimmed) == true)
    }
  }
}
