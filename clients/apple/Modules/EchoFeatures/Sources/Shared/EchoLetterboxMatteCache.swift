import Foundation

/// Reused by recycled media rows; concurrent views share one background sample.
actor EchoLetterboxMatteCache {
  static let shared = EchoLetterboxMatteCache()

  private var generation = 0
  private var values: [String: EchoLetterboxMatte] = [:]
  private var order: [String] = []
  private var inFlight: [String: Task<EchoLetterboxMatte, Error>] = [:]

  func matte(for url: URL) async throws -> EchoLetterboxMatte {
    let key = echoCanonicalMediaURLString(for: url)
    if let value = values[key] { return value }
    if let task = inFlight[key] { return try await task.value }
    let currentGeneration = generation
    let task = Task.detached(priority: .utility) {
      let data = try await EchoImageDataCache.shared.data(for: url)
      try Task.checkCancellation()
      return EchoLetterboxMatteSampler.sample(from: data)
    }
    inFlight[key] = task
    defer { if generation == currentGeneration { inFlight[key] = nil } }
    let result = try await task.value
    try Task.checkCancellation()
    guard generation == currentGeneration else { throw CancellationError() }
    values[key] = result
    order.append(key)
    if order.count > 256 { values.removeValue(forKey: order.removeFirst()) }
    return result
  }

  func clear() {
    generation &+= 1
    inFlight.values.forEach { $0.cancel() }
    inFlight.removeAll()
    values.removeAll()
    order.removeAll()
  }
}
