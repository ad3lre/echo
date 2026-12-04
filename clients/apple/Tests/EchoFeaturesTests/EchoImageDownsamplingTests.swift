#if os(macOS)
  import AppKit
  import ImageIO
  import Testing

  @testable import EchoFeatures

  struct EchoImageDownsamplingTests {
    @Test func macGifOnlyDecodesAndChargesTheDisplayedFrame() throws {
      let data = NSMutableData()
      let destination = try #require(
        CGImageDestinationCreateWithData(data, "com.compuserve.gif" as CFString, 12, nil))
      let context = try #require(CGContext(
        data: nil, width: 128, height: 128, bitsPerComponent: 8, bytesPerRow: 128 * 4,
        space: CGColorSpaceCreateDeviceRGB(),
        bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue))
      for index in 0..<12 {
        context.setFillColor(CGColor(red: index == 0 ? 1 : 0, green: 0, blue: 0, alpha: 1))
        context.fill(CGRect(x: 0, y: 0, width: 128, height: 128))
        CGImageDestinationAddImage(destination, try #require(context.makeImage()), nil)
      }
      #expect(CGImageDestinationFinalize(destination))
      let bitmap = try #require(echoDownsampledPlatformImage(data as Data, maxPixelSize: 64))
      #expect(!bitmap.isAnimated)
      #expect(bitmap.nsImage.size == NSSize(width: 64, height: 64))
      #expect(bitmap.cost == 64 * 64 * 4)
    }
  }
#endif
