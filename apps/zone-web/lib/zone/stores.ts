/**
 * The stores and services a track can link to. A link is matched to a store by its address first
 * (`hosts`), then by the platform name MediaMake's library gives it (`name` and `aliases`). A store
 * with an `icon` shows its logo (lib/zone/store-icons.ts); the others show a lettermark in the
 * store's colour. A platform this list does not know still shows, with a neutral lettermark.
 */
export interface Store {
  id: string;
  name: string;
  /** Brand colour, hex without #. */
  color: string;
  /** Slug in STORE_ICON_PATHS. */
  icon?: string;
  /** Lettermark, when there is no logo. */
  mark?: string;
  hosts?: string[];
  aliases?: string[];
}

export const STORES: Store[] = [
  { id: 'spotify', name: 'Spotify', color: '1ED760', icon: 'spotify', hosts: ['spotify.com', 'spotify.link'] },
  { id: 'apple-music', name: 'Apple Music', color: 'FA243C', icon: 'applemusic', hosts: ['music.apple.com'], aliases: ['apple'] },
  { id: 'itunes', name: 'iTunes Store', color: 'FB5BC5', icon: 'itunes', hosts: ['itunes.apple.com'], aliases: ['itunes'] },
  { id: 'youtube-music', name: 'YouTube Music', color: 'FF0000', icon: 'youtubemusic', hosts: ['music.youtube.com'], aliases: ['yt music', 'ytmusic', 'ytm'] },
  { id: 'youtube', name: 'YouTube', color: 'FF0000', icon: 'youtube', hosts: ['youtube.com', 'youtu.be'], aliases: ['yt'] },
  { id: 'amazon-music', name: 'Amazon Music', color: '25D1DA', mark: 'am', hosts: ['music.amazon.com', 'music.amazon.co.uk', 'music.amazon.in', 'music.amazon.de', 'music.amazon.co.jp', 'amazon.com'], aliases: ['amazon', 'amazon mp3'] },
  { id: 'tidal', name: 'TIDAL', color: 'FFFFFF', icon: 'tidal', hosts: ['tidal.com'] },
  { id: 'deezer', name: 'Deezer', color: 'A238FF', icon: 'deezer', hosts: ['deezer.com', 'deezer.page.link', 'link.deezer.com'] },
  { id: 'pandora', name: 'Pandora', color: '3668FF', icon: 'pandora', hosts: ['pandora.com', 'pandora.app.link'] },
  { id: 'iheartradio', name: 'iHeartRadio', color: 'C6002B', icon: 'iheartradio', hosts: ['iheart.com'], aliases: ['iheart'] },
  { id: 'soundcloud', name: 'SoundCloud', color: 'FF5500', icon: 'soundcloud', hosts: ['soundcloud.com', 'on.soundcloud.com'] },
  { id: 'audiomack', name: 'Audiomack', color: 'FFA200', icon: 'audiomack', hosts: ['audiomack.com'] },
  { id: 'bandcamp', name: 'Bandcamp', color: '1DA0C3', icon: 'bandcamp', hosts: ['bandcamp.com'] },
  { id: 'napster', name: 'Napster', color: '2259FF', icon: 'napster', hosts: ['napster.com'], aliases: ['rhapsody'] },
  { id: 'qobuz', name: 'Qobuz', color: '4285F4', mark: 'Q', hosts: ['qobuz.com'] },
  { id: 'jiosaavn', name: 'JioSaavn', color: '2BC5B4', mark: 'JS', hosts: ['jiosaavn.com', 'saavn.com'], aliases: ['saavn', 'jio saavn'] },
  { id: 'gaana', name: 'Gaana', color: 'E72C30', mark: 'g', hosts: ['gaana.com'] },
  { id: 'wynk', name: 'Wynk Music', color: 'E8173F', mark: 'W', hosts: ['wynk.in'], aliases: ['wynk'] },
  { id: 'hungama', name: 'Hungama', color: '7BC043', mark: 'H', hosts: ['hungama.com'] },
  { id: 'anghami', name: 'Anghami', color: 'A259FF', mark: 'An', hosts: ['anghami.com'] },
  { id: 'boomplay', name: 'Boomplay', color: '00D8FF', mark: 'B', hosts: ['boomplay.com', 'boomplaymusic.com'] },
  { id: 'joox', name: 'JOOX', color: '00FF7F', mark: 'J', hosts: ['joox.com'] },
  { id: 'kkbox', name: 'KKBOX', color: '09CEF6', mark: 'KK', hosts: ['kkbox.com', 'kkbox.fm'] },
  { id: 'netease', name: 'NetEase Cloud Music', color: 'D43C33', icon: 'neteasecloudmusic', hosts: ['music.163.com'], aliases: ['netease', '163'] },
  { id: 'qq-music', name: 'QQ Music', color: '31C27C', icon: 'qq', hosts: ['y.qq.com'], aliases: ['tencent', 'qq'] },
  { id: 'kugou', name: 'Kugou', color: '2CA2F9', mark: 'K', hosts: ['kugou.com'] },
  { id: 'kuwo', name: 'Kuwo', color: 'FFD500', mark: 'Kw', hosts: ['kuwo.cn'] },
  { id: 'melon', name: 'Melon', color: '00CD3C', mark: 'M', hosts: ['melon.com'] },
  { id: 'flo', name: 'FLO', color: '3F3FFF', mark: 'FLO', hosts: ['music-flo.com'] },
  { id: 'genie', name: 'Genie', color: '0096FF', mark: 'G', hosts: ['genie.co.kr'] },
  { id: 'bugs', name: 'Bugs!', color: 'FF3D33', mark: 'b!', hosts: ['bugs.co.kr'], aliases: ['bugs'] },
  { id: 'vibe', name: 'NAVER VIBE', color: 'FF1150', mark: 'V', hosts: ['vibe.naver.com'], aliases: ['vibe', 'naver'] },
  { id: 'line-music', name: 'LINE MUSIC', color: '06C755', icon: 'line', hosts: ['music.line.me', 'lin.ee'], aliases: ['line'] },
  { id: 'awa', name: 'AWA', color: 'FF5A00', mark: 'AWA', hosts: ['awa.fm'] },
  { id: 'yandex-music', name: 'Yandex Music', color: 'FFCC00', mark: 'Я', hosts: ['music.yandex.ru', 'music.yandex.com'], aliases: ['yandex'] },
  { id: 'vk-music', name: 'VK Music', color: '0077FF', icon: 'vk', hosts: ['vk.com', 'music.vk.com'], aliases: ['vk', 'boom'] },
  { id: 'zvuk', name: 'Zvuk', color: '00E0A0', mark: 'Z', hosts: ['zvuk.com'], aliases: ['sber zvuk'] },
  { id: 'claro-musica', name: 'Claro Música', color: 'DA291C', mark: 'C', hosts: ['claromusica.com'], aliases: ['claro musica', 'claro'] },
  { id: 'trebel', name: 'TREBEL', color: 'FFD60A', mark: 'T', hosts: ['trebel.io'] },
  { id: 'moov', name: 'MOOV', color: 'FF6600', mark: 'MV', hosts: ['moov.hk'] },
  { id: 'nuuday', name: 'YouSee Musik', color: '0B8A4B', mark: 'YS', hosts: ['musik.yousee.dk'], aliases: ['nuuday', 'yousee', 'telmore'] },
  { id: 'siriusxm', name: 'SiriusXM', color: '0000EB', mark: 'sxm', hosts: ['siriusxm.com'], aliases: ['sirius'] },
  { id: 'tunein', name: 'TuneIn', color: '14D8CC', mark: 'TI', hosts: ['tunein.com'] },
  { id: 'audius', name: 'Audius', color: 'CC0FE0', mark: 'A', hosts: ['audius.co'] },
  { id: 'mixcloud', name: 'Mixcloud', color: '5000FF', icon: 'mixcloud', hosts: ['mixcloud.com'] },
  { id: 'beatport', name: 'Beatport', color: '01FF95', icon: 'beatport', hosts: ['beatport.com'] },
  { id: 'traxsource', name: 'Traxsource', color: '40A0FF', icon: 'traxsource', hosts: ['traxsource.com'] },
  { id: 'juno', name: 'Juno Download', color: '8DC63F', mark: 'JD', hosts: ['junodownload.com'], aliases: ['juno'] },
  { id: '7digital', name: '7digital', color: '00B2E3', mark: '7', hosts: ['7digital.com'] },
  { id: 'medianet', name: 'MediaNet', color: '8E8E93', mark: 'MN', aliases: ['media net'] },
  { id: 'shazam', name: 'Shazam', color: '0088FF', icon: 'shazam', hosts: ['shazam.com'] },
  { id: 'tiktok', name: 'TikTok', color: 'FE2C55', icon: 'tiktok', hosts: ['tiktok.com', 'vm.tiktok.com'], aliases: ['tik tok', 'tiktok music'] },
  { id: 'capcut', name: 'CapCut', color: 'FFFFFF', mark: 'CC', hosts: ['capcut.com'] },
  { id: 'instagram', name: 'Instagram', color: 'FF0069', icon: 'instagram', hosts: ['instagram.com'], aliases: ['ig', 'instagram audio'] },
  { id: 'facebook', name: 'Facebook', color: '0866FF', icon: 'facebook', hosts: ['facebook.com', 'fb.com', 'fb.watch'], aliases: ['fb', 'meta'] },
  { id: 'snapchat', name: 'Snapchat', color: 'FFFC00', icon: 'snapchat', hosts: ['snapchat.com'], aliases: ['snap'] },
  { id: 'triller', name: 'Triller', color: 'FF0089', icon: 'triller', hosts: ['triller.co'] },
  { id: 'twitch', name: 'Twitch', color: '9146FF', icon: 'twitch', hosts: ['twitch.tv'] },
  { id: 'pretzel', name: 'Pretzel', color: '1BB3A4', icon: 'pretzel', hosts: ['pretzel.rocks'] },
  { id: 'roblox', name: 'Roblox', color: 'FFFFFF', icon: 'roblox', hosts: ['roblox.com'] },
  { id: 'peloton', name: 'Peloton', color: 'FFFFFF', icon: 'peloton', hosts: ['onepeloton.com'] },
  { id: 'audible-magic', name: 'Audible Magic', color: 'F8991C', mark: 'AM', aliases: ['audiblemagic'] },
  { id: 'vevo', name: 'Vevo', color: 'FFFFFF', mark: 'vevo', hosts: ['vevo.com'] },
  { id: 'genius', name: 'Genius', color: 'FFFF64', icon: 'genius', hosts: ['genius.com'] },
  { id: 'musixmatch', name: 'Musixmatch', color: 'FF5353', mark: 'Mx', hosts: ['musixmatch.com'] },
  { id: 'lastfm', name: 'Last.fm', color: 'D51007', mark: 'as', hosts: ['last.fm', 'lastfm.com'], aliases: ['lastfm', 'last fm'] },
  { id: 'reverbnation', name: 'ReverbNation', color: 'E43526', icon: 'reverbnation', hosts: ['reverbnation.com'] },
  { id: 'bandsintown', name: 'Bandsintown', color: '00CEC8', icon: 'bandsintown', hosts: ['bandsintown.com'] },
  { id: 'songkick', name: 'Songkick', color: 'F80046', icon: 'songkick', hosts: ['songkick.com'] },
];

const norm = (text: string) => text.toLowerCase().replace(/[^a-z0-9]+/g, '');

const hostOf = (url: string) => {
  try {
    return new URL(url).hostname.toLowerCase().replace(/^www\./, '');
  } catch {
    return '';
  }
};

/** Longest host first, so music.youtube.com wins over youtube.com. */
const BY_HOST = STORES.flatMap(store => (store.hosts ?? []).map(host => ({ host, store }))).sort((a, b) => b.host.length - a.host.length);
const BY_NAME = new Map<string, Store>();
for (const store of STORES) for (const name of [store.id, store.name, ...(store.aliases ?? [])]) if (!BY_NAME.has(norm(name))) BY_NAME.set(norm(name), store);

export interface ResolvedStore {
  id: string;
  name: string;
  color: string;
  icon?: string;
  mark: string;
  known: boolean;
}

export function resolveStore(platform: string, url: string): ResolvedStore {
  const host = hostOf(url);
  const store = (host && BY_HOST.find(row => host === row.host || host.endsWith(`.${row.host}`))?.store) || BY_NAME.get(norm(platform));
  if (store) return { id: store.id, name: store.name, color: store.color, icon: store.icon, mark: store.mark ?? store.name.slice(0, 2), known: true };
  const name = platform.trim() || host || 'Link';
  return { id: norm(name) || 'link', name, color: '8E8E93', mark: name.replace(/[^\p{L}\p{N}]/gu, '').slice(0, 2) || '↗', known: false };
}

/** The order links show in: the big services first, then as this list has them, then the unknown. */
export function storeRank(id: string) {
  const at = STORES.findIndex(store => store.id === id);
  return at < 0 ? STORES.length : at;
}
