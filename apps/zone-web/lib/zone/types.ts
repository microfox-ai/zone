export interface StoreLink {
  platform: string;
  url: string;
}

/** Where an artist's songs come from: a Songs collection of a MediaMake Library space. */
export interface ArtistSource {
  spaceId: string;
  spaceName: string;
  collection: string;
  collectionName: string;
  /** Only the songs whose Artist field is this, when one collection holds several artists. */
  artistFilter?: string;
  /** The admin whose MediaMake connection reads it. */
  connectedBy: string;
}

/** The places an artist's own pictures go: the header, the browser tab, the artist's round picture, social previews. */
export type BrandSlot = 'logo' | 'favicon' | 'profile' | 'banner';

/** A picture kept by this site (`lib/zone/brand.ts`), served at /brand/<id>. */
export interface BrandPicture {
  /** `<sha256>.<ext>` of the web-sized file. */
  id: string;
  /** The file it was made from, as the admin picked it. */
  name: string;
  width?: number;
  height?: number;
}

export interface Artist {
  id: string;
  slug: string;
  name: string;
  tagline: string;
  bio: string;
  avatarUrl: string;
  links: StoreLink[];
  published: boolean;
  order: number;
  source?: ArtistSource;
  /** Pictures picked from the artist's brand folder. An uploaded profile picture comes before `avatarUrl`. */
  brand?: Partial<Record<BrandSlot, BrandPicture>>;
  syncedAt?: string;
  syncNote?: string;
  createdAt: string;
  updatedAt: string;
}

/** A released song as the public site shows it: a copy taken at sync, never the private fields. */
export interface Track {
  /** `<collection>/<entry>` in the MediaMake Library. */
  ref: string;
  slug: string;
  rev: number;
  title: string;
  titleOriginal?: string;
  artist?: string;
  duration?: string;
  releaseDate?: string;
  genres: string[];
  label?: string;
  isrc?: string;
  description?: string;
  lyrics?: string;
  storeLinks: StoreLink[];
  /** SHA-256 of the release artwork, served resized at /art/<sha>. */
  artwork?: string;
  hidden?: boolean;
}

export type AdminRole = 'admin' | 'editor';

export interface AdminUser {
  email: string;
  role: AdminRole;
  addedBy: string;
  addedAt: string;
  /** The first admin, named by the deployment: never removed here. */
  root?: boolean;
}

export interface AdminSession {
  id: string;
  email: string;
  name?: string;
  expires: number;
}

/** One admin's way into MediaMake: the tokens of their sign-in, or an API key they pasted. */
export interface MediaMakeConnection {
  email: string;
  clientId?: string;
  name?: string;
  tier?: string;
  kind: 'oauth' | 'apikey';
  accessToken?: string;
  refreshToken?: string;
  expiresAt?: number;
  /** The address MediaMake sent the sign-in back to: its tokens are refreshed for the same one. */
  redirectUri?: string;
  apiKey?: string;
  connectedAt: string;
}

export interface PublicArtist {
  id: string;
  slug: string;
  name: string;
  tagline: string;
  bio: string;
  /** The uploaded profile picture, else the picture link. */
  avatarUrl: string;
  /** The logo for the header, and whether it is wide (a word mark that already says the name). */
  logo?: { url: string; wide: boolean };
  favicon?: string;
  banner?: string;
  links: StoreLink[];
  tracks: Track[];
}
