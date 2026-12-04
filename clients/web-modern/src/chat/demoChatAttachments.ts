import { att } from './attachments';
import type { ChatAttachment } from './types';

/** Attachments keyed by `serverId:channelName` → seed index → files. */
export const SEED_ATTACHMENTS: Record<
  string,
  Record<number, ChatAttachment[]>
> = {
  's1:general': {
    1: [
      att('s1g-peaks', 'peaks-hero.jpg', 'image', {
        filename: 'peaks-hero.jpg',
        width: 1200,
        height: 800,
      }),
    ],
    7: [
      att('s1g-map', 'map-board.jpg', 'image', { filename: 'map-board.jpg' }),
      att('s1g-trail', 'trailheads.jpg', 'image', {
        filename: 'trailheads-empty.jpg',
      }),
    ],
    11: [
      att('s1g-gif', 'atlas-wiggle.gif', 'gif', {
        filename: 'atlas-wiggle.gif',
      }),
    ],
    16: [
      att('s1g-vid', 'ridge-pass.mp4', 'video', {
        filename: 'ridge-pass.mp4',
        width: 640,
        height: 360,
      }),
    ],
  },
  's1:trailheads': {
    7: [
      att('s1t-empty', 'trailheads.jpg', 'image', {
        filename: 'empty-state-soft.jpg',
      }),
    ],
    8: [
      att('s1t-board', 'map-board.jpg', 'image'),
      att('s1t-peaks', 'peaks-hero.jpg', 'image'),
      att('s1t-banner', 'atlas-banner.jpg', 'image'),
    ],
  },
  's1:cartography': {
    7: [
      att('s1c-lines', 'map-board.jpg', 'image', {
        filename: 'flow-lines-thick.png',
      }),
    ],
  },
  's1:peaks': {
    8: [
      att('s1p-hero', 'peaks-hero.jpg', 'image', {
        filename: 'q1-hero-frame.jpg',
      }),
    ],
  },
  's1:resources': {
    2: [
      att('s1r-banners', 'atlas-banner.jpg', 'image'),
      att('s1r-event', 'ship-club.jpg', 'image'),
    ],
    5: [
      att('s1r-pdf', 'soft-brief.pdf', 'document', {
        filename: 'community-kit.pdf',
        mimeType: 'application/pdf',
        fileSize: 580,
      }),
    ],
    10: [
      att('s1r-docx', 'soft-notes.docx', 'document', {
        filename: 'type-pairing.docx',
        mimeType:
          'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        fileSize: 1349,
      }),
    ],
  },
  's2:general': {
    6: [
      att('s2g-ship', 'ship-club.jpg', 'image', {
        filename: 'soft-cut-card.jpg',
      }),
    ],
    15: [
      att('s2g-vid', 'harbor-cut.mp4', 'video', {
        filename: 'pier-rollout.mp4',
        width: 640,
        height: 360,
      }),
    ],
  },
  's2:shipping': {
    0: [
      att('s2s-dash', 'docks.jpg', 'image', { filename: 'error-budget.png' }),
    ],
    9: [
      att('s2s-notes', 'ship-club.jpg', 'image'),
      att('s2s-gif', 'soft-pulse.gif', 'gif', { filename: 'pulse-ok.gif' }),
    ],
  },
  's2:runbooks': {
    0: [
      att('s2r-doc', 'soft-rollout.md', 'document', {
        filename: 'soft-rollout.md',
        mimeType: 'text/markdown',
        fileSize: 96,
      }),
    ],
    1: [
      att('s2r-pdf', 'soft-brief.pdf', 'document', {
        filename: 'soft-brief.pdf',
        mimeType: 'application/pdf',
        fileSize: 580,
      }),
      att('s2r-docx', 'soft-notes.docx', 'document', {
        filename: 'soft-notes.docx',
        mimeType:
          'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        fileSize: 1349,
      }),
    ],
  },
  's2:docks': {
    3: [
      att('s2d-pier', 'docks.jpg', 'image', { filename: 'pier-morning.jpg' }),
    ],
  },
  's2:beacons': {
    4: [
      att('s2b-invite', 'ship-club.jpg', 'image', {
        filename: 'invite-card.jpg',
      }),
    ],
  },
  's3:general': {
    6: [
      att('s3g-spark', 'sparks.jpg', 'image', {
        filename: 'composer-fade-spark.jpg',
      }),
    ],
    9: [
      att('s3g-const', 'sparks.jpg', 'image'),
      att('s3g-orbit', 'atlas-banner.jpg', 'image', {
        spoiler: true,
        filename: 'season-dots-spoiler.jpg',
      }),
    ],
  },
  's3:sparks': {
    6: [
      att('s3s-fade', 'sparks.jpg', 'image', { filename: 'fade-branch.jpg' }),
    ],
  },
  's3:product': {
    8: [
      att('s3p-card', 'atlas-banner.jpg', 'image', {
        filename: 'middle-card-mock.jpg',
      }),
    ],
  },
  's4:general': {
    7: [
      att('s4g-sketch', 'sketch.jpg', 'image', {
        filename: 'middle-card-sketch.jpg',
      }),
    ],
    8: [
      att('s4g-tile', 'sketch.jpg', 'image'),
      att('s4g-gif', 'atlas-wiggle.gif', 'gif'),
    ],
  },
  's4:sketchbook': {
    6: [att('s4s-png', 'sketch.jpg', 'image', { filename: 'hash-left.png' })],
  },
  's4:floats': {
    2: [
      att('s4f-dissolve', 'sketch.jpg', 'image', {
        filename: 'dissolve-fog.jpg',
        spoiler: true,
      }),
    ],
  },
};

export function attachmentsForSeed(
  serverId: string,
  channelName: string,
  index: number,
): ChatAttachment[] | undefined {
  const bag = SEED_ATTACHMENTS[`${serverId}:${channelName}`];
  return bag?.[index];
}
