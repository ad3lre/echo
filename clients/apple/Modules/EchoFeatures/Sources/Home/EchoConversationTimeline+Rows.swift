import EchoDomain
import SwiftUI

extension EchoConversationTimeline {
  @ViewBuilder
  func timelineContent(proxy: ScrollViewProxy) -> some View {
    LazyVStack(alignment: .leading, spacing: 0) {
      if model.isLoading && model.messages.isEmpty {
        ProgressView()
          .tint(EchoTheme.Color.ink(0.78))
          .foregroundStyle(EchoTheme.Color.ink(0.55))
          .accessibilityLabel(EchoCopy.string("Loading messages"))
          .frame(maxWidth: .infinity)
      } else if let errorMessage = model.errorMessage, model.messages.isEmpty {
        EchoConversationErrorView(message: errorMessage) {
          await model.loadInitial()
        }
        .frame(maxWidth: .infinity)
      } else if model.messages.isEmpty {
        Color.clear.frame(height: 1).id("dm-history-intro")
      } else {
        olderHistoryChrome
        ForEach(Array(model.messages.enumerated()), id: \.element.id) { index, message in
          timelineRow(index: index, message: message, proxy: proxy)
        }
      }
    }
    .padding(.horizontal, 18)
    .padding(.vertical, model.messages.isEmpty ? 0 : 18)
    .frame(maxWidth: .infinity, alignment: .leading)
  }

  @ViewBuilder
  private func timelineRow(
    index: Int, message: EchoMessage, proxy: ScrollViewProxy
  ) -> some View {
    if showsDaySeparator(at: index), let day = message.timestamp {
      EchoDaySeparator(date: day, isFirst: index == 0)
    }
    EchoMessageRow(
      message: message,
      conversation: conversation,
      baseURL: baseURL,
      accessToken: accessToken,
      showsHeader: showsHeader(at: index),
      currentUserID: userID,
      resolveVoterName: { voterName($0) },
      onPollVote: { optionID in
        Task { await model.vote(messageID: message.id, optionID: optionID) }
      },
      onDismissFailed: message.delivery == .failed
        ? { model.dismissFailedSend(id: message.id) } : nil,
      onAuthorProfileTap: canOpenAuthorProfile(message)
        ? { onAuthorProfile?(message) } : nil,
      isPinned: model.isPinned(message.id),
      onTogglePin: message.delivery == .sent
        ? { Task { await model.togglePin(messageID: message.id) } } : nil,
      onReply: message.delivery == .sent && !message.isSystemMessage
        ? { onReply?(message) } : nil,
      onJumpToReply: message.replyTo.map { reply in
        { onJumpToReply?(reply.messageID) }
      },
      onEdit: message.delivery == .sent && message.isCurrentUser
        && !message.isSystemMessage
        ? { onEdit?(message) } : nil,
      onDelete: message.delivery == .sent && message.isCurrentUser
        && !message.isSystemMessage
        ? { onDelete?(message) } : nil,
      onReport: message.delivery == .sent && !message.isCurrentUser
        && !message.isSystemMessage
        ? { onReport?(message) } : nil,
      moderation: moderationFor?(message),
      onReact: message.delivery == .sent && !message.isSystemMessage
        ? { onReact?(message) } : nil,
      onForward: message.delivery == .sent && !message.isSystemMessage
        ? { onForward?(message) } : nil,
      onJumpToForwarded: message.forwardedFrom.flatMap { fwd in
        fwd.channelID == conversation.channelID && !fwd.messageID.isEmpty
          ? { onJumpToReply?(fwd.messageID) } : nil
      },
      onToggleReaction: message.delivery == .sent
        ? { emoji in onToggleReaction?(message, emoji) } : nil,
      highlightsMention: highlightsMention(message),
      resolvedAuthor: resolveAuthor?(message.authorID)
    )
    .frame(maxWidth: .infinity, alignment: .leading)
    .id(message.id)
    .onAppear {
      guard index == 0, model.hasMoreBefore, loadOlderArmed else { return }
      loadOlderArmed = false
      Task { @MainActor in
        let anchorID = message.id
        let added = await model.loadOlder()
        if EchoTimelinePrependRestore.shouldPinAnchor(added: added, nearTop: nearTop) {
          var transaction = Transaction()
          transaction.disablesAnimations = true
          withTransaction(transaction) {
            proxy.scrollTo(anchorID, anchor: .top)
          }
        }
        loadOlderArmed = true
      }
    }
  }
}
