import EchoDomain
import EchoNetworking
import Observation
import SwiftUI

/// Reads timeline message state only — typing lives in `EchoTypingIndicator`.
struct EchoConversationTimeline: View {
  @Bindable var model: EchoMessageTimelineModel
  let conversation: EchoDirectMessage
  let baseURL: URL
  let accessToken: String
  let userID: String
  let scrollTargetMessageID: String?
  /// Composer panel / keyboard chrome — re-stick when this bumps.
  var stickToBottomTick: Int = 0
  /// Opens the author's profile (DM peer panel, guild quick profile, or full profile).
  var onAuthorProfile: ((EchoMessage) -> Void)? = nil
  /// Guild / group-DM roster lookup when the message payload left the author bare.
  var resolveAuthor: ((String) -> EchoResolvedAuthor?)? = nil
  var onReply: ((EchoMessage) -> Void)? = nil
  var onEdit: ((EchoMessage) -> Void)? = nil
  var onDelete: ((EchoMessage) -> Void)? = nil
  var onReport: ((EchoMessage) -> Void)? = nil
  var onReact: ((EchoMessage) -> Void)? = nil
  var onForward: ((EchoMessage) -> Void)? = nil
  var onToggleReaction: ((EchoMessage, String) -> Void)? = nil
  var onJumpToReply: ((String) -> Void)? = nil
  /// Moderator menu (delete others' messages, timeout / kick / ban) — `nil` outside guilds.
  var moderationFor: ((EchoMessage) -> EchoMessageModerationActions?)? = nil
  /// Notification Settings → Mention highlights (web `mentionHighlights`).
  var mentionHighlightsEnabled: Bool = true
  /// Guild channels keep the generic empty chrome; DMs/groups use the history intro.
  var isGuildChannel = false
  /// Web `dmHistoryIntro` — shown when the DM/group thread has no messages.
  var historyIntro: EchoDmHistoryIntro.Content? = nil
  var historyIntroBusy = false
  var onHistoryIntroAction: ((EchoDmHistoryIntro.FriendAction) -> Void)? = nil
  /// Follow the latest message only while the user is already pinned near bottom.
  @State var followLatest = true
  /// Web `pendingNewWhileAway` — new tails while scrolled up (Jump FAB badge).
  @State var pendingNewWhileAway = 0
  /// Snapshot for pending-new delta (count + last id).
  @State private var lastKnownTail: (count: Int, lastID: String?) = (0, nil)
  /// Web-parity: leave the top trigger zone before another older-page load.
  @State var loadOlderArmed = true
  /// Content top within viewport slack — used to skip load-older pin after scroll-away.
  @State var nearTop = true
  @State private var hasPositionedInitially = false

  var body: some View {
    ScrollViewReader { proxy in
      GeometryReader { viewport in
        ZStack(alignment: .bottom) {
          ScrollView(.vertical, showsIndicators: false) {
            timelineContent(proxy: proxy)
              .frame(minHeight: viewport.size.height, alignment: .bottom)
              .background {
                GeometryReader { content in
                  let frame = content.frame(in: .named("echo-timeline-viewport"))
                  Color.clear
                    .preference(
                      key: EchoTimelineAtLatestKey.self,
                      value: frame.maxY <= viewport.size.height + 32)
                    .preference(
                      key: EchoTimelineNearTopKey.self,
                      value: frame.minY >= -32)
                }
              }
          }
          .coordinateSpace(name: "echo-timeline-viewport")
          .onPreferenceChange(EchoTimelineAtLatestKey.self) { atLatest in
            guard hasPositionedInitially, !model.isLoading else { return }
            followLatest = atLatest
            if atLatest { pendingNewWhileAway = 0 }
          }
          .onPreferenceChange(EchoTimelineNearTopKey.self) { nearTop = $0 }
          .scrollDismissesKeyboard(.interactively)

          if EchoTimelineJumpUi.shouldShow(
            followLatest: followLatest,
            pendingNewWhileAway: pendingNewWhileAway,
            messageCount: model.messages.count)
          {
            EchoTimelineJumpFab(pendingNewWhileAway: pendingNewWhileAway) {
              followLatest = true
              pendingNewWhileAway = 0
              if let lastID = model.messages.last?.id {
                pinToLatest(lastID, proxy: proxy)
              }
            }
            .padding(.bottom, 12)
            .transition(.opacity.combined(with: .move(edge: .bottom)))
          }
        }
        .frame(maxHeight: .infinity)
        .onChange(of: viewport.size.height) { _, _ in
          guard followLatest, let lastID = model.messages.last?.id else { return }
          pinToLatest(lastID, proxy: proxy)
        }
      }
      .overlay {
        if !model.isLoading, model.errorMessage == nil, model.messages.isEmpty {
          if let historyIntro,
            EchoDmHistoryIntro.shouldShow(
              isGuildChannel: isGuildChannel,
              isLoading: false,
              hasError: false,
              messageCount: 0)
          {
            EchoDmHistoryIntroCard(
              content: historyIntro,
              baseURL: baseURL,
              accessToken: accessToken,
              onPrimaryAction: historyIntro.primaryAction.map { action in
                { onHistoryIntroAction?(action) }
              },
              isActionBusy: historyIntroBusy
            )
            .padding(.horizontal, 18)
            .frame(maxWidth: .infinity, maxHeight: .infinity)
          } else if historyIntro == nil {
            VStack(spacing: 10) {
              Image(systemName: "bubble.left.and.bubble.right")
                .font(.system(size: 28, weight: .medium))
                .foregroundStyle(EchoTheme.Color.ink(0.32))
              Text(EchoCopy.string("No messages yet"))
                .font(.system(size: 18, weight: .semibold, design: .rounded))
                .foregroundStyle(EchoTheme.Color.ink(0.82))
              Text(EchoCopy.string("Your conversation is ready when you are."))
                .font(.system(size: 14, weight: .regular, design: .rounded))
                .foregroundStyle(EchoTheme.Color.ink(0.46))
                .multilineTextAlignment(.center)
            }
            .padding(32)
            .frame(maxWidth: .infinity, maxHeight: .infinity)
            .allowsHitTesting(false)
          }
        }
      }
      .onChange(of: conversation.channelID) { _, _ in
        hasPositionedInitially = false
        followLatest = true
      }
      .onChange(of: model.messages.last?.id, initial: true) { _, lastID in
        noteTailGrowth()
        guard let lastID, followLatest else { return }
        pinToLatest(lastID, proxy: proxy)
      }
      .onChange(of: model.messages.count) { _, _ in
        noteTailGrowth()
      }
      .onChange(of: model.isLoading) { _, loading in
        guard !loading, followLatest, let lastID = model.messages.last?.id else { return }
        pinToLatest(lastID, proxy: proxy)
      }
      .onChange(of: stickToBottomTick) { _, _ in
        guard followLatest, let lastID = model.messages.last?.id else { return }
        pinToLatest(lastID, proxy: proxy)
      }
      .onChange(of: scrollTargetMessageID, initial: true) { _, messageID in
        guard let messageID else { return }
        // Leave follow-latest before any pinToLatest rAF so a notification jump
        // is not immediately overwritten by “stick to bottom”.
        followLatest = false
        pendingNewWhileAway = 0
        Task { @MainActor in
          await model.reveal(messageID: messageID)
          guard !followLatest else { return }
          await Task.yield()
          // Second yield after layout incorporates the around-window rows.
          await Task.yield()
          withTransaction(Transaction(animation: .easeInOut(duration: 0.24))) {
            proxy.scrollTo(messageID, anchor: .center)
          }
          hasPositionedInitially = true
        }
      }
      #if os(iOS)
        .onReceive(
          NotificationCenter.default.publisher(
            for: UIResponder.keyboardWillChangeFrameNotification)
        ) { _ in
          guard followLatest, let lastID = model.messages.last?.id else { return }
          pinToLatest(lastID, proxy: proxy)
        }
      #endif
      .simultaneousGesture(
        TapGesture().onEnded {
          EchoComposerKeyboardDismiss.resignFirstResponder()
        }
      )
    }
  }

  private func pinToLatest(_ lastID: String, proxy: ScrollViewProxy) {
    Task { @MainActor in
      await Task.yield()
      guard followLatest, model.messages.last?.id == lastID else { return }
      var transaction = Transaction()
      transaction.disablesAnimations = true
      withTransaction(transaction) { proxy.scrollTo(lastID, anchor: .bottomLeading) }
      hasPositionedInitially = true
    }
  }

  /// Web `installPendingNewWhileAwayWatch` — bump badge when tails append while away.
  private func noteTailGrowth() {
    let nextCount = model.messages.count
    let nextLastID = model.messages.last?.id
    defer { lastKnownTail = (nextCount, nextLastID) }
    let previous = lastKnownTail
    // First observation / channel open — seed without counting history as "new".
    guard previous.count > 0 || previous.lastID != nil else { return }
    guard !followLatest else {
      pendingNewWhileAway = 0
      return
    }
    let delta = EchoTimelineJumpUi.pendingDelta(
      previousCount: previous.count,
      previousLastID: previous.lastID,
      nextCount: nextCount,
      nextLastID: nextLastID)
    guard delta > 0 else { return }
    pendingNewWhileAway += delta
  }

  /// Fixed-height slot while older history exists so the spinner appearing /
  /// disappearing does not itself shift message rows.
  @ViewBuilder
  var olderHistoryChrome: some View {
    if model.hasMoreBefore || (model.errorMessage != nil && !model.messages.isEmpty) {
      ZStack {
        if model.isLoadingOlder {
          ProgressView()
            .tint(EchoTheme.Color.ink(0.62))
        } else if let errorMessage = model.errorMessage, !model.messages.isEmpty {
          EchoOlderMessagesErrorBanner(message: errorMessage) {
            loadOlderArmed = false
            _ = await model.loadOlder()
          }
        }
      }
      .frame(maxWidth: .infinity)
      .frame(minHeight: 44)
      .padding(.vertical, 4)
    }
  }

  func showsDaySeparator(at index: Int) -> Bool {
    guard model.messages.indices.contains(index) else { return false }
    let current = model.messages[index].timestamp
    let previous = index > 0 ? model.messages[index - 1].timestamp : nil
    return EchoDaySeparatorLabel.shouldShow(at: index, previous: previous, current: current)
  }

  func showsHeader(at index: Int) -> Bool {
    guard index > 0 else { return true }
    let current = model.messages[index]
    let previous = model.messages[index - 1]
    if current.isSystemMessage || previous.isSystemMessage { return true }
    guard current.authorID == previous.authorID else { return true }
    guard let currentDate = current.timestamp, let previousDate = previous.timestamp else {
      return false
    }
    return currentDate.timeIntervalSince(previousDate) > 5 * 60
  }

  func canOpenAuthorProfile(_ message: EchoMessage) -> Bool {
    guard onAuthorProfile != nil else { return false }
    return !message.isCurrentUser && !EchoUserIdentity.matches(message.authorID, userID)
      && !message.isSystemMessage
  }

  func highlightsMention(_ message: EchoMessage) -> Bool {
    let replyTargetAuthorID = message.replyTo.flatMap { reply in
      model.messages.first(where: { $0.id == reply.messageID })?.authorID ?? reply.authorID
    }
    return EchoMentionHighlight.shouldHighlight(
      message: message,
      currentUserID: userID,
      currentUsername: conversation.username,
      replyTargetAuthorID: replyTargetAuthorID,
      mentionHighlights: mentionHighlightsEnabled)
  }

  func voterName(_ userID: String) -> String {
    EchoMessageTimelineModel.voterDisplayName(
      userID: userID, conversation: conversation, messages: model.messages)
  }
}
