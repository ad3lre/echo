import EchoFeatures
import EchoNetworking
import EchoPersistence
import SwiftUI
import UIKit
import UserNotifications

final class EchoiOSAppDelegate: NSObject, UIApplicationDelegate,
  @preconcurrency UNUserNotificationCenterDelegate
{
  func application(
    _ application: UIApplication,
    didRegisterForRemoteNotificationsWithDeviceToken deviceToken: Data
  ) {
    let token = deviceToken.map { String(format: "%02x", $0) }.joined()
    NotificationCenter.default.post(name: .echoAPNsDeviceToken, object: token)
  }

  func application(
    _ application: UIApplication,
    didFailToRegisterForRemoteNotificationsWithError error: Error
  ) {
    NotificationCenter.default.post(name: .echoAPNsRegistrationFailed, object: error)
  }

  func application(
    _ application: UIApplication,
    didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]? = nil
  ) -> Bool {
    EchoHTTPClient.prepareBackgroundTransfers()
    EchoBackgroundRefresh.register()
    UNUserNotificationCenter.current().delegate = self
    return true
  }

  func application(
    _ application: UIApplication,
    handleEventsForBackgroundURLSession identifier: String,
    completionHandler: @escaping () -> Void
  ) {
    EchoHTTPClient.completeBackgroundEvents(
      identifier: identifier, completionHandler: completionHandler)
  }

  func application(
    _ application: UIApplication,
    didReceiveRemoteNotification userInfo: [AnyHashable: Any],
    fetchCompletionHandler completionHandler: @escaping (UIBackgroundFetchResult) -> Void
  ) {
    NotificationCenter.default.post(
      name: .echoRemoteNotificationReceived, object: nil, userInfo: userInfo)
    // This callback only forwards the payload to the live app. No background
    // fetch or durable work is performed here, so report that accurately.
    completionHandler(.noData)
  }

  func userNotificationCenter(
    _ center: UNUserNotificationCenter,
    willPresent notification: UNNotification,
    withCompletionHandler completionHandler: @escaping (UNNotificationPresentationOptions) -> Void
  ) {
    let channelID = EchoNotificationPayload.channelID(
      from: notification.request.content.userInfo)
    Task { @MainActor in
      if EchoForegroundNotifications.shouldPresentBanner(channelID: channelID) {
        completionHandler([.banner, .list, .badge, .sound])
      } else {
        completionHandler([.badge])
      }
    }
  }

  func userNotificationCenter(
    _ center: UNUserNotificationCenter,
    didReceive response: UNNotificationResponse,
    withCompletionHandler completionHandler: @escaping () -> Void
  ) {
    NotificationCenter.default.post(
      name: .echoNotificationSelected,
      object: nil,
      userInfo: response.notification.request.content.userInfo)
    completionHandler()
  }
}

@main
struct EchoiOSApp: App {
  @UIApplicationDelegateAdaptor(EchoiOSAppDelegate.self) private var appDelegate
  @State private var authentication = EchoAuthenticationModel(
    baseURL: EchoAPIConfiguration.baseURL(),
    sessionStore: EchoDevelopmentEnvironment.sessionStore(KeychainSessionStore())
  )

  var body: some Scene {
    WindowGroup {
      EchoDevelopmentRoot { EchoRootView() }
        .environment(authentication)
        // Universal links (`applinks:chat-echo.com`): invites, channels, explore.
        .onOpenURL {
          EchoDeepLinkRouter.shared.handle($0, apiBaseURL: EchoAPIConfiguration.baseURL())
        }
        .onContinueUserActivity(NSUserActivityTypeBrowsingWeb) {
          EchoDeepLinkRouter.shared.handle($0, apiBaseURL: EchoAPIConfiguration.baseURL())
        }
    }
  }
}
