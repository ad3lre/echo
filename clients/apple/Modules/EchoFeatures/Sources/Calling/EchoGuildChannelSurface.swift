import EchoDomain
import SwiftUI

/// Guild text / voice surface — voice keeps a web-parity side chat mounted beside the call.
struct EchoGuildChannelSurface: View {
  let launch: EchoGuildChatLaunch
  let baseURL: URL
  let userID: String
  var accessToken: String? = nil
  let members: [EchoServerMember]
  var voiceSession: EchoGuildVoiceSession
  var servers: EchoServersModel? = nil
  var onRequestExit: (() -> Void)? = nil

  @Environment(EchoAuthenticationModel.self) private var auth
  #if os(iOS)
    @State private var sideChatCollapsed = true
  #else
    /// Web `voiceSideChatCollapsed` — open by default on desktop.
    @AppStorage("echo.mac.guild.voice.side.collapsed") private var sideChatCollapsed = false
    /// Web `VOICE_SIDE_DEFAULT` / `VOICE_SIDE_MIN_DRAG` / `VOICE_SIDE_MAX`.
    @AppStorage("echo.mac.guild.voice.side.width") private var sideChatWidthStored = 360.0
    @State private var sideChatDragOrigin: CGFloat?
    @State private var sideChatLastDelta: CGFloat = 0
  #endif

  var body: some View {
    if launch.channel.isVoiceLike {
      voiceWithSideChat
    } else {
      conversation(compact: false, onClose: nil)
    }
  }

  @ViewBuilder
  private var voiceWithSideChat: some View {
    #if os(macOS)
      HStack(spacing: 0) {
        voicePane
          .frame(maxWidth: .infinity, maxHeight: .infinity)
          .layoutPriority(1)
        // Keep ChatView mounted while collapsed (web `v-show`) — remounting the timeline is janky.
        sideChatColumn
          .frame(width: sideChatCollapsed ? 0 : sideChatWidth)
          .frame(maxHeight: .infinity)
          .clipped()
          .opacity(sideChatCollapsed ? 0 : 1)
          .allowsHitTesting(!sideChatCollapsed)
          .accessibilityHidden(sideChatCollapsed)
      }
    #else
      ZStack {
        voicePane
          .frame(maxWidth: .infinity, maxHeight: .infinity)
        conversation(compact: true, onClose: { sideChatCollapsed = true })
          .background(EchoTheme.Color.canvas.ignoresSafeArea())
          .opacity(sideChatCollapsed ? 0 : 1)
          .allowsHitTesting(!sideChatCollapsed)
      }
    #endif
  }

  #if os(macOS)
    private var sideChatWidth: CGFloat {
      min(560, max(260, CGFloat(sideChatWidthStored)))
    }

    private var sideChatColumn: some View {
      conversation(compact: true, onClose: { sideChatCollapsed = true })
        .background(EchoTheme.Color.canvas)
        .overlay(alignment: .leading) {
          // Subtle seam + invisible col-resize hit target (web voice-side-chat column).
          Rectangle()
            .fill(EchoTheme.Color.ink(0.08))
            .frame(width: 1)
            .frame(maxHeight: .infinity)
            .allowsHitTesting(false)
          EchoMacSplitHandle(
            accessibilityLabel: EchoCopy.string("Resize voice chat")
          )
          .gesture(sideChatResizeGesture)
          .simultaneousGesture(
            TapGesture(count: 2).onEnded { sideChatWidthStored = 360 }
          )
        }
    }

    private var sideChatResizeGesture: some Gesture {
      DragGesture(minimumDistance: 1)
        .onChanged { value in
          if sideChatDragOrigin == nil { sideChatDragOrigin = sideChatWidth }
          guard let origin = sideChatDragOrigin else { return }
          sideChatLastDelta = value.translation.width
          // Leading edge of a trailing pane: drag left → wider.
          let next = origin - value.translation.width
          sideChatWidthStored = Double(min(560, max(260, next)))
        }
        .onEnded { _ in
          // Web collapses when dragged below VOICE_SIDE_COLLAPSE_AT (360).
          if sideChatLastDelta > 12, CGFloat(sideChatWidthStored) <= 260.5 {
            sideChatCollapsed = true
            sideChatWidthStored = 360
          }
          sideChatDragOrigin = nil
          sideChatLastDelta = 0
        }
    }
  #endif

  private var voicePane: some View {
    EchoGuildVoiceView(
      server: launch.server,
      channel: launch.channel,
      members: members,
      baseURL: baseURL,
      accessToken: accessToken,
      userID: userID,
      session: voiceSession,
      servers: servers,
      onRequestExit: onRequestExit,
      sideChatCollapsed: sideChatCollapsed,
      onToggleSideChat: { sideChatCollapsed.toggle() }
    )
  }

  private func conversation(compact: Bool, onClose: (() -> Void)?) -> some View {
    EchoConversationView(
      conversation: launch.conversation,
      baseURL: baseURL,
      userID: userID,
      callModel: nil,
      guildContext: EchoGuildConversationContext(
        server: launch.server,
        channel: launch.channel
      ),
      onRequestExit: onRequestExit,
      compactSideChat: compact,
      onCloseSideChat: onClose
    )
    .environment(auth)
  }
}
