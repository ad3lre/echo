import EchoDomain
import SwiftUI

#if os(macOS)
  extension EchoHomeView {
    /// Settings-style centered modal over Home (not the iOS list-column swap).
    @ViewBuilder
    func macProfileEditOverlay(homeModel: EchoHomeModel, profile: EchoUserProfile) -> some View {
      if showingProfileEdit {
        ZStack {
          Color.black.opacity(0.38)
            .ignoresSafeArea()
            .onTapGesture { endProfileEdit() }
          EchoMacProfileEditView(
            profile: profile,
            baseURL: baseURL,
            accessToken: sheetAccessToken.isEmpty ? liveMediaAccessToken : sheetAccessToken,
            currentPresence: homeModel.currentUserPresence,
            onBannerEffectsChange: { refraction, blur, blackout in
              homeModel.applyBannerEffects(
                refraction: refraction, blur: blur, blackout: blackout)
            },
            onClose: endProfileEdit
          )
          .frame(width: 860, height: 620)
          .clipShape(RoundedRectangle(cornerRadius: 18, style: .continuous))
          .echoShadow(color: .black.opacity(0.4), radius: 28, y: 12)
        }
        .transition(.opacity)
        .zIndex(40)
      }
    }
  }
#endif
