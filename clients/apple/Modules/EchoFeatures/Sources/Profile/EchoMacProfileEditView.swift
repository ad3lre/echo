import EchoDomain
import EchoNetworking
import PhotosUI
import SwiftUI

#if os(macOS)
  /// Desktop edit-profile modal — Settings-style panels, not the iOS hero stack.
  struct EchoMacProfileEditView: View {
    let profile: EchoUserProfile?
    let baseURL: URL
    let accessToken: String
    var currentPresence: String? = nil
    var onBannerEffectsChange: ((_ refraction: Bool, _ blur: Bool, _ blackout: Bool) -> Void)? =
      nil
    let onClose: () -> Void

    @State private var displayName = ""
    @State private var bio = ""
    @State private var status = ""
    @State private var originalStatus = ""
    @State private var presenceStatus = ""
    @State private var originalPresenceStatus = ""
    @State private var bannerItem: PhotosPickerItem?
    @State private var avatarItem: PhotosPickerItem?
    @State private var bannerData: Data?
    @State private var avatarData: Data?
    @State private var isSaving = false
    @State private var errorMessage: String?
    @State private var bannerRefractionEnabled = false
    @State private var bannerBlurEnabled = false
    @State private var bannerBlackoutEnabled = false
    @State private var committedRefractionEnabled = false
    @State private var committedBlurEnabled = false
    @State private var committedBlackoutEnabled = false
    @State private var effectsSaveTask: Task<Void, Never>?
    @State private var presenceSaveTask: Task<Void, Never>?

    private let presenceOptions: [(id: String, label: String, description: String)] = [
      ("online", EchoCopy.string("Online"), EchoCopy.string("Visible as available")),
      ("idle", EchoCopy.string("Idle"), EchoCopy.string("Away from Echo for a bit")),
      (
        "do_not_disturb", EchoCopy.string("Do Not Disturb"),
        EchoCopy.string("Mute notifications and mark busy")
      ),
    ]

    var body: some View {
      VStack(spacing: 0) {
        header
        Divider().opacity(0.35)
        HStack(alignment: .top, spacing: 22) {
          brandingColumn
            .frame(width: 268)
          ScrollView(showsIndicators: false) {
            VStack(alignment: .leading, spacing: 18) {
              profilePanel
              presencePanel
              bannerEffectsPanel
            }
            .padding(.trailing, 4)
            .padding(.bottom, hasChanges ? 72 : 24)
          }
          .frame(maxWidth: .infinity, maxHeight: .infinity)
        }
        .padding(.horizontal, 24)
        .padding(.top, 18)
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .top)
      }
      .background(EchoTheme.Color.canvas.ignoresSafeArea())
      .overlay(alignment: .bottom) {
        if hasChanges {
          saveBar
            .padding(.horizontal, 24)
            .padding(.bottom, 18)
            .transition(.move(edge: .bottom).combined(with: .opacity))
        }
      }
      .animation(.easeOut(duration: 0.16), value: hasChanges)
      .clipShape(RoundedRectangle(cornerRadius: 18, style: .continuous))
      .onAppear {
        applyLoadedPresence(currentPresence)
        syncEffectsFromProfile()
        displayName = profile?.name ?? ""
        bio = profile?.bio ?? ""
      }
      .task {
        let client = EchoSettingsClient(baseURL: baseURL)
        if let identity = try? await client.loadAccountIdentity(accessToken: accessToken) {
          let loadedStatus = identity.customStatus ?? ""
          status = loadedStatus
          originalStatus = loadedStatus
          applyLoadedPresence(identity.status)
        }
      }
      .task(id: bannerItem) {
        let item = bannerItem
        let data = try? await item?.loadTransferable(type: Data.self)
        guard !Task.isCancelled, item == bannerItem else { return }
        bannerData = data
      }
      .task(id: avatarItem) {
        let item = avatarItem
        let data = try? await item?.loadTransferable(type: Data.self)
        guard !Task.isCancelled, item == avatarItem else { return }
        avatarData = data
      }
      .alert(
        EchoCopy.string("Profile update failed"),
        isPresented: Binding(get: { errorMessage != nil }, set: { if !$0 { errorMessage = nil } })
      ) {
        Button(EchoCopy.string("OK"), role: .cancel) {}
      } message: {
        Text(errorMessage ?? "")
      }
      .echoShortcuts(id: "mac-profile-edit", priority: 40, [
        .escape: {
          if hasChanges { discardChanges() } else { onClose() }
          return true
        }
      ])
    }

    private var header: some View {
      EchoSettingDetailHeader(
        title: EchoCopy.string("Edit profile"),
        description: EchoCopy.string("Make Echo feel like yours."),
        icon: "person.crop.circle",
        tint: EchoTheme.Color.signInBlue,
        chrome: .desktop,
        onDismiss: onClose
      )
      .padding(.horizontal, 24)
      .padding(.top, 20)
    }

    private var brandingColumn: some View {
      VStack(alignment: .leading, spacing: 14) {
        PhotosPicker(selection: $bannerItem, matching: .images) {
          ZStack(alignment: .bottomLeading) {
            Group {
              if let bannerData, let image = platformImage(bannerData) {
                ZStack {
                  image.resizable().scaledToFill()
                    .blur(radius: bannerBlurEnabled ? EchoBannerEffectStyle.bannerBlur : 0)
                  if bannerBlackoutEnabled {
                    Color.black.opacity(EchoBannerEffectStyle.blackoutOpacity)
                  }
                }
              } else if let previewProfile {
                EchoProfileBanner(
                  profile: previewProfile, baseURL: baseURL, accessToken: accessToken,
                  showsRefractionBleed: true)
              } else {
                LinearGradient(
                  colors: [
                    EchoTheme.Color.signInBlue.opacity(0.55),
                    EchoTheme.Color.indigoDeep.opacity(0.7),
                  ],
                  startPoint: .topLeading, endPoint: .bottomTrailing)
              }
            }
            .frame(height: 148)
            .frame(maxWidth: .infinity)
            .clipShape(RoundedRectangle(cornerRadius: 14, style: .continuous))

            Text(EchoCopy.string("Change banner"))
              .font(.system(size: 11, weight: .semibold))
              .foregroundStyle(.white)
              .padding(.horizontal, 10)
              .padding(.vertical, 6)
              .background(.black.opacity(0.42), in: Capsule())
              .padding(10)
          }
        }
        .buttonStyle(.plain)
        .accessibilityLabel(EchoCopy.string("Change profile banner"))

        HStack(alignment: .center, spacing: 12) {
          PhotosPicker(selection: $avatarItem, matching: .images) {
            EchoEditableAvatar(
              profile: profile, baseURL: baseURL, accessToken: accessToken, data: avatarData
            )
            .frame(width: 72, height: 72)
            .overlay {
              Circle().strokeBorder(.white.opacity(0.85), lineWidth: 2)
            }
            .shadow(color: .black.opacity(0.18), radius: 8, y: 3)
          }
          .buttonStyle(.plain)
          .accessibilityLabel(EchoCopy.string("Change profile picture"))

          VStack(alignment: .leading, spacing: 4) {
            Text(displayName.isEmpty ? (profile?.name ?? "") : displayName)
              .font(.system(size: 16, weight: .semibold))
              .foregroundStyle(EchoTheme.Color.fg)
              .lineLimit(1)
            Text(profile?.username.map { "@\($0)" } ?? "")
              .font(.system(size: 12, weight: .medium))
              .foregroundStyle(EchoTheme.Color.ink(0.5))
              .lineLimit(1)
            Text(EchoCopy.string("Change profile picture"))
              .font(.system(size: 11))
              .foregroundStyle(EchoTheme.Color.ink(0.4))
          }
          Spacer(minLength: 0)
        }

        Spacer(minLength: 0)
      }
    }

    private var profilePanel: some View {
      EchoSettingsPanel(title: EchoCopy.string("Profile")) {
        EchoDesktopLabeledField(title: EchoCopy.string("Display name")) {
          TextField(EchoCopy.string("Your name"), text: $displayName)
        }
        EchoDesktopLabeledField(title: EchoCopy.string("Bio"), minHeight: 88) {
          TextField(EchoCopy.string("About you"), text: $bio, axis: .vertical)
            .lineLimit(3...6)
        }
        EchoDesktopLabeledField(title: EchoCopy.string("Status")) {
          TextField(EchoCopy.string("What’s up?"), text: $status)
        }
      }
    }

    private var presencePanel: some View {
      EchoSettingsPanel(title: EchoCopy.string("Presence")) {
        VStack(spacing: 6) {
          ForEach(presenceOptions, id: \.id) { option in
            presenceRow(option)
          }
        }
      }
    }

    private func presenceRow(
      _ option: (id: String, label: String, description: String)
    ) -> some View {
      let selected = presenceStatus == option.id
      return Button {
        selectPresence(option.id)
      } label: {
        HStack(spacing: 12) {
          EchoPresenceIndicator(status: option.id, size: 12, showsHalo: false)
          VStack(alignment: .leading, spacing: 2) {
            Text(option.label)
              .font(.system(size: 14, weight: .semibold))
              .foregroundStyle(EchoTheme.Color.fg)
            Text(option.description)
              .font(.system(size: 12))
              .foregroundStyle(EchoTheme.Color.ink(0.48))
          }
          Spacer(minLength: 0)
          if selected {
            Image(systemName: "checkmark")
              .font(.system(size: 12, weight: .bold))
              .foregroundStyle(EchoTheme.Color.signInBlue)
          }
        }
        .padding(.horizontal, 12)
        .padding(.vertical, 10)
        .background(
          selected ? EchoTheme.Color.signInBlue.opacity(0.12) : EchoTheme.Color.ink(0.04),
          in: RoundedRectangle(cornerRadius: 10, style: .continuous)
        )
        .contentShape(Rectangle())
      }
      .buttonStyle(.plain)
      .accessibilityAddTraits(selected ? .isSelected : [])
    }

    private var bannerEffectsPanel: some View {
      EchoSettingsPanel(title: EchoCopy.string("Banner")) {
        EchoSettingsToggleRow(
          title: EchoCopy.string("Blur"),
          isOn: Binding(
            get: { bannerBlurEnabled },
            set: { if $0 != bannerBlurEnabled { toggleBannerBlur() } })
        )
        EchoSettingsToggleRow(
          title: EchoCopy.string("Blackout"),
          isOn: Binding(
            get: { bannerBlackoutEnabled },
            set: { if $0 != bannerBlackoutEnabled { toggleBannerBlackout() } })
        )
        EchoSettingsToggleRow(
          title: EchoCopy.string("Refraction"),
          isOn: Binding(
            get: { bannerRefractionEnabled },
            set: { if $0 != bannerRefractionEnabled { toggleBannerRefraction() } })
        )
      }
    }

    private var saveBar: some View {
      HStack(spacing: 10) {
        EchoDesktopGhostButton(title: EchoCopy.string("Discard"), action: discardChanges)
        Spacer(minLength: 0)
        EchoDesktopPrimaryButton(
          title: isSaving ? EchoCopy.string("Saving…") : EchoCopy.string("Save changes"),
          enabled: !isSaving,
          action: save
        )
      }
      .padding(14)
      .background(
        EchoTheme.Color.elevatedMid.opacity(0.96),
        in: RoundedRectangle(cornerRadius: 14, style: .continuous)
      )
      .overlay {
        RoundedRectangle(cornerRadius: 14, style: .continuous)
          .strokeBorder(EchoTheme.Color.ink(0.08), lineWidth: 1)
      }
      .shadow(color: .black.opacity(0.18), radius: 16, y: 6)
    }

    private var previewProfile: EchoUserProfile? {
      profile?.withBannerEffects(
        refraction: bannerRefractionEnabled,
        blur: bannerBlurEnabled,
        blackout: bannerBlackoutEnabled)
    }

    private var hasChanges: Bool {
      displayName != (profile?.name ?? "")
        || bio != (profile?.bio ?? "")
        || status != originalStatus
        || bannerData != nil
        || avatarData != nil
    }

    private func syncEffectsFromProfile() {
      let refraction = profile?.bannerRefractionEnabled ?? false
      let blur = profile?.bannerBlurEnabled ?? false
      let blackout = profile?.bannerBlackoutEnabled ?? false
      bannerRefractionEnabled = refraction
      bannerBlurEnabled = blur
      bannerBlackoutEnabled = blackout
      committedRefractionEnabled = refraction
      committedBlurEnabled = blur
      committedBlackoutEnabled = blackout
    }

    private func toggleBannerBlur() {
      let previous = (
        refraction: bannerRefractionEnabled, blur: bannerBlurEnabled,
        blackout: bannerBlackoutEnabled
      )
      bannerBlurEnabled.toggle()
      publishBannerEffectsOptimistically()
      enqueueBannerEffectsPersist(previous: previous)
    }

    private func toggleBannerBlackout() {
      let previous = (
        refraction: bannerRefractionEnabled, blur: bannerBlurEnabled,
        blackout: bannerBlackoutEnabled
      )
      bannerBlackoutEnabled.toggle()
      publishBannerEffectsOptimistically()
      enqueueBannerEffectsPersist(previous: previous)
    }

    private func toggleBannerRefraction() {
      let previous = (
        refraction: bannerRefractionEnabled, blur: bannerBlurEnabled,
        blackout: bannerBlackoutEnabled
      )
      bannerRefractionEnabled.toggle()
      publishBannerEffectsOptimistically()
      enqueueBannerEffectsPersist(previous: previous)
    }

    private func publishBannerEffectsOptimistically() {
      onBannerEffectsChange?(
        bannerRefractionEnabled, bannerBlurEnabled, bannerBlackoutEnabled)
    }

    private func enqueueBannerEffectsPersist(
      previous: (refraction: Bool, blur: Bool, blackout: Bool)
    ) {
      let next = (
        refraction: bannerRefractionEnabled, blur: bannerBlurEnabled,
        blackout: bannerBlackoutEnabled
      )
      let pending = effectsSaveTask
      effectsSaveTask = Task {
        await pending?.value
        await persistBannerEffects(next: next, previous: previous)
      }
    }

    private func persistBannerEffects(
      next: (refraction: Bool, blur: Bool, blackout: Bool),
      previous: (refraction: Bool, blur: Bool, blackout: Bool)
    ) async {
      do {
        try await EchoSettingsClient(baseURL: baseURL).updateBannerEffects(
          refractionEnabled: next.refraction,
          blurEnabled: next.blur,
          blackoutEnabled: next.blackout,
          accessToken: accessToken)
        if bannerRefractionEnabled == next.refraction,
          bannerBlurEnabled == next.blur,
          bannerBlackoutEnabled == next.blackout
        {
          committedRefractionEnabled = next.refraction
          committedBlurEnabled = next.blur
          committedBlackoutEnabled = next.blackout
        }
      } catch {
        guard bannerRefractionEnabled == next.refraction,
          bannerBlurEnabled == next.blur,
          bannerBlackoutEnabled == next.blackout
        else { return }
        bannerRefractionEnabled = previous.refraction
        bannerBlurEnabled = previous.blur
        bannerBlackoutEnabled = previous.blackout
        committedRefractionEnabled = previous.refraction
        committedBlurEnabled = previous.blur
        committedBlackoutEnabled = previous.blackout
        publishBannerEffectsOptimistically()
        errorMessage = error.localizedDescription
      }
    }

    private func selectPresence(_ next: String) {
      guard next != presenceStatus, Self.canonicalPresence(next) != nil else { return }
      let previous = presenceStatus
      presenceStatus = next
      let pending = presenceSaveTask
      presenceSaveTask = Task {
        await pending?.value
        await persistPresence(next: next, previous: previous)
      }
    }

    private func persistPresence(next: String, previous: String) async {
      do {
        try await EchoSettingsClient(baseURL: baseURL).updatePresence(
          next, accessToken: accessToken)
        originalPresenceStatus = next
        NotificationCenter.default.post(
          name: .echoSelfPresenceChosen, object: nil, userInfo: ["status": next])
      } catch {
        guard presenceStatus == next else { return }
        presenceStatus = originalPresenceStatus.isEmpty ? previous : originalPresenceStatus
        errorMessage = error.localizedDescription
      }
    }

    private func save() {
      isSaving = true
      Task {
        do {
          try await EchoSettingsClient(baseURL: baseURL).updateProfile(
            displayName: displayName, username: nil, bio: bio,
            customStatus: status != originalStatus ? status : nil,
            presenceStatus: nil,
            bannerImage: bannerData, avatarImage: avatarData,
            bannerRefractionEnabled: bannerRefractionEnabled,
            bannerBlurEnabled: bannerBlurEnabled,
            bannerBlackoutEnabled: bannerBlackoutEnabled,
            accessToken: accessToken)
          onClose()
        } catch { errorMessage = error.localizedDescription }
        isSaving = false
      }
    }

    private func discardChanges() {
      displayName = profile?.name ?? ""
      bio = profile?.bio ?? ""
      status = originalStatus
      bannerItem = nil
      avatarItem = nil
      bannerData = nil
      avatarData = nil
      errorMessage = nil
      bannerRefractionEnabled = committedRefractionEnabled
      bannerBlurEnabled = committedBlurEnabled
      bannerBlackoutEnabled = committedBlackoutEnabled
      publishBannerEffectsOptimistically()
    }

    private func applyLoadedPresence(_ raw: String?) {
      guard let canonical = Self.canonicalPresence(raw) else { return }
      guard presenceStatus == originalPresenceStatus else { return }
      presenceStatus = canonical
      originalPresenceStatus = canonical
    }

    private static func canonicalPresence(_ raw: String?) -> String? {
      switch raw?.trimmingCharacters(in: .whitespacesAndNewlines).lowercased() {
      case "online": "online"
      case "idle": "idle"
      case "dnd", "busy", "do_not_disturb": "do_not_disturb"
      default: nil
      }
    }
  }
#endif
