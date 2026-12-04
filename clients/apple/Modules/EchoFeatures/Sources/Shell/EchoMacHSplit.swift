import SwiftUI

#if os(macOS)
  import AppKit

  /// Draggable primary | secondary split for Mac desktop panes (DM list | chat).
  /// Web channel resize: transparent `w-2 -mr-1 cursor-col-resize`, dblclick resets.
  struct EchoMacHSplit<Primary: View, Secondary: View>: View {
    var minPrimary: CGFloat = 220
    var maxPrimary: CGFloat = 520
    var storageKey: String
    /// Web `startDmPanelResize`: drag left while already at `minPrimary` collapses the pane.
    var onCollapse: (() -> Void)? = nil
    @ViewBuilder var primary: () -> Primary
    @ViewBuilder var secondary: () -> Secondary

    @AppStorage private var storedWidth: Double
    @State private var dragOrigin: CGFloat?
    @State private var lastDragDelta: CGFloat = 0
    private let defaultPrimary: CGFloat

    init(
      minPrimary: CGFloat = 220,
      maxPrimary: CGFloat = 520,
      defaultPrimary: CGFloat = 320,
      storageKey: String,
      onCollapse: (() -> Void)? = nil,
      @ViewBuilder primary: @escaping () -> Primary,
      @ViewBuilder secondary: @escaping () -> Secondary
    ) {
      self.minPrimary = minPrimary
      self.maxPrimary = maxPrimary
      self.defaultPrimary = defaultPrimary
      self.storageKey = storageKey
      self.onCollapse = onCollapse
      self.primary = primary
      self.secondary = secondary
      _storedWidth = AppStorage(wrappedValue: Double(defaultPrimary), storageKey)
    }

    var body: some View {
      GeometryReader { proxy in
        let cappedMax = min(maxPrimary, max(minPrimary, proxy.size.width - 360))
        let width = min(cappedMax, max(minPrimary, CGFloat(storedWidth)))
        HStack(spacing: 0) {
          primary()
            .frame(width: width)
            .frame(maxHeight: .infinity)
            .clipped()
            // Hit target overlays the pane edge — no gutter strip / light seam.
            .overlay(alignment: .trailing) {
              EchoMacSplitHandle(
                accessibilityLabel: EchoCopy.string("Resize sidebar")
              )
              // Extend 4pt into the secondary pane (web `-mr-1` on `w-2`).
              .offset(x: 4)
              .highPriorityGesture(
                primaryResizeGesture(currentWidth: width, cappedMax: cappedMax)
              )
              .simultaneousGesture(
                TapGesture(count: 2).onEnded {
                  storedWidth = Double(min(cappedMax, max(minPrimary, defaultPrimary)))
                }
              )
            }

          secondary()
            .frame(maxWidth: .infinity, maxHeight: .infinity)
            .clipped()
        }
      }
    }

    private func primaryResizeGesture(currentWidth: CGFloat, cappedMax: CGFloat)
      -> some Gesture
    {
      DragGesture(minimumDistance: 1)
        .onChanged { value in
          if dragOrigin == nil { dragOrigin = currentWidth }
          guard let origin = dragOrigin else { return }
          lastDragDelta = value.translation.width
          let next = origin + value.translation.width
          storedWidth = Double(min(cappedMax, max(minPrimary, next)))
        }
        .onEnded { _ in
          // Match web: leftward drag while pinned at min collapses the panel.
          if let onCollapse,
            lastDragDelta < -12,
            CGFloat(storedWidth) <= minPrimary + 0.5
          {
            onCollapse()
          }
          dragOrigin = nil
          lastDragDelta = 0
        }
    }
  }

  /// Invisible col-resize hit target (web `w-2 cursor-col-resize` — no painted divider).
  struct EchoMacSplitHandle: View {
    var accessibilityLabel: String = EchoCopy.string("Resize panel")
    /// Web `w-2` = 8pt; keep a generous hit target without painting a gutter.
    var hitWidth: CGFloat = 8
    @State private var hovering = false

    var body: some View {
      Color.clear
        .frame(width: hitWidth)
        .frame(maxHeight: .infinity)
        .contentShape(Rectangle())
        .onHover { isHovering in
          hovering = isHovering
          if isHovering {
            NSCursor.resizeLeftRight.set()
          } else {
            NSCursor.arrow.set()
          }
        }
        .onDisappear {
          if hovering { NSCursor.arrow.set() }
        }
        .accessibilityLabel(accessibilityLabel)
        .accessibilityAddTraits(.isButton)
    }
  }

  /// Trailing pane with a fleeter leading-edge resize (guild members — web `startMemberResize`).
  /// Dragging left widens the pane; drag past min collapses when `onCollapse` is set.
  /// Double-click resets to `defaultWidth` (web `resetMemberWidth`).
  struct EchoMacTrailingWidth<Content: View>: View {
    var minWidth: CGFloat = 180
    var maxWidth: CGFloat = 480
    var storageKey: String
    var onCollapse: (() -> Void)? = nil
    @ViewBuilder var content: () -> Content

    @AppStorage private var storedWidth: Double
    @State private var dragOrigin: CGFloat?
    @State private var lastDragDelta: CGFloat = 0
    private let defaultWidth: CGFloat

    init(
      minWidth: CGFloat = 180,
      maxWidth: CGFloat = 480,
      defaultWidth: CGFloat = 280,
      storageKey: String,
      onCollapse: (() -> Void)? = nil,
      @ViewBuilder content: @escaping () -> Content
    ) {
      self.minWidth = minWidth
      self.maxWidth = maxWidth
      self.defaultWidth = defaultWidth
      self.storageKey = storageKey
      self.onCollapse = onCollapse
      self.content = content
      _storedWidth = AppStorage(wrappedValue: Double(defaultWidth), storageKey)
    }

    var body: some View {
      let width = min(maxWidth, max(minWidth, CGFloat(storedWidth)))
      content()
        .frame(width: width)
        .frame(maxHeight: .infinity)
        .clipped()
        .overlay(alignment: .leading) {
          EchoMacSplitHandle(
            accessibilityLabel: EchoCopy.string("Resize members panel")
          )
          .offset(x: -4)
          .highPriorityGesture(trailingResizeGesture(currentWidth: width))
          .simultaneousGesture(
            TapGesture(count: 2).onEnded {
              storedWidth = Double(defaultWidth)
            }
          )
        }
    }

    private func trailingResizeGesture(currentWidth: CGFloat) -> some Gesture {
      DragGesture(minimumDistance: 1)
        .onChanged { value in
          if dragOrigin == nil { dragOrigin = currentWidth }
          guard let origin = dragOrigin else { return }
          // Leading edge of a trailing pane: drag left → wider.
          lastDragDelta = value.translation.width
          let next = origin - value.translation.width
          storedWidth = Double(min(maxWidth, max(minWidth, next)))
        }
        .onEnded { _ in
          if let onCollapse,
            lastDragDelta > 12,
            CGFloat(storedWidth) <= minWidth + 0.5
          {
            onCollapse()
          }
          dragOrigin = nil
          lastDragDelta = 0
        }
    }
  }
#endif
