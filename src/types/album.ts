export type TapeStyle = 'kraft' | 'blush' | 'dots' | 'sage' | 'stripe';
export type StampVariant = 'circle' | 'airmail' | 'rect';
export type StampColor = 'sepia' | 'terracotta' | 'slate';

export interface AlbumMeta {
  version: number;
  salt: string;
  iterations: number;
  count: number;
}

export interface AlbumItem {
  id: string;
  type: 'image' | 'video';
  file: string;
  mime: string;
  posterFile?: string;
  posterMime?: string;
  width?: number;
  height?: number;
  location: string;
  displayLocation: string;
  date: string;
  dateLabel: string;
  caption: string;
  objectPosition: string;
  tilt: number;
  tape: TapeStyle;
  stampVariant: StampVariant;
  stampColor: StampColor;
}

export interface AlbumManifest {
  version: number;
  items: AlbumItem[];
}
