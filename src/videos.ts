/**
 * The shorts, read from YouTube's own feed.
 *
 * Every one of these was made with CMeIn — the characters in them are generated, which is the
 * argument the films are making. So "is there a video about this" is a fair question to answer, and
 * answering it with a link to a 40-second film beats answering it with a paragraph.
 *
 * Source is the YouTube Data API when YOUTUBE_API_KEY is set, and the channel's RSS feed when it is
 * not or when the API fails. The feed needs no key, but it answers 404 for hours most nights
 * (roughly 00:00-08:00 UTC in the October 2026 logs), which left the list half a day stale. The API
 * costs two quota units a sync, about sixteen a day against a free allowance of 10,000. Not the
 * channel page, which answers a datacenter IP with a consent wall and a captcha.
 *
 * Its limit, and it is a real one: both sources are read for the **15 most recent** videos and
 * nothing older. So this tool searches the recent catalogue, not the whole channel, and says so
 * rather than implying it looked everywhere.
 */
import { count, index, score, terms, type Counted, type Index } from './bm25.js';
import { YOUTUBE_CHANNEL_ID } from './links.js';

const FEED = `https://www.youtube.com/feeds/videos.xml?channel_id=${YOUTUBE_CHANNEL_ID}`;
const API = 'https://www.googleapis.com/youtube/v3';
const API_KEY = process.env.YOUTUBE_API_KEY?.trim() || null;
// A channel's uploads playlist is its id with UC swapped for UU.
const UPLOADS = YOUTUBE_CHANNEL_ID.replace(/^UC/, 'UU');
const RECENT = 15;
const SYNC_EVERY_MS = Number(process.env.VIDEO_SYNC_MINUTES ?? 180) * 60_000;

type Source = 'api' | 'feed';

export type Video = {
  id: string;
  title: string;
  description: string;
  url: string;
  published: string | null;
  views: number | null;
  likes: number | null;
  counted: Counted;
};

let videos: Video[] = [];
let idx: Index = index([]);
let syncedAt: Date | null = null;
let syncedFrom: Source | null = null;
let lastError: string | null = null;

export function state() {
  return {
    videos: videos.length,
    videos_synced_at: syncedAt ? syncedAt.toISOString() : null,
    videos_source: syncedFrom,
    videos_last_error: lastError,
  };
}

const unescape = (s: string) =>
  s
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&(?:quot|#34);/g, '"')
    .replace(/&(?:apos|#39);/g, "'")
    .replace(/&amp;/g, '&');

const one = (block: string, tag: string): string | null => {
  const m = block.match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)</${tag}>`));
  return m?.[1] == null ? null : unescape(m[1]).trim();
};

const video = (
  id: string,
  title: string,
  description: string,
  published: string | null,
  views: number | null,
  likes: number | null,
): Video => ({
  id,
  title,
  description,
  // The /shorts/ form, because that is what these are and what the feed's own link says.
  url: `https://www.youtube.com/shorts/${id}`,
  published,
  views,
  likes,
  // The hashtags at the end of a description are the only topic labels these films carry, so
  // they go into the count with everything else rather than being stripped as noise.
  counted: count(description, title),
});

const asNumber = (s: string | undefined): number | null => (s == null ? null : Number(s));

/**
 * Google's error body names the reason (quotaExceeded, keyInvalid, ...). The request URL is never
 * part of the message, because it carries the key.
 */
const apiGet = async (path: string, params: Record<string, string>): Promise<any> => {
  const qs = new URLSearchParams({ ...params, key: API_KEY! });
  const res = await fetch(`${API}/${path}?${qs}`, {
    headers: { accept: 'application/json', 'user-agent': 'cmein-mcp' },
    signal: AbortSignal.timeout(30_000),
  });
  const body: any = await res.json().catch(() => null);
  if (!res.ok) {
    const reason = body?.error?.errors?.[0]?.reason ?? body?.error?.status ?? '';
    throw new Error(`YouTube API ${path} answered ${res.status}${reason ? ` (${reason})` : ''}`);
  }
  return body;
};

const fromApi = async (): Promise<Video[]> => {
  const list = await apiGet('playlistItems', {
    part: 'contentDetails',
    playlistId: UPLOADS,
    maxResults: String(RECENT),
  });
  const ids: string[] = (list?.items ?? [])
    .map((i: any) => i?.contentDetails?.videoId)
    .filter((id: unknown): id is string => typeof id === 'string');
  if (ids.length === 0) return [];

  const details = await apiGet('videos', { part: 'snippet,statistics', id: ids.join(',') });
  const byId = new Map<string, any>((details?.items ?? []).map((v: any) => [v.id, v]));

  // Kept in playlist order, newest first. videos.list does not promise to keep the order it was
  // asked in, and leaves out anything that is not public.
  const next: Video[] = [];
  for (const id of ids) {
    const v = byId.get(id);
    const title = v?.snippet?.title;
    if (!title) continue;
    next.push(
      video(
        id,
        title,
        v.snippet.description ?? '',
        v.snippet.publishedAt ?? null,
        asNumber(v.statistics?.viewCount),
        asNumber(v.statistics?.likeCount),
      ),
    );
  }
  return next;
};

const fromFeed = async (): Promise<Video[]> => {
  const res = await fetch(FEED, {
    headers: { accept: 'application/atom+xml', 'user-agent': 'cmein-mcp' },
    signal: AbortSignal.timeout(30_000),
  });
  if (!res.ok) throw new Error(`YouTube feed answered ${res.status}`);
  const xml = await res.text();

  const next: Video[] = [];
  for (const block of xml.split('<entry>').slice(1)) {
    const id = one(block, 'yt:videoId');
    const title = one(block, 'title') ?? one(block, 'media:title');
    if (!id || !title) continue;
    const views = block.match(/<media:statistics[^>]*views="(\d+)"/);
    const likes = block.match(/<media:starRating[^>]*count="(\d+)"/);
    next.push(
      video(
        id,
        title,
        one(block, 'media:description') ?? '',
        one(block, 'published'),
        asNumber(views?.[1]),
        asNumber(likes?.[1]),
      ),
    );
  }
  return next;
};

const fetchFrom = async (source: Source): Promise<Video[]> => {
  const next = source === 'api' ? await fromApi() : await fromFeed();
  if (next.length === 0) throw new Error(`no videos from the ${source}`);
  return next;
};

/** The API when there is a key, the feed when there is not or when the API fails. */
const fetchVideos = async (): Promise<{ next: Video[]; source: Source; apiError: string | null }> => {
  if (!API_KEY) return { next: await fetchFrom('feed'), source: 'feed', apiError: null };
  try {
    return { next: await fetchFrom('api'), source: 'api', apiError: null };
  } catch (e) {
    const apiError = String((e as Error)?.message ?? e);
    try {
      return { next: await fetchFrom('feed'), source: 'feed', apiError };
    } catch (feedError) {
      throw new Error(`${apiError}; ${String((feedError as Error)?.message ?? feedError)}`);
    }
  }
};

export async function sync(): Promise<void> {
  let result;
  try {
    result = await fetchVideos();
  } catch (e) {
    throw new Error(`video sync: ${String((e as Error)?.message ?? e)}`);
  }
  const { next, source, apiError } = result;

  videos = next;
  idx = index(next.map(v => v.counted));
  syncedAt = new Date();
  syncedFrom = source;
  // A sync that fell back to the feed still worked, but the key needs looking at, so the API's
  // failure stays visible on /health rather than being cleared by the feed's success.
  lastError = apiError ? `video sync: fell back to the feed: ${apiError}` : null;
}

export function startSyncing(): void {
  const run = () =>
    sync()
      .then(() => {
        console.log(`videos synced: ${videos.length} from the ${syncedFrom}`);
        if (lastError) console.error(lastError);
      })
      .catch(e => {
        lastError = String(e?.message ?? e);
        console.error(`video sync failed: ${lastError}`);
      });
  void run();
  setInterval(run, SYNC_EVERY_MS).unref();
}

export type Match = Omit<Video, 'counted'> & { score: number };

const strip = ({ counted, ...rest }: Video): Omit<Video, 'counted'> => rest;

/** The most recent films, newest first — what to show when there is no question to match. */
export function latest(limit = 5): Match[] {
  return videos.slice(0, limit).map(v => ({ ...strip(v), score: 0 }));
}

/**
 * The films that match a question. Empty when none do.
 *
 * Deliberately empty rather than quietly returning the newest instead: a caller handed three
 * unrelated films as if they were matches will present them as answers. Offering the latest is the
 * right fallback, but it has to be labelled as one, which is the tool's job and not this function's.
 */
export function search(question: string, limit = 3): Match[] {
  const q = terms(question);
  if (q.length === 0 || videos.length === 0) return latest(limit);

  const hits = videos
    .map(v => ({ v, s: score(v.counted, q, idx) }))
    .filter(x => x.s > 0)
    .sort((x, y) => y.s - x.s)
    .slice(0, limit);

  if (hits.length === 0) return [];
  return hits.map(({ v, s }) => ({ ...strip(v), score: Math.round(s * 100) / 100 }));
}
