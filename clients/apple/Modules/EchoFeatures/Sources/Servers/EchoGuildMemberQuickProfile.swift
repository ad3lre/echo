import EchoDomain
import EchoNetworking
import SwiftUI

/// Server-scoped member popout: roles, manage roles, kick / ban / timeout.
struct EchoGuildMemberQuickProfile: View {
  let server: EchoServerSummary
  let member: EchoServerMember
  let model: EchoServersModel
  let baseURL: URL
  var accessToken: String? = nil
  /// Presence for the avatar badge (same indicator as the Mac left rail).
  var presenceStatus: String? = nil
  var onOpenFullProfile: (() -> Void)? = nil
  var onMessage: (() -> Void)? = nil
  var onMention: (() -> Void)? = nil
  @Environment(\.dismiss) private var dismiss
  @Environment(\.colorScheme) private var colorScheme
  @Environment(EchoDisplayPreferences.self) private var displayPrefs
  @Environment(EchoShellChrome.self) private var shellChrome
  @State private var showingManageRoles = false
  @State private var confirmKick = false
  @State private var confirmBan = false
  @State private var confirmTimeout = false
  @State private var vcPresenceStore = EchoVcActivityPresenceStore.shared
  /// Hydrated banner / bio / effects — member roster rows only carry avatar + name.
  @State private var hydratedProfile: EchoUserProfile?
  @State private var rolesExpanded = false

  private static let rolePreviewLimit = 5

  private var preferLight: Bool { colorScheme == .light }
  private var roles: [EchoServerRole] {
    model.displayedRoles(for: server.id, userID: member.userID, preferLight: preferLight)
  }
  private var rolesToRender: [EchoServerRole] {
    if rolesExpanded || roles.count <= Self.rolePreviewLimit { return roles }
    return Array(roles.prefix(Self.rolePreviewLimit))
  }
  private var roleOverflowCount: Int {
    max(0, roles.count - Self.rolePreviewLimit)
  }
  private var voiceActivities: [EchoUserVoiceChannelPresence] {
    let _ = model.channelsByServer.count
    return model.voicePresences(for: member.userID, preferServerID: server.id)
  }
  private var ongoingVcActivity: EchoProfileOngoingVcActivity? {
    let _ = vcPresenceStore.activitiesByUserID.count
    if var fromStore = vcPresenceStore.ongoing(for: member.userID) {
      if fromStore.serverID == nil, let voice = voiceActivities.first {
        fromStore = EchoProfileOngoingVcActivity(
          kind: fromStore.kind, serverID: voice.serverID, channelID: voice.channelID)
      }
      return fromStore
    }
    return nil
  }

  private var canJoinProfileVoice: Bool {
    guard let voice = voiceActivities.first else { return false }
    let channel = model.channels(for: voice.serverID).first { $0.id == voice.channelID }
    return channel.map(EchoGuildVoiceJoinGuard.canJoin) ?? true
  }

  private func joinProfileVoice(_ voice: EchoUserVoiceChannelPresence) {
    let channel = model.channels(for: voice.serverID).first { $0.id == voice.channelID }
    guard channel.map(EchoGuildVoiceJoinGuard.canJoin) ?? true else { return }
    dismiss()
    shellChrome.requestJoinProfileGuildVoice(
      serverID: voice.serverID,
      channelID: voice.channelID,
      channelName: voice.channelName,
      vcActivityPhase: ongoingVcActivity.flatMap { EchoVcActivityJoin.uiPhase(forKind: $0.kind) })
  }
  private var hasModeration: Bool {
    model.canTimeout(server, targetUserID: member.userID)
      || model.canKick(server, targetUserID: member.userID)
      || model.canBan(server, targetUserID: member.userID)
  }

  var body: some View {
    // One card on every platform — the old phone NavigationStack “Member” header
    // was a weaker duplicate of this layout.
    memberCard
      .background(displayPrefs.canvas(colorScheme: colorScheme))
      .task(id: member.userID) { await hydrateProfile() }
      .onChange(of: member.userID) { _, _ in rolesExpanded = false }
  }

  private var memberCard: some View {
    VStack(alignment: .leading, spacing: 0) {
      // Web `member-popout__banner h-24` — fixed 96pt band.
      ZStack(alignment: .bottomLeading) {
        EchoProfileBanner(
          profile: profileValue,
          baseURL: baseURL,
          accessToken: accessToken,
          showsRefractionBleed: false
        )
        .frame(height: 96)
        .frame(maxWidth: .infinity)
        .clipped()

        LinearGradient(
          colors: [.clear, displayPrefs.canvas(colorScheme: colorScheme).opacity(0.96)],
          startPoint: .center,
          endPoint: .bottom
        )
        .frame(height: 64)
        .frame(maxWidth: .infinity)
        .allowsHitTesting(false)
      }
      .frame(height: 96)
      .clipped()

      // Web hero overlap (`-mt-8`): avatar + moderation sit on the banner seam.
      HStack(alignment: .bottom, spacing: 10) {
        Button {
          onOpenFullProfile?()
        } label: {
          // Fixed square so crown / name siblings cannot shift the presence badge.
          EchoProfileAvatar(
            profile: profileValue,
            baseURL: baseURL,
            accessToken: accessToken,
            presenceStatus: presenceStatus,
            rimWidth: 4,
            rimColor: displayPrefs.canvas(colorScheme: colorScheme),
            presenceSize: 14
          )
          .frame(width: 64, height: 64)
        }
        .buttonStyle(.plain)
        .frame(width: 64, height: 64, alignment: .bottomLeading)
        .accessibilityLabel(EchoCopy.string("View full profile"))
        Spacer(minLength: 0)
        if hasModeration {
          moderationMenu
            .padding(.bottom, 8)
        }
      }
      .padding(.horizontal, 14)
      .offset(y: -28)
      .padding(.bottom, -18)

      ScrollView(showsIndicators: false) {
        VStack(alignment: .leading, spacing: 10) {
          HStack(alignment: .center, spacing: 6) {
            Text(member.name)
              .font(.system(size: 18, weight: .bold, design: .rounded))
              .foregroundStyle(EchoTheme.Color.fg)
              .lineLimit(1)
              .layoutPriority(1)
            if isOwner {
              Image(systemName: "crown.fill")
                .font(.system(size: 11, weight: .bold))
                .foregroundStyle(EchoTheme.Color.ownerCrown)
                .fixedSize()
                .accessibilityLabel(EchoCopy.string("Server owner"))
            }
          }
          if let username = member.username, !username.isEmpty {
            Text("@\(username)")
              .font(.system(size: 12, weight: .medium, design: .rounded))
              .foregroundStyle(EchoTheme.Color.ink(0.48))
          }
          // Presence is the avatar badge only (web popout) — no redundant “Online” label.
          if let joined = formattedJoinedAt {
            Text(EchoCopy.format("Member since %@", joined))
              .font(.system(size: 11))
              .foregroundStyle(EchoTheme.Color.ink(0.42))
          }
          if !voiceActivities.isEmpty {
            EchoProfileVoiceActivityWidget(
              activities: voiceActivities,
              compact: true,
              joinable: canJoinProfileVoice,
              baseURL: baseURL,
              accessToken: accessToken,
              onJoin: canJoinProfileVoice ? { joinProfileVoice($0) } : nil
            )
          }
          if let ongoingVcActivity, canJoinProfileVoice, let voice = voiceActivities.first {
            EchoProfileVcActivityWidget(
              activity: ongoingVcActivity,
              joinable: true,
              onJoin: { joinProfileVoice(voice) }
            )
          }
          if let bio = profileValue.bio?.trimmingCharacters(in: .whitespacesAndNewlines),
            !bio.isEmpty
          {
            Text(bio)
              .font(.system(size: 13))
              .foregroundStyle(EchoTheme.Color.ink(0.72))
              .fixedSize(horizontal: false, vertical: true)
          }
          EchoProfileNoteEditor(userID: member.userID, compact: true)
          rolesSection
          actionRow
        }
        .padding(.horizontal, 14)
        .padding(.bottom, 16)
        .frame(maxWidth: .infinity, alignment: .leading)
      }
      .frame(maxHeight: 420)
    }
    .clipShape(RoundedRectangle(cornerRadius: 16, style: .continuous))
    #if os(macOS)
      .popover(isPresented: $showingManageRoles, arrowEdge: .trailing) {
        EchoGuildMemberRoleManager(server: server, member: member, model: model)
        .frame(width: 320, height: 420)
      }
    #else
      .sheet(isPresented: $showingManageRoles) {
        EchoGuildMemberRoleManager(server: server, member: member, model: model)
      }
    #endif
    .confirmationDialog(
      EchoCopy.string("Kick member?"), isPresented: $confirmKick, titleVisibility: .visible
    ) {
      Button(EchoCopy.string("Kick"), role: .destructive) {
        Task {
          await model.kick(server: server, member: member)
          dismiss()
        }
      }
      Button(EchoCopy.string("Cancel"), role: .cancel) {}
    }
    .confirmationDialog(
      EchoCopy.string("Ban member?"), isPresented: $confirmBan, titleVisibility: .visible
    ) {
      Button(EchoCopy.string("Ban"), role: .destructive) {
        Task {
          await model.ban(server: server, member: member)
          dismiss()
        }
      }
      Button(EchoCopy.string("Cancel"), role: .cancel) {}
    }
    .confirmationDialog(
      EchoCopy.string("Timeout member?"), isPresented: $confirmTimeout, titleVisibility: .visible
    ) {
      Button(EchoCopy.string("Timeout 1 hour"), role: .destructive) {
        Task { await model.timeout(server: server, member: member, minutes: 60) }
      }
      Button(EchoCopy.string("Cancel"), role: .cancel) {}
    }
  }

  private var moderationMenu: some View {
    Menu {
      if model.canTimeout(server, targetUserID: member.userID) {
        Button(EchoCopy.string("Timeout")) { confirmTimeout = true }
      }
      if model.canKick(server, targetUserID: member.userID) {
        Button(EchoCopy.string("Kick"), role: .destructive) { confirmKick = true }
      }
      if model.canBan(server, targetUserID: member.userID) {
        Button(EchoCopy.string("Ban"), role: .destructive) { confirmBan = true }
      }
    } label: {
      Image(systemName: "ellipsis")
        .font(.system(size: 13, weight: .bold))
        .foregroundStyle(EchoTheme.Color.ink(0.55))
        .frame(width: 28, height: 28)
        .contentShape(Rectangle())
    }
    .menuStyle(.borderlessButton)
    .help(EchoCopy.string("Moderation"))
    .accessibilityLabel(EchoCopy.string("Moderation"))
  }

  /// Web `member-popout__message-btn` + compact icon actions.
  private var actionRow: some View {
    VStack(spacing: 8) {
      if let onMessage {
        Button(action: onMessage) {
          HStack(spacing: 8) {
            Image(systemName: "bubble.left.fill")
              .font(.system(size: 13, weight: .semibold))
            Text(EchoCopy.string("Message"))
              .font(.system(size: 13, weight: .semibold))
          }
          .foregroundStyle(EchoTheme.Color.fg)
          .frame(maxWidth: .infinity)
          .padding(.vertical, 10)
          .background(EchoTheme.Color.ink(0.10), in: RoundedRectangle(cornerRadius: 10, style: .continuous))
        }
        .buttonStyle(.plain)
      }
      HStack(spacing: 8) {
        if let onMention {
          iconAction(
            systemName: "at", label: EchoCopy.string("Mention"), action: onMention)
        }
        iconAction(
          systemName: "person.crop.circle",
          label: EchoCopy.string("View full profile"),
          action: { onOpenFullProfile?() })
      }
    }
    .padding(.top, 4)
  }

  private func iconAction(systemName: String, label: String, action: @escaping () -> Void)
    -> some View
  {
    Button(action: action) {
      Image(systemName: systemName)
        .font(.system(size: 14, weight: .semibold))
        .foregroundStyle(EchoTheme.Color.ink(0.78))
        .frame(maxWidth: .infinity)
        .padding(.vertical, 10)
        .background(EchoTheme.Color.ink(0.07), in: RoundedRectangle(cornerRadius: 10, style: .continuous))
        .contentShape(Rectangle())
    }
    .buttonStyle(.plain)
    .help(label)
    .accessibilityLabel(label)
  }

  private var profileValue: EchoUserProfile {
    if let hydratedProfile { return hydratedProfile }
    return EchoUserProfile(
      id: member.userID, name: member.name, username: member.username, avatarURL: member.avatarURL)
  }

  private func hydrateProfile() async {
    let userID = member.userID
    if let cached = await EchoUserProfileCache.shared.profile(for: userID) {
      hydratedProfile = cached
    }
    let token = accessToken?.trimmingCharacters(in: .whitespacesAndNewlines) ?? ""
    guard !token.isEmpty else { return }
    do {
      let loaded = try await EchoSettingsClient(baseURL: baseURL).loadProfile(
        userID: userID, accessToken: token)
      await EchoUserProfileCache.shared.insert(loaded, for: userID)
      hydratedProfile = loaded
    } catch {
      // Banner is optional chrome — keep the popout usable with roster avatar only.
    }
  }

  private var rolesSection: some View {
    Group {
      if !roles.isEmpty || model.canManageRolesUI(for: server.id) {
        VStack(alignment: .leading, spacing: 10) {
          Text(EchoCopy.string("Roles"))
            .font(.system(size: 10, weight: .bold, design: .rounded))
            .tracking(2.0)
            .textCase(.uppercase)
            .foregroundStyle(EchoTheme.Color.ink(0.45))

          FlexibleRoleChipLayout(spacing: 6) {
            ForEach(rolesToRender) { role in
              roleChip(role)
            }
            if roleOverflowCount > 0, !rolesExpanded {
              Button {
                rolesExpanded = true
              } label: {
                Text(EchoCopy.format("+%d", roleOverflowCount))
                  .font(.system(size: 11, weight: .semibold, design: .rounded))
                  .foregroundStyle(EchoTheme.Color.ink(0.72))
                  .padding(.horizontal, 10)
                  .padding(.vertical, 6)
                  .background(EchoTheme.Color.ink(0.08), in: Capsule())
              }
              .buttonStyle(.plain)
              .accessibilityLabel(EchoCopy.format("Show %d more roles", roleOverflowCount))
            }
            if rolesExpanded, roleOverflowCount > 0 {
              Button {
                rolesExpanded = false
              } label: {
                Text(EchoCopy.string("Show less"))
                  .font(.system(size: 11, weight: .semibold, design: .rounded))
                  .foregroundStyle(EchoTheme.Color.ink(0.72))
                  .padding(.horizontal, 10)
                  .padding(.vertical, 6)
                  .background(EchoTheme.Color.ink(0.08), in: Capsule())
              }
              .buttonStyle(.plain)
            }
            if model.canManageRolesUI(for: server.id) {
              Button {
                showingManageRoles = true
              } label: {
                Text(EchoCopy.string("Add role"))
                  .font(.system(size: 11, weight: .semibold, design: .rounded))
                  .foregroundStyle(EchoTheme.Color.ink(0.72))
                  .padding(.horizontal, 10)
                  .padding(.vertical, 6)
                  .background(EchoTheme.Color.ink(0.08), in: Capsule())
              }
              .buttonStyle(.plain)
              .accessibilityLabel(EchoCopy.string("Add role"))
            }
          }
        }
      }
    }
  }

  /// Web `member-role--chip`: neutral chip surface + colored accent dot (not a tinted pill).
  private func roleChip(_ role: EchoServerRole) -> some View {
    HStack(spacing: 6) {
      EchoRoleIconMark(
        role: role, preferLight: preferLight, size: 8, baseURL: baseURL,
        accessToken: accessToken)
      Text(role.name)
        .font(.system(size: 11, weight: .semibold, design: .rounded))
        .foregroundStyle(EchoTheme.Color.ink(0.88))
        .lineLimit(1)
    }
    .padding(.horizontal, 10)
    .padding(.vertical, 6)
    .background(EchoTheme.Color.ink(0.08), in: Capsule())
  }

  private var isOwner: Bool {
    guard let owner = server.ownerID?.trimmingCharacters(in: .whitespacesAndNewlines),
      !owner.isEmpty
    else { return false }
    return owner == member.userID
  }

  private var formattedJoinedAt: String? {
    guard let raw = member.joinedAt, !raw.isEmpty else { return nil }
    let iso = ISO8601DateFormatter()
    iso.formatOptions = [.withInternetDateTime, .withFractionalSeconds]
    let date = iso.date(from: raw) ?? ISO8601DateFormatter().date(from: raw)
    guard let date else { return raw }
    return date.formatted(date: .abbreviated, time: .omitted)
  }
}

private struct FlexibleRoleChipLayout: Layout {
  var spacing: CGFloat = 8

  func sizeThatFits(proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) -> CGSize {
    let maxWidth = proposal.width ?? .infinity
    let finiteWidth = maxWidth.isFinite ? max(maxWidth, 0) : nil
    var x: CGFloat = 0
    var y: CGFloat = 0
    var rowHeight: CGFloat = 0
    var height: CGFloat = 0
    var usedWidth: CGFloat = 0
    for sub in subviews {
      let size = sub.sizeThatFits(.unspecified)
      if let finiteWidth, x + size.width > finiteWidth, x > 0 {
        y += rowHeight + spacing
        x = 0
        rowHeight = 0
      }
      x += size.width + spacing
      rowHeight = max(rowHeight, size.height)
      height = max(height, y + rowHeight)
      usedWidth = max(usedWidth, x - spacing)
    }
    return CGSize(width: finiteWidth ?? usedWidth, height: height)
  }

  func placeSubviews(
    in bounds: CGRect, proposal: ProposedViewSize, subviews: Subviews, cache: inout ()
  ) {
    var x = bounds.minX
    var y = bounds.minY
    var rowHeight: CGFloat = 0
    for sub in subviews {
      let size = sub.sizeThatFits(.unspecified)
      if x + size.width > bounds.maxX, x > bounds.minX {
        y += rowHeight + spacing
        x = bounds.minX
        rowHeight = 0
      }
      sub.place(at: CGPoint(x: x, y: y), proposal: ProposedViewSize(size))
      x += size.width + spacing
      rowHeight = max(rowHeight, size.height)
    }
  }
}
