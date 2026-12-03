import type { ArtistInput } from './catalog';

/** The collective's artists as the first homepage named them: a starting point an admin can add in one click. */
export const SEED_ARTISTS: ArtistInput[] = [
  {
    name: 'Get into Zone',
    tagline: 'Inspirational workout tracks for entrepreneurs, athletes and anime fans.',
    avatarUrl: 'https://yt3.googleusercontent.com/NxHb-ikC55U3vNORUECyC2XIao4sWiaqcqtW9EZlw1dFxHDQw4tcQt1Uob5rP5FvCtx9CNef4-I=s160-c-k-c0x00ffffff-no-rj',
    links: [
      { platform: 'YouTube', url: 'https://www.youtube.com/@get-into-zone' },
      { platform: 'YouTube Music', url: 'https://music.youtube.com/channel/UCJBQYPkuJFWu7lFcGJdREGg' },
      { platform: 'Spotify', url: 'https://open.spotify.com/artist/0rCArjBKGMTpx9l72NViY9' },
      { platform: 'Apple Music', url: 'https://music.apple.com/us/artist/get-into-zone/1843125227' },
    ],
  },
  {
    name: 'Anime Music Zone',
    tagline: 'Lyric videos and AMVs of anime-based tracks.',
    avatarUrl: 'https://yt3.googleusercontent.com/4FlrWvQbSdOqYLDcylosENvp_UFRopSw2nKxF45Y_7KwoSHkTdNAs4DlfeiobmA7AfcrAg0TNg=s160-c-k-c0x00ffffff-no-rj',
    links: [{ platform: 'YouTube', url: 'https://www.youtube.com/@anime-music-zone' }],
  },
  {
    name: 'Super Mel',
    tagline: 'Epic, grand female choir songs for peaceful times.',
    avatarUrl: 'https://yt3.googleusercontent.com/Qv6vV9bueYmU5fFUS3AyR450Jr_u6Kynr8u_rkITnvCCPxWfNuaPsMpOJWRXzFccJn5JV34OCWY=s160-c-k-c0x00ffffff-no-rj',
    links: [
      { platform: 'YouTube', url: 'https://www.youtube.com/@SuperMel-Music' },
      { platform: 'Spotify', url: 'https://open.spotify.com/artist/5ixBfGL5RaXY5v31BYCmDZ' },
    ],
  },
  {
    name: 'Blade & Choir',
    tagline: 'Sacred tradition meets modern aggression: cinematic chorals over trap and phonk.',
    avatarUrl: 'https://yt3.googleusercontent.com/0EywQYhnOE65s5k_fjuhaQHMNCcj4TkCqFdZiRxA5fBgtx6Q80cPOnjaMRRO2NlZiFc4rwsvcQ=s160-c-k-c0x00ffffff-no-rj',
    links: [{ platform: 'YouTube', url: 'https://www.youtube.com/@blade_and_choir' }],
  },
  {
    name: 'Rakahbus',
    tagline: 'Electronic funk rock and heavy bass covers of anime and popular tracks.',
    avatarUrl: 'https://yt3.googleusercontent.com/vpzjfqaVuTZBIiIs1GfqkRR6DhUu2Zp5h_5B4wtuNlUWvMb_p2jRf0kCrJzoqGsuVORgATrd=s160-c-k-c0x00ffffff-no-rj',
    links: [
      { platform: 'YouTube', url: 'https://www.youtube.com/channel/UC3H8uaZ3Ww0JPo0PxI2_hDw' },
      { platform: 'Spotify', url: 'https://open.spotify.com/artist/2XztDeHIfxBOteN6SpM9Cs' },
      { platform: 'Apple Music', url: 'https://music.apple.com/us/artist/rakahbus/1862075951' },
    ],
  },
];
