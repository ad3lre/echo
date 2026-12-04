export type EmojiEntry = {
  kind?: 'unicode' | 'custom';
  id?: string;
  emoji: string;
  skin_tone_support: boolean;
  name: string;
  slug: string;
  html: string;
  animated?: boolean;
  imageUrl?: string;
  categorySlug?: string;
};

export type EmojiCategory = {
  name: string;
  slug: string;
  emojis: EmojiEntry[];
  navIconHtml: string;
};
