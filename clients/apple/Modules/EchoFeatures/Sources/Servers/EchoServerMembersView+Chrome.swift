import EchoDomain
import SwiftUI

enum MemberListFlatRow: Identifiable {
  case header(EchoMemberListSection, isFirst: Bool)
  case member(EchoServerMember, colorHex: String)
  case guestsToggle

  var id: String {
    switch self {
    case .header(let section, _): "hdr:\(section.id)"
    case .member(let member, let colorHex): "m:\(colorHex):\(member.id)"
    case .guestsToggle: "guests"
    }
  }
}

extension View {
  @ViewBuilder
  func membersToolbarFlatStyle() -> some View {
    #if os(iOS)
      self.buttonStyle(.borderless)
    #else
      self.buttonStyle(.plain)
    #endif
  }

  func memberModerationDialogs(
    kickTarget: Binding<EchoServerMember?>,
    banTarget: Binding<EchoServerMember?>,
    timeoutTarget: Binding<EchoServerMember?>,
    server: EchoServerSummary,
    model: EchoServersModel
  ) -> some View {
    let caps = model.capabilities(for: server.id)
    return self
      .confirmationDialog(
        EchoCopy.string("Kick member?"),
        isPresented: Binding(
          get: { kickTarget.wrappedValue != nil },
          set: { if !$0 { kickTarget.wrappedValue = nil } }
        ),
        titleVisibility: .visible,
        presenting: kickTarget.wrappedValue
      ) { member in
        Button(EchoCopy.string("Kick"), role: .destructive) {
          Task { await model.kick(server: server, member: member) }
        }
        Button(EchoCopy.string("Cancel"), role: .cancel) {}
      } message: { member in
        Text(EchoCopy.format("Remove %@ from %@?", member.name, server.name))
      }
      .sheet(item: banTarget) { member in
        EchoModerationActionSheet(
          action: .ban,
          member: member,
          server: server,
          canDeleteRecentMessages: caps.canManageMessages,
          onCancel: { banTarget.wrappedValue = nil },
          onConfirmTimeout: { _ in },
          onConfirmBan: { duration, reason, deleteHours in
            banTarget.wrappedValue = nil
            Task {
              await model.ban(
                server: server,
                member: member,
                durationMinutes: duration,
                reason: reason,
                deleteRecentMessagesHours: deleteHours)
            }
          }
        )
      }
      .sheet(item: timeoutTarget) { member in
        EchoModerationActionSheet(
          action: .timeout,
          member: member,
          server: server,
          onCancel: { timeoutTarget.wrappedValue = nil },
          onConfirmTimeout: { minutes in
            timeoutTarget.wrappedValue = nil
            Task { await model.timeout(server: server, member: member, minutes: minutes) }
          },
          onConfirmBan: { _, _, _ in }
        )
      }
      .alert(
        EchoCopy.string("Couldn’t update member"),
        isPresented: Binding(
          get: { model.memberActionErrorMessage != nil },
          set: { if !$0 { model.clearMemberActionError() } }
        )
      ) {
        Button(EchoCopy.string("OK"), role: .cancel) { model.clearMemberActionError() }
      } message: {
        Text(model.memberActionErrorMessage ?? "")
      }
  }
}
