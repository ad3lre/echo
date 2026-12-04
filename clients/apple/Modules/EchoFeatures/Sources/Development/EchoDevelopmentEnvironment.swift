import EchoPersistence
import Foundation

/// Offline fixtures must not inspect or mutate the developer's saved session.
public enum EchoDevelopmentEnvironment {
  public static func sessionStore(
    _ production: @autoclosure () -> any SessionStore
  ) -> any SessionStore {
    #if DEBUG
      if let scenario = ProcessInfo.processInfo.environment["ECHO_DEV_SCENARIO"], scenario != "app"
      {
        return InMemorySessionStore()
      }
    #endif
    return production()
  }
}
