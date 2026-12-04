import EchoDomain
import SwiftUI

#if canImport(AppKit)
  import AppKit
#elseif canImport(UIKit)
  import UIKit
#endif

/// Web `ServerSettingsRolesSection` — create / edit / delete / permission matrix.
struct EchoServerSettingsRolesEditor: View {
  let server: EchoServerSummary
  let model: EchoServersModel
  var baseURL = URL(string: "https://echo.invalid")!
  var accessToken: String? = nil
  @Binding var localError: String?
  /// Closes Server Settings after starting a live role preview (web `previewSelectedRole`).
  var onCloseSettings: (() -> Void)? = nil

  @Environment(\.colorScheme) private var colorScheme
  @Environment(EchoShellChrome.self) private var shellChrome
  @State private var selectedRoleID: String?
  @State private var draftName = ""
  @State private var draftColor = "#94a3b8"
  @State private var draftHoist = false
  @State private var draftIcon = EchoRoleIconPatch.clear
  @State private var enabledPermissions: Set<EchoServerSettingsPermission> = []
  @State private var showingDelete = false
  @State private var creating = false

  private static let colorPresets: [String] = [
    "", "#ED4245", "#FAA61A", "#3BA55D", "#00A8FC", "#5865F2", "#8EA1E1", "#EB459E",
    "#9B59B6", "#A45E3A", "#E67E22", "#2ECC71",
  ]

  private var preferLight: Bool { colorScheme == .light }
  private var roles: [EchoServerRole] {
    model.roles(for: server.id)
      .filter { !$0.isEveryone }
      .sorted {
        if $0.position != $1.position { return $0.position > $1.position }
        return $0.name.localizedCaseInsensitiveCompare($1.name) == .orderedAscending
      }
  }

  private var selected: EchoServerRole? {
    guard let selectedRoleID else { return roles.first }
    return roles.first { $0.id == selectedRoleID } ?? roles.first
  }

  private var draftAccent: Color {
    Color(hex: draftColor) ?? EchoTheme.Color.ink(0.35)
  }

  var body: some View {
    HStack(alignment: .top, spacing: 14) {
      roleList
        .frame(width: 236)
        .frame(maxHeight: .infinity, alignment: .top)

      VStack(spacing: 0) {
        if let selected {
          ScrollView(showsIndicators: false) {
            roleEditor(selected)
              .padding(.bottom, 12)
          }
          roleFooter(selected)
        } else {
          Text(EchoCopy.string("No roles yet. Create one to get started."))
            .font(.system(size: 13))
            .foregroundStyle(EchoTheme.Color.ink(0.5))
            .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
            .padding(.top, 8)
        }
      }
      .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .top)
    }
    .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .top)
    .safeAreaInset(edge: .bottom, spacing: 12) {
      EchoRolePermissionPreview(server: server, model: model, initialRoleID: selected?.id)
        .padding(.top, 4)
    }
    .onAppear { syncSelection(prefer: selectedRoleID) }
    .onChange(of: model.roleEpoch) { _, _ in syncSelection(prefer: selectedRoleID) }
    .alert(EchoCopy.string("Delete role?"), isPresented: $showingDelete) {
      Button(EchoCopy.string("Delete"), role: .destructive) {
        guard let id = selected?.id else { return }
        Task {
          if await model.deleteRole(server, roleID: id) {
            selectedRoleID = nil
            syncSelection(prefer: nil)
          } else {
            localError = model.actionErrorMessage
          }
        }
      }
      Button(EchoCopy.string("Cancel"), role: .cancel) {}
    } message: {
      Text(
        EchoCopy.format(
          "Delete %@? Members keep other roles.", selected?.name ?? EchoCopy.string("role")))
    }
  }

  private var roleList: some View {
    VStack(alignment: .leading, spacing: 10) {
      HStack(spacing: 8) {
        Text(EchoCopy.string("Roles"))
          .font(.system(size: 11, weight: .bold, design: .rounded))
          .tracking(1.2)
          .textCase(.uppercase)
          .foregroundStyle(EchoTheme.Color.ink(0.48))
        Spacer(minLength: 0)
        Button {
          Task { await createRole() }
        } label: {
          Image(systemName: "plus")
            .font(.system(size: 12, weight: .bold))
            .foregroundStyle(EchoTheme.Color.fg)
            .frame(width: 28, height: 28)
            .background(
              EchoTheme.Color.ink(0.08),
              in: RoundedRectangle(cornerRadius: 8, style: .continuous)
            )
        }
        .buttonStyle(.plain)
        .disabled(creating)
        .accessibilityLabel(EchoCopy.string("Create role"))
      }

      ScrollView(showsIndicators: false) {
        LazyVStack(spacing: 4) {
          ForEach(roles) { role in
            roleRow(role)
          }
        }
      }
    }
    .padding(12)
    .background(
      EchoTheme.Color.ink(0.03),
      in: RoundedRectangle(cornerRadius: 16, style: .continuous)
    )
    .overlay {
      RoundedRectangle(cornerRadius: 16, style: .continuous)
        .strokeBorder(EchoTheme.Color.ink(0.06), lineWidth: 1)
    }
  }

  private func roleRow(_ role: EchoServerRole) -> some View {
    let isSelected = role.id == (selectedRoleID ?? selected?.id)
    let accent = Color(hex: role.displayColor(preferLight: preferLight)) ?? EchoTheme.Color.ink(0.35)
    return Button {
      selectedRoleID = role.id
      loadDraft(from: role)
    } label: {
      HStack(spacing: 10) {
        Capsule(style: .continuous)
          .fill(accent)
          .frame(width: 3, height: 28)
          .opacity(isSelected ? 1 : 0.55)
        EchoRoleIconMark(
          role: role, preferLight: preferLight, size: 12, baseURL: baseURL,
          accessToken: accessToken)
        Text(role.name)
          .font(.system(size: 13, weight: isSelected ? .semibold : .medium))
          .foregroundStyle(accent)
          .lineLimit(1)
        Spacer(minLength: 0)
      }
      .padding(.leading, 6)
      .padding(.trailing, 10)
      .padding(.vertical, 8)
      .background(
        isSelected
          ? accent.opacity(0.14) : EchoTheme.Color.ink(0.025),
        in: RoundedRectangle(cornerRadius: 10, style: .continuous)
      )
      .overlay {
        RoundedRectangle(cornerRadius: 10, style: .continuous)
          .strokeBorder(isSelected ? accent.opacity(0.35) : Color.clear, lineWidth: 1)
      }
      .contentShape(Rectangle())
    }
    .buttonStyle(.plain)
  }

  private func roleEditor(_ role: EchoServerRole) -> some View {
    VStack(alignment: .leading, spacing: 18) {
      HStack(alignment: .center, spacing: 12) {
        EchoRoleIconMark(
          role: role, preferLight: preferLight, size: 22, baseURL: baseURL,
          accessToken: accessToken)
        VStack(alignment: .leading, spacing: 2) {
          Text(draftName.isEmpty ? role.name : draftName)
            .font(.system(size: 18, weight: .bold, design: .rounded))
            .foregroundStyle(draftAccent)
            .lineLimit(1)
          Text(EchoCopy.string("Edit display, color, and permissions"))
            .font(.system(size: 12))
            .foregroundStyle(EchoTheme.Color.ink(0.45))
        }
        Spacer(minLength: 0)
      }

      EchoDesktopLabeledField(title: EchoCopy.string("Name")) {
        TextField(EchoCopy.string("Role name"), text: $draftName)
          .font(.system(size: 14, weight: .medium, design: .rounded))
      }

      colorSection

      EchoRoleIconPicker(
        server: server, model: model, baseURL: baseURL, accessToken: accessToken,
        icon: draftIcon,
        accent: draftAccent
      ) { patch, persistNow in
        draftIcon = patch
        if persistNow { Task { await persistIcon(role) } }
      }

      Toggle(isOn: $draftHoist) {
        VStack(alignment: .leading, spacing: 2) {
          Text(EchoCopy.string("Display role members separately"))
            .font(.system(size: 13, weight: .semibold))
            .foregroundStyle(EchoTheme.Color.fg)
          Text(EchoCopy.string("Hoist this role in the member list."))
            .font(.system(size: 12))
            .foregroundStyle(EchoTheme.Color.ink(0.48))
        }
      }
      .toggleStyle(.switch)
      .padding(12)
      .background(
        EchoTheme.Color.ink(0.035),
        in: RoundedRectangle(cornerRadius: 12, style: .continuous)
      )

      Text(EchoCopy.string("Permissions"))
        .font(.system(size: 11, weight: .bold, design: .rounded))
        .tracking(1.2)
        .textCase(.uppercase)
        .foregroundStyle(EchoTheme.Color.ink(0.45))

      ForEach(EchoServerSettingsPermission.grouped, id: \.group) { group in
        VStack(alignment: .leading, spacing: 8) {
          Text(group.group.uppercased())
            .font(.system(size: 11, weight: .bold))
            .tracking(1.4)
            .foregroundStyle(EchoTheme.Color.ink(0.42))
          ForEach(group.items) { permission in
            Toggle(isOn: binding(for: permission)) {
              Text(permission.label)
                .font(.system(size: 13, weight: .medium))
                .foregroundStyle(EchoTheme.Color.fg)
            }
            .toggleStyle(.switch)
            .controlSize(.small)
          }
        }
        .padding(14)
        .background(
          EchoTheme.Color.ink(0.035),
          in: RoundedRectangle(cornerRadius: 14, style: .continuous)
        )
        .overlay {
          RoundedRectangle(cornerRadius: 14, style: .continuous)
            .strokeBorder(EchoTheme.Color.ink(0.05), lineWidth: 1)
        }
      }
    }
    .padding(16)
    .background(
      EchoTheme.Color.ink(0.025),
      in: RoundedRectangle(cornerRadius: 16, style: .continuous)
    )
    .overlay {
      RoundedRectangle(cornerRadius: 16, style: .continuous)
        .strokeBorder(EchoTheme.Color.ink(0.06), lineWidth: 1)
    }
  }

  private var colorSection: some View {
    VStack(alignment: .leading, spacing: 10) {
      Text(EchoCopy.string("Color"))
        .font(.system(size: 11, weight: .bold, design: .rounded))
        .tracking(1.2)
        .textCase(.uppercase)
        .foregroundStyle(EchoTheme.Color.ink(0.45))

      LazyVGrid(
        columns: Array(repeating: GridItem(.flexible(), spacing: 8), count: 6),
        spacing: 8
      ) {
        ForEach(Self.colorPresets, id: \.self) { preset in
          let selected = normalized(draftColor) == normalized(preset)
          Button {
            draftColor = preset.isEmpty ? "#94a3b8" : preset
          } label: {
            ZStack {
              Circle()
                .fill(preset.isEmpty ? EchoTheme.Color.ink(0.12) : (Color(hex: preset) ?? .gray))
              if preset.isEmpty {
                Image(systemName: "circle.slash")
                  .font(.system(size: 11, weight: .bold))
                  .foregroundStyle(EchoTheme.Color.ink(0.55))
              }
            }
            .frame(width: 28, height: 28)
            .overlay {
              Circle().strokeBorder(
                selected ? EchoTheme.Color.fg : Color.white.opacity(0.18), lineWidth: selected ? 2 : 1)
            }
          }
          .buttonStyle(.plain)
          .accessibilityLabel(preset.isEmpty ? EchoCopy.string("Colorless") : preset)
        }
      }

      HStack(spacing: 10) {
        ColorPicker(
          "",
          selection: Binding(
            get: { draftAccent },
            set: { draftColor = $0.echoHexString }
          ),
          supportsOpacity: false
        )
        .labelsHidden()
        .frame(width: 36, height: 28)

        TextField(EchoCopy.string("#94a3b8"), text: $draftColor)
          .font(.system(size: 13, weight: .medium, design: .monospaced))
          .textFieldStyle(.plain)
          .padding(.horizontal, 10)
          .padding(.vertical, 8)
          .background(
            EchoTheme.Color.ink(0.06),
            in: RoundedRectangle(cornerRadius: 8, style: .continuous)
          )
          #if os(iOS)
            .textInputAutocapitalization(.never)
          #endif
      }
    }
  }

  private func roleFooter(_ role: EchoServerRole) -> some View {
    HStack(spacing: 10) {
      Button(EchoCopy.string("Delete role"), role: .destructive) {
        showingDelete = true
      }
      .buttonStyle(.plain)
      .foregroundStyle(EchoTheme.Color.mentionPing)
      .font(.system(size: 13, weight: .semibold))
      Spacer(minLength: 0)
      EchoDesktopGhostButton(title: EchoCopy.string("Preview as role")) {
        startLivePreview(role)
      }
      EchoDesktopPrimaryButton(title: EchoCopy.string("Save Changes")) {
        Task { await save(role) }
      }
    }
    .padding(.top, 10)
  }

  private func startLivePreview(_ role: EchoServerRole) {
    let name = draftName.trimmingCharacters(in: .whitespacesAndNewlines)
    let color = draftColor.trimmingCharacters(in: .whitespacesAndNewlines)
    shellChrome.startRolePreview(
      EchoRolePreviewState(
        serverID: server.id,
        roleID: role.id,
        roleName: name.isEmpty ? role.name : name,
        roleColor: color.isEmpty ? role.color : (color.hasPrefix("#") ? color : "#\(color)"),
        uiPermissions: EchoRolePreviewPermissions.uiPermissions(
          enabled: enabledPermissions, storedEcho: role.permissions)))
    onCloseSettings?()
  }

  private func binding(for permission: EchoServerSettingsPermission) -> Binding<Bool> {
    Binding(
      get: { enabledPermissions.contains(permission) },
      set: { on in
        if on {
          enabledPermissions.insert(permission)
        } else {
          enabledPermissions.remove(permission)
        }
      }
    )
  }

  private func syncSelection(prefer: String?) {
    let next = prefer.flatMap { id in roles.first { $0.id == id } } ?? roles.first
    selectedRoleID = next?.id
    if let next { loadDraft(from: next) }
  }

  private func loadDraft(from role: EchoServerRole) {
    draftName = role.name
    draftColor = role.color
    draftHoist = role.hoist
    draftIcon = Self.icon(of: role)
    let stored = Set(role.permissions)
    enabledPermissions = Set(
      EchoServerSettingsPermission.allCases.filter {
        EchoServerSettingsPermission.isEnabled($0, in: stored)
      }
    )
  }

  private func createRole() async {
    creating = true
    defer { creating = false }
    localError = nil
    if let id = await model.createRole(server, name: EchoCopy.string("new role")) {
      selectedRoleID = id
      syncSelection(prefer: id)
    } else {
      localError = model.actionErrorMessage
    }
  }

  private func save(_ role: EchoServerRole) async {
    localError = nil
    let trimmed = draftName.trimmingCharacters(in: .whitespacesAndNewlines)
    guard !trimmed.isEmpty else {
      localError = EchoCopy.string("Enter a role name.")
      return
    }
    var color = draftColor.trimmingCharacters(in: .whitespacesAndNewlines)
    if !color.isEmpty, !color.hasPrefix("#") { color = "#\(color)" }
    let permissions = EchoServerSettingsPermission.merge(
      uiEnabled: enabledPermissions, preserving: role.permissions)
    if await model.updateRole(
      server,
      roleID: role.id,
      name: trimmed,
      color: color,
      permissions: permissions,
      hoist: draftHoist,
      roleIcon: draftIcon == Self.icon(of: role) ? nil : draftIcon
    ) {
      selectedRoleID = role.id
      syncSelection(prefer: role.id)
    } else {
      localError = model.actionErrorMessage
    }
  }

  private static func icon(of role: EchoServerRole) -> EchoRoleIconPatch {
    EchoRoleIconPatch(url: role.roleIconURL, emojiID: role.roleIconEmojiID)
  }

  private func persistIcon(_ role: EchoServerRole) async {
    localError = nil
    if await model.updateRole(server, roleID: role.id, roleIcon: draftIcon) {
      syncSelection(prefer: role.id)
    } else {
      localError = model.actionErrorMessage
    }
  }

  private func normalized(_ hex: String) -> String {
    hex.trimmingCharacters(in: .whitespacesAndNewlines).uppercased()
  }
}

extension Color {
  /// Compact `#RRGGBB` for role color drafts (ColorPicker → hex field).
  fileprivate var echoHexString: String {
    #if canImport(AppKit)
      let ns = NSColor(self)
      guard let rgb = ns.usingColorSpace(.sRGB) else { return "#94a3b8" }
      let r = Int((rgb.redComponent * 255).rounded())
      let g = Int((rgb.greenComponent * 255).rounded())
      let b = Int((rgb.blueComponent * 255).rounded())
      return String(format: "#%02X%02X%02X", r, g, b)
    #elseif canImport(UIKit)
      let ui = UIColor(self)
      var r: CGFloat = 0
      var g: CGFloat = 0
      var b: CGFloat = 0
      var a: CGFloat = 0
      guard ui.getRed(&r, green: &g, blue: &b, alpha: &a) else { return "#94a3b8" }
      return String(
        format: "#%02X%02X%02X", Int((r * 255).rounded()), Int((g * 255).rounded()),
        Int((b * 255).rounded()))
    #else
      return "#94a3b8"
    #endif
  }
}
