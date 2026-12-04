import EchoNetworking
import SwiftUI

struct EchoSettingDetailView: View {
  @Environment(\.dismiss) var dismiss
  @Environment(\.openURL) var openURL
  @Environment(\.colorScheme) private var colorScheme
  @Environment(EchoDisplayPreferences.self) private var displayPrefs
  let route: EchoSettingsRoute
  let icon: String
  let tint: Color
  let baseURL: URL
  let accessToken: String
  let onSignOut: () -> Void
  var chrome: EchoSettingDetailChrome = .stack
  var onClose: (() -> Void)? = nil
  @AppStorage(EchoDisplayPreferences.Keys.reduceMotion) private var reduceMotion = false
  @AppStorage(EchoDisplayPreferences.Keys.largerText) private var largerText = false
  @AppStorage("echo.settings.time24Hour") private var uses24HourTime = false
  @AppStorage(EchoDisplayPreferences.Keys.syncTheme) private var syncTheme = false
  @AppStorage(EchoDisplayPreferences.Keys.saturateAccents) private var saturateAccents = false
  @AppStorage(EchoDisplayPreferences.Keys.theme) private var theme = "amoled"
  @AppStorage(EchoDisplayPreferences.Keys.density) private var density = "comfortable"
  @AppStorage(EchoDisplayPreferences.Keys.fontScale) private var fontScale = 100.0
  @AppStorage(EchoDisplayPreferences.Keys.highContrast) private var highContrast = false
  @AppStorage(EchoDisplayPreferences.Keys.messageSpacing) private var showMessageSpacing = true
  @AppStorage(EchoDisplayPreferences.Keys.dyslexiaFont) private var dyslexiaFont = false
  @AppStorage(EchoDisplayPreferences.Keys.solidGlass) private var solidGlass = false
  @AppStorage(EchoServerRailPreferences.Keys.serversAlwaysOn) private var serversAlwaysOn = false
  @AppStorage(EchoServerRailPreferences.Keys.extendedServerList) private var extendedServerList =
    false
  @AppStorage(EchoAuthenticationModel.requireSessionUnlockKey) var requireSessionUnlock = false
  @AppStorage("echo.settings.voice.echoCancellation") private var echoCancellation = true
  @AppStorage("echo.settings.voice.noiseSuppression") private var noiseSuppression = true
  @AppStorage("echo.settings.voice.automaticGainControl") private var automaticGainControl = true
  @AppStorage("echo.settings.voice.inputSensitivity") private var inputSensitivity = 68.0
  @AppStorage("echo.settings.voice.outputVolume") private var outputVolume = 82.0
  @AppStorage("echo.settings.video.quality") private var videoQuality = "720p"
  @AppStorage("echo.settings.voice.inputDevice") private var inputDevice = "default"
  @AppStorage("echo.settings.voice.outputDevice") private var outputDevice = "default"
  @AppStorage("echo.settings.video.cameraDevice") private var cameraDevice = "default"
  @AppStorage("echo.settings.voice.processingMode") private var voiceProcessingMode = "browser"
  @AppStorage("echo.settings.voice.attenuateOthers") private var attenuateWhileOthersSpeak = true
  @AppStorage("echo.settings.voice.stereoInput") private var stereoInput = false
  @AppStorage(EchoAppLocale.storageKey) private var localeIdentifier = "en-US"
  @AppStorage("echo.settings.timezone") private var timezoneIdentifier = "system"
  // These controls intentionally remain device-local, matching the web client's
  // developer settings store. They never leave the device or alter account state.
  @AppStorage("echo.settings.advanced.developerMode") private var developerModeEnabled = false
  @AppStorage("echo.settings.advanced.bugHunter") private var bugHunterEnabled = false
  @AppStorage("echo.settings.advanced.diagnostics") private var diagnosticsEnabled = false
  @AppStorage(EchoExperimentalFeatures.storageKey) private var experimentalFeaturesEnabled = false
  @State var model: EchoSettingDetailModel
  @State var showDeleteConfirmation = false
  @State var showPasswordSheet = false
  @State var showTotpSheet = false
  @State var showEmailEditor = false
  @State var showUsernameEditor = false
  @State var showPhoneEditor = false
  @State var showPhoneCodeSheet = false
  @State var showDisableTotp = false
  @State var showPasskeyRegistration = false

  init(
    route: EchoSettingsRoute,
    icon: String,
    tint: Color,
    baseURL: URL,
    accessToken: String,
    onSignOut: @escaping () -> Void,
    chrome: EchoSettingDetailChrome = .stack,
    onClose: (() -> Void)? = nil,
    client: EchoSettingsClient? = nil
  ) {
    self.route = route
    self.icon = icon
    self.tint = tint
    self.baseURL = baseURL
    self.accessToken = accessToken
    self.onSignOut = onSignOut
    self.chrome = chrome
    self.onClose = onClose
    _model = State(
      initialValue: EchoSettingDetailModel(
        route: route,
        baseURL: baseURL,
        accessToken: accessToken,
        onSignOut: onSignOut,
        client: client
      ))
  }

  var title: String { route.title }

  private var groupLabel: String? {
    EchoSettingsCatalog.sections.first { section in
      section.rows.contains { $0.route == route }
    }?.title
  }

  private func dismissDetail() {
    if chrome == .desktop, let onClose {
      onClose()
    } else {
      dismiss()
    }
  }

  var body: some View {
    @Bindable var model = model
    let _ = displayPrefs.applyForcedColorScheme(systemScheme: colorScheme)
    return ScrollView(.vertical, showsIndicators: false) {
      LazyVStack(alignment: .leading, spacing: 14) {
        EchoSettingDetailHeader(
          title: title,
          description: model.detailDescription,
          icon: icon,
          tint: tint,
          chrome: chrome,
          groupLabel: groupLabel,
          onDismiss: dismissDetail
        )
        switch route {
        case .notifications:
          EchoDetailSection(title: EchoCopy.string("Message alerts")) {
            EchoSettingToggle(
              title: EchoCopy.string("Allow Echo notifications"),
              subtitle: model.systemNotificationSubtitle,
              icon: "bell.fill", tint: .orange, isOn: $model.notificationSettings.desktopAlerts
            )
            .onChange(of: model.notificationSettings.desktopAlerts) { _, isEnabled in
              if isEnabled { model.requestSystemNotificationPermission() }
            }
            EchoSettingToggle(
              title: EchoCopy.string("Unread badges"),
              subtitle: EchoCopy.string("Show unread counts on Echo"), icon: "app.badge",
              tint: .pink, isOn: $model.notificationSettings.unreadBadge)
            EchoSettingToggle(
              title: EchoCopy.string("Mention highlights"),
              subtitle: EchoCopy.string("Make mentions stand out in conversations"),
              icon: "at", tint: .purple, isOn: $model.notificationSettings.mentionHighlights)
            EchoSettingAction(
              title: EchoCopy.format(
                "Manage %@ notification permissions", model.notificationPlatformName),
              subtitle: EchoCopy.string("Open System Settings for Echo alerts"),
              icon: "gearshape.fill",
              tint: .orange
            ) {
              EchoPushRegistration.shared.openSystemNotificationSettings()
            }
            EchoSettingAction(
              title: EchoCopy.string("Send a test notification"),
              subtitle: EchoCopy.string("Deliver a real local alert in one second"),
              icon: "paperplane.fill", tint: .blue
            ) {
              model.sendTestNotification()
            }
            Label(
              EchoCopy.string("Echo follows your system notification permissions."),
              systemImage: "info.circle"
            )
            .font(.footnote).foregroundStyle(.secondary)
          }
          EchoRingtoneSettingsSection()
        case .sounds:
          EchoSoundsMasterControls(
            soundEffectsEnabled: $model.notificationSettings.soundEffects,
            masterVolume: $model.notificationSettings.soundEffectsMasterVolume)
          ForEach(EchoSoundGroup.allCases) { group in
            EchoDetailSection(title: group.title) {
              VStack(alignment: .leading, spacing: 0) {
                ForEach(
                  Array(EchoSoundOption.allCases.filter { $0.group == group }.enumerated()),
                  id: \.element.id
                ) { index, sound in
                  if index > 0 {
                    Rectangle()
                      .fill(EchoTheme.Color.ink(0.08))
                      .frame(height: 1)
                  }
                  EchoSoundWidget(
                    sound: sound,
                    isEnabled: model.soundBinding(sound.id),
                    volume: model.soundVolumeBinding(sound.id),
                    masterVolume: model.notificationSettings.soundEffectsMasterVolume,
                    soundEffectsEnabled: model.notificationSettings.soundEffects)
                }
              }
              .opacity(model.notificationSettings.soundEffects ? 1 : 0.45)
              .allowsHitTesting(model.notificationSettings.soundEffects)
            }
          }
        case .style:
          EchoDetailSection(title: EchoCopy.string("Appearance")) {
            VStack(alignment: .leading, spacing: 10) {
              Text(EchoCopy.string("Theme"))
                .font(.system(size: 15, weight: .semibold, design: .rounded))
              Text(EchoCopy.string("Choose how Echo looks"))
                .font(.system(size: 12, design: .rounded))
                .foregroundStyle(.secondary)
              EchoThemePicker(theme: $theme, syncTheme: $syncTheme)
            }
            .onChange(of: theme) { _, next in
              // Picking a concrete swatch turns off OS sync (web behavior).
              // Migrate legacy "system" id if still present in storage.
              if next == "system" {
                syncTheme = true
                theme = "amoled"
              } else if syncTheme {
                syncTheme = false
              }
            }
            EchoSettingChoice(
              title: EchoCopy.string("Density"),
              subtitle: EchoCopy.string("Control spacing across the app"),
              icon: "rectangle.compress.vertical",
              tint: .cyan, value: $density,
              options: [
                ("compact", "Compact"), ("comfortable", "Comfortable"), ("spacious", "Spacious"),
              ])
            EchoSettingToggle(
              title: EchoCopy.string("Sync with system appearance"),
              subtitle: EchoCopy.string("Follow system Light and Dark Mode"),
              icon: "circle.lefthalf.filled", tint: .indigo, isOn: $syncTheme
            )
            .onChange(of: syncTheme) { _, enabled in
              // Keep Amoled/Sunny swatch while syncing — OS only swaps light↔dark
              // (web resolveEffective*Variant). Migrate legacy "system" storage.
              if enabled, theme == "system" {
                theme = "amoled"
              }
            }
            EchoSettingToggle(
              title: EchoCopy.string("Saturate accent colors"),
              subtitle: EchoCopy.string("Make Echo colors more vivid"),
              icon: "paintpalette.fill", tint: .purple, isOn: $saturateAccents)
            EchoCopy.text(
              "Dark, Light, Amoled, and Sunny adapt Echo’s surfaces; density and accents apply across the app."
            )
            .font(.footnote).foregroundStyle(.secondary)
          }
          #if os(macOS)
            EchoDetailSection(title: EchoCopy.string("Server rail")) {
              EchoSettingToggle(
                title: EchoCopy.string("Keep servers on the rail"),
                subtitle: EchoCopy.string(
                  "Show guild icons even when Chat or Explore is selected"),
                icon: "rectangle.stack.fill", tint: .indigo, isOn: $serversAlwaysOn
              )
              .onChange(of: serversAlwaysOn) { _, next in
                EchoServerRailPreferences.shared.serversAlwaysOn = next
              }
              EchoSettingToggle(
                title: EchoCopy.string("Extended server list"),
                subtitle: EchoCopy.string(
                  "Show up to 10 communities on the rail instead of 5"),
                icon: "rectangle.grid.1x2", tint: .cyan, isOn: $extendedServerList
              )
              .onChange(of: extendedServerList) { _, next in
                EchoServerRailPreferences.shared.extendedServerList = next
              }
              EchoCopy.text(
                "By default the rail shows up to five communities while you’re in Servers. Overflow lives under Other servers."
              )
              .font(.footnote).foregroundStyle(.secondary)
            }
          #endif
        case .accessibility:
          EchoDetailSection(title: EchoCopy.string("Readability")) {
            EchoSettingSlider(
              title: EchoCopy.string("Text scale"), icon: "textformat.size", tint: .cyan,
              value: $fontScale,
              range: 85...130, valueScale: 1.0)
            EchoSettingToggle(
              title: EchoCopy.string("Larger text"),
              subtitle: EchoCopy.string("Increase text size throughout Echo"),
              icon: "textformat.size.larger", tint: .green, isOn: $largerText)
            EchoSettingToggle(
              title: EchoCopy.string("High contrast"),
              subtitle: EchoCopy.string("Increase separation between surfaces and text"),
              icon: "circle.lefthalf.filled.inverse", tint: .orange, isOn: $highContrast)
            EchoSettingToggle(
              title: EchoCopy.string("Message spacing"),
              subtitle: EchoCopy.string("Give conversations more breathing room"),
              icon: "arrow.up.and.down.text.horizontal", tint: .blue, isOn: $showMessageSpacing)
            EchoSettingToggle(
              title: EchoCopy.string("Dyslexia-friendly font"),
              subtitle: EchoCopy.string("Use a more readable typeface"),
              icon: "textformat.abc", tint: .purple, isOn: $dyslexiaFont)
            EchoSettingToggle(
              title: EchoCopy.string("Solid glass surfaces"),
              subtitle: EchoCopy.string("Reduce translucency for clearer panels"),
              icon: "square.fill", tint: .cyan, isOn: $solidGlass)
            EchoSettingToggle(
              title: EchoCopy.string("Reduce motion"),
              subtitle: EchoCopy.string("Use gentler transitions across Echo"),
              icon: "figure.walk.motion", tint: .green, isOn: $reduceMotion)
            EchoCopy.text(
              "Text scale, contrast, spacing, and motion apply live. Reduce motion also follows the system setting."
            )
            .font(.footnote).foregroundStyle(.secondary)
          }
        case .timeLanguage:
          EchoDetailSection(title: EchoCopy.string("Time format")) {
            EchoSettingToggle(
              title: EchoCopy.string("24-hour time"),
              subtitle: EchoCopy.string("Use a 24-hour clock throughout Echo"),
              icon: "clock.fill", tint: .mint, isOn: $uses24HourTime)
            EchoSettingChoice(
              title: EchoCopy.string("Language"),
              subtitle: EchoCopy.string("Choose Echo’s display language"),
              icon: "character.book.closed.fill",
              tint: .blue, value: $localeIdentifier,
              options: EchoLocaleOptions.languages
            )
            .onChange(of: localeIdentifier) { _, value in
              guard !model.isLoadingTimeLanguage else { return }
              model.updateLocaleAndTimeZone(
                locale: value, timeZone: timezoneIdentifier == "system" ? nil : timezoneIdentifier)
            }
            EchoSettingChoice(
              title: EchoCopy.string("Time zone"),
              subtitle: EchoCopy.string("Choose how timestamps are localized"), icon: "globe",
              tint: .orange, value: $timezoneIdentifier,
              options: EchoLocaleOptions.timeZones
            )
            .onChange(of: timezoneIdentifier) { _, value in
              guard !model.isLoadingTimeLanguage else { return }
              model.updateLocaleAndTimeZone(
                locale: localeIdentifier, timeZone: value == "system" ? nil : value)
            }
          }
        case .voiceVideo:
          EchoDetailSection(title: EchoCopy.string("Voice processing")) {
            EchoSettingChoice(
              title: EchoCopy.string("Input device"),
              subtitle: EchoCopy.string("Choose the microphone Echo uses"), icon: "mic.fill",
              tint: .blue, value: $inputDevice,
              options: EchoAVDeviceCatalog.options(.audioInput, selected: inputDevice))
            EchoSettingChoice(
              title: EchoCopy.string("Output device"),
              subtitle: EchoCopy.string("Choose where Echo plays audio"),
              icon: "speaker.wave.2.fill",
              tint: .purple, value: $outputDevice,
              options: EchoAVDeviceCatalog.options(.audioOutput, selected: outputDevice))
            EchoSettingToggle(
              title: EchoCopy.string("Echo cancellation"),
              subtitle: EchoCopy.string("Reduce feedback while you speak"),
              icon: "waveform.path.ecg", tint: .green, isOn: $echoCancellation)
            EchoSettingToggle(
              title: EchoCopy.string("Noise suppression"),
              subtitle: EchoCopy.string("Keep background noise out of calls"),
              icon: "waveform.badge.magnifyingglass", tint: .orange, isOn: $noiseSuppression)
            EchoSettingToggle(
              title: EchoCopy.string("Automatic gain control"),
              subtitle: EchoCopy.string("Keep your voice at a steady level"),
              icon: "dial.medium.fill", tint: .cyan, isOn: $automaticGainControl)
            EchoSettingSlider(
              title: EchoCopy.string("Input sensitivity"), icon: "mic", tint: .blue,
              value: $inputSensitivity,
              range: 0...100)
            EchoSettingSlider(
              title: EchoCopy.string("Output volume"), icon: "speaker.wave.2", tint: .purple,
              value: $outputVolume,
              range: 0...100)
            EchoMicTestSection(outputVolume: outputVolume)
          }
          EchoDetailSection(title: EchoCopy.string("Camera")) {
            EchoSettingChoice(
              title: EchoCopy.string("Camera"),
              subtitle: EchoCopy.string("Choose the camera Echo uses"), icon: "camera.fill",
              tint: .red, value: $cameraDevice,
              options: EchoAVDeviceCatalog.options(.camera, selected: cameraDevice))
            EchoSettingChoice(
              title: EchoCopy.string("Video quality"),
              subtitle: EchoCopy.string("Balance clarity and bandwidth"),
              icon: "rectangle.inset.filled.and.person.filled",
              tint: .pink, value: $videoQuality,
              options: [
                ("720p", "720p (HD)"), ("480p", "480p (SD)"), ("360p", "360p"),
                ("180p", "180p"),
              ])
          }
          EchoDetailSection(title: EchoCopy.string("Processing")) {
            EchoSettingChoice(
              title: EchoCopy.string("Voice processing"),
              subtitle: EchoCopy.string("Krisp-class, standard, or minimal native capture"),
              icon: "waveform",
              tint: .mint, value: $voiceProcessingMode,
              options: [
                ("krisp", EchoCopy.string("Enhanced")),
                ("browser", EchoCopy.string("Standard")),
                ("native", EchoCopy.string("Minimal")),
              ])
            EchoSettingToggle(
              title: EchoCopy.string("Attenuate while others speak"),
              subtitle: EchoCopy.string("Lower your output when someone else is talking"),
              icon: "speaker.slash.fill", tint: .indigo, isOn: $attenuateWhileOthersSpeak)
            EchoSettingToggle(
              title: EchoCopy.string("Stereo input"),
              subtitle: EchoCopy.string("Keep left/right from a stereo microphone"),
              icon: "headphones", tint: .teal, isOn: $stereoInput)
          }
        case .friends:
          EchoDetailSection(title: EchoCopy.string("Privacy")) {
            EchoSettingToggle(
              title: EchoCopy.string("Allow friend requests"),
              subtitle: EchoCopy.string("Let people send you friend requests"),
              icon: "person.badge.plus", tint: .blue, isOn: $model.accountState.friendsAllowed
            )
            .onChange(of: model.accountState.friendsAllowed) { _, value in
              guard !model.isLoadingAccountPreferences else { return }
              model.updateAccount(["allowFriendRequests": value])
            }
            EchoSettingToggle(
              title: EchoCopy.string("Allow message requests"),
              subtitle: EchoCopy.string("Receive messages from new contacts"),
              icon: "bubble.left.and.bubble.right.fill", tint: .indigo,
              isOn: $model.accountState.messagesAllowed
            )
            .onChange(of: model.accountState.messagesAllowed) { _, value in
              guard !model.isLoadingAccountPreferences else { return }
              model.updateAccount(["allowMessageRequests": value])
            }
            EchoSettingToggle(
              title: EchoCopy.string("Show last online"),
              subtitle: EchoCopy.string("Let friends see when you were last active"),
              icon: "clock.fill", tint: .mint, isOn: $model.accountState.showLastOnline
            )
            .onChange(of: model.accountState.showLastOnline) { _, value in
              guard !model.isLoadingAccountPreferences else { return }
              model.updateAccount(["showLastOnline": value])
            }
            EchoSettingMetric(
              title: EchoCopy.string("Friends"), value: model.friendCount, icon: "person.2.fill",
              tint: .blue)
            EchoSettingMetric(
              title: EchoCopy.string("Incoming requests"), value: model.incomingRequestCount,
              icon: "tray.and.arrow.down.fill",
              tint: .purple)
          }
        case .account:
          accountSections(model: model)
        case .dataPrivacy:
          EchoDetailSection(title: EchoCopy.string("Data Rights")) {
            Button {
              model.exportAccountData()
            } label: {
              HStack(alignment: .top, spacing: 12) {
                VStack(alignment: .leading, spacing: 4) {
                  EchoCopy.text("Download all my data")
                    .font(.system(size: 15, weight: .semibold, design: .rounded))
                    .foregroundStyle(EchoTheme.Color.fg)
                  EchoCopy.text(
                    "Exports your account, sessions, friends, blocks, and DM metadata as JSON."
                  )
                  .font(.system(size: 12, design: .rounded))
                  .foregroundStyle(EchoTheme.Color.ink(0.48))
                  .multilineTextAlignment(.leading)
                }
                Spacer(minLength: 8)
                Text(
                  model.isExportingData
                    ? EchoCopy.string("Preparing…") : EchoCopy.string("Export")
                )
                .font(.system(size: 12, weight: .semibold, design: .rounded))
                .foregroundStyle(
                  EchoTheme.Color.ink(model.isExportingData ? 0.42 : 0.72)
                )
              }
              .padding(.vertical, 4)
              .contentShape(Rectangle())
            }
            .buttonStyle(.plain)
            .disabled(model.isExportingData)
            .accessibilityHint(EchoCopy.string("Prepares a JSON export of your Echo account data"))

            EchoCopy.text("Friend and DM request preferences are under Friends.")
              .font(.system(size: 12, design: .rounded))
              .foregroundStyle(EchoTheme.Color.ink(0.42))
              .padding(.top, 4)
          }
        case .advanced:
          EchoDetailSection(title: EchoCopy.string("Developer")) {
            EchoSettingToggle(
              title: EchoCopy.string("Developer Mode"),
              subtitle: EchoCopy.string("Show internal Echo IDs on this device only"),
              icon: "hammer.fill", tint: .purple, isOn: $developerModeEnabled)
            EchoSettingToggle(
              title: EchoCopy.string("Bug Hunter"),
              subtitle: EchoCopy.string("Record technical activity for troubleshooting"),
              icon: "ladybug.fill", tint: .orange, isOn: $bugHunterEnabled)
            EchoSettingToggle(
              title: EchoCopy.string("Verbose diagnostics"),
              subtitle: EchoCopy.string("Capture extra information for troubleshooting"),
              icon: "stethoscope", tint: .gray, isOn: $diagnosticsEnabled)
            EchoSettingToggle(
              title: EchoCopy.string("Experimental features"),
              subtitle: EchoCopy.string(
                "Show unfinished surfaces like Tickets and Self-assignable Roles"),
              icon: "flask.fill", tint: .teal, isOn: $experimentalFeaturesEnabled)
          }
        case .discord, .google, .youtube:
          externalLinkSection(model: model)
        case .echoPlus, .subscriptions:
          EchoMembershipSettingsView(accessToken: accessToken, baseURL: baseURL)
        case .termsPolicies:
          EchoLegalSettingsView()
        case .formattingGuide:
          EchoFormattingGuideView()
        case .reportAbuse:
          EchoReportAbuseView(accessToken: accessToken, baseURL: baseURL)
        case .keybinds, .encryptionDevices:
          utilitySection
        }
      }
      .padding(.horizontal, chrome == .desktop ? 48 : 16)
      // Keep content clear of the navigation bar while letting the system own
      // the safe area and title placement.
      .padding(.bottom, 28)
      .padding(.top, chrome == .desktop ? 22 : 0)
      .frame(maxWidth: chrome == .desktop ? 720 : .infinity, alignment: .leading)
      .frame(maxWidth: .infinity, alignment: .top)
    }
    .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .top)
    .safeAreaPadding(.top, chrome == .desktop ? 0 : 34)
    .navigationTitle(EchoCopy.string(""))
    .navigationBarBackButtonHidden(true)
    #if os(iOS)
      .navigationBarTitleDisplayMode(.inline)
      .toolbar(.hidden, for: .navigationBar)
      .echoSettingsSwipeBack()
    #endif
    .background {
      if chrome == .desktop {
        EchoTheme.Color.canvas.ignoresSafeArea()
      } else {
        EchoSettingsBackdrop().ignoresSafeArea()
      }
    }
    .environment(\.echoDesktopSettings, chrome == .desktop)
    .task {
      await model.loadRemoteState(
        syncLocale: { localeIdentifier = $0 },
        syncTimeZone: { timezoneIdentifier = $0 }
      )
    }
    .echoRetryOnNetworkRecovery(enabled: model.errorIsConnectivity) {
      model.retryPresentedFailure()
    }
    .onChange(of: model.notificationSettings) { _, _ in
      guard route == .notifications || route == .sounds else { return }
      model.saveNotifications()
    }
    .onDisappear {
      // The pending save retains its captured account credential until completion.
    }
    .sheet(isPresented: $showDeleteConfirmation) {
      EchoDeleteAccountSheet(password: $model.deletePassword, totpCode: $model.deleteTotpCode) {
        model.deleteAccount()
        showDeleteConfirmation = false
      }
    }
    .fileExporter(
      isPresented: $model.showExportExporter,
      document: model.exportDocument,
      contentType: .json,
      defaultFilename: model.exportFilename
    ) { result in
      model.exportDocument = nil
      if case .failure(let error) = result {
        model.presentFailure(error)
      }
    }
    .sheet(
      isPresented: Binding(
        get: { model.errorMessage != nil },
        set: {
          if !$0 { model.clearPresentedError() }
        })
    ) {
      EchoSettingsErrorSheet(
        message: model.errorMessage ?? "",
        onRetry: model.retryPresentedFailure,
        onDismiss: { model.clearPresentedError() }
      )
    }
    .sheet(isPresented: $showPasswordSheet) {
      EchoPasswordChangeSheet(
        baseURL: baseURL, accessToken: accessToken, onPasswordChanged: onSignOut)
    }
    .sheet(isPresented: $showTotpSheet) {
      EchoTotpSetupSheet(baseURL: baseURL, accessToken: accessToken)
    }
    .sheet(isPresented: $showEmailEditor) {
      EchoAccountFieldSheet(
        title: EchoCopy.string("Email address"), prompt: EchoCopy.string("you@example.com"),
        value: $model.accountState.email,
        keyboard: .emailAddress
      ) { model.saveIdentity() }
    }
    .sheet(isPresented: $showUsernameEditor) {
      EchoAccountFieldSheet(
        title: EchoCopy.string("Username"), prompt: EchoCopy.string("username"),
        value: $model.accountState.username,
        keyboard: .username
      ) { model.saveUsername() }
    }
    .sheet(isPresented: $showPhoneEditor) {
      EchoAccountFieldSheet(
        title: EchoCopy.string("Phone number"), prompt: EchoCopy.string("+1 555 123 4567"),
        value: $model.accountState.phone,
        keyboard: .phonePad
      ) { model.saveIdentity() }
    }
    .sheet(isPresented: $showPhoneCodeSheet) {
      EchoAccountFieldSheet(
        title: EchoCopy.string("Verification code"), prompt: EchoCopy.string("000000"),
        value: $model.phoneVerificationCode,
        keyboard: .numberPad
      ) { model.verifyPhone() }
    }
    .sheet(isPresented: $showPasskeyRegistration) {
      EchoPasskeyRegistrationSheet(baseURL: baseURL, accessToken: accessToken) {
        Task { await model.reloadPasskeys() }
      }
    }
    .sheet(
      isPresented: Binding(
        get: { model.passkeyToRename != nil },
        set: { if !$0 { model.passkeyToRename = nil } })
    ) {
      EchoPasskeyRenameSheet(label: $model.passkeyRenameLabel) {
        model.renamePasskey()
        model.passkeyToRename = nil
      }
    }
    .sheet(isPresented: $showDisableTotp) {
      EchoDisableTotpSheet(
        password: $model.totpPassword, code: $model.totpCode,
        recoveryCode: $model.totpRecoveryCode
      ) {
        model.disableTotp()
        showDisableTotp = false
      }
    }
  }
}
