import EchoDomain
import Foundation

/// Narrow home-loading surface used by feature models.
///
/// Keeping Features behind this protocol (instead of constructing
/// `EchoHomeClient` directly) lets tests inject fakes without URLProtocol.
public protocol EchoHomeLoading: Sendable {
  func load(accessToken: String, userID: String) async throws -> EchoHomeSnapshot
  /// Batch presence lookup for peers already on the home surface.
  func loadPresenceMap(accessToken: String, userIDs: [String]) async throws -> [String: String]
  /// Presence statuses plus optional `lastOnlineAt` (privacy-gated).
  func loadPresenceBatch(accessToken: String, userIDs: [String]) async throws -> EchoPresenceBatch
}

/// Social/presence reads that the home surface needs alongside DM threads.
public protocol EchoHomeSocialReading: Sendable {
  func loadFriendRequests(accessToken: String) async throws -> EchoFriendRequestSummary
  func loadPresence(userID: String, accessToken: String) async throws -> String?
}

/// Inbox friend-request mutations + hydrated incoming list.
public protocol EchoInboxFriendServing: Sendable {
  func loadIncomingFriendRequests(accessToken: String) async throws -> [EchoIncomingFriendRequest]
  func acceptFriendRequest(peerID: String, accessToken: String) async throws
  func declineFriendRequest(peerID: String, accessToken: String) async throws
}

/// Conversation timeline surface: history, send, uploads, votes, pins, and read-state.
public protocol EchoMessageTimelineLoading: Sendable {
  func loadMessages(
    accessToken: String,
    channelID: String,
    currentUserID: String?,
    before: String?,
    after: String?,
    around: String?,
    limit: Int
  ) async throws -> EchoMessagePage

  func sendMessage(
    accessToken: String,
    channelID: String,
    currentUserID: String,
    content: String,
    attachments: [EchoMessageAttachment],
    poll: EchoOutgoingPoll?,
    replyTo: EchoMessageReplyTo?,
    mentions: [EchoMessageMention],
    contentJSON: EchoJSONValue?
  ) async throws -> EchoMessage

  func votePoll(
    accessToken: String,
    channelID: String,
    messageID: String,
    optionID: String
  ) async throws -> EchoPoll

  func markChannelRead(
    accessToken: String,
    channelID: String,
    lastReadMessageID: String
  ) async throws

  func uploadAttachment(
    accessToken: String,
    channelID: String,
    data: Data,
    filename: String,
    mimeType: String,
    kind: String
  ) async throws -> EchoMessageAttachment

  /// Newest pin first — matches `GET /channels/:id/pins` and `message:pins`.
  func loadChannelPins(accessToken: String, channelID: String) async throws -> [String]

  func pinMessage(
    accessToken: String,
    channelID: String,
    messageID: String
  ) async throws -> [String]

  func unpinMessage(
    accessToken: String,
    channelID: String,
    messageID: String
  ) async throws -> [String]

  /// Author-only edit — PATCH returns 204; timeline applies `message:updated`. Carries the
  /// re-resolved `mentions[]` + v2 `contentJson` exactly like a send (web `message:edit`).
  func editMessage(
    accessToken: String,
    channelID: String,
    messageID: String,
    content: String,
    mentions: [EchoMessageMention],
    contentJSON: EchoJSONValue?
  ) async throws

  /// Soft-delete — DELETE returns 204; timeline applies `message:deleted`.
  func deleteMessage(
    accessToken: String,
    channelID: String,
    messageID: String
  ) async throws

  func addReaction(
    accessToken: String,
    channelID: String,
    messageID: String,
    emoji: String
  ) async throws -> [EchoMessageReaction]

  func removeReaction(
    accessToken: String,
    channelID: String,
    messageID: String,
    emoji: String
  ) async throws -> [EchoMessageReaction]
}

/// Conversation-scoped search used by the native DM search surface.
public protocol EchoMessageSearchLoading: Sendable {
  func searchMessages(
    accessToken: String,
    channelID: String,
    currentUserID: String?,
    query: String,
    before: String?,
    limit: Int,
    criteria: EchoMessageSearchCriteria
  ) async throws -> EchoMessageSearchPage
}

/// Guild-wide search (`GET /servers/:id/messages/search`) — web members SearchBar.
public protocol EchoServerMessageSearchLoading: Sendable {
  func searchServerMessages(
    accessToken: String,
    serverID: String,
    currentUserID: String?,
    query: String,
    before: String?,
    limit: Int,
    criteria: EchoMessageSearchCriteria
  ) async throws -> EchoMessageSearchPage
}

extension EchoHomeClient: EchoHomeLoading {}
extension EchoHomeClient: EchoMessageTimelineLoading {}
extension EchoHomeClient: EchoMessageSearchLoading {}
extension EchoHomeClient: EchoServerMessageSearchLoading {}
extension EchoSettingsClient: EchoHomeSocialReading {}
extension EchoSettingsClient: EchoInboxFriendServing {}
