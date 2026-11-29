/**
 * Genfire Clips — `client.clips` over `/v1/clips`: one long video becomes
 * ranked, captioned, reframed short clips.
 *
 * Two brains, one engine:
 *  - `brain: 'genfire'` (default): Genfire's model finds, judges and packages
 *    the clips. Billed per source minute (engine + brain).
 *  - `brain: 'agent'`: YOUR agent reads the Source Pack (`readSource` every
 *    page, `searchSource`, `frames`), writes Clip Specs and `submitSpecs`.
 *    Only the engine is billed.
 *
 * Drafts are free; `render` bills per final clip; `export` (free) returns a
 * clip's captions (SRT/VTT) or an editor timeline (Premiere/Resolve XML,
 * FCPXML) that relinks to the original source file. Price everything first with
 * `quote` (its `prices` are the live unit rates). Billable calls send an
 * Idempotency-Key — pass your own to make a retry return the same project
 * instead of a second charge. Accounts outside the `clipStudioV1` rollout get
 * an ordinary 404.
 *
 * B-roll: other footage placed in a clip. `addBroll` (free) takes a link, an
 * upload or a run; `generateBroll` makes one with AI at the video model's own
 * price (`quoteBroll` first). Place it as a split-screen `backdrop` (the
 * speaker on one half, the B-roll muted and looping on the other, captions on
 * the seam) per clip in a spec, with the `set_backdrop` edit op, or for every
 * clip with `options.backdrop`; or as `cutaways` at SOURCE ms (`set_cutaway`).
 * Rendering B-roll is free; a missing or unready item is skipped, never fatal.
 */

export const CLIP_ASPECTS = ['9:16', '1:1', '4:5', '16:9'] as const;
export const CLIP_LAYOUTS = ['auto', 'track', 'split', 'facecam_gameplay', 'screencast', 'fit_blur'] as const;
export const CLIP_CAPTION_PRESETS = [
  'bold-pop', 'clean', 'karaoke', 'boxed', 'neon', 'serif', 'minimal', 'gaming',
  'headline', 'cinematic', 'bubble', 'marker', 'impact', 'news',
  'redline', 'pastel', 'retro', 'loud', 'podcast', 'story',
] as const;
export const CLIP_CAPTION_POSITIONS = ['upper', 'middle', 'lower'] as const;
export const CLIP_CAPTION_EMPHASIS = ['keywords', 'active_word', 'none'] as const;
export const CLIP_LENGTHS = ['short', 'standard', 'long', 'any'] as const;
export const CLIP_GENRES = ['auto', 'podcast', 'interview', 'talking_head', 'gaming', 'sports', 'education', 'webinar', 'vlog'] as const;
export const CLIP_PLATFORMS = ['tiktok', 'youtube_shorts', 'instagram_reels', 'x'] as const;
export const CLIP_ZOOM_STYLES = ['off', 'cuts', 'dynamic'] as const;
/** The emoji the renderer has art for; a beat with any other emoji loses it (with a warning). */
export const CLIP_EMOJI = [
  '😂', '🤣', '😭', '😱', '🤯', '😳', '🥹', '😍', '🥰', '😎', '🤔', '🙄', '😤', '😡', '🥶', '🥵', '😬', '🫠', '🤫', '🤷',
  '🤝', '👏', '🙌', '💪', '🙏', '👀', '👇', '👉', '☝️', '✅', '❌', '⚠️', '🔥', '💯', '💰', '💸', '🤑', '📈', '📉', '🚀',
  '💡', '🎯', '🧠', '❤️', '💔', '⭐', '🏆', '🥇', '⏰', '⏳', '📱', '💻', '🎮', '🎤', '🎧', '🍕', '☕', '🌍', '🏠', '🚗',
  '✈️', '💀', '👑', '🎉', '⚡', '💥', '🔑', '📚', '💬', '🤖',
] as const;
export const CLIP_EXPORT_FORMATS = ['srt', 'vtt', 'fcpxml', 'premiere_xml'] as const;
/** Where a split-screen B-roll sits; the speaker takes the other half. */
export const CLIP_BROLL_POSITIONS = ['bottom', 'top'] as const;
/** AI B-roll: text to video, integer seconds, charged at the model's own credit price. */
export const CLIP_BROLL_AI = { model: 'minimax_h3_max_turbo', minSeconds: 5, maxSeconds: 10, defaultSeconds: 5 } as const;

export type ClipAspect = (typeof CLIP_ASPECTS)[number];
export type ClipLayout = (typeof CLIP_LAYOUTS)[number];
export type ClipCaptionPreset = (typeof CLIP_CAPTION_PRESETS)[number];
export type ClipCaptionPosition = (typeof CLIP_CAPTION_POSITIONS)[number];
export type ClipCaptionEmphasis = (typeof CLIP_CAPTION_EMPHASIS)[number];
export type ClipLength = (typeof CLIP_LENGTHS)[number];
export type ClipGenre = (typeof CLIP_GENRES)[number];
export type ClipPlatform = (typeof CLIP_PLATFORMS)[number];
export type ClipZoomStyle = (typeof CLIP_ZOOM_STYLES)[number];
export type ClipEmoji = (typeof CLIP_EMOJI)[number];
export type ClipExportFormat = (typeof CLIP_EXPORT_FORMATS)[number];
export type ClipBrollPosition = (typeof CLIP_BROLL_POSITIONS)[number];
export type ClipBrain = 'genfire' | 'agent';
export type ClipFinalQuality = '1080p' | '4k';

/** Where the video comes from: exactly one of these. */
export interface ClipSourceInput {
  /** A public link (YouTube, Vimeo, a direct MP4…). */
  url?: string;
  /** The asset_url of an upload (`createUpload`). */
  asset_url?: string;
  /** A completed Genfire video run. */
  run_id?: string;
}

export interface ClipCaptionsOptions {
  preset?: ClipCaptionPreset;
  position?: ClipCaptionPosition;
  emphasis?: ClipCaptionEmphasis;
  enabled?: boolean;
}

/**
 * Motion polish (free, deterministic). Defaults: zoom 'dynamic', the rest off.
 * zoom: 'off' = no punch-ins; 'cuts' = the framing alternates at every jump
 * cut; 'dynamic' = cuts + a short punch-in on emphasis beats.
 */
export interface ClipPolish {
  zoom?: ClipZoomStyle;
  /** Pop-up emoji on beats that carry one (CLIP_EMOJI only). */
  emoji?: boolean;
  /** A thin bar along the top edge. */
  progress_bar?: boolean;
  /** A soft whoosh on punch-ins, a pop on emoji. */
  sfx?: boolean;
}

/** An emphasis beat in SOURCE ms: a punch-in (`zoom`) and/or an emoji. `end_ms` bounds the punch (default: the phrase, 1.2–3 s). */
export interface ClipBeat {
  at_ms: number;
  end_ms?: number;
  zoom?: boolean;
  /** One of CLIP_EMOJI (shows when polish.emoji is on). */
  emoji?: ClipEmoji | string;
}

/** Split-screen B-roll: the speaker on one half, the B-roll (muted, looping) on the other, captions on the seam. */
export interface ClipBackdrop {
  broll_id: string;
  /** Where the B-roll sits. Default 'bottom'. */
  position?: ClipBrollPosition;
  /** Start inside the B-roll (ms). Omitted = a stable offset picked per clip. */
  offset_ms?: number;
}

/** A B-roll insert at SOURCE ms over the speaker's audio (it follows cuts, like beats). 0.5–15 s, at most 8 per clip. */
export interface ClipCutaway {
  at_ms: number;
  end_ms: number;
  broll_id: string;
  /** Start inside the B-roll (ms). Default 0. */
  offset_ms?: number;
}

export interface ClipOptions {
  /** 1–50 (Genfire brain). Default 10. */
  count?: number;
  length?: ClipLength;
  aspect?: ClipAspect;
  layout?: ClipLayout;
  captions?: ClipCaptionsOptions;
  hook_overlay?: boolean;
  remove_fillers?: boolean;
  genre?: ClipGenre;
  platform?: ClipPlatform;
  /** Direction in the user's words. */
  prompt?: string;
  /** Spoken language code or 'auto'. */
  language?: string;
  /** Only clip inside this window of the source (source-relative ms). For "process only part" of a video, use the top-level `range`. */
  range?: { start_ms: number; end_ms: number };
  /** Motion polish for every clip (a spec's own `polish` overrides it). */
  polish?: ClipPolish;
  /** Split-screen B-roll in every clip (a spec's own `backdrop` overrides it; null there = none). */
  backdrop?: { broll_id: string; position?: ClipBrollPosition };
}

/**
 * "Process only part": a window of the ORIGINAL video in ms. Leave `end_ms` out for
 * "to the end". Only that part is ingested and billed, and the source's transcript,
 * words and clip times count from `start_ms`. The API adapts odd windows (a short
 * one is widened, a long one cut, one covering the whole video is the whole video).
 */
export interface ClipProcessRange {
  start_ms?: number;
  end_ms?: number | null;
}

export interface CreateClipProjectRequest extends ClipSourceInput {
  /** An ingested source (no second engine charge). */
  source_id?: string;
  brain?: ClipBrain;
  options?: ClipOptions;
  /** Process (and bill) only this part of the video. With `source_id` it is the window inside that source to clip from. */
  range?: ClipProcessRange;
  rights_confirmed?: boolean;
  /** Bill a workspace (team) pool: the engine, the brain and this project's later finals. Needs teams:read and a spending role. */
  team_id?: string;
}

export interface ClipIngestRequest extends ClipSourceInput {
  language?: string;
  /** Ingest (and bill) only this part of the video. Another range of the same video is another source. */
  range?: ClipProcessRange;
  rights_confirmed?: boolean;
  /** Bill the engine charge to a workspace (team) pool. Needs teams:read and a spending role. */
  team_id?: string;
}

export interface ClipQuoteRequest {
  source_id?: string;
  duration_ms?: number;
  brain?: ClipBrain;
  /** Price only this part (the same range you will create with). An open end runs to the end of `duration_ms`. */
  range?: ClipProcessRange;
}

export interface ClipQuote {
  minutes: number;
  engine: number;
  brain: number;
  total: number;
  prices: { engine_minute: number; brain_minute: number; render_1080: number; render_4k: number; engine_minimum: number };
  note?: string;
}

/** 'removed': the video files are gone (deleted, or unused for 30 days); its projects keep their clips, drafts and finals. */
export type ClipSourceStatus = 'queued' | 'ingesting' | 'transcribing' | 'analyzing' | 'ready' | 'failed' | 'removed';

export interface ClipSource {
  id: string;
  status: ClipSourceStatus;
  title: string;
  duration_ms: number | null;
  width: number | null;
  height: number | null;
  language: string | null;
  progress: { pct: number; message: string };
  stats: { words: number; speakers: number; shots: number; pages: number; speech_wpm: number } | null;
  thumbnail_url: string | null;
  proxy_url: string | null;
  engine_credits: number;
  error: string | null;
  created_at: string;
  /** The part of the original video this source holds (null = all of it); its times count from `start_ms`. */
  range?: { start_ms: number; end_ms: number } | null;
  /** When the video files were removed (ISO), and why: 'user' (deleteSource) or 'idle' (unused for 30 days). */
  removed_at?: string | null;
  removed_reason?: 'user' | 'idle' | null;
  /** When an unused video's files will be removed (ISO); any use moves it. null unless ready. */
  keep_until?: string | null;
}

/** One page of the text view: `[HH:MM:SS.t A] words ‹w123›` per line, about 15 minutes of speech. */
export interface ClipSourcePage {
  source_id: string;
  page: number;
  pages: number;
  start_ms: number;
  end_ms: number;
  first_word: number;
  last_word: number;
  text: string;
}

export interface ClipSearchHit {
  word_index: number;
  start_ms: number;
  end_ms: number;
  speaker: string | null;
  line: string;
}

export interface ClipFrame {
  at_ms: number;
  url: string;
}

export type ClipFramesRequest =
  | { at_ms: number[] }
  | { start_ms: number; end_ms: number; count?: number };

/** A Clip Spec (clip-spec/1): what to cut and how to package it. Times are source ms. */
export interface ClipSpec {
  spec?: 'clip-spec/1';
  title: string;
  /** 1–10 source windows, played in order. */
  segments: Array<{ start_ms: number; end_ms: number; role?: 'cold_open' | 'body' }>;
  layout?: { template: ClipLayout; subject?: string };
  captions?: ClipCaptionsOptions;
  hook?: { text: string; seconds?: number } | null;
  hook_variants?: string[];
  /** `cuts`: SOURCE ranges deleted inside the segments (transcript edits). */
  cleanup?: { remove_fillers?: boolean; max_pause_ms?: number; cuts?: Array<{ start_ms: number; end_ms: number }> };
  /** Omit to let the engine place beats; an array (even []) means exactly these. */
  beats?: ClipBeat[];
  /** Overrides the project's polish for this clip (only the keys given). */
  polish?: ClipPolish;
  /** Caption corrections keyed by the word's SOURCE start ms; `w: ''` hides the word (the audio is unchanged). */
  word_fixes?: Array<{ at_ms: number; w: string }>;
  /** Split-screen B-roll for this clip; null = none (overrides options.backdrop); omitted = the project's. */
  backdrop?: ClipBackdrop | null;
  /** B-roll inserts (SOURCE ms). */
  cutaways?: ClipCutaway[];
  aspect?: ClipAspect;
  why?: { hook?: number; standalone?: number; payoff?: number; energy?: number; novelty?: number; note?: string };
  platform_caption?: string;
  hashtags?: string[];
}

export type ClipEditOp =
  | { op: 'trim'; start_ms: number; end_ms: number }
  | { op: 'nudge'; edge: 'start' | 'end'; delta_ms: number }
  | { op: 'set_hook'; text: string | null }
  | { op: 'set_title'; title: string }
  | { op: 'set_captions'; preset?: ClipCaptionPreset; position?: ClipCaptionPosition; emphasis?: ClipCaptionEmphasis; enabled?: boolean }
  | { op: 'set_layout'; template: ClipLayout; subject?: string }
  | { op: 'set_aspect'; aspect: ClipAspect }
  | { op: 'remove_fillers'; enabled: boolean }
  | { op: 'cold_open'; enabled: boolean }
  /** Delete the words in a SOURCE range inside the clip. */
  | { op: 'cut'; start_ms: number; end_ms: number }
  /** Bring back the cuts overlapping the window; every cut when both are omitted. */
  | { op: 'restore'; start_ms?: number; end_ms?: number }
  | ({ op: 'set_polish' } & ClipPolish)
  /** Add or change the beat within 0.6 s of at_ms; `zoom: false, emoji: null` removes it. */
  | { op: 'set_beat'; at_ms: number; zoom?: boolean; emoji?: ClipEmoji | string | null }
  /** Caption corrections: `w: ''` hides the word, `w: null` undoes an earlier fix. */
  | { op: 'fix_words'; fixes: Array<{ at_ms: number; w: string | null }> }
  /** Split-screen B-roll for this clip; `broll_id: null` = none. */
  | { op: 'set_backdrop'; broll_id: string | null; position?: ClipBrollPosition; offset_ms?: number }
  /** Add or replace the cutaway at at_ms (SOURCE ms; end default +3 s); `broll_id: null` removes the cutaways covering at_ms. */
  | { op: 'set_cutaway'; at_ms: number; end_ms?: number; broll_id: string | null; offset_ms?: number };

export interface ClipIssue { code: string; message: string; field?: string }

export interface ClipMedia {
  url: string;
  thumbnail_url: string | null;
  width: number;
  height: number;
  duration_ms: number;
}

export type ClipStatus = 'queued' | 'rendering' | 'draft_ready' | 'final_rendering' | 'final_ready' | 'failed';

export interface Clip {
  id: string;
  project_id: string;
  rank: number;
  percentile: number | null;
  status: ClipStatus;
  spec: ClipSpec;
  /** The verbatim words in the clip. */
  transcript: string;
  duration_ms: number;
  resolved_layout: string | null;
  draft: ClipMedia | null;
  final: (ClipMedia & { quality: ClipFinalQuality }) | null;
  approved: boolean | null;
  rev: number;
  error: string | null;
  warnings?: ClipIssue[];
}

export type ClipProjectStatus = 'waiting_source' | 'finding' | 'judging' | 'rendering' | 'ready' | 'awaiting_specs' | 'failed';

export interface ClipProject {
  id: string;
  source_id: string;
  title: string;
  brain: ClipBrain;
  status: ClipProjectStatus;
  stage: string;
  progress: { pct: number; message: string };
  counts: { candidates: number; clips: number; drafts: number; finals: number; failed: number; approved: number };
  credits: { engine: number; brain: number; renders: number };
  /** Seconds from the project's start to each milestone (present once reached). */
  timing?: { source_ready_s?: number; picks_s?: number; first_draft_s?: number; all_drafts_s?: number };
  source?: ClipSource;
  clips?: Clip[];
  next_step?: string;
  /** The project in the Genfire app. */
  app_url: string;
  error: string | null;
  created_at: string;
}

export interface ClipProjectSummary {
  id: string;
  title: string;
  status: ClipProjectStatus;
  stage: string;
  progress: { pct: number; message: string };
  brain: ClipBrain;
  source_id: string;
  source_title: string;
  source_duration_ms: number | null;
  thumbnail_url: string | null;
  counts: ClipProject['counts'];
  created_at: string;
}

export interface ClipSubmitResult {
  clips: Clip[];
  rejected: Array<{ index: number; errors: ClipIssue[] }>;
  warnings: Array<{ index: number; warnings: ClipIssue[] }>;
}

/** A clip's words for transcript editing (`GET …/clips/:clip_id/words`, free). Times are SOURCE ms. */
export interface ClipWords {
  /** The clip's rev these words describe: pass it as `ifRev` to `editClip`. */
  rev: number;
  /** `cut`: removed by an edit ('user') or by filler/pause cleanup ('cleanup'); `fixed`: the caption after a fix_words ('' = hidden). */
  words: Array<{ i: number; w: string; s: number; e: number; spk: string; cut: 'user' | 'cleanup' | null; fixed?: string }>;
  cuts: Array<{ start_ms: number; end_ms: number }>;
}

export type ClipBrollKind = 'upload' | 'url' | 'run' | 'ai';

/** A B-roll item in the caller's library (`/v1/clips/broll`). Light, free prep: a muted preview and a thumbnail, no transcript. */
export interface ClipBroll {
  id: string;
  status: ClipSourceStatus;
  title: string;
  kind: ClipBrollKind;
  duration_ms: number | null;
  width: number | null;
  height: number | null;
  thumbnail_url: string | null;
  /** The muted preview, for pickers. */
  preview_url: string | null;
  progress: { pct: number; message: string };
  /** AI B-roll: what was asked for and the generation run it waits on. */
  ai: { model: string; prompt: string; seconds: number; run_id: string | null } | null;
  error: string | null;
  created_at: string;
}

/** Footage to add: exactly one of url, asset_url, run_id. */
export interface AddClipBrollRequest extends ClipSourceInput {
  title?: string;
  rights_confirmed?: boolean;
}

export interface GenerateClipBrollRequest {
  /** What the footage shows, as a shot. At most 600 characters. */
  prompt: string;
  /** Integer seconds, CLIP_BROLL_AI.minSeconds–maxSeconds (default 5). */
  duration_s?: number;
  /** Price it only: nothing starts, nothing is charged. */
  quote_only?: boolean;
}

export interface GenerateClipBrollResult {
  /** What the generation costs (quote_only) or was charged. */
  credits: number;
  model?: string;
  /** null for a quote. */
  broll: ClipBroll | null;
}

/** A clip's export file, as text. */
export interface ClipExport {
  format: ClipExportFormat;
  /** The API's suggested name, e.g. `01-he-turned-down-40m.srt`. */
  file_name: string;
  content_type: string;
  body: string;
}

export interface ClipsRequestOptions {
  idempotencyKey?: string;
  signal?: AbortSignal;
  headers?: Record<string, string>;
}

export interface WaitForClipsOptions {
  /** Default 30 minutes. */
  timeoutMs?: number;
  /** Default 5 s. */
  pollIntervalMs?: number;
  signal?: AbortSignal;
  onProgress?: (status: string, progress: { pct: number; message: string } | undefined) => void;
}

/** The client's request function — `ClipsResource` borrows the client's auth, base URL and error handling. */
export type ClipsRequest = <T>(
  method: 'GET' | 'POST' | 'PATCH' | 'DELETE',
  path: string,
  options?: {
    query?: Record<string, string | number | undefined | null>;
    body?: unknown;
    idempotencyKey?: string;
    signal?: AbortSignal;
    headers?: Record<string, string>;
  }
) => Promise<T>;

/** The client's text request — GET a non-JSON body (an export file) with the same auth and errors. */
export type ClipsTextRequest = (
  path: string,
  options?: { query?: Record<string, string | number | undefined | null>; signal?: AbortSignal; headers?: Record<string, string> }
) => Promise<{ body: string; contentType: string; fileName: string | null }>;

/** Any spelling of an export format → the one the API takes (premiere, davinci, resolve, xml → premiere_xml; fcpx, finalcut → fcpxml; webvtt → vtt; else srt). */
export function clipExportFormat(value: unknown): ClipExportFormat {
  const v = String(value ?? '').toLowerCase().replace(/[^a-z0-9]/g, '');
  if ((CLIP_EXPORT_FORMATS as readonly string[]).includes(v)) return v as ClipExportFormat;
  if (/^(premiere|premierexml|xmeml|xml|davinci|resolve|fcp7)/.test(v)) return 'premiere_xml';
  if (/^(fcpx|finalcut|fcp)/.test(v)) return 'fcpxml';
  if (/^(webvtt|vtt)/.test(v)) return 'vtt';
  return 'srt';
}

const EXPORT_EXTENSION: Record<ClipExportFormat, string> = { srt: 'srt', vtt: 'vtt', fcpxml: 'fcpxml', premiere_xml: 'xml' };

const SOURCE_WORKING = new Set<string>(['queued', 'ingesting', 'transcribing', 'analyzing']);
const PROJECT_ACTIVE = new Set<string>(['waiting_source', 'finding', 'judging', 'rendering']);
const CLIP_RENDERING = new Set<string>(['queued', 'rendering', 'final_rendering']);

/** A B-roll item that is done preparing (ready or failed). */
export function isClipBrollSettled(b: Pick<ClipBroll, 'status'>): boolean {
  return !SOURCE_WORKING.has(b.status);
}

/** Nothing running: ready, failed, or waiting for your specs. */
export function isClipProjectSettled(p: Pick<ClipProject, 'status' | 'clips'>): boolean {
  return !PROJECT_ACTIVE.has(p.status) && !(p.clips ?? []).some((c) => CLIP_RENDERING.has(c.status));
}

function newKey(prefix: string): string {
  const uuid = (globalThis as any).crypto?.randomUUID?.();
  return `${prefix}_${typeof uuid === 'string' ? uuid : `${Date.now()}_${Math.random().toString(36).slice(2)}`}`;
}

const seg = (id: string) => encodeURIComponent(String(id));

async function sleep(ms: number, signal?: AbortSignal): Promise<void> {
  await new Promise<void>((resolve, reject) => {
    const t = setTimeout(resolve, ms);
    signal?.addEventListener('abort', () => { clearTimeout(t); reject(signal.reason ?? new Error('aborted')); }, { once: true });
  });
}

export class ClipsResource {
  constructor(private readonly request: ClipsRequest, private readonly requestText?: ClipsTextRequest) {}

  /** Price a job without starting anything (free). */
  quote(input: ClipQuoteRequest, options: ClipsRequestOptions = {}): Promise<ClipQuote> {
    return this.request<ClipQuote>('POST', '/clips/quote', { body: { brain: 'genfire', ...input }, signal: options.signal, headers: options.headers });
  }

  /**
   * Start a clip project (BILLS the engine per source minute, plus the brain
   * when `brain` is 'genfire'). Returns at once; follow it with `getProject` or
   * `waitForProject`. Pass `idempotencyKey` so a retry returns the same project.
   */
  createProject(input: CreateClipProjectRequest, options: ClipsRequestOptions = {}): Promise<ClipProject> {
    const key = options.idempotencyKey || newKey('sdk_clips');
    return this.request<ClipProject>('POST', '/clips/projects', {
      body: { brain: 'genfire', ...input, idempotency_key: key },
      idempotencyKey: key,
      signal: options.signal,
      headers: options.headers
    });
  }

  /** Ingest a video into a Source Pack without a project (BILLS the engine once; the same link returns the same source). */
  ingest(input: ClipIngestRequest, options: ClipsRequestOptions = {}): Promise<ClipSource> {
    return this.request<ClipSource>('POST', '/clips/sources', {
      body: input,
      idempotencyKey: options.idempotencyKey || newKey('sdk_clips'),
      signal: options.signal,
      headers: options.headers
    });
  }

  getSource(sourceId: string, options: ClipsRequestOptions = {}): Promise<ClipSource> {
    return this.request<ClipSource>('GET', `/clips/sources/${seg(sourceId)}`, { signal: options.signal, headers: options.headers });
  }

  /**
   * Delete a source's video files (the video, its transcript and pack). Its
   * projects keep their clips, drafts and finals; edits and new exports stop
   * (409 `source_not_ready`). Idempotent; returns the source, status 'removed'.
   */
  deleteSource(sourceId: string, options: ClipsRequestOptions = {}): Promise<ClipSource> {
    return this.request<ClipSource>('DELETE', `/clips/sources/${seg(sourceId)}`, { signal: options.signal, headers: options.headers });
  }

  /** One page of the transcript text view (1-based). A source that is not ready yet answers 409 `source_not_ready`. */
  readSource(sourceId: string, page = 1, options: ClipsRequestOptions = {}): Promise<ClipSourcePage> {
    return this.request<ClipSourcePage>('GET', `/clips/sources/${seg(sourceId)}/text`, { query: { page }, signal: options.signal, headers: options.headers });
  }

  /** Every page, in order. */
  async readAllPages(sourceId: string, options: ClipsRequestOptions = {}): Promise<ClipSourcePage[]> {
    const first = await this.readSource(sourceId, 1, options);
    const pages = [first];
    for (let n = 2; n <= first.pages; n += 1) pages.push(await this.readSource(sourceId, n, options));
    return pages;
  }

  searchSource(sourceId: string, q: string, params: { limit?: number } = {}, options: ClipsRequestOptions = {}): Promise<{ hits: ClipSearchHit[] }> {
    return this.request<{ hits: ClipSearchHit[] }>('GET', `/clips/sources/${seg(sourceId)}/search`, { query: { q, limit: params.limit }, signal: options.signal, headers: options.headers });
  }

  /** Still frames from a ready source (free): up to 12 `at_ms`, or a window. */
  frames(sourceId: string, input: ClipFramesRequest, options: ClipsRequestOptions = {}): Promise<{ frames: ClipFrame[] }> {
    const query = 'at_ms' in input
      ? { at_ms: input.at_ms.slice(0, 12).map((n) => Math.round(n)).join(',') }
      : { start_ms: input.start_ms, end_ms: input.end_ms, count: input.count };
    return this.request<{ frames: ClipFrame[] }>('GET', `/clips/sources/${seg(sourceId)}/frames`, { query, signal: options.signal, headers: options.headers });
  }

  /** A signed URL to the whole Source Pack JSON. */
  getSourcePack(sourceId: string, options: ClipsRequestOptions = {}): Promise<{ url: string; expires_at: string | null; version: string }> {
    return this.request('GET', `/clips/sources/${seg(sourceId)}/pack`, { signal: options.signal, headers: options.headers });
  }

  getProject(projectId: string, options: ClipsRequestOptions = {}): Promise<ClipProject> {
    return this.request<ClipProject>('GET', `/clips/projects/${seg(projectId)}`, { signal: options.signal, headers: options.headers });
  }

  listProjects(params: { limit?: number; cursor?: string } = {}, options: ClipsRequestOptions = {}): Promise<{ projects: ClipProjectSummary[]; next_cursor: string | null }> {
    return this.request('GET', '/clips/projects', { query: { limit: params.limit, cursor: params.cursor }, signal: options.signal, headers: options.headers });
  }

  /**
   * Rename a project and/or set its own split screen (free). Clips added later
   * follow `backdrop`; existing clips keep theirs (use `set_backdrop` on them).
   * `backdrop: null` turns it off. A B-roll id that isn't yours or isn't ready
   * is dropped with a `broll_unavailable` warning, never an error.
   */
  updateProject(
    projectId: string,
    patch: { title?: string; backdrop?: ClipBackdrop | null },
    options: ClipsRequestOptions = {},
  ): Promise<ClipProject> {
    return this.request<ClipProject>('PATCH', `/clips/projects/${seg(projectId)}`, { body: patch, signal: options.signal, headers: options.headers });
  }

  deleteProject(projectId: string, options: ClipsRequestOptions = {}): Promise<{ ok: true }> {
    return this.request('DELETE', `/clips/projects/${seg(projectId)}`, { signal: options.signal, headers: options.headers });
  }

  /**
   * Submit Clip Specs (free: drafts render at no charge). Up to 50 per call; a
   * longer list is sent in batches, with rejected/warning indexes kept relative
   * to the list you passed. Resubmit only rejected specs — an accepted spec
   * sent twice makes a duplicate clip.
   */
  async submitSpecs(projectId: string, specs: ClipSpec[], options: ClipsRequestOptions = {}): Promise<ClipSubmitResult> {
    const out: ClipSubmitResult = { clips: [], rejected: [], warnings: [] };
    for (let offset = 0; offset < specs.length; offset += 50) {
      const r = await this.request<ClipSubmitResult>('POST', `/clips/projects/${seg(projectId)}/specs`, {
        body: { specs: specs.slice(offset, offset + 50) },
        idempotencyKey: options.idempotencyKey ? (offset ? `${options.idempotencyKey}_${offset / 50}` : options.idempotencyKey) : newKey('sdk_clips'),
        signal: options.signal,
        headers: options.headers
      });
      out.clips.push(...(r.clips ?? []));
      out.rejected.push(...(r.rejected ?? []).map((x) => ({ ...x, index: x.index + offset })));
      out.warnings.push(...(r.warnings ?? []).map((x) => ({ ...x, index: x.index + offset })));
    }
    return out;
  }

  /**
   * Change one clip with ops applied in order; its draft re-renders for free. A nudge sent twice moves twice.
   * `ifRev`: only edit if the clip is still at that rev (from `words()` or the clip); otherwise a 409 `rev_mismatch`.
   */
  editClip(projectId: string, clipId: string, ops: ClipEditOp[], options: ClipsRequestOptions & { ifRev?: number } = {}): Promise<Clip> {
    const body: { ops: ClipEditOp[]; if_rev?: number } = { ops };
    if (options.ifRev !== undefined) body.if_rev = options.ifRev;
    return this.request<Clip>('POST', `/clips/projects/${seg(projectId)}/clips/${seg(clipId)}/edit`, { body, signal: options.signal, headers: options.headers });
  }

  /**
   * Every word of one clip (FREE) with its SOURCE start/end ms, speaker, cut state and caption fix,
   * plus the clip's `rev` and `cuts`. Use it before a `cut` (first word's `s` to last word's `e`)
   * or a `fix_words` (`at_ms` = the word's `s`), then send `ifRev: words.rev` with the edit.
   */
  words(projectId: string, clipId: string, options: ClipsRequestOptions = {}): Promise<ClipWords> {
    return this.request<ClipWords>('GET', `/clips/projects/${seg(projectId)}/clips/${seg(clipId)}/words`, { signal: options.signal, headers: options.headers });
  }

  /**
   * Render finals (BILLS per clip: `quote().prices.render_1080` / `render_4k`).
   * A clip already rendering, or delivered at that quality, is not charged again.
   */
  render(projectId: string, clipIds: string[], quality: ClipFinalQuality = '1080p', options: ClipsRequestOptions = {}): Promise<ClipProject> {
    return this.request<ClipProject>('POST', `/clips/projects/${seg(projectId)}/render`, {
      body: { clip_ids: clipIds, quality },
      idempotencyKey: options.idempotencyKey || newKey('sdk_clips'),
      signal: options.signal,
      headers: options.headers
    });
  }

  /**
   * Export one clip's edit (FREE: nothing renders, nothing is charged).
   * `srt` / `vtt`: the captions on the clip's own timeline, after every cut.
   * `premiere_xml` (Premiere Pro, DaVinci Resolve) / `fcpxml` (Final Cut Pro):
   * a timeline with the clip's cuts and output frame size that references the
   * ORIGINAL source file by name, so the editor relinks it on import (the
   * reframe stays in the rendered clip). Aliases such as 'premiere', 'resolve'
   * or 'fcpx' are accepted.
   */
  async export(projectId: string, clipId: string, format: ClipExportFormat | string = 'srt', options: ClipsRequestOptions = {}): Promise<ClipExport> {
    if (!this.requestText) throw new Error('This client cannot read export files: construct ClipsResource with a text request.');
    const fmt = clipExportFormat(format);
    const file = await this.requestText(`/clips/projects/${seg(projectId)}/clips/${seg(clipId)}/export`, { query: { format: fmt }, signal: options.signal, headers: options.headers });
    return { format: fmt, file_name: file.fileName || `${clipId}.${EXPORT_EXTENSION[fmt]}`, content_type: file.contentType, body: file.body };
  }

  // -- B-roll ---------------------------------------------------------------

  /** The caller's B-roll library, newest first (free). */
  listBroll(params: { limit?: number; cursor?: string } = {}, options: ClipsRequestOptions = {}): Promise<{ broll: ClipBroll[]; next_cursor: string | null }> {
    return this.request('GET', '/clips/broll', { query: { limit: params.limit, cursor: params.cursor }, signal: options.signal, headers: options.headers });
  }

  /**
   * Add B-roll from a link, an upload's asset_url or a run (FREE). Returns at
   * once; poll `getBroll` / `waitForBroll` until ready, then place it.
   */
  addBroll(input: AddClipBrollRequest, options: ClipsRequestOptions = {}): Promise<ClipBroll> {
    return this.request<ClipBroll>('POST', '/clips/broll', {
      body: input,
      ...(options.idempotencyKey ? { idempotencyKey: options.idempotencyKey } : {}),
      signal: options.signal,
      headers: options.headers
    });
  }

  /**
   * Generate B-roll with AI (BILLS at the video model's own price; `quote_only`
   * prices it and starts nothing). Quote first (`quoteBroll`) and confirm with
   * the user. Always keyed: pass `idempotencyKey` so a retry never bills twice.
   */
  generateBroll(input: GenerateClipBrollRequest, options: ClipsRequestOptions = {}): Promise<GenerateClipBrollResult> {
    return this.request<GenerateClipBrollResult>('POST', '/clips/broll/generate', {
      body: input,
      idempotencyKey: options.idempotencyKey || newKey(input.quote_only ? 'sdk_clips_quote' : 'sdk_clips'),
      signal: options.signal,
      headers: options.headers
    });
  }

  /** What `generateBroll` would charge (free; never rides a generation key). */
  quoteBroll(input: Omit<GenerateClipBrollRequest, 'quote_only'>, options: Omit<ClipsRequestOptions, 'idempotencyKey'> = {}): Promise<GenerateClipBrollResult> {
    return this.generateBroll({ ...input, quote_only: true }, { signal: options.signal, headers: options.headers });
  }

  getBroll(brollId: string, options: ClipsRequestOptions = {}): Promise<ClipBroll> {
    return this.request<ClipBroll>('GET', `/clips/broll/${seg(brollId)}`, { signal: options.signal, headers: options.headers });
  }

  /** Delete a B-roll item; clips that place it render without it. */
  deleteBroll(brollId: string, options: ClipsRequestOptions = {}): Promise<{ ok: true }> {
    return this.request('DELETE', `/clips/broll/${seg(brollId)}`, { signal: options.signal, headers: options.headers });
  }

  /** Poll a B-roll item until it is ready or failed. */
  async waitForBroll(brollId: string, options: WaitForClipsOptions = {}): Promise<ClipBroll> {
    const deadline = Date.now() + (options.timeoutMs ?? 15 * 60_000);
    let b = await this.getBroll(brollId, { signal: options.signal });
    while (!isClipBrollSettled(b)) {
      options.onProgress?.(b.status, b.progress);
      if (Date.now() + (options.pollIntervalMs ?? 5000) > deadline) throw new Error(`B-roll ${brollId} is still ${b.status} after the timeout; it keeps going — call waitForBroll again.`);
      await sleep(options.pollIntervalMs ?? 5000, options.signal);
      b = await this.getBroll(brollId, { signal: options.signal });
    }
    return b;
  }

  /** Poll a source until it is ready or failed. */
  async waitForSource(sourceId: string, options: WaitForClipsOptions = {}): Promise<ClipSource> {
    const deadline = Date.now() + (options.timeoutMs ?? 30 * 60_000);
    let s = await this.getSource(sourceId, { signal: options.signal });
    while (SOURCE_WORKING.has(s.status)) {
      options.onProgress?.(s.status, s.progress);
      if (Date.now() + (options.pollIntervalMs ?? 5000) > deadline) throw new Error(`Source ${sourceId} is still ${s.status} after the timeout; it keeps going — call waitForSource again.`);
      await sleep(options.pollIntervalMs ?? 5000, options.signal);
      s = await this.getSource(sourceId, { signal: options.signal });
    }
    return s;
  }

  /** Poll a project until nothing is running (ready, failed, or awaiting your specs). */
  async waitForProject(projectId: string, options: WaitForClipsOptions = {}): Promise<ClipProject> {
    const deadline = Date.now() + (options.timeoutMs ?? 30 * 60_000);
    let p = await this.getProject(projectId, { signal: options.signal });
    while (!isClipProjectSettled(p)) {
      options.onProgress?.(p.status, p.progress);
      if (Date.now() + (options.pollIntervalMs ?? 5000) > deadline) throw new Error(`Project ${projectId} is still ${p.status} after the timeout; it keeps going — call waitForProject again.`);
      await sleep(options.pollIntervalMs ?? 5000, options.signal);
      p = await this.getProject(projectId, { signal: options.signal });
    }
    return p;
  }
}
