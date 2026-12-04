export type MediaBrowseCategory = {
  slug: string;
  name: string;
  /** Empty = trending / curated default. */
  query: string;
  navEmoji: string;
};

export type MediaItem = {
  id: string;
  kind: 'gif' | 'image';
  url: string;
  thumbUrl: string;
  previewUrl: string;
  title: string;
  tags: string[];
};

export type MediaFavorite = {
  id: string;
  kind: 'gif' | 'image';
  url: string;
  thumbUrl: string;
  previewUrl?: string;
  title: string;
  savedAt: number;
};

export type MediaTab = 'gif' | 'image' | 'favorites';
