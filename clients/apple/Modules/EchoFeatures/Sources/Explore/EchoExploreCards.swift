import EchoDomain
import EchoNetworking
import SwiftUI

enum EchoExploreBanner {
  /// Web `bannerFor`: real banner, else icon — never leave the strip blank.
  static func displayURL(for server: EchoDirectoryServer) -> String? {
    let banner = server.bannerURL?.trimmingCharacters(in: .whitespacesAndNewlines) ?? ""
    if !banner.isEmpty { return banner }
    let icon = server.iconURL?.trimmingCharacters(in: .whitespacesAndNewlines) ?? ""
    return icon.isEmpty ? nil : icon
  }
}

struct EchoExploreTagChip: View {
  let title: String
  let count: Int?
  let selected: Bool
  let action: () -> Void

  var body: some View {
    Button(action: action) {
      HStack(spacing: 4) {
        Text(title)
        if let count {
          Text("\(count)")
            .foregroundStyle(
              selected ? EchoTheme.Color.onAccent.opacity(0.78) : EchoTheme.Color.ink(0.40))
        }
      }
      .font(.system(size: 12, weight: selected ? .bold : .semibold, design: .rounded))
      .foregroundStyle(selected ? EchoTheme.Color.onAccent : EchoTheme.Color.ink(0.55))
      .padding(.horizontal, 12)
      .frame(height: 32)
      .background(
        selected
          ? EchoTheme.Color.signInBlue.opacity(0.92)
          : EchoTheme.Color.ink(0.07),
        in: Capsule(style: .continuous)
      )
      .overlay {
        Capsule(style: .continuous)
          .stroke(EchoTheme.Color.ink(selected ? 0 : 0.08), lineWidth: 1)
      }
    }
    .buttonStyle(.plain)
  }
}

struct EchoExploreFeaturedCard: View {
  let listed: EchoExploreDirectory.ListedServer
  let baseURL: URL
  var accessToken: String? = nil
  let isJoined: Bool
  let isJoining: Bool
  let onJoin: () -> Void

  @Environment(\.colorScheme) private var colorScheme
  @Environment(EchoDisplayPreferences.self) private var displayPrefs

  private var isLight: Bool {
    colorScheme == .light || displayPrefs.theme == "sunny"
  }

  var body: some View {
    Button(action: onJoin) {
      featuredCardBody
    }
    .buttonStyle(.echoScrollFriendly)
    .disabled(isJoining)
    .accessibilityLabel(isJoined ? EchoCopy.string("Open") : EchoCopy.string("Join"))
  }

  /// Web `bannerFor`: real banner, else icon — never leave the strip blank.
  private var displayBannerURL: String? {
    EchoExploreBanner.displayURL(for: listed.server)
  }

  private var featuredCardBody: some View {
    VStack(alignment: .leading, spacing: 0) {
      EchoServerBannerStrip(
        bannerURL: displayBannerURL,
        baseURL: baseURL,
        accessToken: accessToken,
        height: 112
      ) {
        LinearGradient(
          colors: [
            EchoTheme.Color.ambientIndigo.opacity(0.55),
            EchoTheme.Color.ink(0.08),
          ],
          startPoint: .topLeading,
          endPoint: .bottomTrailing
        )
      }
      .overlay(alignment: .bottom) {
        LinearGradient(
          colors: [.clear, (isLight ? Color.white : EchoTheme.Color.canvas).opacity(0.55)],
          startPoint: .top,
          endPoint: .bottom
        )
        .frame(height: 36)
        .allowsHitTesting(false)
      }

      HStack(alignment: .top, spacing: 10) {
        EchoServerIcon(
          iconURL: listed.server.iconURL,
          name: listed.name,
          baseURL: baseURL,
          accessToken: accessToken,
          bannerURL: listed.server.bannerURL,
          cornerRadius: 12
        )
        .frame(width: 44, height: 44)
        .allowsHitTesting(false)

        VStack(alignment: .leading, spacing: 4) {
          Text(listed.name)
            .font(.system(size: 14, weight: .semibold, design: .rounded))
            .foregroundStyle(EchoTheme.Color.ink(0.94))
            .lineLimit(1)
          Text(listed.blurb)
            .font(.system(size: 11, weight: .regular, design: .rounded))
            .foregroundStyle(EchoTheme.Color.ink(0.48))
            .lineLimit(2)
            .frame(minHeight: 28, alignment: .topLeading)
          Text(memberLabel(listed.memberCount))
            .font(.system(size: 10, weight: .bold, design: .rounded))
            .foregroundStyle(EchoTheme.Color.ink(0.42))
            .textCase(.uppercase)
            .tracking(0.8)
        }
      }
      .padding(12)
    }
    // Full-card hit surface so swipes starting on the footer (not only the
    // banner) drive the parent horizontal ScrollView.
    .contentShape(RoundedRectangle(cornerRadius: 20, style: .continuous))
    .background {
      RoundedRectangle(cornerRadius: 20, style: .continuous)
        .fill(displayPrefs.elevated(colorScheme: colorScheme).opacity(isLight ? 0.92 : 0.88))
    }
    .overlay {
      RoundedRectangle(cornerRadius: 20, style: .continuous)
        .stroke(EchoTheme.Color.ink(0.07), lineWidth: 1)
    }
    .clipShape(RoundedRectangle(cornerRadius: 20, style: .continuous))
  }
}

struct EchoExploreServerCard: View {
  let listed: EchoExploreDirectory.ListedServer
  let baseURL: URL
  var accessToken: String? = nil
  let isJoined: Bool
  let isJoining: Bool
  let onJoin: () -> Void

  @Environment(EchoDisplayPreferences.self) private var displayPrefs
  @Environment(\.colorScheme) private var colorScheme

  private var isLight: Bool {
    colorScheme == .light || displayPrefs.theme == "sunny"
  }

  /// Web `bannerFor`: real banner, else icon — never leave the strip blank.
  private var displayBannerURL: String? {
    EchoExploreBanner.displayURL(for: listed.server)
  }

  /// Fixed web `h-36` / `sm:h-40` strip — every card shares the same banner band.
  private var bannerHeight: CGFloat {
    #if os(macOS)
      160
    #else
      144
    #endif
  }

  var body: some View {
    VStack(alignment: .leading, spacing: 0) {
      // Banner only — icon + member chip sit on the web-style overlap row below.
      ZStack(alignment: .bottom) {
        EchoServerBannerStrip(
          bannerURL: displayBannerURL,
          baseURL: baseURL,
          accessToken: accessToken,
          height: bannerHeight
        ) {
          bannerFallback
        }

        LinearGradient(
          colors: [
            .clear,
            (isLight ? Color.white : EchoTheme.Color.canvas).opacity(isLight ? 0.28 : 0.70),
          ],
          startPoint: .top,
          endPoint: .bottom
        )
        .frame(height: 56)
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .bottom)
        .allowsHitTesting(false)

        if listed.voiceParticipantCount > 0 {
          Text(voiceLabel(listed.voiceParticipantCount))
            .font(.system(size: 10, weight: .semibold, design: .rounded))
            .foregroundStyle(Color.white.opacity(0.95))
            .padding(.horizontal, 10)
            .padding(.vertical, 5)
            .background(Color.green.opacity(0.78), in: Capsule())
            .padding(12)
            .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topTrailing)
            .allowsHitTesting(false)
        }
      }
      .frame(height: bannerHeight)
      .clipped()

      VStack(alignment: .leading, spacing: 0) {
        // Web `-mt-12` overlap: icon + member count share one header row.
        HStack(alignment: .bottom, spacing: 12) {
          EchoServerIcon(
            iconURL: listed.server.iconURL,
            name: listed.name,
            baseURL: baseURL,
            accessToken: accessToken,
            bannerURL: listed.server.bannerURL,
            cornerRadius: 18
          )
          .frame(width: 72, height: 72)
          .overlay(
            RoundedRectangle(cornerRadius: 18, style: .continuous)
              .stroke(EchoTheme.Color.canvas, lineWidth: 3)
          )
          Spacer(minLength: 0)
          Text(memberLabel(listed.memberCount))
            .font(.system(size: 10, weight: .bold, design: .rounded))
            .foregroundStyle(EchoTheme.Color.ink(0.62))
            .textCase(.uppercase)
            .tracking(0.8)
            .padding(.horizontal, 10)
            .padding(.vertical, 5)
            .background(
              EchoTheme.Color.ink(0.06),
              in: Capsule()
            )
            .overlay(Capsule().stroke(EchoTheme.Color.ink(0.08), lineWidth: 1))
            .padding(.bottom, 4)
        }
        .padding(.top, -36)

        Text(listed.name)
          .font(.system(size: 18, weight: .bold, design: .rounded))
          .foregroundStyle(EchoTheme.Color.ink(0.94))
          .lineLimit(2)
          .frame(minHeight: 44, alignment: .topLeading)
          .padding(.top, 14)

        Text(listed.blurb)
          .font(.system(size: 13, weight: .regular, design: .rounded))
          .foregroundStyle(EchoTheme.Color.ink(0.52))
          .lineLimit(3)
          .frame(minHeight: 54, alignment: .topLeading)
          .padding(.top, 8)

        if !listed.tags.isEmpty {
          ScrollView(.horizontal, showsIndicators: false) {
            HStack(spacing: 6) {
              ForEach(listed.tags.prefix(4), id: \.self) { tag in
                Text(EchoExploreDirectory.QuickFilter(tag: tag, count: 0).label)
                  .font(.system(size: 11, weight: .semibold, design: .rounded))
                  .foregroundStyle(EchoTheme.Color.ink(isLight ? 0.58 : 0.82))
                  .padding(.horizontal, 8)
                  .frame(height: 24)
                  .background(
                    EchoTheme.Color.ink(isLight ? 0.07 : 0.14),
                    in: Capsule()
                  )
              }
            }
          }
          .padding(.top, 12)
        } else {
          Color.clear.frame(height: 36).padding(.top, 12)
        }

        Spacer(minLength: 0)

        Rectangle()
          .fill(EchoTheme.Color.ink(0.08))
          .frame(height: 1)
          .padding(.top, 16)
        EchoExploreActionButton(
          isJoined: isJoined, isJoining: isJoining, action: onJoin
        )
        .padding(.top, 14)
      }
      .padding(.horizontal, 16)
      .padding(.bottom, 16)
      .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
    }
    .frame(maxWidth: .infinity, minHeight: 360, alignment: .top)
    .background {
      // Solid elevated fill — per-card materials were a major Explore switch hitch.
      // Shadow lives on the shape only; on the whole card it forced an offscreen
      // pass over banner + icon + text every frame.
      RoundedRectangle(cornerRadius: 22, style: .continuous)
        .fill(displayPrefs.elevated(colorScheme: colorScheme).opacity(isLight ? 0.92 : 0.90))
        .shadow(
          color: isLight ? .clear : .black.opacity(0.22),
          radius: isLight ? 0 : 14,
          y: isLight ? 0 : 6
        )
    }
    .overlay {
      RoundedRectangle(cornerRadius: 22, style: .continuous)
        .stroke(EchoTheme.Color.ink(isLight ? 0.06 : 0.08), lineWidth: 1)
    }
    .clipShape(RoundedRectangle(cornerRadius: 22, style: .continuous))
  }

  private var bannerFallback: some View {
    LinearGradient(
      colors: [
        EchoTheme.Color.ambientIndigo.opacity(isLight ? 0.42 : 0.55),
        EchoTheme.Color.ink(isLight ? 0.06 : 0.12),
      ],
      startPoint: .topLeading,
      endPoint: .bottomTrailing
    )
  }
}

struct EchoExploreActionButton: View {
  let isJoined: Bool
  let isJoining: Bool
  let action: () -> Void

  var body: some View {
    Button(action: action) {
      HStack {
        Spacer(minLength: 0)
        if isJoining {
          ProgressView().controlSize(.small)
            .tint(isJoined ? EchoTheme.Color.ink(0.72) : EchoTheme.Color.onAccent)
        } else {
          Text(isJoined ? EchoCopy.string("Open") : EchoCopy.string("Join"))
            .font(.system(size: 13, weight: .semibold, design: .rounded))
          Image(systemName: "arrow.right")
            .font(.system(size: 11, weight: .bold))
            .opacity(0.8)
        }
        Spacer(minLength: 0)
      }
      .foregroundStyle(isJoined ? EchoTheme.Color.ink(0.88) : EchoTheme.Color.onAccent)
      .frame(maxWidth: .infinity)
      .frame(height: 40)
      .background(
        isJoined ? EchoTheme.Color.ink(0.08) : EchoTheme.Color.signInBlue,
        in: RoundedRectangle(cornerRadius: 12, style: .continuous)
      )
      .overlay {
        if isJoined {
          RoundedRectangle(cornerRadius: 12, style: .continuous)
            .stroke(EchoTheme.Color.ink(0.12), lineWidth: 1)
        }
      }
    }
    .buttonStyle(.echoScrollFriendly)
    .disabled(isJoining)
    .accessibilityLabel(isJoined ? EchoCopy.string("Open") : EchoCopy.string("Join"))
  }
}

@MainActor let memberCountFormatter: NumberFormatter = {
  let formatter = NumberFormatter()
  formatter.numberStyle = .decimal
  formatter.maximumFractionDigits = 1
  return formatter
}()

@MainActor func memberLabel(_ count: Int) -> String {
  if count <= 0 { return EchoCopy.string("New") }
  if count >= 1000 {
    let compact = Double(count) / 1000.0
    let text = memberCountFormatter.string(from: NSNumber(value: compact)) ?? "\(count)"
    return EchoCopy.format("%@k members", text)
  }
  return EchoCopy.format("%lld members", Int64(count))
}

@MainActor func voiceLabel(_ count: Int) -> String {
  if count == 1 { return EchoCopy.string("In voice") }
  return EchoCopy.format("%lld in voice", Int64(count))
}
