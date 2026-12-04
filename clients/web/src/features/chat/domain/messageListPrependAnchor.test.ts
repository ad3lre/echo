// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import {
  ANCHOR_DRIFT_THRESHOLD_PX,
  getAnchorMessageIdFromViewport,
  getMessageElementById,
  getScrollDirection,
  isAtScrollTopCeiling,
  isAnchorDriftBeyondThreshold,
  measureMessageTopInContainer,
  restoreAnchorByPixelDelta,
  PREPEND_USER_ABANDON_THRESHOLD_PX,
  resolvePrependRestoreStrategy,
  restorePrependScroll,
  type PrependSnapshot,
} from './messageListPrependAnchor';

function setRect(
  element: HTMLElement,
  rect: { top: number; bottom: number; left?: number; right?: number },
) {
  element.getBoundingClientRect = () =>
    ({
      x: 0,
      y: rect.top,
      width: 300,
      height: rect.bottom - rect.top,
      top: rect.top,
      bottom: rect.bottom,
      left: rect.left ?? 0,
      right: rect.right ?? 300,
      toJSON: () => ({}),
    }) as DOMRect;
}

function setupContainer() {
  const container = document.createElement('div');
  Object.defineProperty(container, 'scrollHeight', {
    configurable: true,
    value: 1200,
  });
  Object.defineProperty(container, 'clientHeight', {
    configurable: true,
    value: 400,
  });
  setRect(container, { top: 100, bottom: 500 });
  document.body.appendChild(container);
  return container;
}

describe('messageListPrependAnchor', () => {
  it('finds the latest visible message id in the viewport', () => {
    const container = setupContainer();
    const first = document.createElement('div');
    first.id = 'message-m1';
    setRect(first, { top: 120, bottom: 180 });
    const last = document.createElement('div');
    last.id = 'message-m2';
    setRect(last, { top: 390, bottom: 470 });
    container.append(first, last);

    const map = new Map([
      ['m1', { id: 'm1' }],
      ['m2', { id: 'm2' }],
    ]);
    expect(
      getAnchorMessageIdFromViewport(
        container,
        [{ index: 0 }, { index: 1 }],
        ['m1', 'm2'],
        map,
      ),
    ).toEqual({
      anchorMessageId: 'm2',
    });
  });

  it('falls back to the latest message id when DOM measurement is unavailable', () => {
    const container = setupContainer();
    const map = new Map([
      ['m1', { id: 'm1' }],
      ['m2', { id: 'm2' }],
    ]);
    expect(
      getAnchorMessageIdFromViewport(
        container,
        [{ index: 0 }],
        ['m1', 'm2'],
        map,
      ),
    ).toEqual({
      anchorMessageId: 'm2',
    });
  });

  it('measures message top relative to the scroll container', () => {
    const container = setupContainer();
    const row = document.createElement('div');
    row.id = 'message-m1';
    setRect(row, { top: 148, bottom: 220 });
    container.append(row);

    expect(getMessageElementById(container, 'm1')).toBe(row);
    expect(measureMessageTopInContainer(container, 'm1')).toBe(48);
  });

  describe('resolvePrependRestoreStrategy', () => {
    const base = {
      scrollTopBefore: 40,
      scrollTopNow: 40,
      distanceFromBottomPx: 2000,
      nearBottomPx: 150,
      followNewMessagesToBottom: false,
    };

    it('keeps full restore when the user stayed with the captured viewport', () => {
      expect(resolvePrependRestoreStrategy(base)).toBe('full');
    });

    it('pins bottom when follow-new / jump-to-latest is active', () => {
      expect(
        resolvePrependRestoreStrategy({
          ...base,
          followNewMessagesToBottom: true,
        }),
      ).toBe('pin-bottom');
    });

    it('pins bottom when the user scrolled down and reached the bottom during the fetch', () => {
      expect(
        resolvePrependRestoreStrategy({
          ...base,
          scrollTopNow: 900,
          distanceFromBottomPx: 20,
        }),
      ).toBe('pin-bottom');
    });

    it('does not pin bottom just because a short window reports near-bottom', () => {
      expect(
        resolvePrependRestoreStrategy({
          ...base,
          scrollTopNow: base.scrollTopBefore,
          distanceFromBottomPx: 20,
        }),
      ).toBe('full');
    });

    it('uses height-delta-only when the user scrolled down but is not yet at bottom', () => {
      expect(
        resolvePrependRestoreStrategy({
          ...base,
          scrollTopNow:
            base.scrollTopBefore + PREPEND_USER_ABANDON_THRESHOLD_PX + 1,
          distanceFromBottomPx: 800,
        }),
      ).toBe('height-delta-only');
    });

    it('ignores small scrollTop noise under the abandon threshold', () => {
      expect(
        resolvePrependRestoreStrategy({
          ...base,
          scrollTopNow:
            base.scrollTopBefore + PREPEND_USER_ABANDON_THRESHOLD_PX,
        }),
      ).toBe('full');
    });
  });

  it('restorePrependScroll applies scrollHeight delta then snaps anchor offset', () => {
    const container = setupContainer();
    container.scrollTop = 220;
    const row = document.createElement('div');
    row.id = 'message-m1';
    setRect(row, { top: 160, bottom: 220 });
    container.append(row);

    const snapshot: PrependSnapshot = {
      channelId: 'c1',
      txId: 1,
      anchorMessageId: 'm1',
      anchorTopBefore: 40,
      scrollTopBefore: 220,
      scrollHeightBefore: 1000,
    };

    Object.defineProperty(container, 'scrollHeight', {
      configurable: true,
      value: 1200,
    });
    // After scrollTop += heightDelta, layout keeps the anchor at the preserved offset.
    setRect(row, { top: 140, bottom: 200 });

    const result = restorePrependScroll(container, snapshot);
    expect(result.heightDeltaApplied).toBe(200);
    expect(container.scrollTop).toBe(420);
    expect(measureMessageTopInContainer(container, 'm1')).toBe(40);
    expect(result.anchorSnapDeltaApplied).toBe(0);
    expect(result.anchorSnapPassesUsed).toBe(0);
  });

  it('restorePrependScroll applies anchor snap when height delta leaves residual drift', () => {
    const container = setupContainer();
    container.scrollTop = 220;
    const row = document.createElement('div');
    row.id = 'message-m1';
    setRect(row, { top: 160, bottom: 220 });
    container.append(row);

    const snapshot: PrependSnapshot = {
      channelId: 'c1',
      txId: 3,
      anchorMessageId: 'm1',
      anchorTopBefore: 40,
      scrollTopBefore: 220,
      scrollHeightBefore: 1000,
    };

    Object.defineProperty(container, 'scrollHeight', {
      configurable: true,
      value: 1200,
    });
    setRect(row, { top: 150, bottom: 210 });

    const result = restorePrependScroll(container, snapshot);
    expect(result.heightDeltaApplied).toBe(200);
    /** Fixed mock rects do not “settle” after scroll — second snap runs until pass cap. */
    expect(result.anchorSnapPassesUsed).toBe(2);
    expect(result.anchorSnapDeltaApplied).toBe(20);
    expect(container.scrollTop).toBe(440);
  });

  it('restorePrependScroll can skip anchor snap when the user abandoned the viewport', () => {
    const container = setupContainer();
    container.scrollTop = 500;
    const row = document.createElement('div');
    row.id = 'message-m1';
    setRect(row, { top: 160, bottom: 220 });
    container.append(row);

    const snapshot: PrependSnapshot = {
      channelId: 'c1',
      txId: 4,
      anchorMessageId: 'm1',
      anchorTopBefore: 40,
      scrollTopBefore: 220,
      scrollHeightBefore: 1000,
    };

    Object.defineProperty(container, 'scrollHeight', {
      configurable: true,
      value: 1200,
    });
    setRect(row, { top: 150, bottom: 210 });

    const result = restorePrependScroll(
      container,
      snapshot,
      ANCHOR_DRIFT_THRESHOLD_PX,
      { skipAnchorSnap: true },
    );
    expect(result.heightDeltaApplied).toBe(200);
    expect(result.anchorSnapPassesUsed).toBe(0);
    expect(result.anchorSnapDeltaApplied).toBe(0);
    expect(container.scrollTop).toBe(700);
  });

  it('restores the anchor by applying the top delta to scrollTop (deprecated helper)', () => {
    const container = setupContainer();
    container.scrollTop = 220;
    const row = document.createElement('div');
    row.id = 'message-m1';
    setRect(row, { top: 160, bottom: 220 });
    container.append(row);

    const snapshot: PrependSnapshot = {
      channelId: 'c1',
      txId: 1,
      anchorMessageId: 'm1',
      anchorTopBefore: 40,
      scrollTopBefore: 220,
      scrollHeightBefore: 1000,
    };

    expect(restoreAnchorByPixelDelta(container, snapshot)).toBe(20);
    expect(container.scrollTop).toBe(240);
  });

  it('detects drift beyond the threshold', () => {
    const container = setupContainer();
    const row = document.createElement('div');
    row.id = 'message-m1';
    setRect(row, {
      top: 100 + ANCHOR_DRIFT_THRESHOLD_PX + 5,
      bottom: 180 + ANCHOR_DRIFT_THRESHOLD_PX + 5,
    });
    container.append(row);

    const snapshot: PrependSnapshot = {
      channelId: 'c1',
      txId: 2,
      anchorMessageId: 'm1',
      anchorTopBefore: 0,
      scrollTopBefore: 0,
      scrollHeightBefore: 1000,
    };

    expect(isAnchorDriftBeyondThreshold(container, snapshot)).toBe(true);
  });

  it('reports scroll direction for reverse-scroll guard logic', () => {
    expect(getScrollDirection(120, 80)).toBe('up');
    expect(getScrollDirection(80, 120)).toBe('down');
    expect(getScrollDirection(80, 80)).toBe('still');
  });

  it('detects the physical scroll-top ceiling for wheel-up pagination', () => {
    expect(isAtScrollTopCeiling(0)).toBe(true);
    expect(isAtScrollTopCeiling(1)).toBe(true);
    expect(isAtScrollTopCeiling(2)).toBe(false);
  });
});
