import { ClipsResource } from './clips.js';
import { EmployeesResource, MemoryResource } from './employees.js';

export type FetchLike = (input: RequestInfo | URL, init?: RequestInit) => Promise<Response>;

export type GenFireScope =
  | '*'
  | 'account:read'
  | 'credits:read'
  | 'models:read'
  | 'runs:read'
  | 'batches:read'
  | 'batches:write'
  | 'webhooks:read'
  | 'webhooks:write'
  | 'images:write'
  | 'videos:write'
  | 'audio:write'
  | 'lipsync:write'
  | 'products:write'
  | 'workflows:read'
  | 'workflows:write'
  | 'reels:read'
  | 'reels:write'
  | 'social:read'
  | 'social:write'
  | 'adsmanage:read'
  | 'adsmanage:write'
  | 'uploads:write'
  | 'influencers:read'
  | 'influencers:write'
  | 'elements:read'
  | 'elements:write'
  | 'brands:read'
  | 'brands:write'
  | 'moodboards:read'
  | 'projects:read'
  | 'projects:write'
  | 'designs:read'
  | 'designs:write'
  | 'marketing:read'
  | 'teams:read'
  | 'tasks:read'
  | 'tasks:write'
  | 'agent:read'
  | 'agent:write'
  | 'employees:read'
  | 'employees:write'
  | 'memory:read'
  | 'memory:write'
  | 'shopify:read'
  | 'shopify:write'
  /** Edit, render and export your own timelines, clips, frames and documents — no AI generation. */
  | 'edits:write'
  /** Set spend limits on your connections and keys (lowering only, raising needs the web app). */
  | 'limits:write';

/**
 * A run's status. `deleted` is returned for a run deleted while it was being
 * read or waited on (it never comes back). A cancel reports `failed` with
 * `error.code: 'cancelled'`.
 */
export type RunStatus = 'queued' | 'processing' | 'completed' | 'failed' | 'deleted';

/**
 * Statuses a run never leaves. {@link GenFireClient.waitForRun} returns as
 * soon as it sees one, so a run deleted mid-wait ends the wait instead of
 * polling until the timeout. `cancelled`/`canceled` are included for canvas
 * runs and forward compatibility.
 */
export const TERMINAL_RUN_STATUSES: ReadonlySet<string> = new Set(['completed', 'failed', 'deleted', 'cancelled', 'canceled']);

/** True once a run (or canvas run) can no longer change. */
export function isTerminalRunStatus(status: string | null | undefined): boolean {
  return typeof status === 'string' && TERMINAL_RUN_STATUSES.has(status);
}
export type BatchStatus = 'queued' | 'processing' | 'completed' | 'failed' | 'partial';
export type BatchMode = 'workflow' | 'operation';
export type BatchItemStatus = 'queued' | 'processing' | 'completed' | 'failed';
export type WebhookEventType = 'run.completed' | 'run.failed' | 'batch.completed' | 'batch.failed' | 'agent.turn.completed';
export type WebhookStatus = 'active' | 'disabled';
export type WebhookDeliveryStatus = 'pending' | 'success' | 'failed';
export type CredentialType = 'api_key' | 'access_token';

export interface GenFireClientConfig {
  apiKey?: string;
  accessToken?: string;
  baseUrl?: string;
  fetch?: FetchLike;
  headers?: Record<string, string>;
}

export interface RequestOptions {
  idempotencyKey?: string;
  signal?: AbortSignal;
  headers?: Record<string, string>;
}

export interface ListRunsParams {
  status?: Exclude<RunStatus, 'deleted'>;
  capability?: string;
  /** Max rows to RETURN (1-100). Does not bound how far back `q` searches. */
  limit?: number;
  /**
   * Keyword search over the account's ENTIRE run history — matched server-side
   * against each run's prompt, topic, title, model and capability. All words
   * must match. This is how to find old work; `limit` never widens it.
   */
  q?: string;
  /** Continue from a previous page: pass its `next_cursor`, same filters. */
  starting_after?: string;
  /** ISO date (or ms epoch) lower bound on createdAt. */
  created_after?: string;
  /** ISO date (or ms epoch) upper bound on createdAt. */
  created_before?: string;
  /** Cap on how many records a keyword search may read (default 5000). */
  max_scan?: number;
  /** Only runs billed to this workspace pool — "what has the team made". */
  team_id?: string;
  /** Only runs filed into this project — "what is in this folder". */
  project_id?: string;
}

export interface ListBatchesParams {
  status?: BatchStatus;
  mode?: BatchMode;
  target?: string;
  limit?: number;
}

export interface ListWebhookDeliveriesParams {
  endpointId?: string;
  limit?: number;
}

export interface OAuthTokenRequest {
  clientId: string;
  clientSecret: string;
  scope?: string;
  baseUrl?: string;
  fetch?: FetchLike;
  signal?: AbortSignal;
}

export interface OAuthTokenResponse {
  access_token: string;
  token_type: 'Bearer';
  expires_in: number;
  scope: string;
}

export interface ApiErrorPayload {
  type: string;
  title: string;
  status: number;
  detail: string;
  code: string;
  request_id: string;
}

export class GenFireApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly type: string;
  readonly requestId: string | null;
  readonly payload: ApiErrorPayload | Record<string, unknown>;

  constructor(payload: ApiErrorPayload | Record<string, unknown>, fallbackStatus: number) {
    const detail = typeof (payload as ApiErrorPayload).detail === 'string'
      ? (payload as ApiErrorPayload).detail
      : `Genfire API request failed with status ${fallbackStatus}`;
    super(detail);
    this.name = 'GenFireApiError';
    this.status = typeof (payload as ApiErrorPayload).status === 'number'
      ? (payload as ApiErrorPayload).status
      : fallbackStatus;
    this.code = typeof (payload as ApiErrorPayload).code === 'string'
      ? (payload as ApiErrorPayload).code
      : 'request_failed';
    this.type = typeof (payload as ApiErrorPayload).type === 'string'
      ? (payload as ApiErrorPayload).type
      : 'about:blank';
    this.requestId = typeof (payload as ApiErrorPayload).request_id === 'string'
      ? (payload as ApiErrorPayload).request_id
      : null;
    this.payload = payload;
  }
}

export interface Account {
  id: string;
  object: 'account';
  display_name: string;
  email: string;
  plan: string;
  status: 'active';
  created_at: string;
  updated_at: string;
}

export interface CreditBalance {
  account_id: string;
  balance: number;
  currency: 'credits';
}

export interface ModelCapabilities {
  text_to_output: boolean;
  image_to_output: boolean;
  reference_images: boolean;
  source_video: boolean;
  motion_control: boolean;
  first_last_frame: boolean;
  /**
   * The flags below are served by `GET /v1/models` but postdate the six above,
   * so they are optional: a `Model` read from an older deployment will not
   * carry them, and `capabilities.x === true` is the only safe test.
   */
  /**
   * Image-to-video accepts an `end_image_url` the clip lands on (Kling O3 and
   * Kling 4.0 also take it beside references on their reference endpoints).
   */
  end_frame?: boolean;
  /** Accepts `reference_video_urls` / `reference_audio_urls`. */
  reference_media?: boolean;
  /** Accepts `camera_path` / `camera_trajectory`. */
  camera_trajectory?: boolean;
  /** The edit endpoint repaints only the white region of a `mask_url`. */
  masked_inpaint?: boolean;
  /** Accepts `keyframes` (images pinned to positions on the timeline). */
  keyframes?: boolean;
  /** Accepts `source_video_url` together with `reference_image_urls`. */
  video_to_video_reference?: boolean;
  /** Accepts `draft_cache_url` to re-render a draft at full quality. */
  draft_enhance?: boolean;
  /**
   * GENFIRE GENJUDO: the reference endpoint accepts `task` — motion transfer
   * (`reference`), video edit (`editing`) or continuation (`extension`).
   * Filter a model picker on this rather than hard-coding the alias.
   */
  video_task?: boolean;
  /**
   * The model takes `bitrate_mode` (`standard` | `high`) — Seedance 2.0 and
   * 2.0 Fast. False everywhere else (`video.seedance_2_5` and
   * `video.seedance_2_5_flash` included), where a
   * `bitrate_mode` you send has no effect and is ignored.
   */
  bitrate_mode?: boolean;
  /**
   * Draft mode: accepts `draft: true` (a 480p preview at the draft price)
   * whose final {@link GenFireClient.renderDraftFinal} renders — Seedance 2.5
   * (1080p or 4k) and Kling 4.5 Preview (`video.kling_v4_5`, 1080p only).
   * False on Seedance 2.5 Flash (`video.seedance_2_5_flash`).
   */
  draft?: boolean;
  /**
   * H3 Max Styles: accepts `video_style` (required there) and, on the `vhs`
   * look, `damage_level`. The legal values are the model's
   * `limits.video_styles` / `limits.damage_levels`.
   */
  video_styles?: boolean;
}

export interface Model {
  id: string;
  object: 'model';
  capability: string;
  name: string;
  description: string;
  status: 'available';
  is_default: boolean;
  limits: Record<string, unknown>;
  capabilities?: ModelCapabilities;
}

export interface PricingEntry {
  model: string;
  capability: string;
  unit: string;
  credits: number;
  operation_key: string;
  notes?: string;
}

export interface EstimateCostRequest {
  /** Model alias; optional when a marketing template selects its model. */
  model?: string;
  marketing_template_id?: string;
  marketing_format_id?: string;
  marketing_hook_id?: string;
  marketing_setting_id?: string;
  product_image_url?: string;
  avatar_image_url?: string;
  product_id?: string;
  avatar_id?: string;
  reference_video_urls?: string[];
  reference_audio_urls?: string[];
  reference_video_trims?: Array<{ index: number; start: number; end: number }>;
  /** A Genjudo video task, or a Nano Banana 3 perception map (see CreateImageGenerationRequest.task). */
  task?: 'reference' | 'editing' | 'extension' | NanoBanana3PerceptionTask;
  /** Alibaba Happy Wan: send what the generation will send (see CreateVideoGenerationRequest.mode). */
  mode?: string;
  /** Seedance 2.5 / Kling 4.5 draft: prices the 480p preview (see CreateVideoGenerationRequest.draft). */
  draft?: boolean;
  /** Happy Wan Prime 4K HDR: send what the generation will send (see CreateVideoGenerationRequest.hdr). */
  hdr?: boolean;
  /** Genjudo: send what the generation will send (see CreateVideoGenerationRequest.keep_source_audio). */
  keep_source_audio?: boolean;
  /** Genjudo "Match the clip" (see CreateVideoGenerationRequest.follow_source). */
  follow_source?: boolean;
  /**
   * Send exactly what the generation will send: on a one-clip
   * `video.seedance_2_5` / `video.seedance_2_5_flash` reference run the ratio decides whether an omitted
   * duration follows the clip (omitted / `'auto'` / the clip's own) or is 5 s, so it changes
   * the price — and a quote made without it is not spendable on a run with it.
   */
  aspect_ratio?: string;
  loras?: Array<{ id: string; scale?: number }>;
  keyframes?: Array<{ image_url: string; frame_index: number }>;
  draft_cache_url?: string;
  video_trim_start?: number;
  video_trim_duration?: number;
  dialogue?: Array<{ text: string; voice_id: string }>;
  composition_plan?: Record<string, unknown>;
  // Video
  resolution?: string;
  duration?: number;
  generate_audio?: boolean;
  /** Clips to price. `video.seedance_2_5` renders one video per request — a count above 1 is clamped to 1 and quoted as one. */
  count?: number;
  image_url?: string;
  source_video_url?: string;
  reference_image_urls?: string[];
  first_frame_url?: string;
  last_frame_url?: string;
  // Image
  quality?: string;
  /**
   * GPT Image 2.6: `gif` / `svg` price differently from `png` (see
   * CreateImageGenerationRequest). Seedream 5.5's `jpeg` prices as `png`.
   * Nano Banana 3's `svg` is its flat-priced layered SVG.
   */
  output_format?: 'png' | 'gif' | 'svg' | 'jpeg' | 'webp';
  /** GPT Image 2.6 GIF: frames asked (a GIF bills by the frames sent, at most 12). */
  frame_count?: number;
  /**
   * Nano Banana 3 price inputs — send exactly what the generation will send,
   * or the quote is not spendable on it: a `video_url` runs (and bills)
   * video-to-image, and each layer / object is a billed output.
   */
  video_url?: string;
  layers?: string[];
  num_layers?: number;
  objects?: string[];
  marked_image_url?: string;
  /** `POST /images/upscale`'s source, so a Nano Banana 3 upscale quote mirrors that body. */
  source_image_url?: string;
  /** Edit sources, as the generation sends them — their presence (and on some models their number) moves the price. */
  image_urls?: string[];
  /** Kling Image 4.0 (`image.kling_image_v4`): a series bills its image count (see CreateImageGenerationRequest.series). */
  series?: boolean;
  /**
   * Kling Image 4.0 elements (every element image is a billed input) or Kling
   * 4.0 video elements — send exactly what the generation will send, or the
   * quote is not spendable on it.
   */
  elements?: Array<{ frontal_image_url?: string; reference_image_urls?: string[]; video_url?: string; voice_id?: string }>;
  // 3D
  should_texture?: boolean;
  enable_pbr?: boolean;
  enable_rigging?: boolean;
  // Speech
  text?: string;
  character_count?: number;
  voice_id?: string;
  // Music / SFX
  duration_seconds?: number;
  music_length_ms?: number;
  include_details?: boolean;
  with_timestamps?: boolean;
  /** ElevenLabs music audio reference — its (≤30 s) seconds price on top of the song. */
  reference_audio_url?: string;
  // Lipsync
  audio_url?: string;
  audio_base64?: string;
}

export interface CostEstimate extends PriceQuote {
  object: 'cost_estimate';
  model: string;
  capability: string;
  /** Exact total credits that will be charged for this configuration. */
  credits: number;
  unit: string;
  breakdown: Record<string, unknown>;
}

/**
 * What a draft's final renders at. The API reads `2160p` as 4k and anything
 * else as 1080p; a Kling 4.5 draft's final is always 1080p (a `4k` ask renders 1080p).
 */
export type DraftFinalResolution = '1080p' | '4k';

/** Body of {@link GenFireClient.renderDraftFinal}. Everything else comes from the draft. */
export interface RenderDraftFinalRequest extends ProjectFileable {
  /** `1080p` (default) or `4k` (Seedance 2.5 only — Kling 4.5 finals are 1080p). A 4k final costs what a direct 4k render of the draft's request costs. */
  resolution?: DraftFinalResolution;
}

/** Options for {@link GenFireClient.estimateDraftFinal}. */
export interface EstimateDraftFinalOptions {
  /** The final to price: `1080p` (default) or `4k`. */
  resolution?: DraftFinalResolution;
  signal?: AbortSignal;
}

/** What {@link GenFireClient.estimateDraftFinal} returns. */
export interface DraftFinalEstimate {
  object: 'cost_estimate';
  model: string;
  capability: 'video_generation';
  /** Exact credits the final will reserve at {@link DraftFinalEstimate.resolution}. */
  credits: number;
  unit: string;
  breakdown: Record<string, unknown>;
  /** The resolution this price is for. */
  resolution?: DraftFinalResolution;
  /** The draft's video id (what a run id resolves to). */
  draft_video_id: string;
  /** The draft's run id, when you passed one. */
  draft_run_id: string | null;
  /** ISO timestamp after which the draft can no longer be finished. */
  expires_at: string;
}

export interface Workflow {
  id: string;
  object: 'workflow';
  name: string;
  description: string;
  status: 'available';
  input_schema: Record<string, unknown>;
  output_schema: Record<string, unknown>;
}

export interface RunError {
  code: string;
  message: string;
}

/** Live pipeline progress, present on GET /v1/runs/:id while a faceless-reel
 *  run is processing (derived from the reel's stage checkpoints). */
export interface RunProgress {
  /** 0–100 share of the pipeline completed. */
  percent: number;
  /** Short label of the stage currently running, e.g. "Generating visuals 3/8". */
  label: string;
  /** 0-based index of the current stage. */
  step_index: number;
  /** Total number of stages. */
  step_count: number;
  stages: Array<{ key: string; label: string; status: 'done' | 'active' | 'pending' }>;
}

/**
 * The `output` of a completed video run (`createVideoGeneration`,
 * `renderDraftFinal`, lip sync). Read it as `run.output as VideoOutput`.
 */
export interface VideoOutput {
  /** The finished video, on Genfire storage. */
  video_url: string;
  /** A small preview frame for galleries. */
  thumbnail_url?: string | null;
  /** The video's library id. */
  video_id?: string | null;
  /**
   * A still of the final frame at the video's resolution, for chaining the
   * next shot — pass it as the next `createVideoGeneration` call's
   * `image_url` (start frame). Present on completed videos when available;
   * absent otherwise. Always a Genfire storage URL.
   */
  last_frame_url?: string;
  [key: string]: unknown;
}

export interface Run {
  id: string;
  object: 'run';
  status: RunStatus;
  capability: string;
  endpoint: string;
  model: string | null;
  request_id: string;
  input_summary: Record<string, unknown> | null;
  /** Capability-specific; null until completed. Video runs: {@link VideoOutput}. */
  output: Record<string, unknown> | null;
  usage: Record<string, unknown> | null;
  error: RunError | null;
  resource_id: string | null;
  /**
   * @deprecated Always `null` — kept on the type so existing code still
   * compiles. Use `id` (and `request_id`) to refer to a run.
   */
  provider_request_id: string | null;
  progress?: RunProgress;
  created_at: string;
  updated_at: string;
  completed_at: string | null;
}

export interface RunOutput {
  id: string;
  object: 'run_output';
  status: RunStatus;
  capability: string;
  output: Record<string, unknown> | null;
  error: RunError | null;
  completed_at: string | null;
}

export interface Batch {
  id: string;
  object: 'batch';
  mode: BatchMode;
  target: string;
  status: BatchStatus;
  total_items: number;
  completed_items: number;
  failed_items: number;
  concurrency: number;
  input_summary: Record<string, unknown> | null;
  output: Record<string, unknown> | null;
  error: RunError | null;
  created_at: string;
  updated_at: string;
  completed_at: string | null;
}

export interface BatchItem {
  id: string;
  object: 'batch_item';
  batch_id: string;
  /** Stable position in the submitted array. Never renumbered by a retry. */
  index: number;
  /** The label you submitted, echoed back. Null when you sent none. */
  custom_id: string | null;
  /** How many times this item has been run. 0 on the first attempt. */
  attempt: number;
  target: string;
  status: BatchItemStatus;
  run_id: string | null;
  input_summary: Record<string, unknown> | null;
  output: Record<string, unknown> | null;
  error: RunError | null;
  created_at: string;
  updated_at: string;
  completed_at: string | null;
}

export interface BatchWithItems extends Batch {
  items: BatchItem[];
}

export interface WebhookEndpoint {
  id: string;
  object: 'webhook_endpoint';
  url: string;
  description: string | null;
  status: WebhookStatus;
  events: WebhookEventType[];
  signing_secret_preview: string;
  created_at: string;
  updated_at: string;
  last_delivery_at: string | null;
}

export interface WebhookEndpointWithSecret extends WebhookEndpoint {
  signing_secret: string;
}

export interface WebhookDelivery {
  id: string;
  object: 'webhook_delivery';
  endpoint_id: string;
  event_type: WebhookEventType;
  run_id: string | null;
  batch_id: string | null;
  status: WebhookDeliveryStatus;
  attempt_count: number;
  max_attempts: number;
  response_status: number | null;
  response_body: string | null;
  last_error: string | null;
  request_headers: Record<string, string>;
  created_at: string;
  updated_at: string;
  last_attempt_at: string | null;
  next_attempt_at: string | null;
  delivered_at: string | null;
}

export interface ListResponse<T> {
  object: 'list';
  data: T[];
  /** More rows exist below `next_cursor` (run listings). */
  has_more?: boolean;
  /** Pass as `starting_after` to continue exactly where this page stopped. */
  next_cursor?: string | null;
  /** Run search: everything newer than this instant was examined. Null means
   *  the search reached the account's first generation. */
  scanned_through?: string | null;
  /** Run search: the keyword was matched server-side, across full history. */
  search_applied?: boolean;
}

export interface InfluencerMention {
  handle: string;
  influencer_id: string;
}

/** The map `image.nano_banana_3_perception` makes (its `task`). */
export type NanoBanana3PerceptionTask = 'metric_depth' | 'surface_normals' | 'instance_segmentation';

/**
 * Nano Banana 3's public model ids. `generate` also edits (images on it run
 * the edit endpoint), renders the layered SVG with `output_format: 'svg'` and
 * video-to-image with a `video_url`; the others are its dedicated endpoints.
 */
export const NANO_BANANA_3_MODELS = {
  generate: 'image.nano_banana_3',
  svg: 'image.nano_banana_3_svg',
  upscale: 'image.nano_banana_3_upscale',
  layers: 'image.nano_banana_3_layers',
  segment: 'image.nano_banana_3_segment',
  perception: 'image.nano_banana_3_perception',
  videoToImage: 'image.nano_banana_3_video_to_image',
} as const;

export interface CreateImageGenerationRequest extends TeamBillable, ProjectFileable, Quotable {
  /**
   * What to make or change. May be `''` on the Nano Banana 3 utilities
   * (`image.nano_banana_3_layers` / `_segment` / `_perception` / `_upscale`),
   * which work on `image_url` / `image_urls` and only take it as steering.
   */
  prompt: string;
  /**
   * Image model alias (`listModels()`); omitted, the catalog default. E.g.
   * `image.kling_image_v4` — Kling Image 4.0: up to 8K, a coherent `series`,
   * and edits steered by `image_urls` + `elements`.
   *
   * `image.nano_banana_3` — Nano Banana 3: up to 8K, `background`, a masked
   * edit, a layered SVG (`output_format: 'svg'`, also `image.nano_banana_3_svg`)
   * or an image made from a video (`video_url`, also
   * `image.nano_banana_3_video_to_image`). Its utilities work on a picture:
   * `image.nano_banana_3_layers` (3–6 full-canvas PNG layers, index 0 the
   * clean background), `image.nano_banana_3_segment` (transparent cutouts),
   * `image.nano_banana_3_perception` (a depth / normals / instance map) and
   * `image.nano_banana_3_upscale` (1–14 images to 2K / 4K / 8K, one output
   * each). Every one is priced per output and tier — quote it with
   * `estimateCost`.
   *
   * `image.muse_image_2` — Meta Muse Image 2: any ratio from 1:4 to 4:1 (an
   * unlisted one is written as whole numbers, an out-of-range one clamped),
   * 1–10 images a request, edits from 1–10 `image_urls`. `image.muse_image`
   * is the first version.
   */
  model?: string;
  /**
   * `image.kling_image_v4` takes auto | 1:1 | 16:9 | 9:16 | 4:3 | 3:4 | 3:2 |
   * 2:3 | 21:9 (default auto); any other ratio snaps to the nearest.
   */
  aspect_ratio?: string;
  /**
   * Images to make: 1–4 on every model but `image.kling_image_v4`, which
   * makes 1–9 independent images (more render 9) or, with `series: true`, a
   * set of 2–10 (default 4; 1 renders 2), and `image.muse_image_2` (1–10).
   * Each image is billed.
   */
  count?: number;
  /**
   * `image.kling_image_v4` only: `true` makes ONE coherent set of related
   * images, returned in order (storyboards, product sets, one character
   * across scenes) — `count` is the set size. `false` / omitted makes
   * independent images. Other models ignore it.
   */
  series?: boolean;
  /**
   * `image.kling_image_v4` only: up to 7 subjects (a character, a product)
   * kept consistent — each a `frontal_image_url` plus 1–3
   * `reference_image_urls` (other angles; a lone frontal is used as its own
   * view, more than 3 keep the first 3). Cite them in the prompt as
   * `@Element1`, `@Element2`, …. Elements alone (no `image_url`) still run
   * the edit path. `image_urls` + `elements` are 10 at most (elements are
   * kept first, extra images trimmed); every element image is billed as an
   * input. Other image models ignore it.
   */
  elements?: Array<{ frontal_image_url: string; reference_image_urls?: string[] }>;
  /** Single source image to edit. Use `image_urls` for multi-image edits. */
  image_url?: string;
  /**
   * Up to 14 source image URLs for a multi-image edit. Supported by
   * image.gpt_image_2, Seedream, Qwen Image 2, the Nano Banana family,
   * image.ideogram_v4_5 and image.ideogram_v4_6 (the first is the source, up
   * to 4 more are references; 3 with a mask); Grok uses at most the first 3. `image.ideogram_vector`
   * reads up to 5 as references for a new SVG (the first is the primary).
   * `image.krea_3` reads up to 8 (the first is the source) and bills each one.
   * `image.minimax_h3_image` / `image.minimax_h3_image_highspeed` read up to
   * 16 (cited in the prompt as Image 1, Image 2, … in order) and bill each one.
   * `image.kling_image_v4` reads up to 10 together with `elements` (cited as
   * `@Image1`, `@Image2`, …); input images add to the price (quote it with
   * `estimateCost`).
   * Routes through the model's edit variant.
   */
  image_urls?: string[];
  /**
   * Quality tier. `image.gpt_image_2` accepts low | medium | high | auto and
   * prices them as a multiplier (low 1x, medium 6x, high 22x); so do the
   * `image.gpt_image_25_*` tiers. `image.gpt_image_26_*` price on their own
   * ladder (low 4x, medium 20x, high 22x — 2.6 renders more at low and
   * medium); xhigh / max run as high.
   * `image.grok_imagine_2` accepts low | medium ONLY, priced as two separate
   * base rates. `image.ideogram_v4_5` and `image.ideogram_vector` accept
   * low | medium | high, each tier its own price (`image.ideogram_vector`'s
   * high costs more with reference images). `image.ideogram_v4_6` accepts
   * very_low | low | medium | high, each tier its own price; `very_low` is
   * 4.6's alone (the cheapest drafts, rendered at 2K at most). Unset
   * generates (and bills) medium on all of them.
   */
  quality?: 'very_low' | 'low' | 'medium' | 'high' | 'auto';
  /**
   * Output resolution. `image.grok_imagine_pro` and `image.grok_imagine_2`
   * accept 1K | 2K on BOTH text-to-image and edit (4K is rejected).
   * image.nano_banana_2, image.nano_banana_2_1 and image.nano_banana_pro accept
   * 1K | 2K | 4K on both paths too. `image.ideogram_v4_5` accepts 1K | 2K,
   * defaults to 2K, and charges the same for both. `image.ideogram_v4_6`
   * accepts 1K | 2K | 4K (default 2K; 1K and 2K cost the same, 4K costs
   * more); 4K is text-to-image only — edits and `very_low` run at 2K.
   * `image.krea_3` accepts
   * 1K | 2K, defaults to 1K, and 2K costs 4x. `image.seedream_v55` accepts
   * 1K | 1.5K | 2K | 3K (default 2K; 4K runs at 3K), priced per tier —
   * 1.5K and 3K are refused on every other model.
   * `image.minimax_h3_image` / `image.minimax_h3_image_highspeed` accept
   * 1K | 2K | 4K (default 2K); 1K and 2K cost the same, 4K costs more.
   * `image.kling_image_v4` accepts 2K | 4K | 8K (default 2K; 1K renders 2K),
   * priced per tier — quote it with `estimateCost`. `image.nano_banana_3`
   * accepts 1K | 2K | 4K | 8K (default 1K; 2K on its layers / segment /
   * perception ids; its upscale takes 2K | 4K | 8K, default 2K), priced per
   * tier. Each model's set is `limits.resolutions` in `listModels()`.
   */
  resolution?: '1K' | '1.5K' | '2K' | '3K' | '4K' | '8K';
  /**
   * Ideogram 4.5 / 4.6 edits only (`image.ideogram_v4_5` or
   * `image.ideogram_v4_6` with `image_url` / `image_urls`). `high` is
   * Ideogram's Precise Edit: it changes only what the prompt names and keeps
   * every other pixel intact (4.5 keeps the source's size; 4.6 downscales a
   * source above the 2K tier, ~4 MP). `regular` (default) is a normal edit.
   * Same price either way. Any other model returns 400
   * `edit_precision_unsupported`; a request without a source image returns
   * 400 `edit_precision_requires_source_image`.
   */
  edit_precision?: 'regular' | 'high';
  /**
   * GPT Image 2.6 only (`image.gpt_image_26_flare` / `image.gpt_image_26_sunburst`).
   * `png` (default) is a normal image; `gif` an animated GIF and `svg` a
   * vector file — each makes ONE output per run (`count` folds to 1). An SVG
   * with source images renders the edit, then vectorizes it (billed as the
   * edit plus the vectorizer). jpeg / webp run as png; other models ignore it.
   * `image.seedream_v55` reads `png` (default) or `jpeg` (same price; with
   * `background: 'transparent'` it saves png). `image.nano_banana_3` reads
   * `png` (default) | `jpeg` | `webp`, or `svg` — ONE layered, editable SVG
   * plus a PNG preview, at a flat price (`count` folds to 1).
   */
  output_format?: 'png' | 'gif' | 'svg' | 'jpeg' | 'webp';
  /** GPT Image 2.6 GIF only: frames, 2–16 asked (default 9). At most 12 fit fal's pixel budget, so 13–16 are sent and billed as 12. */
  frame_count?: number;
  /** GPT Image 2.6 GIF only: milliseconds per frame, 20–2000 on a 10 ms grid (default 200). */
  frame_duration_ms?: number;
  /**
   * GPT Image 2.6 only: how much the model plans before drawing — `high`
   * (default) reads dense text and complex layouts best, `low` is fastest.
   * No extra charge.
   */
  reasoning_effort?: 'low' | 'medium' | 'high';
  /** OpenAI's name for `reasoning_effort`; an explicit `reasoning_effort` wins. */
  complexity?: 'low' | 'medium' | 'high';
  /**
   * GPT Image 2.6 edits only: a transparent PNG of annotations (arrows,
   * circles, notes) that steers the edit of the first source image. Resized
   * to that image server-side. With a `mask_url` the mask wins and the markup
   * is dropped (noted on the response); without a source image it is dropped.
   */
  markup_image_url?: string;
  /**
   * Seedream 5.5 (`image.seedream_v55`), Ideogram 4.6
   * (`image.ideogram_v4_6`) and Nano Banana 3 (`image.nano_banana_3`) only.
   * `transparent` returns a PNG with an alpha
   * channel (logos, stickers, cut-outs); `opaque` always fills the
   * background; `auto` (default) lets the model decide. Same price; other
   * models ignore it, and so does an Ideogram 4.6 Precise Edit
   * (`edit_precision: 'high'`). The run output echoes it.
   */
  background?: 'auto' | 'transparent' | 'opaque';
  /**
   * Masked inpaint: a black-and-white mask the size of the source — white is
   * repainted, black kept. Needs `image_url`; only models with
   * `capabilities.masked_inpaint` read it (`image.nano_banana_3` among them),
   * the rest return 400 `model_lacks_mask_support`.
   */
  mask_url?: string;
  /**
   * `image.nano_banana_3` (or `image.nano_banana_3_video_to_image`): make the
   * image from this video — a file up to 15 MB or a YouTube link;
   * `image_urls` add references. Changes the price (quote it).
   */
  video_url?: string;
  /**
   * `image.nano_banana_3_layers` only: 3–6 ordered layer descriptions, the
   * first the clean background, split from `image_url`. Each layer is a
   * billed output; fewer than 3 usable fall back to `num_layers`, more than 6
   * keep the first 6.
   */
  layers?: string[];
  /** `image.nano_banana_3_layers` without `layers`: 3–6 (default 4; clamped). */
  num_layers?: number;
  /**
   * `image.nano_banana_3_segment` only: things to cut out of `image_url`,
   * one transparent PNG each, each billed. Up to 10 (more are left out).
   * One of `objects` / `marked_image_url` / `prompt` names the target.
   */
  objects?: string[];
  /** `image.nano_banana_3_segment`: `original` (default) keeps each cutout in place on the full canvas; `centered` centers it. */
  placement?: 'original' | 'centered';
  /** `image.nano_banana_3_segment`: a copy of `image_url` with a red box or arrow on what to cut out. */
  marked_image_url?: string;
  /** `image.nano_banana_3_perception`: the map made from `image_url` (default `metric_depth`). */
  task?: NanoBanana3PerceptionTask;
  /** `image.nano_banana_3_perception` with `task: 'instance_segmentation'`: the category to map, e.g. `'people'`. */
  target?: string;
  /**
   * Optional `[{ handle, influencer_id }]`. When supplied, the model auto-switches
   * to its edit variant and the influencer's reference photos are injected as
   * conditioning. Currently a single mention per request is supported.
   */
  mentions?: InfluencerMention[];
  /**
   * Optional brand id (`GET /v1/brands`). Grounds the generation server-side:
   * the brand's product images are attached as references and its
   * colors/style/voice are prepended to the prompt. Composes with
   * `moodboard_id` — brand identity leads, moodboard aesthetic follows.
   */
  brand_id?: string;
  /**
   * Optional moodboard id (`GET /v1/moodboards`, or a board shared with you).
   * Styles the generation server-side: the board's composed style fragment is
   * prepended to the prompt and its exemplar images attached as edit sources.
   * Requires the `moodboards:read` scope in addition to `images:write`.
   */
  moodboard_id?: string;
  /**
   * How hard the moodboard steers (only meaningful with `moodboard_id`):
   * `subtle` = style text only, `balanced` (default) = text + up to 3
   * exemplar refs, `strong` = text + as many exemplars as fit under the
   * 14-image cap.
   */
  moodboard_strength?: 'subtle' | 'balanced' | 'strong';
}

export type InfluencerStatus = 'draft' | 'ready' | 'archived';
export type InfluencerSourceType = 'uploaded' | 'generated';

export interface Influencer {
  id: string;
  object: 'influencer';
  handle: string;
  display_name: string;
  status: InfluencerStatus;
  source_type: InfluencerSourceType;
  preview_url: string | null;
  created_at: string;
  updated_at: string;
}

/**
 * Appearance spec for creating an influencer FROM SCRATCH (no photos).
 * `gender`, `heritage` and `age` form the identity block that anchors the
 * generated person; `prompt` is optional free-text detail.
 */
export interface InfluencerAppearance {
  /** e.g. "woman", "man". */
  gender: string;
  /** Race/ethnicity, e.g. "korean", "black", "latina". */
  heritage: string;
  /** Age range. */
  age: '18-21' | '21-25' | '25-30' | '30-40' | '40+';
  /** Optional free-text descriptor, e.g. "freckles, platinum bob, green eyes, editorial look". */
  prompt?: string;
}

export interface CreateInfluencerOptions {
  /**
   * Short @-mention handle (letters, digits, underscores), e.g. `maya`.
   * Lowercased; unique per account. This is the influencer's only name — the
   * `display_name` in responses is derived from it ("sarah_j" → "Sarah J").
   */
  handle: string;
  /**
   * FROM-PHOTOS mode. 1–8 absolute https URLs of reference photos (clone a real
   * person). At least one should show a clear, front-facing face. Provide this
   * OR `appearance`, not both.
   */
  photoUrls?: string[];
  /**
   * FROM-SCRATCH mode. Generate a brand-new person from described traits (no
   * photos). Provide this OR `photoUrls`, not both.
   */
  appearance?: InfluencerAppearance;
  /** Idempotency key. Reusing it collapses retries into one creation (and one credit charge). */
  idempotencyKey?: string;
  signal?: AbortSignal;
}

/**
 * A reusable named image element (a prop — product, logo, object) referenced in
 * a video prompt by `@handle`. Unlike an influencer it's a single flat image;
 * creation is synchronous and free (no generation).
 */
export interface Element {
  id: string;
  object: 'element';
  handle: string;
  name: string;
  image_url: string;
  thumbnail_url: string | null;
  source_type: string;
  aspect_ratio: string | null;
  created_at: string;
  updated_at: string;
}

export interface BrandColor {
  hex: string;
  role: 'primary' | 'secondary' | 'background' | 'text' | 'accent' | 'cta';
}

export interface BrandFont {
  name: string;
  role: 'heading' | 'body';
  source: 'google-fonts' | 'custom';
  google_fonts_url: string | null;
}

export interface BrandVoice {
  tone_adjectives: string[];
  formality: number;
  target_audience: string;
  value_props: string[];
  taglines: string[];
  words_to_use: string[];
  words_to_avoid: string[];
  summary: string;
}

export interface BrandProduct {
  id: string;
  object: 'brand_product';
  name: string;
  description: string | null;
  images: string[];
  price: string | null;
  /** ISO currency code when found (USD/EUR/…). */
  currency: string | null;
  source_url: string | null;
  /** Key selling points extracted from the page copy. */
  usps: string[];
  /** Product category / collection (e.g. "Skincare", "Serums"). */
  category: string | null;
  /** Manufacturer/brand name as scraped (may differ from the brand entity). */
  brand_name: string | null;
  /** SKU / product code. */
  sku: string | null;
  /** Availability, e.g. "InStock", "OutOfStock". */
  availability: string | null;
  /** Structured specs (dimensions, materials, ingredients, weight…). */
  attributes: Array<{ name: string; value: string }>;
  /** Purchasable variants (sizes/colors). */
  variants: Array<{ name: string; price?: string | null; sku?: string | null; available?: boolean | null; image_url?: string | null }>;
  /** Aggregate rating 0-5 when present. */
  rating: number | null;
  /** Number of reviews when present. */
  review_count: number | null;
}

export interface Brand {
  id: string;
  object: 'brand';
  name: string;
  tagline: string | null;
  description: string | null;
  website_url: string;
  logo_url: string | null;
  icon_url: string | null;
  colors: BrandColor[];
  fonts: BrandFont[];
  voice: BrandVoice | null;
  style: string | null;
  default_language: string | null;
  default_country: string | null;
  screenshots: Array<{ kind: 'desktop' | 'desktop_full' | 'mobile'; url: string }>;
  image_urls: string[];
  status: 'ingesting' | 'ready' | 'failed';
  products?: BrandProduct[];
  created_at: string;
  updated_at: string;
}

export interface CreateElementOptions {
  /** Human-friendly name, e.g. `Red Bottle`. Also the in-prompt phrase ("the Red Bottle") when the @handle resolves. */
  name: string;
  /** Absolute https URL of the element image. Upload local files with `uploadFile()` first and pass the `asset_url`. */
  imageUrl: string;
  /** Short @-mention handle (letters, digits, underscores), e.g. `redbottle`. Lowercased; auto-derived from `name` if omitted; unique per account. */
  handle?: string;
  /** Optional aspect ratio of the image, e.g. `1:1`, `9:16`. Informational only. */
  aspectRatio?: string;
  signal?: AbortSignal;
}

export interface Voice {
  /** Pass this as `voice_id` to createSpeech(). Cloned voices look like `clone_<id>`. */
  id: string;
  object: 'voice';
  name: string;
  /** `cloned` = a voice you cloned; `stock` = a built-in ElevenLabs voice. */
  type: 'cloned' | 'stock';
  /** Which voice family the id belongs to. Informational; `type` is what to branch on. */
  provider: string;
  preview_url: string | null;
  created_at: string | null;
}

export interface ListVoicesOptions {
  /** Set to true to also include built-in ElevenLabs stock voices. */
  includeStock?: boolean;
  signal?: AbortSignal;
}

export interface CreateGameGenerationRequest {
  /** What game to build — or, with `game_id`, the change to make. */
  prompt: string;
  /** Iterate on an existing game: its `game_id` from a prior generation. Re-generates in place at the same `play_url`. */
  game_id?: string;
  /** Codegen model alias (e.g. `claude-opus-5-6`, `gpt-6.2-sol`). Defaults to `claude-fable-5-2`. */
  model?: string;
  /** Up to 16 asset URLs (images / GLB / audio) to wire into the game. */
  asset_urls?: string[];
  /** Build with realtime multiplayer via the Genfire relay. */
  multiplayer?: boolean;
}

export interface PublishGameResponse {
  id: string;
  object: 'game';
  is_public: boolean;
}

/**
 * A video output resolution. Each model takes its own subset (`limits.resolutions`
 * in `listModels()`); the named values are the common ones, and `'4k_hdr'` is
 * Happy Wan Prime's 4K HDR. Any other string a model lists is accepted as is.
 */
export type VideoResolution = '480p' | '720p' | '1080p' | '4k' | '4k_hdr' | (string & {});

export interface CreateVideoGenerationRequest extends TeamBillable, ProjectFileable, Quotable {
  /** The prompt. The `video.happy_wan*` models (both tiers) take up to 25,000 characters. */
  prompt: string;
  model?: string;
  /**
   * Default `16:9` — except on `video.seedance_2_5` / `video.seedance_2_5_flash` with exactly ONE
   * `reference_video_urls` clip and `task` `reference` / omitted / `editing`,
   * where an omitted ratio follows the clip (`auto`). On a one-clip reference
   * run a ratio other than `'auto'` or the clip's own also stops the LENGTH following the clip.
   */
  aspect_ratio?: string;
  /**
   * Seconds. Default 5. On `video.seedance_2_5` / `video.seedance_2_5_flash`, `'auto'` means the same as
   * omitting it — never a length the model picks: with exactly ONE
   * `reference_video_urls` clip, `task` `reference` / omitted and
   * `aspect_ratio` omitted, `'auto'` or the clip's own ratio, it follows the
   * clip's own length —
   * whole seconds, rounded UP, 4–30 — billed on that length (as an edit
   * is); otherwise 5 s. Kling 4.5 Preview (`video.kling_v4_5`) takes 3–45
   * whole seconds (out-of-range lengths are clamped). Meta Muse Video 2
   * (`video.muse_video_2` / `_edit` / `_extend`) takes 4–30 whole seconds
   * (clamped); its Edit with no duration runs its source's length, and on its
   * Extend it is the length of the NEW clip.
   */
  duration?: number;
  /**
   * Output resolution (e.g. '480p', '720p', '1080p', '4k'). Supported values and pricing are per-model — see `resolutions` in the model's `limits` from `listModels()`. Higher resolutions cost more credits.
   * Alibaba Happy Wan defaults to 720p: `video.happy_wan` / `_edit` / `_extend` render 480p / 720p / 1080p (a 2k / 4k ask renders and bills 1080p);
   * the Prime tier (`video.happy_wan_prime` / `_edit` / `_extend`) also renders `'4k'` and `'4k_hdr'` (4K HDR — the same as `'4k'` with `hdr: true`).
   * Meta Muse Video 2 (`video.muse_video_2` / `_edit` / `_extend`) renders 720p only: any other value renders (and bills) 720p.
   */
  resolution?: VideoResolution;
  /**
   * Happy Wan Prime only, with 4k (`video.happy_wan_prime` / `_edit` / `_extend`):
   * `true` beside `resolution: '4k'` renders 4K HDR, billed at its own rate —
   * the same render as `resolution: '4k_hdr'`. Without 4k, or on any other
   * model, it has no effect. Send it on the estimate too, so the quote prices the same render.
   */
  hdr?: boolean;
  image_url?: string;
  /**
   * Last frame the clip lands on, paired with `image_url` for image-to-video:
   * the video interpolates from the start image to this one. Supported by every
   * model whose `capabilities.endFrame` is true in `listModels()` — the Seedance
   * (2.0 all tiers, 2.5, 2.5 Flash), Kling V3/O3/2.6/4.0/4.5, and Hailuo 03 / Hailuo 02 Standard
   * families. Sending it to another model, or without `image_url`, is a 400 —
   * except Kling 4.0 (`video.kling_v4`, not Flash), which also takes it beside
   * `reference_image_urls` / `reference_video_urls` / `elements` with or
   * without a start frame (each frame counts toward its 10 images; frames that
   * push a full pool over leave the last reference images out) — and Alibaba
   * Happy Wan (`video.happy_wan`), where a last frame ALONE is image-to-video
   * and beside references it rides as the next reference image — and Meta
   * Muse Video 2 (`video.muse_video_2*`), which pins no end frame: it is sent
   * as the next reference image (`@ImageN` after `reference_image_urls`),
   * alone or beside anything.
   */
  end_image_url?: string;
  /**
   * Reference images for reference-to-video mode. The cap is per model
   * (`limits.max_reference_images` in `listModels()`): up to 9 on most models,
   * 50 on the `video.happy_wan*` models (none on their `_extend` ids, which take reference clips only), 20 on the `video.muse_video_2*` models (cited `@Image1`, …; Edit and Extend included), 30 on `video.seedance_2_5`, 10 on `video.seedance_2_5_flash`, the `video.wan_3*` tiers and both Gemini
   * Omni Flash tiers. Cite them in the prompt as `Image 1`, `Image 2`, …
   * (Hailuo 03, Wan 3.0, Happy Wan) or `@Image1`, `@Image2`, … (Seedance). On
   * `video.seedance_2_5` / `video.seedance_2_5_flash` an `image_url` sent alongside any reference media is
   * not animated as a start frame: it is appended after these images as the
   * next `@ImageN` (a 400 only when the image pool is already full) — send
   * `image_url` without reference media to animate a frame. On H3 Max Recast
   * (`video.hailuo_03_max_recast`) they are the new CAST and REQUIRED: 1–4
   * photos, one per person, replacing the main people in `source_video_url`
   * left to right (400 `reference_image_urls_required` with none). On H3 Max
   * Relight (`video.hailuo_03_max_relight`) the ONE entry is the LIGHTING
   * image — a sphere render of the target light — and REQUIRED (a lone
   * `image_url` beside the source is taken as it).
   */
  reference_image_urls?: string[];
  /**
   * Reference CLIPS — Seedance, Hailuo 03, Wan 3.0 and Gemini Omni Flash 1.1 / 1.2
   * only (`limits.max_reference_videos` in `listModels()`):
   * - up to 3 on `video.hailuo_03`, `video.hailuo_03_max`, the
   *   `video.seedance_2_0*` models, `video.gemini_omni_flash_v12` (15 s each)
   *   and `video.gemini_omni_flash_v11`; up to 3
   *   on `video.hailuo_03_max_insert` (15 s total), where they guide the
   *   inserted scene;
   * - up to 10 on `video.seedance_2_5`: each 2–30 s after any trim, 30 s
   *   COMBINED across the pool, duplicate URLs de-duplicated. `task`
   *   `editing` / `extension` take EXACTLY one clip, and an edit clip must
   *   run at least 4 s;
   * - up to 5 on `video.seedance_2_5_flash`, under the same 2.5 rules;
   * - up to 5 on `video.wan_3` / `video.wan_3_prime` (15 s total);
   * - up to 10 on `video.happy_wan` / `video.happy_wan_prime` (2–45 s each,
   *   45 s total — a longer pool is cut to fit); up to 9 beside the source on
   *   their `_edit` / `_extend` ids, cited from `Video 2`;
   * - up to 5 on Meta Muse Video 2 (`video.muse_video_2`): each at least 4 s
   *   (a shorter clip is held to 4 s), 30 s total (cut to fit); clips make the
   *   run a video-to-video edit / reference, billed per input second. Up to 4
   *   beside the source on `video.muse_video_2_edit` (from `@Video2`); none on
   *   `video.muse_video_2_extend`.
   * Cite them as `Video 1`, `Video 2`, … (Hailuo 03, Wan 3.0, Happy Wan) or `@Video1`,
   * `@Video2`, … (Seedance, Muse Video 2).
   */
  reference_video_urls?: string[];
  /**
   * Optional per-clip time windows for `reference_video_urls` — "use seconds
   * 3–8 of the second clip" → `[{ index: 1, start: 3, end: 8 }]`. `index` is
   * 0-based into `reference_video_urls` (or name the clip by `url`); seconds.
   * Only the window is sent (cut server-side, audio kept). Must fit the model's
   * per-clip cap (3s Omni Flash 1.1, 15s Hailuo 03 / Wan 3.0 — 15s total across
   * the Wan pool — 30s Seedance 2.0, 2–30 s on Seedance 2.5 / 2.5 Flash where every window
   * shares the 30 s pool) or the request is a 400
   * `invalid_reference_video_trims`.
   */
  reference_video_trims?: Array<{ index?: number; url?: string; start: number; end: number }>;
  /**
   * Reference AUDIO — Seedance, Hailuo 03 and Wan 3.0 only
   * (`limits.max_reference_audio` in `listModels()`): up to 3 on
   * `video.hailuo_03`, `video.hailuo_03_max` and the `video.seedance_2_0*`
   * models (2–15 s each); up to 10 on `video.seedance_2_5` (2–30 s each,
   * ≤ 15 MB each, 30 s combined); up to 5 on `video.seedance_2_5_flash`
   * (same rules); up to 5 on `video.wan_3` /
   * `video.wan_3_prime` (15 s total); up to 10 on the `video.happy_wan*`
   * models (where an Edit source counts as the visual reference; none on
   * their `_extend` ids, which take reference clips only); up to 5 on the
   * `video.muse_video_2*` models (the first 30 s of each is used; cited
   * `@Audio1`, …). Cite them in the prompt as `Audio 1`, …
   * (Hailuo 03, Wan 3.0) or `@Audio1`, … (Seedance, Muse Video 2). This is how an on-camera
   * character gets a consistent voice — e.g. "the woman in Image 1 speaks with
   * the voice in Audio 1". Cannot be the only reference: pair it with at least
   * one reference image or video (400 `invalid_reference_audio_urls`).
   */
  reference_audio_urls?: string[];
  /**
   * Whether to include generated audio when the model supports it (default
   * true). On a one-clip Genjudo run see `keep_source_audio`: sending
   * `generate_audio` yourself switches that default off. Ignored where sound
   * is always generated (Kling 4.0 / 4.5, Muse Video 2).
   */
  generate_audio?: boolean;
  /**
   * Output ENCODE quality: 'standard' or 'high'. 'high' requests a larger,
   * higher-quality file at no extra credit cost. Declared by
   * `video.seedance_2_0` and `video.seedance_2_0_fast`; on every other model
   * (`video.seedance_2_5`, `video.seedance_2_5_flash`, `video.seedance_2_0_mini`, every non-Seedance
   * model — `capabilities.bitrate_mode` is false) it has no effect and is
   * ignored, whichever value you send. Any value other than `'standard'` /
   * `'high'` is a 400 `invalid_bitrate_mode`. Filter on
   * `capabilities.bitrate_mode` in `listModels()`.
   */
  bitrate_mode?: 'standard' | 'high';
  /**
   * GENFIRE GENJUDO — motion transfer and video edit. `video.seedance_2_5` and
   * its faster, cheaper 480p / 720p tier `video.seedance_2_5_flash` only
   * (`capabilities.video_task` in `listModels()`); any other model is a 400
   * `unsupported_task`.
   *
   * - `'reference'` (also what an omitted `task` runs) — MOTION TRANSFER. The
   *   clip in `reference_video_urls` supplies the motion; the stills in
   *   `reference_image_urls` supply who or what performs it. With exactly ONE
   *   clip the run matches it by default: an omitted `aspect_ratio` is `auto`
   *   (the clip's frame) and an omitted duration is the clip's own length,
   *   billed on the clip as measured — unless you send a ratio other than `'auto'` or the clip's own.
   *   Send a duration or a ratio to set it yourself.
   * - `'editing'` — VIDEO EDIT. The clip itself is re-lit / swapped / cleaned
   *   up, with any replacement subject in `reference_image_urls`. The output
   *   follows the SOURCE, so the model coerces both `aspect_ratio` and
   *   `duration` to auto — do not send them. The clip must run at least 4 s.
   * - `'extension'` — continue the clip past its last frame. No clip defaults:
   *   `aspect_ratio` is coerced to auto; `duration` is yours (default 5 s).
   *
   * `'editing'` and `'extension'` take EXACTLY one `reference_video_urls` clip
   * (400 `task_requires_reference_video` with none; a second clip is a 400).
   * Cite every reference in the prompt — `@Video1` is the first clip,
   * `@Image1` the first still. Pre-written prompts for both modes:
   * {@link GenFireClient.listGenjudoPresets}.
   */
  task?: 'reference' | 'editing' | 'extension';
  /**
   * Alibaba Happy Wan only — Higgsfield's grammar, one id plus a mode. On
   * `video.happy_wan` / `video.happy_wan_prime`: `'generate'` (the default —
   * text / image / references, the mode following the media),
   * `'video_edit'` or `'video_extend'` with `source_video_url`, which run
   * that tier's Edit / Extend exactly as `video.happy_wan[_prime]_edit` /
   * `_extend` would. Meta Muse Video 2 (`video.muse_video_2`) reads the same
   * values, running `video.muse_video_2_edit` / `_extend`. An unknown value
   * keeps the main row (never a 400); an explicit `_edit` / `_extend` id wins.
   * Ignored by every other model.
   */
  mode?: 'generate' | 'video_edit' | 'video_extend' | (string & {});
  /**
   * GENFIRE GENJUDO — keep the CLIP'S OWN SOUND. `video.seedance_2_5` (or
   * `video.seedance_2_5_flash`) with a
   * `reference_video_urls` clip, `task` `reference` / omitted / `editing`
   * (ignored on `extension`, whose new seconds have no source sound, and when
   * no clip is sent). The clip
   * is sent to the model silent and its own soundtrack (the same trim window)
   * is laid back under the render; `generate_audio` is forced false.
   *
   * DEFAULTS TO TRUE with exactly one clip when you send neither
   * `generate_audio` nor `keep_source_audio` — but not when
   * `reference_audio_urls` is sent or the clip has no audio track. Send
   * `false` (or `generate_audio: true`) for a generated soundtrack instead. Any non-Genjudo
   * model is a 400 `unsupported_genjudo_option`.
   */
  keep_source_audio?: boolean;
  /**
   * GENFIRE GENJUDO "Match the clip" — `video.seedance_2_5` (or
   * `video.seedance_2_5_flash`), `task`
   * `reference` with a clip: the output frame and length follow the clip, so a
   * motion-transfer prompt that reads like an edit ("replace the person in
   * @Video1…") runs instead of being refused. It REPLACES any `duration` you
   * send with the clip's own length (whole seconds, rounded up, 4–30) —
   * that is what bills — and an `aspect_ratio` other
   * than `'auto'` or the clip's own stops it following. With one clip and no `aspect_ratio` / `duration` the
   * server already does this. Dropped where it does not apply; any
   * non-Genjudo model is a 400 `unsupported_genjudo_option`.
   */
  follow_source?: boolean;
  /**
   * DRAFT — `video.seedance_2_5` and `video.kling_v4_5` (Kling 4.5 Preview)
   * only (`capabilities.draft` in `listModels()`); any other model —
   * `video.seedance_2_5_flash` included — is a 400 `unsupported_draft`. `true`
   * renders a 480p PREVIEW (`resolution` is ignored): Seedance 2.5 billed at
   * the 480p price (text-, image- and reference-to-video, `task` included),
   * Kling 4.5 on its own draft rate (`kling_v4_5_480p`; 5.25 credits/s by
   * default vs 21 at 1080p). When it looks right,
   * {@link GenFireClient.renderDraftFinal} with this run's id renders the SAME
   * shot natively, at what a direct render of it costs — Seedance 2.5 in 1080p
   * (or 4k) for 7 days from the draft's creation, Kling 4.5 in 1080p only for
   * 1 hour after it finishes (`output.draft_expires_at`) — as many times as you
   * like. On Kling 4.5 `resolution: '480p'`
   * without `draft` is NOT a draft: it renders (and bills) 1080p.
   */
  draft?: boolean;
  /**
   * H3 Max Styles (`video.hailuo_03_max_styles`) only — and REQUIRED there
   * (400 `video_style_required`): the baked-in look the prompt is rendered in.
   * `vhs` camcorder tape, `retro_toon_70s` 1970s cel animation, `low_poly`
   * flat-shaded retro 3D, `hand_drawn` pencil animation, `16bit_pixel` pixel
   * art. Any other model is a 400 `unsupported_video_style`.
   */
  video_style?: VideoStyle;
  /**
   * With `video_style: 'vhs'` only: how worn the tape looks. Omit for the
   * model default (`'medium'`); any other style or model is a 400
   * `unsupported_damage_level`.
   */
  damage_level?: VideoDamageLevel;
  /**
   * The clip to edit, extend, restyle, recast or relight. REQUIRED on the
   * source-video-only models — `video.hailuo_03_max_extend`,
   * `video.hailuo_03_max_3d`, `video.hailuo_03_max_insert`,
   * `video.hailuo_03_max_recast` and `video.hailuo_03_max_relight` (400
   * `source_video_url_required` without it).
   * H3 Max Recast keeps the clip's motion, camera, cuts and sound and swaps its
   * people for the `reference_image_urls` photos: the clip must run 5–30 s
   * (no single shot over 15 s), the output has its length and framing (no
   * `duration` / `aspect_ratio`), `prompt` is optional (pass `''`) and it is
   * billed per second of the clip as measured server-side — an unreadable
   * clip is a 422 `source_video_unreadable`, never a guessed charge.
   * H3 Max Relight keeps the clip's people, motion, camera and sound and
   * changes its light: at least ~2.4 s (over 15 s runs its first 15 s), no
   * `prompt` (ignored) and no `duration`, billed per second of the clip the
   * same way.
   * On `video.kling_v4` / `video.kling_v4_flash` it switches the run to the
   * Kling 4.0 video EDIT (3–30 s source; Flash 3–20 s): the output follows the
   * source's length unless `duration` is sent, the source counts as input
   * seconds, and a `reference_video_trims` entry keyed by the source's `url`
   * picks its window.
   * REQUIRED on Alibaba Happy Wan Edit (`video.happy_wan_edit` /
   * `video.happy_wan_prime_edit`, or `mode: 'video_edit'`: `prompt`
   * required, the output runs the source's length — no `duration` /
   * `aspect_ratio`) and Extend (`video.happy_wan_extend` /
   * `video.happy_wan_prime_extend`, or `mode: 'video_extend'`: `duration` is
   * the NEW segment, 2–45 s, and only that segment comes back; it takes
   * reference CLIPS only — image and audio references are left out). Prime is
   * Alibaba's faster tier, with the same inputs, and the only one that
   * renders `'4k'` / `'4k_hdr'`. The source is
   * `Video 1` and shares the 45 s clip pool; `video_trim_start` /
   * `video_trim_duration` (or a `reference_video_trims` entry keyed by its
   * `url`) window it; every input clip's seconds bill on top of the output.
   * REQUIRED on Meta Muse Video 2 Edit (`video.muse_video_2_edit`, or
   * `mode: 'video_edit'`: the clip to change, cited `@Video1`, `prompt`
   * required; `reference_video_urls` follow from `@Video2`, 5 clips and 30 s
   * together — cut to fit, a clip under 4 s is held to 4 s; no `duration` =
   * the source's length) and Extend (`video.muse_video_2_extend`, or
   * `mode: 'video_extend'`: the clip to continue — only its last 30 s are
   * read; `duration` is the NEW clip, 4–30 s, and only that clip comes back;
   * image and audio references allowed). Both bill output + input clip
   * seconds. On `video.muse_video_2` a source clip joins the reference clips.
   */
  source_video_url?: string;
  /**
   * H3 Max Insert (`video.hailuo_03_max_insert`) only — and REQUIRED there with
   * `insert_resume_time` (400 `insert_window_required`): the second of
   * `source_video_url` where the NEW scene begins, ≥ 1.625 and ≤ 60. The run
   * returns the whole edited clip (lead-in, new scene, then the source from
   * the resume point); `duration` (5–13) is the new scene's length and the
   * only seconds billed. Any other model is a 400 `unsupported_insert_window`.
   */
  insert_start_time?: number;
  /**
   * H3 Max Insert only, REQUIRED there: where the original footage picks up
   * again — later than `insert_start_time`, ≤ 60 and before the clip ends
   * (400 `invalid_insert_window` otherwise; the source is measured first).
   */
  insert_resume_time?: number;
  /**
   * H3 Max Insert only: grade the new scene to the source (default `true`).
   * Any other model is a 400 `unsupported_color_match`.
   */
  color_match?: boolean;
}

/**
 * H3 Max Styles looks. Mirrors the backend seam
 * (backend/src/lib/models/h3MaxStyles.ts, H3_MAX_STYLE_IDS), which this
 * package cannot import — change them together.
 */
export type VideoStyle = 'vhs' | 'retro_toon_70s' | 'low_poly' | 'hand_drawn' | '16bit_pixel';

/** VHS tape wear for `video_style: 'vhs'` (H3_MAX_DAMAGE_LEVELS in the same seam). */
export type VideoDamageLevel = 'light' | 'medium' | 'heavy';

export interface CreateLipsyncGenerationRequest extends TeamBillable, ProjectFileable, Quotable {
  /** Source video. Required for every model except the photo-input `lipsync.h3_max_lipsync`. */
  video_url?: string;
  /** Photo to animate. Required for (and only accepted by) `lipsync.h3_max_lipsync`. */
  image_url?: string;
  /** `lipsync.h3_max_lipsync` only. Default `768P`; `1080P` bills 2x, `2K` 4x. */
  resolution?: '480P' | '768P' | '1080P' | '2K';
  /** `lipsync.h3_max_lipsync` only: transcribe the audio to guide the mouth shapes. */
  enable_transcription?: boolean;
  audio_url?: string;
  audio_base64?: string;
  audio_file_name?: string;
  title?: string;
  description?: string;
  sync_mode?: 'cut_off' | 'loop' | 'bounce' | 'silence' | 'remap';
  model?: string;
  duration?: number;
}

export interface DialogueLine {
  text: string;
  /** A stock ElevenLabs voice id (cloned `clone_*` voices are not supported in dialogue). On the Gemini TTS models, a prebuilt voice name. */
  voice_id: string;
  /** Gemini TTS only — delivery direction for this line (not spoken). */
  style_instructions?: string;
}

export interface CreateSpeechRequest extends TeamBillable, ProjectFileable, Quotable {
  /** The line to speak. Required unless `dialogue` is provided. */
  text?: string;
  /**
   * Voice id. Required for ElevenLabs models (stock voice id or a cloned
   * `clone_<id>`). For `speech.seed_audio_1_0` it is OPTIONAL and takes a
   * Seed preset name (e.g. `vivi_mixed_en_zh_ja_es_id`) instead.
   * `speech.seed_audio_1_5` has NO preset voices: it is ignored there (with a
   * note in `output.notes`) — describe the voice in `text` or pass
   * `audio_urls` reference clips.
   */
  voice_id?: string;
  /**
   * Text to Dialogue (Eleven v4, `speech.elevenlabs_dialogue_v4`, implied
   * when present; pass `model: 'speech.elevenlabs_dialogue_v3'` for v3):
   * ordered multi-speaker lines rendered as ONE file with matched prosody.
   * ≤10 distinct voices, ≤2000 characters total; audio tags allowed.
   * Replaces `text` + `voice_id`.
   */
  dialogue?: DialogueLine[];
  /**
   * Defaults to `speech.elevenlabs_v4_turbo` (v4 audio tags at low latency,
   * 10,000 chars); omitted with longer text, a `speed` other than 1, or an
   * account-cloned ElevenLabs voice it runs on `speech.elevenlabs_flash_v2_5`
   * (40,000 chars). `speech.elevenlabs_v4` is the most expressive.
   */
  model?: string;
  voice_name?: string;
  /** ElevenLabs only — ISO 639-1 code enforced on Flash/Turbo/v3/v4 (ignored by Multilingual v2 and cloned voices). */
  language_code?: string;
  /** ElevenLabs only — best-effort reproducibility (0..4294967295). */
  seed?: number;
  /** ElevenLabs only — text spoken immediately BEFORE this chunk (request stitching). */
  previous_text?: string;
  /** ElevenLabs only — text spoken immediately AFTER this chunk (request stitching). */
  next_text?: string;
  /** ElevenLabs only — `auto` (default) | `on` | `off`. */
  apply_text_normalization?: 'auto' | 'on' | 'off';
  /** ElevenLabs only — voice_settings overrides ({ stability, similarity_boost, style, use_speaker_boost, speed }). Eleven v4 reads stability + similarity_boost only. */
  voice_settings?: { stability?: number; similarity_boost?: number; style?: number; use_speaker_boost?: boolean; speed?: number };
  /** Dialogue only — any 0–1 on v4 (the default); v3 snaps to 0 | 0.5 | 1. */
  stability?: number;
  /** ElevenLabs only — return per-word `words` (and `voice_segments` for dialogue) in the run output. */
  with_timestamps?: boolean;
  /** For `speech.seed_audio_1_0` and `speech.seed_audio_1_5`: one of `wav`, `mp3`, `pcm`, `ogg_opus` (1.5 runs anything else as `mp3`). */
  output_format?: string;
  /**
   * Reference audio URLs. `speech.seed_audio_1_0`: up to 3, referenced in
   * `text` as @Audio1–@Audio3; not with image_url. `speech.seed_audio_1_5`:
   * up to 6 clips (wav/mp3, 2–30 s each; extra ones are dropped with a note) —
   * its voices come only from these, so say in `text` which speaker uses which,
   * in input order. They win over `image_url` when both are sent.
   */
  audio_urls?: string[];
  /** Single reference image URL. Seed Audio 1.0 (not with audio_urls) and 1.5 (ignored with a note when audio_urls are sent). */
  image_url?: string;
  /** Output sample rate in Hz (8000/16000/24000/32000/44100/48000). Seed Audio 1.0 / 1.5 and Seed TTS 3.0. */
  sample_rate?: number;
  /** Speaking rate. ElevenLabs 0.7–1.2 (clamped; sending speed without a model uses Flash automatically, an explicit v4 model ignores it); Seed Audio 1.0 / 1.5 0.5–2 (1.5 clamps). */
  speed?: number;
  /** Volume 0.5–2. Seed Audio 1.0 / 1.5 (1.5 clamps) and Seed TTS 3.0. */
  volume?: number;
  /** Pitch shift in semitones, -12..12. Seed Audio 1.0 / 1.5 (1.5 clamps) and Seed TTS 3.0. */
  pitch?: number;
  /**
   * Gemini TTS only (`speech.gemini_3_8_flash_tts`, `speech.gemini_3_8_flash_lite_tts`):
   * delivery direction — tone, pace, accent — kept out of the script. Not
   * spoken, not billed, ≤1,000 characters. On these models `voice_id` is an
   * optional prebuilt voice name (Kore default) and `dialogue` takes exactly
   * two distinct voices.
   */
  style_instructions?: string;
  /**
   * Seed TTS 3.0 only (`speech.seed_tts_3`): delivery direction — tone,
   * emotion, pace — kept out of the script. Not spoken, not billed, ≤1,000
   * characters. On this model `voice_id` is an optional preset name (one of
   * 520, e.g. `stokie_en`; any other id runs on the default preset), speed /
   * volume / pitch / sample_rate apply, `output_format` is `mp3` or `opus`,
   * and a `dialogue` is read as one script.
   */
  voice_instruction?: string;
  /**
   * Seed TTS 3.0 only (`speech.seed_tts_3`): the spoken language as a
   * locale (`en-US`, `en-GB`, `es-MX`, `ja`…). Omit to auto-detect;
   * `language_code` is read the same way.
   */
  language?: string;
}

export interface CreateMusicRequest extends TeamBillable, ProjectFileable, Quotable {
  /** Text prompt. Required unless composition_plan or video_url is provided; prompt and composition_plan cannot be combined. */
  prompt?: string;
  /**
   * Video-to-music (ElevenLabs only): score this footage instead of composing
   * from a prompt. Output length = video length (≤600s, ≤200MB); `prompt`
   * becomes an optional description and `tags` steer style. Billed per second
   * of video. Not with composition_plan.
   */
  video_url?: string;
  /** Video-to-music only — up to 10 style tags. */
  tags?: string[];
  /**
   * ElevenLabs only — keep the song server-side for inpainting. With
   * include_details the run output carries `song_id`; reference it from a later
   * chunks-shaped composition_plan as `{ song_id, range: { start_ms, end_ms } }`
   * chunks to keep those bars and regenerate only the others.
   */
  store_for_inpainting?: boolean;
  /**
   * Structured composition plan instead of a prompt (ElevenLabs models only).
   * music_v1 shape: { positive_global_styles[], negative_global_styles[], sections[] }
   * (per-section styles, duration_ms 3000–120000, lyric lines).
   * music_v2 / music_v2_5 shape: { chunks[] } (per-chunk text with [Section]/{direction} markup,
   * duration_ms, positive_styles[]). A chunks plan with no `model` runs on the
   * default, music.elevenlabs_music_v2_5.
   * Duration and billing derive from the plan's summed durations.
   */
  composition_plan?: Record<string, unknown>;
  /** Music model alias; omitted → music.elevenlabs_music_v2_5 (newest ElevenLabs). */
  model?: string;
  /**
   * Desired length in seconds. ElevenLabs prompt mode: 3–600 (default 30).
   * MiniMax Music 3: an upper BOUND of 1–300 (default 60) that billing is
   * charged on — the track may come in shorter. Lyria (3.5 / 3 Pro) ignores it — steer length in the prompt.
   */
  duration_seconds?: number;
  include_details?: boolean;
  with_timestamps?: boolean;
  /** Guarantee instrumental output. ElevenLabs prompt mode only. */
  force_instrumental?: boolean;
  /** With a music_v1 composition_plan: enforce section durations exactly. */
  respect_sections_durations?: boolean;
  /**
   * Random seed for reproducible results — ElevenLabs composition_plan mode,
   * or MiniMax Music 3 (which returns the seed it used in the run output).
   */
  seed?: number;
  output_format?: string;
  /** Image URL used as inspiration for the generated music. Lyria 3.5 / 3 Pro only. */
  image_url?: string;
  /** @deprecated No music model supports negative prompting (both Lyria models reject it); ignored. */
  negative_prompt?: string;
  /**
   * The lyrics to sing. REQUIRED for music.minimax_music_3 — that model writes
   * none of its own. Structure tags ([intro], [verse], [pre-chorus], [chorus],
   * [post-chorus], [bridge], [instrumental], [solo], [outro]) must each be on
   * their own line; Genfire re-splits a tag sharing a line with lyric text so
   * nothing is silently dropped. ElevenLabs prompt mode sings them as written
   * (≤4000 characters — longer is cut, with a note); ignored by both Lyria models.
   */
  lyrics?: string;
  /** Flow-matching Euler steps per 8s chunk, 1–100 (default 30). MiniMax Music 3 only. */
  num_inference_steps?: number;
  /** Classifier-free guidance scale, 0–20 (default 1.7). MiniMax Music 3 only. */
  guidance_scale?: number;
  /**
   * ElevenLabs only — sing with a VOCAL (a consistent singer) or STYLE (a
   * trained sound): an id from {@link GenFireClient.listMusicVocals}. Must be
   * `completed`. With no `model`, the song runs on the vocal's base model.
   */
  finetune_id?: string;
  /** Alias of {@link finetune_id}. */
  vocal_id?: string;
  /** With a finetune: how strongly to apply it, 0–2 (default 1). Out-of-range values are clamped. */
  finetune_strength?: number;
  /** ElevenLabs only — `track` (default), `loop` (seamless) or `ambience` (beatless bed). */
  generation_mode?: MusicGenerationMode;
  /** ElevenLabs only — sing proper names phonetically. */
  use_phonetic_names?: boolean;
  /** ElevenLabs only, with include_details — return `output.waveform` (peaks for a waveform view). */
  with_waveform?: boolean;
  /**
   * ElevenLabs prompt / plan mode — an AUDIO REFERENCE that steers genre,
   * groove and instrumentation. Up to 30 s of it is used (from
   * `reference_start_ms`); its seconds bill on top of the song. Not with video_url.
   */
  reference_audio_url?: string;
  /** Where the 30-second reference window starts, in ms (default 0). */
  reference_start_ms?: number;
  /** How closely to follow the reference: `low` | `medium` | `high` | `xhigh`. */
  condition_strength?: MusicConditionStrength;
  /**
   * A melody for the song to follow, on the models that take one (see the
   * model's description from `GET /models`). Replaces the prompt and any
   * `reference_audio_url` on those models; the uploaded file adds a small fee.
   */
  melody_audio_url?: string;
  /** The singer's gender, on the models that take it (applied with `lyrics`). */
  vocal_gender?: 'female' | 'male';
  /** Video-to-music only — add sound effects cued to the footage. */
  add_sfx?: boolean;
  /** Video-to-music + add_sfx — deliver music and SFX as separate files (`output.sfx_url`). */
  separate_tracks?: boolean;
  /** Video-to-music only — follow the video's own soundtrack as a reference. */
  use_audio_as_reference?: boolean;
}

export type MusicGenerationMode = 'track' | 'loop' | 'ambience';
export type MusicConditionStrength = 'low' | 'medium' | 'high' | 'xhigh';

/** A music VOCAL (singer) or STYLE (sound) — pass `id` as `finetune_id` on {@link GenFireClient.createMusic}. */
export interface MusicVocal {
  id: string;
  object: 'music_vocal';
  name: string;
  kind: 'vocal' | 'style';
  /** `curated` = Genfire's catalog (usable by everyone); `own` = trained by you, private to you. */
  source: 'curated' | 'own';
  /** Public id of the music model the vocal runs on. */
  model: string | null;
  primary_genre: string | null;
  tags: string[];
  voice_gender: string | null;
  /** Only `completed` can sing. A custom vocal goes pending → in_progress → completed (or failed). */
  status: string;
  training_progress: number | null;
  failure_reason: string | null;
  created_at: string | null;
  /** A hosted ~15 s mp3 sample of the vocal/style (does not expire), or null when none exists yet. */
  preview_url: string | null;
}

export interface ListMusicVocalsOptions {
  kind?: 'vocal' | 'style';
  source?: 'curated' | 'own';
  signal?: AbortSignal;
}

export interface CreateMusicVocalRequest extends TeamBillable, Quotable {
  /** Display name, 5–200 characters. */
  name: string;
  /** Main genre of the tracks, e.g. `pop`. */
  primary_genre: string;
  /** 1–50 of YOUR OWN tracks (10–600 s each). Copyright-screened upstream; a rejected training is not refunded. */
  track_urls: string[];
  /** `vocal` (default) = a singer · `style` = a sound. */
  kind?: 'vocal' | 'style';
  tags?: string[];
}

/** The training run plus the vocal it created (status `pending` until it can sing). */
export interface MusicVocalTrainingRun extends Run {
  vocal?: MusicVocal;
}

export type StemVariation = 'two_stems_v1' | 'six_stems_v1';

/** The public alias of ByteDance Seed Audio 1.5, the one engine behind its four modes. */
export const SEED_AUDIO_1_5_MODEL = 'speech.seed_audio_1_5';

/** Not project-fileable (a split returns several files): `project_id` is a 400. */
export interface CreateStemSeparationRequest extends TeamBillable, Quotable {
  /** The audio to split. With `speech.seed_audio_1_5`: WAV or MP3, 2–360 seconds. */
  audio_url: string;
  /** `six_stems_v1` (default: vocals, drums, bass, guitar, piano, other) or `two_stems_v1` (vocals + instrumental). Same price per second. Does not apply with `model: 'speech.seed_audio_1_5'`. */
  stem_variation?: StemVariation;
  /**
   * Omit for the default song splitter. `speech.seed_audio_1_5` runs Seed
   * Audio 1.5 instead: the model decides the tracks itself (speakers, sound
   * effects, background music, …) and every returned stem carries a `type`
   * and a `description`. Billed per second of the source at its own rate —
   * quote it with {@link GenFireClient.estimateStemSeparationCost} and the
   * same `model`.
   */
  model?: string;
  /** `speech.seed_audio_1_5` only — which tracks to split out and how to describe them, in plain words. */
  prompt?: string;
  title?: string;
  /** With `speech.seed_audio_1_5`: `mp3` (default), `wav`, `pcm` or `ogg_opus`. */
  output_format?: string;
  /** `speech.seed_audio_1_5` only — output sample rate in Hz (8000/16000/24000/32000/44100/48000). */
  sample_rate?: number;
}

/** One separated track on a stem-separation run's `output.stems`. */
export interface SeparatedStem {
  /** `vocals`, `drums`, … on the default splitter; the track's `type` on Seed Audio 1.5. */
  name: string;
  audio_url: string;
  audio_id: string | null;
  /** Seed Audio 1.5 only — what kind of track the model found. */
  type?: string;
  /** Seed Audio 1.5 only — the model's description of what is on the track. */
  description?: string;
}

/** `output` of a completed stem-separation run. */
export interface StemSeparationOutput {
  stems: SeparatedStem[];
  /** The split that ran: a {@link StemVariation}, or `seed_audio_1_5`. */
  stem_variation: StemVariation | 'seed_audio_1_5' | (string & {});
  /** The first stem again, so a player has one URL to show. */
  audio_url: string | null;
  /** What the API adapted (an unknown value replaced by a default, …). */
  notes?: string[];
}

/** Price of a model-less audio operation (vocal training, stem separation). */
export interface AudioOperationCostEstimate extends PriceQuote {
  object: 'cost_estimate';
  capability: string;
}

export interface EstimateStemSeparationRequest {
  /** Seconds of source audio. Or send audio_url to have it measured. */
  duration_seconds?: number;
  audio_url?: string;
  /** `speech.seed_audio_1_5` prices Seed Audio 1.5's stems (its own per-second rate, source billed between 2 and 360 seconds). Omit for the default splitter. */
  model?: string;
}

// ── Seed Audio 1.5: sound for video, video translation ───────────────────────
// The model's two video modes. Its prompt-to-audio mode is
// `speech.seed_audio_1_5` on createSpeech; its stems mode is `model` on
// createStemSeparation. Both routes bill per second of the SOURCE video,
// measured server-side, and run inline: the response is the finished (or
// failed) run. Inputs adapt — a long prompt is cut, extra clips dropped,
// numbers clamped, an unknown language or format replaced — and every
// adaptation is listed in `output.notes`.

/** Price a Seed Audio 1.5 video mode: send the source length, or the video to have it measured. */
export interface EstimateVideoAudioRequest {
  /** Seconds of source video (billed between 4 and 360). */
  duration_seconds?: number;
  /** Measure the source instead of sending duration_seconds. */
  video_url?: string;
}

/** A Seed Audio 1.5 quote: the model, and the seconds it bills. */
export interface SeedAudioCostEstimate extends AudioOperationCostEstimate {
  model: string;
  unit: 'total';
  breakdown: { operation_key: string; base_rate: number; billed_seconds: number } & Record<string, unknown>;
}

export interface CreateVideoSoundtrackRequest extends TeamBillable, ProjectFileable, Quotable {
  /** The video to write sound for: MP4 or MOV, 4–360 seconds. An https URL or an upload `asset_url`. */
  video_url: string;
  /**
   * What should be heard: the COMPLETE spoken text (in quotes) plus voice,
   * emotion and pacing, and any music, ambience and effects. Up to 2048
   * characters (longer is cut). Required by the API: it must contain every
   * word spoken in the video, exactly as said.
   */
  prompt?: string;
  /** Up to 6 voice/sound reference clips (wav/mp3, 2–30 s each); extra ones are dropped with a note. There are no preset voices. */
  audio_urls?: string[];
  /** Speech speed 0.5–2 (1 = normal). Clamped. */
  speed?: number;
  /** Volume 0.5–2 (1 = normal). Clamped. */
  volume?: number;
  /** Pitch shift in semitones, -12..12. Clamped. */
  pitch?: number;
  /** `mp3` (default), `wav`, `pcm` or `ogg_opus`; anything else runs as `mp3`. */
  output_format?: string;
  /** Output sample rate in Hz: 8000, 16000, 24000, 32000, 44100 or 48000. */
  sample_rate?: number;
  /** Optional. The endpoint runs on `speech.seed_audio_1_5`; any other value runs on it too, with a note. */
  model?: string;
  /** Title for the audio in the user's library. */
  title?: string;
}

/** `output` of a completed sound-for-video run: ONE audio file timed to the video (the video is not re-rendered). */
export interface VideoSoundtrackOutput {
  audio_id: string;
  audio_url: string;
  /** Seconds. */
  duration: number;
  notes?: string[];
}

/** The 30 languages Seed Audio 1.5 dubs into. */
export type VideoTranslationLanguage =
  | 'zh' | 'en' | 'ja' | 'ko' | 'de' | 'fr' | 'pt-BR' | 'th' | 'id' | 'vi'
  | 'ms' | 'fil' | 'it' | 'ru' | 'nl' | 'pl' | 'tr' | 'sv' | 'es-ES' | 'es-MX'
  | 'ar' | 'pt-PT' | 'fi' | 'da' | 'no' | 'cs' | 'hu' | 'el' | 'ro' | 'hi';

/** A fixed translation for a name or term. */
export interface VideoTranslationGlossaryTerm {
  source: string;
  target: string;
}

/**
 * Not project-fileable (a translation returns several files): `project_id` is
 * a 400. The key needs `videos:write` as well as `audio:write`.
 */
export interface CreateVideoTranslationRequest extends TeamBillable, Quotable {
  /** The video to translate: MP4 or MOV, 4–360 seconds, with Chinese or English speech. */
  video_url: string;
  /**
   * The language to dub into (default `en`). A language name (`Japanese`) or a
   * bare `es` / `pt` is read as the nearest code; an unknown value runs as
   * `en`, with a note. `language` is accepted as an alias.
   */
  target_language?: VideoTranslationLanguage | (string & {});
  /** Fixed translations for names and terms, up to 100 pairs. Ignored when `subtitle_url` is sent. */
  glossaries?: VideoTranslationGlossaryTerm[];
  /** A target-language SRT to dub from instead of translating automatically (segments of 15 s or less). */
  subtitle_url?: string;
  /** How strongly the dubbed dialogue is cleaned up against the background. Default `off`. */
  dialogue_enhancement?: 'off' | 'low' | 'medium' | 'high';
  /** Format of the dubbed AUDIO track: `mp3` (default), `wav`, `pcm` or `ogg_opus`. */
  output_format?: string;
  /** Sample rate of the dubbed audio track in Hz. */
  sample_rate?: number;
  /** Optional. The endpoint runs on `speech.seed_audio_1_5`; any other value runs on it too, with a note. */
  model?: string;
  /** Title for the dubbed video in the user's library. */
  title?: string;
}

/** `output` of a completed video-translation run. */
export interface VideoTranslationOutput {
  /** The dubbed video. */
  video_id: string | null;
  video_url: string | null;
  /** The dubbed audio track on its own. */
  audio_id: string;
  audio_url: string;
  /** Subtitles in the target language. */
  subtitles_url: string | null;
  /** Subtitles in the source language. */
  source_subtitles_url: string | null;
  target_language: string;
  /** Seconds. */
  duration: number;
  notes?: string[];
}

/** Background-music config for a faceless reel. */
export interface FacelessReelMusic {
  source: 'none' | 'preset' | 'ai' | 'library';
  /** Curated track id (source 'preset') — see {@link GenFireClient.listFacelessReelMusicPresets}. */
  preset_id?: string;
  /** Prompt for an AI-generated track (source 'ai'). */
  prompt?: string;
  /** A track id from your library (source 'library'). */
  track_id?: string;
}

/** Camera-motion feel for a reel's image slideshow.
 *  - `auto`: per-niche default (unchanged behavior)
 *  - `calm`: slow pans + subtle zoom
 *  - `dynamic`: mixed pans + zooms
 *  - `energetic`: corner punch-ins + handheld shake */
export type MotionVibe = 'auto' | 'calm' | 'dynamic' | 'energetic';

/** i2v model used for an "animated hook" (a real video clip on the first scene).
 *  - `grok`: Grok Imagine v1.5 (recommended)
 *  - `seedance-mini`: Seedance 2.0 mini (cheaper) */
export type ReelVideoModel = 'grok' | 'seedance-mini';

export interface CreateFacelessReelRequest extends TeamBillable, Quotable {
  /** Subject/seed for the reel. Use a phrase or "Surprise me with a fresh idea". */
  topic: string;
  /** Niche preset id — see {@link GenFireClient.listFacelessReelPresets}. */
  preset_id?: string;
  /** Visual style id — see {@link GenFireClient.listFacelessReelStyles}. Defaults to the preset's recommended style. */
  style_id?: string;
  /** Target length in seconds (10–600, up to 10 minutes). Drives script + scene count. */
  target_duration_sec?: number;
  /** Caption font/animation preset id — see {@link GenFireClient.listFacelessReelCaptionPresets}. */
  caption_preset_id?: string;
  /** Override the caption animation: highlight | pop | typewriter | classic | background. */
  caption_animation?: string;
  /** TTS voice id (an ElevenLabs voice or one of your cloned `clone_<id>` voices). */
  voice_id?: string;
  /** Camera-motion feel for the slideshow. Defaults to 'auto' (per-niche). */
  motion_vibe?: MotionVibe;
  /** Premium: animate the FIRST scene with a real i2v video clip (rest stay
   *  still-image Ken-Burns). Adds the i2v clip cost. Default false. */
  animated_hook?: boolean;
  /** i2v model the animated hook uses. Default 'grok'. */
  video_model?: ReelVideoModel;
  /** Extra creative direction for the script model. */
  direction?: string;
  /** Author a fully custom story instead of a niche preset. */
  custom_story?: { prompt: string; scene_hint?: string };
  music?: FacelessReelMusic;
}

export interface EstimateFacelessReelCostRequest {
  preset_id?: string;
  target_duration_sec?: number;
  music?: Pick<FacelessReelMusic, 'source'>;
  animated_hook?: boolean;
  video_model?: ReelVideoModel;
  /** Series size 1-4. Above 1 the reply adds `per_episode_total` and `series_total`. */
  episodes?: number;
}

export interface FacelessReelCostEstimate {
  object: 'reel_cost_estimate';
  images: number;
  voiceover: number;
  music: number;
  /** i2v clips (animated hook = 1 clip). 0 when no animation requested. */
  videoClips: number;
  total: number;
  sceneCount: number;
  /** Present when `episodes` > 1: the series quote (per-episode × episodes). */
  episodes?: number;
  per_episode_total?: number;
  series_total?: number;
}

/** The facts every episode of a faceless series keeps. */
export interface FacelessSeriesBible {
  premise?: string;
  world?: string;
  tone?: string;
  style?: string;
  /** Up to 4 recurring characters, each with ONE fixed look. */
  cast?: Array<{ name: string; description: string }>;
}

/** POST /v1/faceless-reels/series — 1-4 episodes of ONE continuous story. */
export interface CreateFacelessSeriesRequest extends Quotable {
  topic: string;
  /** 1-4 (default 3), or outlines `[{ title, logline, recap?, cliffhanger? }]`. */
  episodes?: number | Array<{ title?: string; logline?: string; recap?: string; cliffhanger?: string }>;
  /** File under this channel: its settings + accounts, posted in order. */
  subscription_id?: string;
  /** Without a channel: a niche preset id or a saved format (`cp_…`). */
  preset_id?: string;
  series_bible?: FacelessSeriesBible;
  /** 0-168 hours between episode posts. */
  publish_spacing_hours?: number;
  /** Without a channel: "platform:account_id" targets to post to, in order. */
  targets?: string[];
  aspect_ratio?: '9:16' | '16:9';
  target_duration_sec?: number;
  style_id?: string;
  voice_id?: string;
  motion_style?: 'seamless' | 'scenes' | 'stills';
  captions_on?: boolean;
  fast_mode?: boolean;
  music?: FacelessReelMusic;
  reference_images?: Array<{ url: string; label?: string }>;
}

export interface FacelessSeries {
  id: string;
  object: 'faceless_series';
  title: string;
  topic: string;
  status: 'generating' | 'completed' | 'partial' | 'failed';
  subscription_id: string | null;
  engine: 'reel' | 'explainer';
  aspect_ratio: '9:16' | '16:9';
  target_duration_sec: number;
  episode_count: number;
  bible: FacelessSeriesBible & { cast: Array<{ name: string; description: string }> };
  episodes: Array<{
    index: number; title: string; logline: string; recap: string | null; cliffhanger: string | null;
    reel_id: string | null; run_id: string | null; status: string; video_url: string | null;
    thumbnail_url: string | null; released: boolean; error: string | null;
  }>;
  publish: { spacing_hours: number; released_through: number; target_count: number };
  estimate: { per_episode: number | null; total: number | null };
  created_at: string | null;
}

/** A saved faceless format (`cp_…`), e.g. read from a TikTok/Reel/Short link. */
export interface FacelessCustomPreset {
  id: string;
  object: 'faceless_custom_preset';
  label: string;
  blurb: string;
  emoji: string;
  sample_topic: string;
  shape: 'story' | 'facts' | 'interactive';
  recommended_style_id: string;
  caption_preset_id: string;
  music_preset_id: string | null;
  motion_vibe: 'auto' | 'calm' | 'dynamic' | 'energetic';
  target_duration_sec: number;
  format: {
    hook_pattern: string; pacing: string; shot_length_sec: number; measured: boolean;
    caption_style: string; vo_tone: string; music_energy: 'none' | 'low' | 'medium' | 'high';
    words_per_second: number | null; duration_sec: number | null;
  };
  source: { platform: 'tiktok' | 'instagram' | 'youtube'; url: string } | null;
  created_at: string | null;
}

/** 'shorts' = 9:16 reels; 'longform' = 16:9 explainer episodes. Picks the engine. */
export type FacelessChannelFormat = 'shorts' | 'longform';

/** Defaults every new episode of a channel inherits. */
export interface FacelessChannelEpisodeDefaults {
  aspect_ratio?: '16:9' | '9:16';
  target_duration_sec?: number;
  /** 'seamless' = each clip flows from the previous; 'scenes' = hard cuts; 'stills' = no animation. */
  motion_style?: 'seamless' | 'scenes' | 'stills';
}

/**
 * A faceless CHANNEL — a named recurring series that auto-produces episodes.
 * This is the same object the Faceless Studio shows; "subscription" in the
 * type and method names is retained for backwards compatibility.
 */
export interface FacelessReelSubscriptionInput {
  /** The channel name. */
  label?: string;
  /** Square channel avatar image URL. */
  avatar_url?: string;
  /** One-line pitch shown under the channel name. */
  tagline?: string;
  /** Longer channel description. */
  description?: string;
  /** Niche id (education, history, kids, storytelling, …). */
  niche?: string;
  format?: FacelessChannelFormat;
  episode_defaults?: FacelessChannelEpisodeDefaults;
  preset_id?: string;
  style_id?: string;
  caption_preset_id?: string;
  voice_id?: string;
  /** Camera-motion feel for the slideshow. Defaults to 'auto' (per-niche). */
  motion_vibe?: MotionVibe;
  /** Premium: animate the first scene with an i2v clip. Default false. */
  animated_hook?: boolean;
  /** i2v model for the animated hook. Default 'grok'. */
  video_model?: ReelVideoModel;
  target_duration_sec?: number;
  music?: FacelessReelMusic;
  /** 'ai-auto' for fresh ideas, 'user-list' to rotate `topic_seeds`. */
  topic_source?: 'ai-auto' | 'user-list';
  topic_seeds?: string[];
  /** Reels per day (1–6). */
  cadence_per_day?: number;
  /** Local "HH:mm" times; length must equal `cadence_per_day`. */
  slots?: string[];
  /** IANA timezone, e.g. 'America/New_York'. */
  timezone?: string;
  enabled?: boolean;
}

export interface FacelessReelSubscription {
  id: string;
  object: 'reel_subscription';
  enabled: boolean;
  /** The channel name. */
  label?: string;
  avatarUrl?: string;
  tagline?: string;
  description?: string;
  niche?: string;
  format?: FacelessChannelFormat;
  /** camelCase on the way out — the subscription DTO predates the snake_case convention. */
  episodeDefaults?: { aspectRatio: '16:9' | '9:16'; targetDurationSec: number; animationMode: 'full' | 'stills'; motionStyle?: 'seamless' | 'scenes' | 'stills' };
  presetId: string;
  captionPresetId: string;
  voiceId: string;
  cadencePerDay: number;
  slots: string[];
  timezone: string;
  [key: string]: any;
}

/** A recurring explainer character: an UPPERCASE name plus ONE fixed visual
 *  identity that stays consistent across every scene it appears in. */
export interface ExplainerScriptCastMember {
  /** UPPERCASE name the beats refer to, e.g. "MAYA". */
  name: string;
  /** ONE fixed visual identity (age, look, wardrobe). Kept verbatim across scenes. */
  description: string;
}

/** One agent-authored explainer beat (≈1 scene). */
export interface ExplainerScriptBeat {
  /** Spoken narration, word for word. May include ElevenLabs v3 [audio tags]
   *  like [pause] or [whispers] — performance directions, never spoken. */
  narration: string;
  /** Storyboard shot-spec: the concrete subjects on screen, composition and
   *  camera angle, setting, and quoted on-screen labels. No metaphors. */
  visual: string;
  /** Director's motion note (omni camera vocabulary). */
  motion?: string;
  /** 'anchored' (default) animates the style-locked frame; 'direct' lets the
   *  video model design the visualization (chained/ref beats force anchored). */
  render?: 'anchored' | 'direct';
  /** Beat visually continues the previous shot (last-frame chaining). */
  continues?: boolean;
  /** 1-based indices into the request's `reference_images` this beat features. */
  refs?: number[];
  /** Up to 3 verbatim narration substrings, popped by keyword captions. */
  emphasis?: string[];
  /** Declared cast names featured in this beat. */
  cast?: string[];
}

/** A complete agent-authored explainer script (cast + 3–100 ordered beats).
 *  Passing one bypasses Genfire's internal LLM entirely — you author the whole
 *  creative contract and Genfire is pure rendering. */
export interface ExplainerScript {
  /** Recurring characters (up to 3). */
  cast?: ExplainerScriptCastMember[];
  /** Ordered beats (3–100). Total narration length sets the film's runtime. */
  beats: ExplainerScriptBeat[];
}

export interface CreateExplainerRequest extends TeamBillable, ProjectFileable, Quotable {
  /** What the explainer is about. Required even alongside a script (titling/metadata). */
  topic: string;
  /** Structured agent-authored script. When present, Genfire makes ZERO
   *  internal LLM calls (no script writing, no storyboarding) — it renders
   *  your beats verbatim, and the narration length sets the duration
   *  (`target_duration_sec` is ignored). */
  script?: ExplainerScript;
  /** Plain-text script narrated verbatim; Genfire still storyboards the visuals. */
  custom_script?: string;
  /** Visual style id — see {@link GenFireClient.listExplainerStyles}. */
  style_id?: string;
  /** '16:9' (default) or '9:16'. */
  aspect_ratio?: '16:9' | '9:16';
  /** Target length in seconds (20–600, default 60). Ignored when `script` is present. */
  target_duration_sec?: number;
  /** TTS voice id. */
  voice_id?: string;
  /** How much of the film gets real video clips vs. still frames:
   *  'full' (every scene, default) | 'mixed' | 'stills'. */
  motion_level?: 'full' | 'mixed' | 'stills';
  /** Background music (same shape as faceless reels). */
  music?: FacelessReelMusic;
  /** Captions are opt-in for explainers — pass a caption preset id
   *  (see {@link GenFireClient.listFacelessReelCaptionPresets}) to burn them in. */
  caption_preset_id?: string;
  /** Vertical caption placement. */
  caption_position?: 'top' | 'middle' | 'bottom';
  /** 'full' shows every word; 'keywords' pops only the emphasis words. */
  caption_mode?: 'full' | 'keywords';
  /** Override the caption animation (see the caption presets catalog). */
  caption_animation?: string;
  /** Up to 8 https image URLs (products, characters, brands) that must appear
   *  in the film. Beats reference them by 1-based index via `refs`. */
  reference_images?: Array<{ url: string; label?: string }>;
  /** How animated scenes join: 'seamless' (default — each clip seeds from the
   *  previous clip's last frame, reads as continuous footage) or 'cuts' (every
   *  scene is its own shot, hard cut to hard cut). Stills ignore it. */
  continuity?: 'seamless' | 'cuts';
  /** An authored script (`script` / `custom_script`) that re-tells an episode
   *  this account already rendered is refused with a 409 `duplicate_script`
   *  naming the match. Pass true to render it anyway (a remake or sequel). */
  allow_duplicate?: boolean;
}

export interface EstimateExplainerCostRequest {
  /** Target length in seconds (20–600). Ignored when `script` is present. */
  target_duration_sec?: number;
  aspect_ratio?: '16:9' | '9:16';
  motion_level?: 'full' | 'mixed' | 'stills';
  voice_id?: string;
  music?: Pick<FacelessReelMusic, 'source'>;
  /** With a structured script, duration derives from the narration — the
   *  quote matches what {@link GenFireClient.createExplainer} would charge. */
  script?: ExplainerScript;
}

export interface ExplainerCostEstimate {
  object: 'explainer_cost_estimate';
  /** Duration the quote is based on (derived from `script` narration when present). */
  effective_duration_sec: number;
  images: number;
  voiceover: number;
  music: number;
  /** Per-scene i2v video clips — `motion_level` drives how many scenes animate. */
  videoClips: number;
  total: number;
  sceneCount: number;
  /** How many of the scenes get real video clips. */
  animatedScenes: number;
}

/** An explainer visual style preset, accepted as `style_id`. */
export interface ExplainerStyle {
  id: string;
  label: string;
}

/** One section of a song (verse/chorus/bridge…), used to pace the video. */
export interface MusicVideoSongSection {
  label: string;
  start_sec: number;
  end_sec: number;
}

/** One word timing, for karaoke-style lyric captions. */
export interface MusicVideoWordTimestamp {
  word: string;
  start_sec: number;
  end_sec: number;
}

/** Inline song generation: Genfire produces the track (ElevenLabs Music v2.5)
 *  before rendering the video. Billed as its own step. */
export interface MusicVideoInlineSong {
  /** What the track should sound like (genre, mood, instrumentation, vocals). */
  prompt: string;
  /** Track length in milliseconds (10000–600000). */
  duration_ms: number;
  /** Generate an instrumental (no vocals). */
  instrumental?: boolean;
}

export interface CreateMusicVideoRequest extends TeamBillable, ProjectFileable, Quotable {
  /** Creative concept / narrative direction for the video. Steers the shot-list
   *  and styling. Required. */
  concept: string;
  /** https URL of a bring-your-own song. Provide THIS or an inline `song`. */
  song_url?: string;
  /** Inline song generation (instead of `song_url`) — Genfire generates and
   *  bills the track first, then renders the video. */
  song?: MusicVideoInlineSong;
  /** Title for a bring-your-own `song_url` track. */
  song_title?: string;
  /** Full lyrics for a bring-your-own track (improves lyric-aware pacing/captions). */
  song_lyrics?: string;
  /** Pre-computed sections for a bring-your-own track (skips analysis). */
  song_sections?: MusicVideoSongSection[];
  /** Word timings for karaoke captions on a bring-your-own track. */
  song_word_timestamps?: MusicVideoWordTimestamp[];
  /** @deprecated No effect. Every song is now read automatically at no charge,
   *  so `lyric_captions` works on uploaded songs without it. */
  transcribe_lyrics?: boolean;
  /** Visual style id — see {@link GenFireClient.listMusicVideoStyles}. Required. */
  style_preset_id: string;
  /** '9:16' (default) or '16:9'. */
  aspect_ratio?: '9:16' | '16:9';
  /** Scenes per second of song: 'low' (~10s/scene) | 'medium' (~7s, default) |
   *  'high' (~5s). More scenes = more clips = higher cost. */
  scene_density?: 'low' | 'medium' | 'high';
  /** Burn karaoke-style lyric captions. Default false. */
  lyric_captions?: boolean;
  /** Up to 8 https image URLs (characters/products/looks) that should appear. */
  reference_images?: Array<{ url: string; label?: string }>;
  /** Bind a trained influencer's identity so the SAME character appears across
   *  scenes. Pass the `id` from {@link GenFireClient.listInfluencers}. Its
   *  conditioning photos are baked into the style anchor and re-anchored on each
   *  character scene (identity comes from the photos, never appearance text).
   *  Combinable with `reference_images`. */
  influencer_id?: string;
}

export interface EstimateMusicVideoCostRequest {
  /** Length of the song in seconds (the dominant cost driver). Required. */
  song_duration_sec: number;
  /** '9:16' (default) or '16:9'. */
  aspect_ratio?: '9:16' | '16:9';
  /** 'low' | 'medium' (default) | 'high'. */
  scene_density?: 'low' | 'medium' | 'high';
  /** Whether karaoke lyric captions are burned in. */
  lyric_captions?: boolean;
}

export interface MusicVideoCostEstimate {
  object: 'music_video_cost_estimate';
  /** Total credits for the video-production stage (song cost NOT included). */
  totalCredits: number;
  /** Number of scenes the song is cut into. */
  sceneCount: number;
  /** Per-line cost breakdown (anchor frame + AI clips). */
  breakdown: Array<{ label: string; credits: number }>;
}

/** A music-video visual style preset, accepted as `style_preset_id`. */
// ── Genfire Genjudo (motion transfer & video edit) ───────────────────────────────
//
// Both halves are ONE `createVideoGeneration` call on `video.seedance_2_5` (or
// its speed tier `video.seedance_2_5_flash`) with a different `task`. These two catalogs are the recipe book: prompts already
// written in the `@Video1` / `@Image1` citation idiom the model binds on.

export type GenjudoEditGroup = 'relight' | 'swap' | 'reframe' | 'cleanup' | 'restyle' | 'draw';

export interface GenjudoEditGroupInfo {
  id: GenjudoEditGroup;
  label: string;
  blurb: string;
}

export interface GenjudoEditPreset {
  id: string;
  object: 'genjudo_edit_preset';
  label: string;
  group: GenjudoEditGroup;
  task: 'editing';
  /** Ready to send as `prompt`. Cites `@Video1`, and `@Image1` when it needs one. */
  prompt: string;
  /** The prompt cites `@Image1` — send at least one `reference_image_urls` entry. */
  requires_image: boolean;
  restyle_preset_id: string | null;
  /** Region-based editing is not shipped yet. Listed, but do not call it. */
  coming_soon: boolean;
}

export interface GenjudoMotionPreset {
  id: string;
  object: 'genjudo_motion_preset';
  label: string;
  task: 'reference';
  prompt: string;
  /** How many `reference_image_urls` entries the prompt cites (@Image1…). */
  images: number;
}

export interface GenjudoPresets {
  object: 'genjudo_presets';
  /** The only model these recipes run on. */
  model: string;
  edit_groups: GenjudoEditGroupInfo[];
  edit_presets: GenjudoEditPreset[];
  motion_presets: GenjudoMotionPreset[];
}

export interface GenjudoMotion {
  id: string;
  object: 'genjudo_motion';
  title: string;
  /** Pass as the single `reference_video_urls` entry of a `task: 'reference'` run. */
  media_url: string;
  thumbnail_url: string | null;
  /** Seconds, where known. Counts against the 30 s combined reference-clip pool. */
  duration: number | null;
  aspect_ratio: string | null;
  tags: string[];
  prompt: string | null;
}

export interface MusicVideoStyle {
  id: string;
  name: string;
  description: string;
}

// ── Picture books (Picture Book Studio) ───────────────────────────────────────

export type PictureBookAgeBand = 'board' | 'picture' | 'early-reader';
export type PictureBookQuality = 'low' | 'medium';
export type PictureBookLettering = 'typeset' | 'lettered';
export type PictureBookStatus = 'draft' | 'generating' | 'ready' | 'failed';
export type PictureBookExportKind = 'interior-pdf' | 'cover-pdf' | 'ebook-pdf' | 'images-zip';

/** A recurring character: UPPERCASE name + ONE fixed physical description. */
export interface PictureBookCastInput {
  name: string;
  /** Physical appearance only (≤240 chars) — no style words, no personality. */
  description: string;
}

/**
 * A recurring SETTING (the places bible): UPPERCASE name + ONE fixed physical
 * description — architecture, landmarks, colours, layout. Recurring settings
 * only (the burrow, the hill); a one-off location stays in the page's visual.
 */
export interface PictureBookPlaceInput {
  name: string;
  /** Physical look only (≤240 chars): architecture, landmarks, colours, layout — no style words. */
  description: string;
}

/** One interior page of an authored plan. */
export interface PictureBookPlanPageInput {
  /**
   * page (art + words, default) | text-page (words only, no art) | spread
   * (ONE picture across two facing pages — a panorama or the big moment;
   * at most 1/3 of the pages, never page 1, and it must START on an even page
   * (2–3, 4–5 …) or the server demotes it to a single page; the words sit on
   * one half; one render, one page credit).
   */
  kind?: 'page' | 'text-page' | 'spread';
  /** The exact words on the page. */
  text: string;
  /** The scene for the art — refer to characters by NAME, never re-describe them. */
  visual: string;
  /** Cast NAMES physically in this picture. */
  cast?: string[];
  /** The place NAME this page happens in — name it here, do not re-describe it in the visual. */
  place?: string;
}

/**
 * A caller-authored book plan (PREFERRED over idea/script): Genfire renders
 * exactly these words and runs no planner of its own.
 */
export interface PictureBookPlanInput {
  title: string;
  premise?: string;
  synopsis?: string;
  cast?: PictureBookCastInput[];
  /** The places bible: up to 4 recurring settings, one reference sheet each. */
  places?: PictureBookPlaceInput[];
  /** Interior pages in reading order (4–48); covers are added for you. */
  pages: PictureBookPlanPageInput[];
  cover_visual?: string;
  back_cover_blurb?: string;
  dedication?: string;
}

export interface CreatePictureBookRequest {
  /** PREFERRED: your own complete plan — title, cast bible, every page's text + visual, cover + blurb. */
  plan?: PictureBookPlanInput;
  /** Fallback: one-line story premise; Genfire's planner writes the book from it. Provide plan, idea OR script. */
  idea?: string;
  /** The full story text, one paragraph per page; the planner splits it into pages. */
  script?: string;
  title?: string;
  /** board (0–3) | picture (3–7, default) | early-reader (5–8) — sets the words-per-page budget. */
  age_band?: PictureBookAgeBand;
  /** Interior page count within the age band's options (defaults 12 / 24 / 32). */
  pages?: number;
  /** Illustration style id — see {@link GenFireClient.listPictureBookStyles}. Default "storybook". */
  style_id?: string;
  /** Format id (KDP trims, a4, digital-* aspects). Default "kdp-8.5x8.5". */
  format_id?: string;
  /** GPT Image 2 quality for every unit. Default "low". */
  quality?: PictureBookQuality;
  /** typeset (default, words set in post) | lettered (painted into the art). */
  lettering?: PictureBookLettering;
  /** Up to 4 recurring characters. Omit to let the planner invent the cast. */
  cast?: PictureBookCastInput[];
  /** Bill a workspace credit pool instead of the personal balance. */
  team_id?: string;
}

// ── Coloring books ─────────────────────────────────────────────────────────
// The same documents, runs and exports as picture books, drawn as
// black-and-white line art. A separate request type rather than a flag,
// because the inputs barely overlap.

export type ColoringComplexity = 'toddler' | 'kids' | 'tween' | 'adult';
export type ColoringLineWeight = 'bold' | 'medium' | 'fine';
export type ColoringBorder = 'none' | 'thin' | 'decorative';

export interface ColoringBookPageInput {
  /**
   * ONE concrete sentence naming what is drawn and what it is doing:
   * "A barn owl landing on a fence post, wings spread wide."
   *
   * Never mention colour, shading, ink, outlines or "coloring page" — the
   * medium is fixed and repeating it only confuses the drawing.
   */
  subject: string;
  /** One short clause: where the subject sits in the frame, what fills the rest. */
  composition?: string;
  /** Two or three words naming the page; printed only if `captions` is on. */
  caption?: string;
  /** Cast NAMES in this drawing (recurring-character books only). */
  cast?: string[];
}

export interface ColoringBookPlanInput {
  title: string;
  /** One line describing what every page shows. */
  theme?: string;
  subtitle?: string;
  cast?: PictureBookCastInput[];
  /**
   * The pages, in order (8–120).
   *
   * THE RANGE RULE: no two may share a subject, and scale, angle, energy and
   * setting must vary across the book. A forty-page book of one repeated idea
   * is the default failure mode and it is worthless. Repeats are dropped
   * server-side and reported in the estimate's `warnings`.
   */
  pages: ColoringBookPageInput[];
  /** The most appealing subject in the book, for a FULL-COLOUR cover. */
  cover_visual?: string;
  back_cover_blurb?: string;
}

export interface CreateColoringBookRequest {
  /** PREFERRED: your own page list — drawn exactly as written, no server planner. */
  plan?: ColoringBookPlanInput;
  /** Fallback: one line describing what every page shows. Provide plan OR theme. */
  theme?: string;
  title?: string;
  /** How many drawings (8–120). With `blank_backs` on, the PRINTED interior is twice this. */
  pages?: number;
  /** How much detail is in each drawing — the choice that matters most. Default "kids". */
  complexity?: ColoringComplexity;
  /** Stroke weight. Defaults to what the complexity reads best at. */
  line_weight?: ColoringLineWeight;
  /** A frame drawn around each page. Default "none". */
  border?: ColoringBorder;
  /** A SUBJECT WORLD — see {@link GenFireClient.listColoringBookStyles}. The medium is always black ink on white paper. Default "animals". */
  style_id?: string;
  /** Trim id. Default "kdp-8.5x11" — the coloring-book shelf size. */
  format_id?: string;
  /** GPT Image 2 quality for every page. Default "low". */
  quality?: PictureBookQuality;
  /** Default true on print: a blank page behind every drawing so markers cannot bleed through. DOUBLES the printed page count and thickens the spine. */
  blank_backs?: boolean;
  /** Default false: a coloring page sits inside a white border you colour up to. */
  bleed?: boolean;
  /** Print each page's caption in the margin under the drawing. Default false. */
  captions?: boolean;
  /** Up to 4 recurring characters — character coloring books only. */
  cast?: PictureBookCastInput[];
  /** Bill a workspace credit pool instead of the personal balance. */
  team_id?: string;
}

export interface ColoringBookCostEstimate {
  object: 'coloring_book_cost_estimate';
  estimated_credits: number;
  breakdown: PictureBookCostLine[];
  current_credits: number | null;
  affordable: boolean | null;
  plan: {
    title: string;
    theme: string;
    pages: number;
    /** Every page's subject — read these back before spending; it is the cheapest way to catch a repetitive book. */
    subjects: string[];
    /** Repeats that were dropped, and anything else advisory. */
    warnings?: string[];
  };
  config: {
    pages: number;
    complexity: ColoringComplexity;
    line_weight: ColoringLineWeight;
    border: ColoringBorder;
    style_id: string;
    format_id: string;
    quality: PictureBookQuality;
    blank_backs: boolean;
    bleed: boolean;
  };
  /** What the printer actually binds — blank backs double it. */
  printed_interior_pages: number;
}

export interface ColoringBookCatalog {
  object: 'coloring_book_catalog';
  styles: Array<{
    id: string;
    label: string;
    tagline: string;
    /** What this world draws. A style never names a medium. */
    subject_world: string;
    suggested_complexity: ColoringComplexity;
    palette: string[];
    thumbnail_url: string;
  }>;
  formats: Array<{
    id: string; label: string; kind: 'print' | 'digital'; group: string; aspect: string;
    trim_in: { w: number; h: number } | null; note: string | null; kdp_ready: boolean;
  }>;
  complexities: Array<{
    id: ColoringComplexity; label: string; ages: string; note: string;
    line_weight: ColoringLineWeight; page_options: number[];
  }>;
  line_weights: ColoringLineWeight[];
  borders: ColoringBorder[];
  qualities: PictureBookQuality[];
  export_kinds: PictureBookExportKind[];
  page_range: { min: number; max: number; large_run: number };
  defaults: Record<string, unknown>;
  interior: string;
}

export interface PictureBookCostLine {
  label: string;
  unit_key: string;
  units: number;
  unit_credits: number;
  credits: number;
}

export interface PictureBookCostEstimate {
  object: 'picture_book_cost_estimate';
  estimated_credits: number;
  breakdown: PictureBookCostLine[];
  current_credits: number | null;
  affordable: boolean | null;
  /** What the planner would build — title, page count and cast. */
  plan: {
    title: string;
    premise: string;
    pages: number;
    art_pages: number;
    cast: Array<{ name: string; description: string }>;
    places?: Array<{ name: string; description: string }>;
  };
  config: {
    age_band: PictureBookAgeBand;
    pages: number;
    style_id: string;
    format_id: string;
    quality: PictureBookQuality;
    lettering: PictureBookLettering;
  };
}

export interface PictureBookStyle {
  id: string;
  label: string;
  tagline: string;
  palette: string[];
  font_id: string;
  thumbnail_url: string;
}

export interface PictureBookFormat {
  id: string;
  label: string;
  kind: 'print' | 'digital';
  group: string;
  aspect: string;
  trim_in: { w: number; h: number } | null;
  note: string | null;
}

export interface PictureBookAgeBandSpec {
  id: PictureBookAgeBand;
  label: string;
  ages: string;
  words_per_page: [number, number];
  page_options: number[];
  default_pages: number;
}

export interface PictureBookCatalog {
  object: 'picture_book_catalog';
  styles: PictureBookStyle[];
  formats: PictureBookFormat[];
  age_bands: PictureBookAgeBandSpec[];
  qualities: PictureBookQuality[];
  lettering_modes: PictureBookLettering[];
  export_kinds: PictureBookExportKind[];
  defaults: { age_band: PictureBookAgeBand; style_id: string; format_id: string; quality: PictureBookQuality; lettering: PictureBookLettering };
}

export interface PictureBookPage {
  id: string;
  /** spread = one picture across two facing interior pages (two page slots). */
  kind: 'front-cover' | 'title' | 'page' | 'spread' | 'text-page' | 'back-cover';
  order: number;
  /** Reader-facing interior page number(s): "4" or "4–5" for a spread; null on covers. */
  page_number?: string | null;
  page_numbers?: number[];
  text: string;
  visual: string;
  cast: string[];
  /** The place NAME this page happens in (its sheet rides along), or null. */
  place?: string | null;
  place_id?: string | null;
  layout: 'art-full' | 'art-text-split' | 'text-page';
  has_art: boolean;
  art_url: string | null;
  art_status: 'pending' | 'generating' | 'ready' | 'failed';
  art_error: string | null;
}

export interface PictureBookCastMember {
  id: string;
  name: string;
  description: string;
  has_sheet: boolean;
  sheet_url: string | null;
  sheet_status: 'none' | 'generating' | 'ready' | 'failed';
}

/** A recurring setting with its reference sheet (a wide establishing view). */
export interface PictureBookPlace {
  id: string;
  name: string;
  description: string;
  has_sheet: boolean;
  sheet_url: string | null;
  sheet_status: 'none' | 'generating' | 'ready' | 'failed';
}

export interface PictureBookExport {
  id?: string;
  object?: 'picture_book_export';
  book_id?: string;
  kind: PictureBookExportKind;
  url: string | null;
  bytes?: number | null;
  warnings: string[];
  spec?: Record<string, unknown> | null;
  created_at: string;
}

export interface PictureBook {
  object: 'picture_book';
  id: string;
  title: string;
  author: string | null;
  status: PictureBookStatus;
  age_band: PictureBookAgeBand;
  quality: PictureBookQuality;
  lettering: PictureBookLettering;
  style_id: string | null;
  format_id: string | null;
  aspect: string | null;
  page_count: number;
  ready_pages: number;
  /** Stage progress while status is "generating". */
  progress: RunProgress | null;
  generation: { stage: string; done: number; total: number; error: string | null } | null;
  premise: string | null;
  synopsis: string | null;
  cast: PictureBookCastMember[];
  /** The places bible — recurring settings, one reference sheet each. */
  places?: PictureBookPlace[];
  pages: PictureBookPage[];
  exports: Array<{ id: string; kind: PictureBookExportKind; url: string; warnings: string[]; created_at: string }>;
  credits: { quoted: number; spent: number } | null;
  /** Studio deep link (path on genfire.ai). */
  url: string;
  created_at: string;
  updated_at: string;
}

// ── Drama Studio (/v1/dramas; 503 `drama_unavailable` until it is enabled for the account) ──
//
// A drama is a document, not a run: create it (free analysis), read it, then
// start one job at a time and read it again. Only jobs spend credits; price
// each with estimateDramaCost first.

/** The look catalog's ids: {@link GenFireClient.listDramaLooks} describes each. */
export type DramaStyleId =
  | 'cinematic' | 'k-drama' | 'rom-com' | 'coming-of-age' | 'retro-90s' | 'dark-academia'
  | 'neo-noir' | 'telenovela' | 'phone' | 'anime' | 'cel-2d' | 'storybook-2d' | 'toon-3d'
  | 'painterly-3d' | 'cgi' | 'clay' | 'painted-2-5d' | 'animal-3d' | 'noir-3d' | 'hyperreal-3d'
  | 'doll-3d' | 'crochet' | 'paper-diorama' | 'pixel-art' | 'paper-collage' | 'ink-cartoon';
export type DramaAspectRatio = '9:16' | '16:9' | '1:1' | '4:3' | '3:4' | '21:9';
/**
 * Per engine. `prime`: 480p, 720p or 1080p, each made directly. `pro`: `480p` is a
 * cheap draft that can be finished later at 1080p or 4K; 1080p and 4K shoot a
 * draft of every clip, then finish it. `fast`: 480p or 720p. A quality the
 * engine cannot make is lowered to its highest one, never refused.
 */
export type DramaQuality = '480p' | '720p' | '1080p' | '4k';
/**
 * `prime` (the default): made directly at 480p, 720p or 1080p (no drafts, no
 * finals); 4–44 s clips of several timed shots with their own sound, and the
 * next clip of a scene continues the one before it. `pro`: 480p drafts, then
 * 1080p / 4K finals; 5–15 s clips. `fast`: cheaper, 480p or 720p, no finals.
 */
export type DramaEngine = 'prime' | 'pro' | 'fast';
/**
 * An anime drama's engines: the Drama three plus `kling` (3–45 s clips; a
 * 480p draft finished at 1080p by a `final` job), `seedance26` (720p, 1080p
 * or 4K), `seedance26_flash` (720p or 1080p) and `muse` (720p, up to 20
 * reference pictures). {@link GenFireClient.listDramaEngines} lists the ones
 * the account can use; one it cannot use yet is ignored.
 */
export type AnimeEngine = DramaEngine | 'kling' | 'seedance26' | 'seedance26_flash' | 'muse';
/** What one anime engine can do (`GET /v1/dramas/engines`). */
export interface DramaEngineInfo {
  object: 'drama_engine';
  id: AnimeEngine;
  label: string;
  hint: string;
  /** The model it renders with. */
  model_id: string;
  duration_seconds: { min: number; max: number };
  /** Lowest first. */
  resolutions: string[];
  /** Pictures of your own one clip can carry. */
  max_references: number;
  start_frame: boolean;
  end_frame: boolean;
  /** `native`: sent as frames; `reference`: sent as reference pictures with their role in the prompt. */
  frame_input: 'native' | 'reference';
  draft_to_final: boolean;
  draft_quality: string | null;
  finals: string[];
  /** A draft is finished later by a `final` job. */
  final_by_hand: boolean;
  /** How long a draft can still be finished, in minutes (null: no limit). */
  final_window_minutes: number | null;
  references: { images: number; audio: number; native: boolean };
}
/** One picture of your own on an anime drama: the opening frame, the closing frame, or a look to follow. */
export interface DramaReference {
  role: 'start' | 'end' | 'reference';
  /** https */
  url: string;
}
/** Anime: a character's traits, written into their description (a word or two each). */
export interface DramaCastTraits {
  gender?: 'female' | 'male';
  age?: number;
  body_type?: string;
  face_shape?: string;
  eye_shape?: string;
  /** With `eye_color_left`: the right eye. */
  eye_color?: string;
  eye_color_left?: string;
  skin_tone?: string;
  facial_hair?: string;
  hair_length?: string;
  hair_color?: string;
  hair_tips?: string;
}
/** One character, place or prop of your anime dramas (`GET /v1/dramas/elements`). */
export interface DramaElement {
  object: 'drama_element';
  /** `cast`: an item of one of your anime dramas. `library`: an element of your Elements library (`drama_id` and `cast_id` are then empty). */
  source?: 'cast' | 'library';
  /** A library element's id: bring it in with `import_cast: { element_id }`. */
  element_id?: string;
  handle?: string;
  /** A library element filed in the Video Studio project the drama is linked to. */
  in_linked_project?: boolean;
  drama_id: string;
  drama_title: string;
  cast_id: string;
  kind: 'character' | 'location' | 'prop';
  name: string;
  description: string;
  thumb_url: string | null;
  updated_at: string;
}
/** `series` (the default): episodes follow the script's breaks. `film`: the whole script as ONE continuous film, never split (up to 240 s), for drama ads. `scene` (anime only): exactly one continuous clip, up to 44 s. */
export type DramaFormat = 'series' | 'film' | 'scene';
/** `drama` (the default) or `anime` (Genime, the anime studio): an anime drama is drawn in an anime style with its own palette, tempo, genre and frame rate. */
export type DramaStudio = 'drama' | 'anime';
/** Anime: how long shots run. `one_take` is one continuous shot; slow ≈ 5 s, steady ≈ 3 s, fast ≈ 2 s, rapid ≈ 1 s a shot. */
export type AnimeTempo = 'auto' | 'one_take' | 'slow' | 'steady' | 'fast' | 'rapid';
/** Anime: the beat and staging grammar. */
export type AnimeGenre = 'auto' | 'fight' | 'thriller' | 'family' | 'romance' | 'comedy' | 'horror';
/** Anime: drawings a second, held inside a 24 fps film (12 = "on twos", 8 = "on threes"). */
export type AnimeFps = 24 | 16 | 12 | 8;

/** An anime drama's settings ({@link GenFireClient.listAnimeCatalogs} lists the ids). Unknown values keep the default. */
export interface AnimeSettingsInput {
  /** An anime style id or label. */
  style?: string;
  /** A palette id, or `null` for none. */
  palette?: string | null;
  tempo?: AnimeTempo;
  genre?: AnimeGenre;
  fps?: AnimeFps;
  /** A language code or `auto`. */
  language?: string;
}

export interface AnimeSettings {
  style: string;
  palette: string | null;
  tempo: AnimeTempo;
  genre: AnimeGenre;
  fps: AnimeFps;
  language: string;
}

/** One cast member a drama starts with: the story uses this exact name instead of inventing a new one. */
export interface DramaCastSeedInput {
  /** `character` (default), `location` or `prop`. */
  kind?: 'character' | 'location' | 'prop';
  name: string;
  /** What they look like: physical and specific. */
  description?: string;
  personality?: string;
  /** More looks: a sentence, or outfits (states of a place or prop) by name. */
  looks?: string | Array<{ name: string; description?: string }>;
  role?: string;
  aliases?: string[];
  /** A character's age; none = treated as possibly under 18. */
  age?: number;
  /** Anime: traits written into the description. */
  traits?: DramaCastTraits;
  /** Anime: a style for this item's pictures only. */
  style?: string;
}

/** Anime: a character, place or prop copied (with its pictures) from another of your anime dramas. */
export interface DramaCastCopyInput {
  from_drama_id: string;
  cast_id: string;
}

/** Anime: an element of your Elements library brought into the cast; its picture becomes the item's art. */
export interface DramaCastElementInput {
  element_id: string;
}

/** A character, location or prop added to an existing drama (draw it with a `faces` or `cast` job). */
export interface DramaAddCastInput {
  kind?: 'character' | 'location' | 'prop';
  name: string;
  description?: string;
  role?: string;
  /** Anime: traits written into the description. */
  traits?: DramaCastTraits;
  /** Anime: a style for this item's pictures only. */
  style?: string;
}

/** The anime studio's catalogs (`GET /v1/dramas/looks?studio=anime`). */
export interface AnimeCatalogs {
  object: 'list';
  studio: 'anime';
  /** The anime styles: each id is a `style`. */
  data: Array<{ object: 'anime_style'; id: string; label: string; blurb: string; medium: 'cel' | 'painted' | 'graphic' | 'dimensional'; tint: string; preview_url: string | null }>;
  palettes: Array<{ object: 'anime_palette'; id: string; label: string; blurb: string; hexes: string[]; preview_url: string | null }>;
  tempos: Array<{ id: AnimeTempo; label: string; hint: string; shot_seconds: number | null }>;
  genres: Array<{ id: AnimeGenre; label: string; hint: string }>;
  fps: Array<{ fps: AnimeFps; label: string; hint: string }>;
  formats: Array<{ id: DramaFormat; label: string; hint: string }>;
  scene_lengths: number[];
  /** Lengths in seconds to offer for a `film`, and for one episode of a `series`. */
  film_lengths: number[];
  episode_lengths: number[];
  /** Episode counts to offer for a `series` (`auto` follows the script's breaks). */
  episode_counts: Array<number | 'auto'>;
  limits: { max_film_seconds: number; max_episode_seconds: number; max_episodes: number; max_clips_per_episode: number };
  /** The engines this account can use, with what each can do. */
  engines: DramaEngineInfo[];
  defaults: AnimeSettings;
}
export type DramaGlam = 'natural' | 'polished' | 'glam';
/** When a clip is refused by a content check: restage it, try once more, or leave it out. */
export type DramaBlockedRule = 'rewrite' | 'retry' | 'skip';
export type DramaExportKind = 'episode' | 'season' | 'pack';
export type DramaStatus = 'analyzing' | 'cast' | 'episodes' | 'ready' | 'failed';
export type DramaJobKind = 'faces' | 'cast' | 'plan' | 'clips' | 'final' | 'edit' | 'revise' | 'auto' | 'dub';
/** An episode by id, or by its number (`2` or `"2"`). */
export type DramaEpisodeRef = string | number;
/** A clip by id, or by its number in the episode. */
export type DramaClipRef = string | number;
/** Languages a drama is written in and dubbed into (a name such as "Spanish" is read too). */
export type DramaLanguageCode =
  | 'en' | 'es' | 'pt' | 'fr' | 'de' | 'it' | 'nl' | 'pl' | 'tr' | 'ru'
  | 'uk' | 'kk' | 'ar' | 'hi' | 'id' | 'vi' | 'th' | 'ja' | 'ko' | 'zh';
export type DramaTemplateCategory =
  | 'micro-drama' | 'cartoon' | 'claymation' | 'cinematic' | 'talking-object'
  | 'inside-the-body' | 'doll' | 'crochet' | 'singing';

export interface DramaEditOptions {
  /** Trim dead air at the head and tail of each clip. */
  tighten?: boolean;
  /** A name card the first time each character appears. */
  name_cards?: boolean;
  /** Burned-in subtitles. */
  subtitles?: boolean;
  /** An instrumental score under the dialogue. Billed. */
  music?: boolean;
  /** Remove each clip's built-in music; keep the voices and the sounds of the place. */
  clean_sound?: boolean;
}

/** The product a drama ad places. Its photo is used exactly as given and keeps its brand. */
export interface DramaProduct {
  name: string;
  /** The product photo (https). */
  image_url: string | null;
  /** What the story should show about it ("the cap clicks shut", "never call it a cure"). */
  notes: string | null;
  /** Genfire brand and product ids, when it comes from the brand library. */
  brand_id: string | null;
  product_id: string | null;
}

/**
 * Series format, drama-ad product and template: the same flat keys on
 * {@link CreateDramaRequest} and in settings. A nested `product` is also
 * accepted; `product: null` removes it.
 */
export interface DramaAdInput {
  format?: DramaFormat;
  /** Drama ads: https URL of the product photo. */
  product_image_url?: string;
  product_name?: string;
  product_notes?: string;
  brand_id?: string;
  product_id?: string;
  product?: Partial<DramaProduct> | null;
  /**
   * A ready story to start from ({@link GenFireClient.listDramaTemplates}). On
   * create it is a source on its own; its look, aspect ratio, format and
   * length are defaults the other fields override.
   */
  template_id?: string;
}

export interface DramaSettingsInput extends DramaAdInput {
  /** A style id, or any other text as a free-text look. */
  style?: DramaStyleId | (string & {});
  custom_style?: string | null;
  aspect_ratio?: DramaAspectRatio;
  /** Anime dramas may also use the anime engines. */
  engine?: AnimeEngine;
  quality?: DramaQuality;
  glam?: DramaGlam;
  blocked_rule?: DramaBlockedRule;
  /** A language code (`en`, `es`, `ja`, …) or `auto`. */
  language?: string;
  episode_count?: number | 'auto';
  episode_seconds?: number;
  voice_lock?: boolean;
  continuity?: boolean;
  auto_faces?: boolean;
  edit?: DramaEditOptions;
  /** Anime dramas only: style, palette, tempo, genre, frame rate. */
  anime?: AnimeSettingsInput;
  /** Anime dramas only: your own pictures by role (up to 10; `[]` clears them). */
  references?: DramaReference[];
}

export interface DramaSettings {
  style: DramaStyleId;
  custom_style: string | null;
  aspect_ratio: DramaAspectRatio;
  engine: DramaEngine;
  quality: DramaQuality;
  glam: DramaGlam;
  blocked_rule: DramaBlockedRule;
  episode_count: number | 'auto';
  episode_seconds: number;
  language: string;
  voice_lock: boolean;
  continuity: boolean;
  auto_faces: boolean;
  edit: Required<DramaEditOptions>;
  format: DramaFormat;
  product: DramaProduct | null;
  template_id: string | null;
  /** Present on an anime drama. */
  anime?: AnimeSettings;
  /** Present on an anime drama. */
  references?: DramaReference[];
}

/** One source: `script` (text), `script_url` (a PDF, DOCX, FDX, TXT, MD or Fountain file), `idea`, or `template_id` (an idea alongside a template adds a twist). */
export interface CreateDramaRequest extends DramaAdInput {
  script?: string;
  script_url?: string;
  script_name?: string;
  idea?: string;
  title?: string;
  style?: DramaSettingsInput['style'];
  aspect_ratio?: DramaAspectRatio;
  /** Anime dramas may also use the anime engines. */
  engine?: AnimeEngine;
  quality?: DramaQuality;
  language?: string;
  episode_count?: number | 'auto';
  episode_seconds?: number;
  /** `anime` starts an anime drama (`style` is then an anime style). */
  studio?: DramaStudio;
  /** Anime dramas: style, palette, tempo, genre, frame rate. */
  anime?: AnimeSettingsInput;
  /** Anime dramas: your own pictures by role (up to 10, https). */
  references?: DramaReference[];
  /** The cast to start with: written in under these exact names. Anime: also copies from your other anime dramas. */
  cast?: Array<DramaCastSeedInput | DramaCastCopyInput | DramaCastElementInput>;
  /** One of your Video Studio projects to file the drama's clips and films into (an id you cannot file into is ignored). */
  project_id?: string;
  /** Any other setting (glam, blocked_rule, voice_lock, …). */
  settings?: DramaSettingsInput;
}

export type DramaJob =
  | { kind: 'faces'; cast_ids?: string[] }
  | { kind: 'cast'; cast_ids?: string[]; look_ids?: string[]; redo?: boolean }
  | { kind: 'plan'; episode_ids?: DramaEpisodeRef[]; redo?: boolean }
  /** `takes` (anime): 2–4 takes of each clip in one run, each billed; pick one with `use_take`. */
  | { kind: 'clips'; episode_id: DramaEpisodeRef; clip_ids?: string[]; redo?: boolean; quality?: DramaQuality; takes?: number }
  | { kind: 'final'; episode_id: DramaEpisodeRef; clip_ids?: string[]; resolution?: '1080p' | '4k' }
  | { kind: 'edit'; episode_id: DramaEpisodeRef; options?: DramaEditOptions; instruction?: string }
  | { kind: 'revise'; target: { cast_id: string; look_id?: string } | { episode_id: DramaEpisodeRef; clip_id: string }; instruction: string }
  | { kind: 'auto'; episode_ids?: DramaEpisodeRef[]; takes?: number }
  /** Re-voice an episode's current film in another language: the same picture, new voices. Running it again re-voices only changed lines. */
  | { kind: 'dub'; episode_id: DramaEpisodeRef; language: DramaLanguageCode | (string & {}); subtitles?: boolean };

export interface RunDramaJobRequest {
  job: DramaJob;
  /** A cap: the job is quoted first and, above it, nothing starts (409 `over_max_credits` with the quote). */
  max_credits?: number;
}

export interface DramaLineInput {
  speaker_id?: string;
  speaker_name?: string;
  kind?: 'dialogue' | 'voiceover' | 'offscreen';
  text: string;
  delivery?: string;
}

/**
 * Free edits; the keys present are applied in this order: title, settings,
 * project_id, choose_face, cast, add_cast, import_cast, add_look, add_episode, add_clip,
 * add_scene, clip, clear_clip, upload_take, use_take, use_edit, remove_clip,
 * remove_episode, publication.
 */
export interface UpdateDramaRequest {
  title?: string;
  settings?: DramaSettingsInput;
  /** Link the drama to one of your Video Studio projects (its clips and films are filed there); `null` clears the link. */
  project_id?: string | null;
  /** Grow the drama by one scene (free): see {@link GenFireClient.addDramaScene}. */
  add_scene?: DramaAddSceneInput;
  /** Publication settings, saved without publishing: see {@link GenFireClient.updateDramaPublication}. */
  publication?: DramaPublicationSettingsInput;
  choose_face?: { cast_id: string; version_id: string };
  cast?: {
    cast_id: string; name?: string; role?: string; tier?: 'lead' | 'supporting' | 'minor';
    description?: string; personality?: string; age?: number | null; optional?: boolean; voice_description?: string;
    /** Anime: a style for this item's pictures only; `null` goes back to the drama's style. */
    style?: string | null;
  };
  /** Add a character, location or prop (or several). */
  add_cast?: DramaAddCastInput | DramaAddCastInput[];
  /** Anime: copy a character, place or prop (or several) with its pictures from another of your anime dramas. A name already in the cast gets a number. */
  import_cast?: DramaCastCopyInput | DramaCastElementInput | Array<DramaCastCopyInput | DramaCastElementInput>;
  add_look?: { cast_id: string; name: string; description: string; episode_indexes?: number[] };
  /** `true`: write the next episode from the story so far (free; plan it with a `plan` job). */
  add_episode?: boolean;
  clip?: {
    episode_id: DramaEpisodeRef; clip_id: string; title?: string; prompt?: string; direction?: string; seconds?: number;
    lines?: DramaLineInput[]; on_screen?: Array<{ kind?: string; text: string; cast_id?: string | null }>;
    cast?: Array<{ cast_id: string; look_id?: string | null }>; location_id?: string | null; location_look_id?: string | null;
  };
  use_take?: { episode_id: DramaEpisodeRef; clip_id: string; take_id: string };
  use_edit?: { episode_id: DramaEpisodeRef; edit_id: string };
  /** A clip added by hand (shoot it with a `clips` job). No `after_clip_id` = at the end. */
  add_clip?: DramaAddClipInput;
  /** Drop a clip's takes so the next `clips` job shoots it again. */
  clear_clip?: { episode_id: DramaEpisodeRef; clip_id: DramaClipRef };
  /** The user's own video (https) as a clip's take; never billed. */
  upload_take?: { episode_id: DramaEpisodeRef; clip_id: DramaClipRef; video_url: string };
  /** Delete a clip. Cannot be undone. */
  remove_clip?: { episode_id: DramaEpisodeRef; clip_id: DramaClipRef };
  /** Delete an episode. Cannot be undone. */
  remove_episode?: { episode_id: DramaEpisodeRef } | DramaEpisodeRef;
}

/** One more scene: a clip that continues the one before it. */
export interface DramaAddSceneInput {
  prompt: string;
  seconds?: number;
  /** The clip it follows; none = at the end. */
  after_clip_id?: DramaClipRef;
  /** The episode (or film part) it goes into; none = the last one. */
  episode_id?: DramaEpisodeRef;
  cast_ids?: string[];
  location_id?: string | null;
  title?: string;
  /** `false`: a cut. Default: it continues the clip before it when it stays in the same place. */
  continues?: boolean;
}

/** A drama after {@link GenFireClient.addDramaScene}: `added` names what to shoot. */
export interface DramaSceneAdded extends Drama {
  added: { episode_id: string; clip_id: string; new_episode: boolean; became_film: boolean };
}

// ── Publishing a drama ──────────────────────────────────────────────────────

export type DramaPublicationType = 'film' | 'series' | 'carousel';
/** `null`: not published. `pending`: the review is running. `awaiting_confirm`: the review flagged media. */
export type DramaPublicationState = 'pending' | 'awaiting_confirm' | 'published' | null;
export type DramaReaction = 'like' | 'dislike' | null;
export type DramaCommentSort = 'top' | 'newest';
export type DramaRelatedFilter = 'all' | 'most_liked' | 'most_viewed' | 'from_author';

interface DramaMediaDisplay { width?: number; height?: number; name?: string; object_fit?: 'cover' | 'contain' }
/**
 * One of the drama's own ready pictures or videos. The short form maps
 * `job` to a take id, `video` to an episode or edit id, and `media` to a
 * picture version id, a cast id or `poster`.
 */
export type DramaMediaRef = DramaMediaDisplay & (
  | { kind: 'poster' }
  | { kind: 'take'; episode_id: string; clip_id: string; take_id: string }
  | { kind: 'film'; episode_id: string; edit_id?: string | null }
  | { kind: 'cast'; cast_id: string; look_id?: string | null; face?: boolean }
  | { type: 'job' | 'video' | 'media'; id: string }
);

export interface DramaPublicationSettings {
  /** The public title. Not the drama's own title: renaming the drama never changes it. */
  name: string | null;
  /** The link name. Kept unless you send a new one. */
  slug: string | null;
  description: string | null;
  social_post_url: string | null;
  cover: DramaMediaRef | null;
  gallery_media: DramaMediaRef[];
  /** Co-authors: only members of the drama's team are kept. */
  author_user_ids: string[];
  tags: string[];
  show_prompts: boolean;
  /** Show the plan (cast, scenes, clips) and let others copy it; `false` shows the films only. */
  show_canvas: boolean;
  /** List it in Explore; `false` keeps the public link working. */
  is_discoverable: boolean;
  type: DramaPublicationType;
  is_ongoing: boolean;
}
/** A partial update: a key left out is unchanged, `null` clears it. */
export type DramaPublicationSettingsInput = { [K in keyof DramaPublicationSettings]?: DramaPublicationSettings[K] | null };

export interface DramaPublicationMedia {
  key: string;
  ref: DramaMediaRef;
  type: 'image' | 'video';
  url: string;
  thumbnail_url: string | null;
  label: string;
}
export interface DramaFlaggedItem extends DramaPublicationMedia { reason: string }

export interface DramaPublication {
  object: 'drama_publication';
  project_id: string;
  publication_id: string | null;
  state: DramaPublicationState;
  /** The snapshot the public page shows: a public page never shows the working drama. */
  snapshot_id: string | null;
  settings: DramaPublicationSettings;
  public_url: string | null;
  has_changes_since_publish: boolean;
  /** The open review: confirm it (publish with `flagged` hidden) or cancel it. */
  review: { id: string; status: 'pending' | 'awaiting_confirm'; created_at: string; flagged: DramaFlaggedItem[] } | null;
  /** What the public page shows now (the snapshot's values, not the settings'). */
  visibility: { prompts_visible: boolean; canvas_visible: boolean; discoverable: boolean };
  published_at: string | null;
  snapshot_at: string | null;
  cover_url: string | null;
  gallery: DramaPublicationMedia[];
  views: number;
  likes: number;
  comments: number;
}

export interface DramaPublicAuthor { name: string; handle: string | null; avatar_url: string | null }

/** A published drama as anyone reads it: the frozen snapshot. */
export interface DramaPublicPage {
  object: 'drama_public_page';
  publication: {
    project_id: string; publication_id: string | null; snapshot_id: string | null; slug: string | null; public_url: string | null;
    name: string; description: string | null; social_post_url: string | null; tags: string[]; type: DramaPublicationType; is_ongoing: boolean;
    prompts_visible: boolean; canvas_visible: boolean; cover_url: string | null; gallery: DramaPublicationMedia[];
    published_at: string | null; snapshot_at: string | null;
  };
  authors: DramaPublicAuthor[];
  stats: {
    studio: string; credits: number; generations: number;
    models: Array<{ id: string; label: string; kind: 'video' | 'image'; count: number; percent: number }>;
    episodes: number; clips: number; seconds: number;
  };
  brief: { title: string; logline: string; themes: string[]; parts: Array<{ index: number; title: string; synopsis: string }>; reading_seconds: number; image_count: number };
  explore: DramaPublicationMedia[];
  counts: { views: number; likes: number; comments: number };
  viewer: { reaction: DramaReaction; following: boolean; is_owner: boolean };
  /** The read-only drama behind the page. */
  drama: Drama;
  episodes: DramaEpisode[];
}

export interface DramaPublicationPreview {
  object: 'drama_publication_preview';
  publication: DramaPublication;
  /** The page as it would publish now. */
  preview: DramaPublicPage;
  /** The page that is up; `null` when not published. */
  snapshot: DramaPublicPage | null;
}

export interface DramaComment {
  object: 'drama_comment';
  id: string;
  parent_id: string | null;
  author: DramaPublicAuthor;
  text: string;
  created_at: string;
  likes: number;
  liked: boolean;
  can_delete: boolean;
  replies?: DramaComment[];
}
export interface DramaCommentList extends ListResponse<DramaComment> { sort: DramaCommentSort; total: number }

export interface DramaPublishedListItem {
  object: 'drama_published';
  id: string;
  slug: string | null;
  title: string;
  thumbnail_url: string | null;
  author: DramaPublicAuthor;
  views: number;
  likes: number;
  published_at: string | null;
  studio: DramaStudio;
}

export interface DramaAddClipInput {
  episode_id: DramaEpisodeRef;
  after_clip_id?: DramaClipRef;
  title?: string;
  /** One or two plain sentences: what happens. */
  prompt: string;
  seconds?: number;
  location_id?: string | null;
  cast_ids?: string[];
}

export interface DramaNextStep {
  /** wait | stop | generate_faces | choose_faces | generate_cast | plan_episodes | shoot_episode | finish_episode | make_edit | export | auto | start_over */
  action: string;
  /** True when the step can spend credits: price it with estimateDramaCost first. */
  billable: boolean;
  /** Body for estimateDramaCost / runDramaJob. */
  job?: DramaJob;
  /** Body for updateDrama. */
  update?: UpdateDramaRequest;
  /** Body for exportDrama. */
  export?: { kind: DramaExportKind; episode_id?: string };
  cast_ids?: string[];
  episode_ids?: string[];
  choices?: Array<{ cast_id: string; name: string; version_ids: string[] }>;
  resolutions?: string[];
  kinds?: string[];
  note?: string;
}

export interface DramaCastItem {
  id: string;
  kind: 'character' | 'location' | 'prop';
  name: string;
  role: string;
  optional: boolean;
  /** Characters only. */
  protected?: boolean;
  face_chosen?: boolean;
  face_version_id?: string | null;
  face_options?: Array<{ id: string; url: string }>;
  voice_ready?: boolean | null;
  looks: Array<{ id: string; name: string; ready: boolean; url: string | null }>;
}

export interface DramaEditSummary { id: string; name: string; status: string; url: string | null }

/** One film of an episode: the Original or an edit. */
export interface DramaFilm {
  id: string;
  name: string;
  kind: 'original' | 'edit';
  status: string;
  url: string | null;
  seconds: number;
  /** A run id (`dash_video_<id>`) usable wherever a run id is; null until the film is in the history. */
  film_run_id: string | null;
  /** The film the episode plays and exports. */
  current: boolean;
}

/** An episode dubbed into another language. */
export interface DramaDub {
  id: string;
  language: DramaLanguageCode;
  status: string;
  url: string | null;
  subtitles: boolean;
  seconds: number;
  credits: number;
  error: string | null;
  /** The film it was dubbed from. */
  edit_id: string;
  run_id: string | null;
}

export interface DramaEpisodeSummary {
  id: string;
  index: number;
  title: string;
  synopsis: string;
  plan_status: 'none' | 'planning' | 'ready' | 'failed';
  seconds: number;
  clip_count: number;
  clips_ready: number;
  clips_failed: number;
  film_url: string | null;
  current_edit_id: string | null;
  edits: DramaEditSummary[];
  films: DramaFilm[];
  dubs: DramaDub[];
}

export interface Drama {
  object: 'drama';
  id: string;
  studio: DramaStudio;
  title: string;
  logline: string;
  status: DramaStatus;
  /** Studio deep link. */
  url: string;
  created_at: string;
  updated_at: string;
  analysis: {
    status: 'running' | 'done' | 'failed' | 'paused';
    stage: string;
    progress: number;
    episodes_done: number;
    episodes_total: number;
    error: string | null;
  };
  settings: DramaSettings;
  spent_credits: number;
  job: {
    running: boolean;
    kind: DramaJobKind | 'analyze' | null;
    stage: string | null;
    done: number;
    total: number;
    error: string | null;
    stop_requested: boolean;
    skipped: Array<{ label: string; reason: string }>;
  };
  cast: DramaCastItem[];
  episodes: DramaEpisodeSummary[];
  /** What can be done now, each with the body to send. Suggestions only: reading them starts nothing. */
  next_steps: DramaNextStep[];
  /** Set when runDramaJob replayed an earlier call with the same idempotency key. */
  replayed?: boolean;
  /** The Video Studio project the drama files its clips and films into. */
  project?: { id: string; name: string } | null;
  /** How the drama is published (the owner's read). */
  publication?: DramaPublication;
}

export interface DramaListItem {
  object: 'drama';
  id: string;
  studio: DramaStudio;
  title: string;
  logline: string;
  status: DramaStatus;
  style: DramaStyleId;
  aspect_ratio: DramaAspectRatio;
  episode_count: number;
  episodes_ready: number;
  cover_url: string | null;
  url: string;
  updated_at: string;
  format?: DramaFormat | null;
  clip_count?: number | null;
  project_id?: string | null;
  slug?: string | null;
  publication_state?: DramaPublicationState;
}

export interface DramaClip {
  id: string;
  index: number;
  title: string;
  seconds: number;
  status: 'none' | 'generating' | 'ready' | 'failed';
  error: string | null;
  flagged: unknown;
  prompt: string;
  lines: Array<{ kind: string; speaker_id: string | null; speaker: string | null; text: string; delivery: string | null }>;
  cast_looks: Array<{ cast_id: string; name: string | null; look_id: string | null; look_name: string | null }>;
  current_take_id: string | null;
  takes: Array<{
    id: string; number: number; resolution: string; status: string; draft: boolean; url: string | null;
    /** Present when the file did not match what was asked (left out of the film). */
    file_check?: { ok: boolean; seconds: number | null; problem: string | null };
    /** Present on a take with a protected character. */
    safety_look?: { ok: boolean; note: string | null };
    /** True for a video the user put in place of the shot. */
    uploaded?: boolean;
    /** Kling drafts: the final can be ordered until this time. */
    draft_expires_at?: string;
    /** Kling: the reference-sheet opening cut off the paid seconds. */
    opening_trim_seconds?: number;
    purchased_seconds?: number | null;
    seconds?: number;
  }>;
}

export interface DramaEpisode {
  object: 'drama_episode';
  id: string;
  drama_id: string;
  index: number;
  title: string;
  synopsis: string;
  plan_status: 'none' | 'planning' | 'ready' | 'failed';
  plan_error: string | null;
  seconds: number;
  film_url: string | null;
  current_edit_id: string | null;
  edits: DramaEditSummary[];
  films: DramaFilm[];
  dubs: DramaDub[];
  scenes: Array<{ id: string; label: string; heading: string }>;
  clips: DramaClip[];
}

export interface DramaCostEstimate {
  object: 'drama_cost_estimate';
  job: DramaJob;
  lines: Array<{
    unit: 'face' | 'sheet' | 'world' | 'poster' | 'voice' | 'clip' | 'final' | 'music' | 'sound' | 'dub'; label: string; count: number; seconds: number; total: number;
    /** Anime: takes of each clip (`count` and `seconds` already include them). */
    takes?: number;
    /** Kling: the seconds kept once each reference-sheet opening is cut off (`seconds` is what is rendered and billed). */
    finished_seconds?: number;
  }>;
  total: number;
  /** True when part of the price is a forecast (episodes not planned yet). */
  estimated: boolean;
  /** Free work the job also does. */
  free: string[];
  current_credits: number | null;
  affordable: boolean | null;
}

/** A ready story a drama can start from. */
export interface DramaTemplate {
  object: 'drama_template';
  id: string;
  category: DramaTemplateCategory;
  title: string;
  logline: string;
  style: DramaStyleId;
  aspect_ratio: DramaAspectRatio;
  format: DramaFormat;
  /** Target running time, seconds. */
  seconds: number;
  /** Built around the user's product (a drama ad). */
  product_placement: boolean;
  preview_url: string | null;
  poster_url: string | null;
  /** The whole story the script is written from ({@link GenFireClient.getDramaTemplate} only). */
  brief?: string;
}

export interface DramaTemplateList extends ListResponse<DramaTemplate> {
  categories: Array<{ id: DramaTemplateCategory; label: string }>;
}

/** One look of the catalog: pass its id as `style`. */
export interface DramaLook {
  object: 'drama_look';
  id: DramaStyleId;
  label: string;
  blurb: string;
  family: 'live' | 'animated';
  preview_url: string | null;
}

export interface DramaExport {
  object: 'drama_export';
  kind: DramaExportKind;
  url: string;
  file_name: string;
  bytes: number;
}

// ── Music Video Studio (/v1/music-video-projects; the app's 404 until it is enabled for the account) ──
//
// A project is a document, not a run: create it from a song (free read), read
// it, then run one job at a time. Paid jobs (cast, keyframes, shoot, final):
// price each with quoteMusicVideoJob first and pass the agreed total as
// max_credits.

export type MusicVideoMode = 'mix' | 'performance' | 'story' | 'visualizer' | 'lyric';
export type MusicVideoTier = 'economy' | 'standard' | 'cinematic';
export type MusicVideoAspectRatio = '16:9' | '9:16' | '1:1';
export type MusicVideoStage = 'song' | 'direction' | 'storyboard' | 'shoot' | 'release';
export type MusicVideoJobKind = 'read' | 'treatments' | 'plan' | 'cast' | 'keyframes' | 'shoot' | 'final' | 'assemble' | 'release';
export type MusicVideoOutputKind = 'full' | 'hook' | 'canvas' | 'lyric' | 'poster';
export type MusicVideoLyricLayout = 'line' | 'karaoke' | 'big-word';
/** A shot by id, or by its 1-based number ("Shot 4" = 4). */
export type MusicVideoShotRef = string | number;

export interface MusicVideoCaptions {
  enabled?: boolean;
  preset_id?: string;
  position?: 'top' | 'middle' | 'bottom';
  layout?: MusicVideoLyricLayout;
}

export interface MusicVideoSettingsInput {
  mode?: MusicVideoMode;
  tier?: MusicVideoTier;
  style?: string;
  custom_style?: string;
  aspect_ratio?: MusicVideoAspectRatio;
  density?: 'low' | 'medium' | 'high';
  isolate_vocals?: boolean;
  final_resolution?: '1080p' | '4k';
  /** One model for every shot (a shot's own `engine` still wins); null or "auto" = the tier picks per shot. Quote again after changing it. */
  engine?: MusicVideoShotEngine | 'auto' | null;
  /** Clip resolution for every shot; each model renders the nearest it supports; null or "auto" = each model's default. Quote again after changing it. */
  resolution?: MusicVideoResolution | 'auto' | null;
  captions?: boolean | MusicVideoCaptions;
}

/** `song_url` (https or an upload's asset_url) or `run_id` (a finished music run). */
export interface CreateMusicVideoProjectRequest extends MusicVideoSettingsInput {
  song_url?: string;
  run_id?: string;
  song?: { url?: string; run_id?: string; title?: string; lyrics?: string };
  title?: string;
  lyrics?: string;
  settings?: MusicVideoSettingsInput;
  team_id?: string;
}

export interface MusicVideoReleaseOutput {
  kind: MusicVideoOutputKind;
  hook_id?: string;
  start_sec?: number;
  end_sec?: number;
  shot_id?: MusicVideoShotRef;
  layout?: MusicVideoLyricLayout;
  backdrop_shot_id?: MusicVideoShotRef;
  at_sec?: number;
  captions?: boolean;
}

export type MusicVideoJob =
  | { kind: 'read' }
  | { kind: 'treatments'; redo?: boolean }
  | { kind: 'plan'; redo?: boolean }
  | { kind: 'cast'; cast_ids?: string[]; set_ids?: string[]; redo?: boolean }
  | { kind: 'keyframes'; shot_ids?: MusicVideoShotRef[]; section_index?: number; redo?: boolean; instruction?: string }
  | { kind: 'shoot'; shot_ids?: MusicVideoShotRef[]; section_index?: number; redo?: boolean }
  | { kind: 'final'; shot_ids?: MusicVideoShotRef[]; resolution?: '1080p' | '4k' }
  | { kind: 'assemble'; captions?: MusicVideoCaptions }
  | { kind: 'release'; outputs: MusicVideoReleaseOutput[] };

export interface RunMusicVideoJobRequest {
  job: MusicVideoJob;
  /** The quote total the user agreed to: the run never charges above it (units that do not fit are skipped, not charged). */
  max_credits?: number;
}

/** Project edits (free). Range: `"full"`, a hook id, `{ hook_id }`, `{ start_sec, end_sec }` or `{ full: true }`. */
export interface UpdateMusicVideoProjectRequest {
  title?: string;
  settings?: MusicVideoSettingsInput;
  range?: string | { hook_id?: string; start_sec?: number; end_sec?: number; full?: boolean };
  chosen_treatment_id?: string;
  brief?: string;
}

export interface MusicVideoCastInput {
  name: string;
  role?: 'artist' | 'character';
  source: 'photos' | 'influencer' | 'element' | 'generated' | 'masked';
  photo_urls?: string[];
  influencer_id?: string;
  element_id?: string;
  description?: string;
}

/** Video engines a shot may pin. */
export type MusicVideoShotEngine = 'seedance25' | 'seedance25_flash' | 'kling4_flash' | 'h3_turbo' | 'h3_lipsync';
/** Camera presets (prompt words only; never change a price). */
export type MusicVideoCameraPreset =
  | 'static' | 'push_in' | 'pull_back' | 'orbit_360' | 'arc_left' | 'handheld' | 'steadicam' | 'tracking'
  | 'crane_up' | 'crane_down' | 'truck_left' | 'truck_right' | 'tilt_up' | 'whip_pan' | 'low_angle_rise' | 'top_down';
/** Motion styles (prompt words only; never change a price). */
export type MusicVideoMotionStyle = 'slow_motion' | 'speed_ramp' | 'energetic';
/** Clip resolutions (h3_turbo / h3_lipsync 480p, 768p, 1080p; seedance25_flash 480p, 720p; kling4_flash 720p; seedance25 drafts at 480p). */
export type MusicVideoResolution = '480p' | '720p' | '768p' | '1080p';

export interface MusicVideoShotPatch {
  prompt?: string;
  motion?: string;
  role?: 'performance' | 'story' | 'broll' | 'visual';
  cast_ids?: string[];
  set_id?: string | null;
  lip_sync?: boolean;
  /** null = back to the project tier. */
  tier?: MusicVideoTier | null;
  /** Pin the video engine; null (or "auto") = the tier picks. A singing shot on an engine that cannot hear the song gets a lip-sync pass, priced in the quote. */
  engine?: MusicVideoShotEngine | 'auto' | null;
  /** Camera preset; null (or "none") = the shot's motion text decides. */
  camera?: MusicVideoCameraPreset | 'none' | null;
  /** Motion style; null (or "natural") = natural. */
  motion_style?: MusicVideoMotionStyle | 'natural' | null;
  /** Clip resolution for this shot; null (or "auto") = the project's. */
  resolution?: MusicVideoResolution | 'auto' | null;
}

export interface MusicVideoShotOp {
  /** `set` applies tier / engine / resolution / camera / motion_style / lip_sync to every shot in `shot_ids` (never moves a shot). */
  op: 'split' | 'merge' | 'delete' | 'reorder' | 'retime' | 'reuse' | 'set';
  shot_id?: MusicVideoShotRef;
  shot_ids?: MusicVideoShotRef[];
  at_sec?: number;
  section_index?: number;
  start_sec?: number;
  end_sec?: number;
  source_shot_id?: MusicVideoShotRef | null;
  /** set: null (or "default" / "project") = back to the project tier. */
  tier?: MusicVideoTier | 'default' | 'project' | null;
  /** set: null (or "auto") = the tier picks. */
  engine?: MusicVideoShotEngine | 'auto' | null;
  /** set: null (or "none") = no preset. */
  camera?: MusicVideoCameraPreset | 'none' | null;
  /** set: null (or "natural") = natural. */
  motion_style?: MusicVideoMotionStyle | 'natural' | null;
  /** set: sing those shots on camera, or not. */
  lip_sync?: boolean;
  /** set: clip resolution for those shots; null (or "auto") = the project's. */
  resolution?: MusicVideoResolution | 'auto' | null;
}

export interface MusicVideoNextStep {
  /** wait | stop | set_song | read_song | pick_range | write_treatments | choose_treatment | add_cast | draw_cast | plan | replan | draw_keyframes | review_animatic | shoot | retry_failed | finish_drafts | assemble | release | export */
  action: string;
  /** True when the step can spend credits: quote it first and get the user's OK on the exact total. */
  billable: boolean;
  hint: string;
  /** Body for quoteMusicVideoJob / runMusicVideoJob. */
  job?: MusicVideoJob;
  /** Body for updateMusicVideoProject. */
  update?: UpdateMusicVideoProjectRequest;
  call?: { method: string; path: string; body?: Record<string, unknown> };
}

export interface MusicVideoProject {
  object: 'music_video_project';
  id: string;
  title: string;
  stage: MusicVideoStage;
  /** Studio deep link. */
  url: string;
  editable: boolean;
  team_id: string | null;
  created_at: string;
  updated_at: string;
  song: { title: string; source: string; duration_sec: number; url: string } | null;
  read: {
    status: 'none' | 'working' | 'ready' | 'failed';
    duration_sec: number; tempo: number | null; key: string | null; has_vocals: boolean | null;
    timed_lyrics: boolean; sections: number; choruses: number; lines: number; error: string | null;
  };
  range: { start_sec: number; end_sec: number; seconds: number; source: string; hook_id: string | null } | null;
  hooks: Array<{ id: string; kind: string; label: string; start_sec: number; end_sec: number; seconds: number; first_line: string | null; reason: string | null }>;
  settings: Record<string, unknown>;
  direction: {
    status: string; error: string | null; chosen_treatment_id: string | null; brief: string;
    treatments: Array<{ id: string; title: string; logline: string; palette: string[]; why_it_fits: string; suggested_mode: MusicVideoMode | null; source: string }>;
  };
  cast: Array<Record<string, unknown> & { id: string; name: string; role: string; source: string }>;
  sets: Array<Record<string, unknown> & { id: string; name: string }>;
  plan: { status: string; stale: boolean; song_feel: string | null; error: string | null };
  shots: { total: number; generated: number; reuse: number; keyframes_ready: number; clips_ready: number; drafts: number; singing: number; failed: number; working: number };
  stems: { status: string; error: string | null };
  cut: { id: string; number: number; name: string; status: string; url: string | null; captioned_url: string | null; thumbnail_url: string | null; seconds: number; aspect_ratio: string; drafts: number; stills: number; error: string | null } | null;
  cut_count: number;
  outputs: Array<{ id: string; kind: MusicVideoOutputKind; label: string; status: string; url: string | null; thumbnail_url: string | null; aspect_ratio: string; seconds: number; error: string | null }>;
  job: {
    running: boolean; kind: MusicVideoJobKind | null; stage: string | null; done: number; total: number; stop_requested: boolean;
    ceiling_credits: number | null; spent_credits: number; skipped: Array<{ label: string; reason: string }>; skipped_more?: number;
    error: string | null; started_at: string | null; finished_at: string | null;
  };
  spent_credits: number;
  /** What can be done now, each with the body to send. Suggestions only: reading them starts nothing. */
  next_steps: MusicVideoNextStep[];
  /** Create / set song: why the song is not set yet. */
  warnings?: string[];
  /** Shot ops that could not apply. */
  skipped_ops?: Array<{ index: number; reason: string }>;
  /** runMusicVideoJob: the quote the job started under. */
  quote?: MusicVideoQuote;
  /** Set when runMusicVideoJob replayed an earlier call with the same idempotency key. */
  replayed?: boolean;
}

export interface MusicVideoProjectListItem {
  object: 'music_video_project';
  id: string;
  title: string;
  stage: MusicVideoStage;
  mode: MusicVideoMode;
  aspect_ratio: MusicVideoAspectRatio;
  style: string;
  seconds: number;
  shot_count: number;
  clips_ready: number;
  busy: boolean;
  cover_url: string | null;
  preview_url: string | null;
  url: string;
  updated_at: string;
}

export interface MusicVideoSong {
  object: 'music_video_song';
  project_id: string;
  title: string | null;
  status: string;
  duration_sec: number;
  tempo: number | null;
  key: string | null;
  sections: Array<{ index: number; label: string; kind: string; start_sec: number; end_sec: number; energy: number; refrain: boolean; lyric: string }>;
  lines: Array<{ index: number; section_index: number; start_sec: number; end_sec: number; text: string }>;
  hooks: MusicVideoProject['hooks'];
}

export interface MusicVideoShot {
  object?: 'music_video_shot';
  id: string;
  number: number;
  section_index: number;
  section: string;
  start_sec: number;
  end_sec: number;
  seconds: number;
  role: string;
  sung_line: string | null;
  sings: boolean;
  tier: MusicVideoTier;
  /** The engine that renders the clip: the shot's pinned engine, else the project's, else the tier's pick. */
  engine: string;
  /** The engine this shot pins (null = the project's, else the tier picks). */
  engine_override: MusicVideoShotEngine | null;
  /** The resolution the clip is shot at (a draft: 480p). */
  resolution?: string;
  /** The resolution this shot asks for (null = the project's). */
  resolution_override?: MusicVideoResolution | null;
  camera: MusicVideoCameraPreset | null;
  motion_style: MusicVideoMotionStyle | null;
  cast_ids: string[];
  set_id: string | null;
  prompt: string;
  status: string;
  reuse_of: string | null;
  keyframe: Record<string, unknown> & { status: string; chosen_take_id: string | null };
  clip: Record<string, unknown> & { status: string; chosen_take_id: string | null };
  failure: unknown;
}

export interface MusicVideoQuote {
  object: 'music_video_quote';
  job: MusicVideoJob;
  lines: Array<{ unit: string; label: string; count: number; seconds: number; total: number }>;
  total: number;
  /** Free work the job also does. */
  free: string[];
  /** Units the job would skip, and why (never charged). */
  skipped: Array<{ label: string; reason: string }>;
  skipped_more?: number;
  max_credits?: number;
  current_credits?: number | null;
  affordable?: boolean | null;
}

export interface MusicVideoExport {
  object: 'music_video_export';
  kind: string;
  url: string;
  file_name: string;
  bytes: number;
  left_out?: string[];
}

export interface CreateSoundEffectRequest extends TeamBillable, ProjectFileable, Quotable {
  prompt: string;
  /** `sfx.elevenlabs_v3` (default, Text to Sound v3) or `sfx.elevenlabs_v1` (Text to Sound v2, removed 2027-03-01). */
  model?: string;
  duration_seconds?: number;
  output_format?: string;
  prompt_influence?: number;
  loop?: boolean;
}

export interface CreateTranscriptionRequest extends TeamBillable, ProjectFileable, Quotable {
  /** Direct audio file URL. Provide exactly one of audio_url / video_url / youtube_url. */
  audio_url?: string;
  /** Direct video file URL; audio is extracted before transcription. */
  video_url?: string;
  /** A YouTube URL to download and transcribe (max 2 hours). */
  youtube_url?: string;
  /**
   * Transcription model alias: `transcription.whisper_v1` (default) or
   * `transcription.elevenlabs_scribe_v2` (diarization, keyterms, entities,
   * 90+ languages).
   */
  model?: string;
  /** Scribe only — ISO 639-1/639-3 code; omit to auto-detect. */
  language?: string;
  /** Scribe only — label speakers (default true); every word carries `speaker_id`. */
  diarize?: boolean;
  /** Scribe only — expected speaker count, 1–32. */
  num_speakers?: number;
  /** Scribe only — vocabulary to bias towards (≤1000 terms, <50 chars each). */
  keyterms?: string[];
  /** Scribe only — emit [laughter] / [applause] etc. as audio_event words (default true). */
  tag_audio_events?: boolean;
  /** Scribe only — drop fillers and disfluencies. */
  no_verbatim?: boolean;
  /** Scribe only — all | pii | phi | pci | other | offensive_language. */
  entity_detection?: string | string[];
  /** Scribe only — redact these entity classes in the transcript text. */
  entity_redaction?: string | string[];
  /** Scribe only — label agent/customer style roles where detectable. */
  detect_speaker_roles?: boolean;
}

/** Shape of `run.output` for a completed transcription run. */
export interface TranscriptionOutput {
  transcript_id: string | null;
  text: string;
  language: string | null;
  duration: number | null;
  /** Whisper words carry `probability`; Scribe words carry `speaker_id` (when diarized) and `type: 'audio_event'` for tagged sounds. */
  words: Array<{ word: string; start: number; end: number; probability?: number; speaker_id?: string; type?: 'audio_event' }>;
  segments: Array<{ id: number; start: number; end: number; text: string; speaker_id?: string }>;
  audio_url: string | null;
  /** Scribe only, when entity_detection was requested. */
  entities?: unknown[] | null;
}

/** `POST /videos/analyses` — scene-by-scene analysis of what a video SHOWS and SOUNDS like, or of an audio recording. */
export interface CreateVideoAnalysisRequest extends TeamBillable {
  /** The video to watch and listen to. Provide exactly one of video_url / youtube_url / audio_url. A file with no picture is listened to as audio. */
  video_url?: string;
  /** A YouTube link (YouTube hosts only). */
  youtube_url?: string;
  /** An audio recording to listen to, any length (past 19 minutes it is heard in parts and stitched back together). */
  audio_url?: string;
  /** `deep` (default, the full read) or `glance` (a quick, cheaper pass for triage). Any other value is read as `deep`. */
  mode?: 'deep' | 'glance' | (string & {});
  /** Something specific to answer about the media; the answer is in `output.answer`. Free; trimmed past 4,000 characters. */
  question?: string;
  /** `summary`, `scenes` (default on deep) or `shot-list`. Defaults to `summary` on a glance. */
  depth?: 'summary' | 'scenes' | 'shot-list';
}

/** One scene (or, for audio, one segment) of a completed analysis. */
export interface VideoAnalysisScene {
  index: number;
  start_seconds: number;
  end_seconds: number;
  description: string;
  shot_type: string | null;
  subjects: string[];
  on_screen_text: string | null;
  camera: string | null;
  /** What is HEARD in this span: dialogue quoted, music, sound effects. Null when silent or on the `frames` engine. */
  audio: string | null;
}

/** Shape of `run.output` for a completed video/audio analysis run. */
export interface VideoAnalysisOutput {
  duration_seconds: number | null;
  /** Frames read on the `frames` engine; null on `gpt-6.3-astra`, which picks its own reads. */
  frames_analyzed: number | null;
  summary: string;
  scenes: VideoAnalysisScene[];
  hooks_and_beats: string[];
  /** The question asked and its answer; both null when none was asked. */
  question: string | null;
  answer: string | null;
  mode: 'deep' | 'glance';
  media_kind: 'video' | 'audio';
  has_audio: boolean;
  /** `gpt-6.3-astra` watched and listened; `frames` is the still-frames fallback, which cannot hear. */
  engine: 'gpt-6.3-astra' | 'frames';
  source: { kind: 'url' | 'youtube'; title: string | null };
}

export interface ExtractProductRequest {
  url: string;
}

export interface BatchRequestItem {
  input: Record<string, unknown>;
  /**
   * Your own label for this item, <= 64 chars and unique within the batch.
   * Echoed back on the item, which is what lets a 50-row result be joined back
   * to the rows you submitted without depending on `index`.
   */
  custom_id?: string;
}

export interface CreateBatchRequest extends TeamBillable {
  mode: BatchMode;
  /**
   * For mode 'operation': `images.generations.create`,
   * `videos.generations.create` or `audio.speech.create`. For mode 'workflow':
   * any key from {@link GenFireClient.listWorkflows}.
   */
  target: string;
  concurrency?: number;
  items: BatchRequestItem[];
}

export interface ListBatchItemsParams {
  /** Fetch one state only — 'failed' is the useful one on a large batch. */
  status?: BatchItemStatus;
  limit?: number;
}

export interface CreateWebhookRequest {
  url: string;
  description?: string;
  events?: WebhookEventType[];
}

export interface UpdateWebhookRequest {
  url?: string;
  description?: string | null;
  status?: WebhookStatus;
  events?: WebhookEventType[];
}

export interface RuntimeWorkspace {
  object:'runtime_workspace'; id:string; name:string; kind:'media'|'scene'|'app'; rev:number;
  active_operation_id:string|null; last_operation_id:string|null; created_at:string; updated_at:string;
}
export interface RuntimeOperation {
  object:'runtime_operation'; id:string; workspace_id:string;
  status:'queued'|'running'|'dispatch_uncertain'|'succeeded'|'failed'|'timed_out';
  base_rev:number; committed_rev:number|null; created_at:string; finished_at:string|null;
  result?:{stdout?:string;stderr?:string;exit_code?:number|null;timed_out?:boolean;truncated?:boolean;error?:string;files?:Array<{path:string;bytes:number;sha256:string}>};
}
export interface RuntimeExecutionRequest {
  rev:number; command:string; files?:Array<{path:string;content:string}>; timeout_ms?:number; commit?:boolean;
}
export interface RuntimeArtifact {object:'runtime_artifact';path:string;bytes:number;sha256:string;url:string;expires_in_seconds:number;text?:string}
export interface RuntimeCapabilities {object:'runtime_capabilities';available:boolean;engines:string[];max_workspace_bytes:number;max_files:number;max_command_seconds:number}
export interface SandboxCapabilities {object:'sandbox_capabilities';available:boolean;enabled_for_you:boolean;paid_only:true;credits_per_call:number;isolation:'microvm'|'job'|null;memory_pause:boolean;persistent_processes:boolean;vcpu:number|null;memory_mb:number|null;disk_gb:number|null;max_workspace_bytes:number|null;egress:string;workspace_ttl_days:number;limits:Record<string,number>;quota_limits:{calls_per_day:number;seconds_per_day:number;concurrent:number;workspaces:number};quota:Record<string,unknown>|null;runtime:Record<string,unknown>}
export type SandboxSaveItem = string | {path:string;title?:string}
export interface SandboxExecRequest {command?:string;timeout_seconds?:number;background?:boolean;restart?:boolean;size?:'standard'|'xl';image_paths?:string[];project_id?:string;input_media?:Array<string|{id:string;path?:string}>;save_paths?:SandboxSaveItem[]}
export interface SandboxWorkspace {object:'sandbox_workspace';id:string;project_id:string|null;scope:'project'|'scratch';status:string;isolation:'microvm'|'job';has_box:boolean;created_at:string;last_used_at:string;expires_at:string;lease_expires_at:string|null;size:'standard'|'xl'}
export interface SandboxSavedOutput {object:'sandbox_saved_output';path:string;kind:'video'|'image'|'audio'|'file';url:string;bytes:number;content_type:string;run_id:string|null;generation_id:string|null;project_id:string|null;duration_seconds?:number|null;width?:number|null;height?:number|null}
export interface SandboxJob {object:'sandbox_job';job_id:string;workspace_id:string;pid:number|null;log_path:string;status_path:string;state:'running'|'exited'|'killed'|'unknown'|string;exit_code:number|null;log_tail:string;started_at:string;lease_expires_at:string|null;saved:SandboxSavedOutput[];pending_save_paths:string[]}
export interface SandboxExecResult {object:'sandbox_exec';call_id:string;workspace:SandboxWorkspace;sandbox_created:boolean;exit_code:number|null;stdout:string;stderr:string;truncated:boolean;timed_out:boolean;duration_ms:number;error?:string;background:{job_id:string;pid:number|null;log_path:string;status_path:string;lease_expires_at:string;poll:string}|null;staged_inputs:Array<{path:string;source:string;ok:boolean;bytes:number}>;images:Array<{path:string;mime_type:'image/png'|'image/jpeg';width:number;height:number;bytes:number;data_base64:string}>;saved:SandboxSavedOutput[];notes:string[]}
// Blade reference edits (/v1/blade/*; 503 `blade_unavailable` until bladeV1 is on).
export type BladePresetCategory = 'personal_edit'|'style_transfer'|'motion_transfer'
export interface BladePreset {object:'blade_preset';slug:string;title:string;description:string;category:BladePresetCategory;reference:{media_url:string;poster_url:string|null;duration_sec:number|null;width:number|null;height:number|null;has_audio:boolean};inputs:{images:{min:number;max:number};clips:{min:number;max:number}|null;note:{max_chars:number}};brief:string;tags:string[];status:'live'|'hidden';order:number}
/** One input (or the reference) ready for the sandbox: pass `stage` to SandboxExecRequest `input_media` as-is. `stage` is null while the media is still rendering. */
export interface BladeStagedMedia {id:string;kind:'image'|'video'|'audio'|'unknown';stage:{source:string;path:string}|null}
export interface BladeSession {object:'blade_session';id:string;project_id:string;preset:string|null;reference_media_id:string|null;input_media_ids:string[];reference:BladeStagedMedia|null;inputs:BladeStagedMedia[];note:string;status:'started'|'delivered'|'abandoned';quoted_credits:number|null;cap_credits:number|null;run_ids:string[];spent_credits:number;final:{video_generation_id:string;timeline_id:string|null;run_id:string|null;video_url:string|null;thumbnail_url:string|null}|null;skill:'blade';created_at:string;updated_at:string;quoted_at:string|null;delivered_at:string|null}
export interface BladeStartRequest {preset?:string;reference_media_id?:string;input_media_ids?:string[];note?:string;project_id?:string}
export interface BladeSessionStart {object:'blade_session_start';session_id:string;project_id:string;project_created:boolean;preset:BladePreset|null;skill:'blade';reference:BladeStagedMedia|null;inputs:BladeStagedMedia[];next:string[];notes:string[];session:BladeSession}
export interface BladeSessionSummary {object:'blade_session_summary';session_id:string;status:'started'|'delivered'|'abandoned';preset:string|null;project_id:string;created_at:string;updated_at:string;spent_credits:number;final:BladeSession['final']}
export interface BladeListSessionsParams {/** Default 20, at most 50. */limit?:number;cursor?:string}
export interface BladeQuoteRequest {quoted_credits?:number;cap_credits?:number}
/** `timeline_id` for a timeline you already made, or `timeline` (the manifest `gf assemble` writes — the createTimeline body) to create it in the session's project. */
export interface BladeCompleteRequest {video_generation_id?:string;run_id?:string;timeline_id?:string;timeline?:Record<string,unknown>;run_ids?:string[]}
export interface BladeDelivery {video:{generation_id:string;url:string|null;thumbnail_url:string|null;duration_seconds:number|null};timeline_id:string|null;project_id:string;filed:boolean;already_delivered:boolean;credits:{spent:number;quoted:number|null;cap:number|null;over_cap:boolean;pending_run_ids:string[];runs:Array<{run_id:string;status:string;credits:number;settled:boolean}>}}
export interface FullstackApplication {object:'fullstack_application';workspace_id:string;status:'deploying'|'deployed'|'failed';url:string|null;deployed_rev:number|null;operation_id:string|null;error:string|null;updated_at:string}

export interface WaitForRunOptions {
  intervalMs?: number;
  timeoutMs?: number;
  signal?: AbortSignal;
}

/** {@link GenFireClient.generateVideo}: the create call's key and headers, plus the wait. */
export interface GenerateAndWaitOptions extends WaitForRunOptions {
  idempotencyKey?: string;
  headers?: Record<string, string>;
}

export interface WaitForBatchOptions {
  intervalMs?: number;
  timeoutMs?: number;
  signal?: AbortSignal;
  onTick?: (batch: Batch, elapsedMs: number) => void;
}

export interface CreateUploadRequest {
  filename: string;
  content_type?: string;
  size_bytes?: number;
}

export interface Upload {
  asset_id: string;
  upload_url: string;
  asset_url: string;
  content_type: string;
  expires_at: string;
}

export interface UploadFileOptions {
  filename?: string;
  contentType?: string;
  signal?: AbortSignal;
}

export type CliAuthSessionStatus = 'pending' | 'approved' | 'consumed' | 'denied' | 'expired';

export interface StartCliAuthSessionRequest {
  clientId: string;
  codeChallenge: string;
  codeChallengeMethod: 'S256';
  scopes?: GenFireScope[];
  label?: string;
  baseUrl?: string;
  fetch?: FetchLike;
  signal?: AbortSignal;
}

export interface StartCliAuthSessionResponse {
  session_id: string;
  verification_url: string;
  expires_at: string;
  requested_scopes: GenFireScope[];
  label: string;
}

export interface CliAuthSessionStatusResponse {
  session_id: string;
  status: CliAuthSessionStatus;
  label: string;
  requested_scopes: GenFireScope[];
  expires_at: string;
}

export interface ExchangeCliAuthSessionRequest {
  sessionId: string;
  codeVerifier: string;
  baseUrl?: string;
  fetch?: FetchLike;
  signal?: AbortSignal;
}

export interface ExchangeCliAuthSessionResponse {
  api_key: string;
  scopes: GenFireScope[];
  label: string;
  session_expires_at: string;
}

function resolveFetch(customFetch?: FetchLike): FetchLike {
  if (customFetch) return customFetch;
  if (typeof fetch !== 'function') {
    throw new Error('No fetch implementation available. Provide `fetch` in the client config.');
  }
  return fetch.bind(globalThis);
}

function normalizeBaseUrl(baseUrl?: string): string {
  const value = (baseUrl || 'https://api.genfire.ai/v1').trim();
  return value.endsWith('/') ? value.slice(0, -1) : value;
}

function joinUrl(baseUrl: string, path: string): string {
  return `${baseUrl}${path.startsWith('/') ? path : `/${path}`}`;
}

function sleep(ms: number, signal?: AbortSignal): Promise<void> {
  if (ms <= 0) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      cleanup();
      resolve();
    }, ms);

    const onAbort = () => {
      cleanup();
      reject(new DOMException('The operation was aborted.', 'AbortError'));
    };

    const cleanup = () => {
      clearTimeout(timer);
      if (signal) {
        signal.removeEventListener('abort', onAbort);
      }
    };

    if (signal) {
      if (signal.aborted) {
        cleanup();
        reject(new DOMException('The operation was aborted.', 'AbortError'));
        return;
      }
      signal.addEventListener('abort', onAbort, { once: true });
    }
  });
}

function buildQuery(params: Record<string, string | number | undefined | null>): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === '') continue;
    search.set(key, String(value));
  }
  const query = search.toString();
  return query ? `?${query}` : '';
}

/**
 * Extension → MIME type, for an upload whose caller named no content type.
 * Without one the API stores the object as application/octet-stream, and a
 * model handed a "video" of that type can refuse it.
 */
const UPLOAD_MIME_BY_EXTENSION: Record<string, string> = {
  jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp', gif: 'image/gif',
  heic: 'image/heic', heif: 'image/heif', avif: 'image/avif', bmp: 'image/bmp', tif: 'image/tiff',
  tiff: 'image/tiff', svg: 'image/svg+xml',
  mp4: 'video/mp4', m4v: 'video/x-m4v', mov: 'video/quicktime', qt: 'video/quicktime', webm: 'video/webm',
  mkv: 'video/x-matroska', avi: 'video/x-msvideo',
  mp3: 'audio/mpeg', wav: 'audio/wav', m4a: 'audio/mp4', aac: 'audio/aac', ogg: 'audio/ogg',
  oga: 'audio/ogg', opus: 'audio/opus', flac: 'audio/flac',
  json: 'application/json', txt: 'text/plain', md: 'text/markdown', csv: 'text/csv', html: 'text/html',
  pdf: 'application/pdf', zip: 'application/zip', glb: 'model/gltf-binary', gltf: 'model/gltf+json'
};

/** The MIME type for a file name's extension (any case), or undefined when unknown. */
function contentTypeForFilename(filename: string): string | undefined {
  const ext = /\.([A-Za-z0-9]+)$/.exec(filename)?.[1]?.toLowerCase();
  return ext && Object.prototype.hasOwnProperty.call(UPLOAD_MIME_BY_EXTENSION, ext)
    ? UPLOAD_MIME_BY_EXTENSION[ext]
    : undefined;
}

/** Storage answers a failed PUT with XML `<Error><Code>…</Code><Message>…</Message>`. */
function storageErrorReason(body: string): string | undefined {
  const code = /<Code>([^<]*)<\/Code>/i.exec(body)?.[1]?.trim();
  const message = /<Message>([^<]*)<\/Message>/i.exec(body)?.[1]?.trim();
  const reason = [code, message].filter(Boolean).join(': ');
  if (!reason) return undefined;
  return reason.length > 300 ? `${reason.slice(0, 299)}…` : reason;
}

async function parseResponse<T>(response: Response): Promise<T> {
  if (response.status === 204) {
    return undefined as T;
  }

  const text = await response.text();
  const data = text ? JSON.parse(text) : {};

  if (!response.ok) {
    const error = new GenFireApiError(data, response.status);
    // Every 429 carries Retry-After (seconds); surfaced so callers can back off exactly.
    const retryAfter = Number(response.headers?.get?.('retry-after'));
    if (Number.isFinite(retryAfter) && retryAfter >= 0) {
      (error as GenFireApiError & { retryAfterSeconds?: number }).retryAfterSeconds = retryAfter;
    }
    throw error;
  }

  return data as T;
}

export async function createOAuthAccessToken(input: OAuthTokenRequest): Promise<OAuthTokenResponse> {
  const fetchImpl = resolveFetch(input.fetch);
  const response = await fetchImpl(joinUrl(normalizeBaseUrl(input.baseUrl), '/oauth/token'), {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      grant_type: 'client_credentials',
      client_id: input.clientId,
      client_secret: input.clientSecret,
      ...(input.scope ? { scope: input.scope } : {})
    }),
    signal: input.signal
  });

  return parseResponse<OAuthTokenResponse>(response);
}

export async function startCliAuthSession(input: StartCliAuthSessionRequest): Promise<StartCliAuthSessionResponse> {
  const fetchImpl = resolveFetch(input.fetch);
  const response = await fetchImpl(joinUrl(normalizeBaseUrl(input.baseUrl), '/cli/auth/sessions'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      client_id: input.clientId,
      code_challenge: input.codeChallenge,
      code_challenge_method: input.codeChallengeMethod,
      ...(input.scopes ? { scopes: input.scopes } : {}),
      ...(input.label ? { label: input.label } : {})
    }),
    signal: input.signal
  });
  return parseResponse<StartCliAuthSessionResponse>(response);
}

export async function getCliAuthSession(sessionId: string, options: { baseUrl?: string; fetch?: FetchLike; signal?: AbortSignal } = {}): Promise<CliAuthSessionStatusResponse> {
  const fetchImpl = resolveFetch(options.fetch);
  const response = await fetchImpl(
    joinUrl(normalizeBaseUrl(options.baseUrl), `/cli/auth/sessions/${encodeURIComponent(sessionId)}`),
    { method: 'GET', signal: options.signal }
  );
  return parseResponse<CliAuthSessionStatusResponse>(response);
}

export async function exchangeCliAuthSession(input: ExchangeCliAuthSessionRequest): Promise<ExchangeCliAuthSessionResponse> {
  const fetchImpl = resolveFetch(input.fetch);
  const response = await fetchImpl(
    joinUrl(normalizeBaseUrl(input.baseUrl), `/cli/auth/sessions/${encodeURIComponent(input.sessionId)}/exchange`),
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code_verifier: input.codeVerifier }),
      signal: input.signal
    }
  );
  return parseResponse<ExchangeCliAuthSessionResponse>(response);
}

// ── 3D models (Meshy v7 default, v6 pinnable) ─────────────────────────────────

export type MeshTopology = 'quad' | 'triangle';
export type MeshModelType = 'standard' | 'lowpoly';
export type MeshPoseMode = 'a-pose' | 't-pose' | '';
export type MeshSymmetryMode = 'off' | 'auto' | 'on';

export interface Create3dModelRequest extends TeamBillable, Quotable {
  /** Single source image (https URL). Provide this OR `image_urls`. */
  image_url?: string;
  /** 1–4 images of the SAME object from different angles. When more than one is
   *  given and the model supports it, the multi-image endpoint is used. */
  image_urls?: string[];
  /** model_3d_generation alias from {@link GenFireClient.listModels}. Defaults
   *  to the registry default when omitted. */
  model?: string;
  /** Generate textures. Default true. */
  should_texture?: boolean;
  /** Physically-based rendering maps. Default false. */
  enable_pbr?: boolean;
  /** Produce a rigged skeleton. Default false. */
  enable_rigging?: boolean;
  /** Requires `enable_rigging`. Default false. */
  enable_animation?: boolean;
  /** Animation library action, 0–696. Requires `enable_animation`. */
  animation_action_id?: number;
  /** Real-world height in metres, used to scale a rigged mesh. */
  rigging_height_meters?: number;
  topology?: MeshTopology;
  /** Target triangle/quad count, 100–300000. */
  target_polycount?: number;
  model_type?: MeshModelType;
  /** Higher-fidelity geometry with finer surface detail. Meshy v7 single-image
   *  only — silently ignored on v6 or when `image_urls` has more than one entry. */
  ultra_mode?: boolean;
  should_remesh?: boolean;
  pose_mode?: MeshPoseMode;
  symmetry_mode?: MeshSymmetryMode;
  /** Steers texturing when `should_texture` is on. */
  texture_prompt?: string;
}

// ── Upscaling and background removal ──────────────────────────────────────────

export interface UpscaleImageRequest extends TeamBillable, Quotable {
  /** https URL of the image to upscale. Required. */
  source_image_url: string;
  /**
   * Omitted: Topaz, by `scale_factor`. `image.nano_banana_3_upscale`: Nano
   * Banana 3 to a target `resolution`, priced per tier (quote it with
   * `estimateCost`). For several images in one run, use
   * `createImageGeneration` with that model and `image_urls` (1–14).
   */
  model?: 'image.nano_banana_3_upscale' | (string & {});
  /** Topaz: 2 or 4. Default 2. */
  scale_factor?: 2 | 4;
  /** `image.nano_banana_3_upscale` only: the target tier, default `2K` (8K wants a source of 2K or more). */
  resolution?: '2K' | '4K' | '8K';
}

export interface UpscaleVideoRequest extends TeamBillable, Quotable {
  /** https URL of the video to upscale. Required. */
  source_video_url: string;
  /**
   * Which engine runs the upscale. Topaz (`video_upscale.topaz`, the default)
   * is a classical super-resolution pass at 2x/4x. Flux is a FLUX 3 diffusion
   * pass at 1.5x-3x with a precise/creative mode — better detail, several
   * times the credit cost, and limited to MP4 sources under 20s and 50MB.
   * LTX 2.5 (`video_upscale.ltx_2_5`) takes a target `resolution` (1080p, 4k
   * or 8k) instead of a factor; H.264/HEVC sources up to 200MB, short side at
   * least 480px, at most 601 frames at 4k and 241 at 8k.
   */
  model?: 'video_upscale.topaz' | 'video_upscale.flux_video_upscale' | 'video_upscale.ltx_2_5';
  /** Topaz: 2 or 4. Flux: any value from 1.5 to 3. Default 2. Ignored by LTX 2.5. */
  scale_factor?: number;
  /** LTX 2.5 only: the output tier. Default `4k`. */
  resolution?: '1080p' | '4k' | '8k';
  /** Flux only. `precise` stays faithful to the source; `creative` (default) adds detail. */
  mode?: 'precise' | 'creative';
  /** Flux only, optional. Guides the creative pass. */
  prompt?: string;
}

export interface RemoveBackgroundRequest extends TeamBillable, ProjectFileable, Quotable {
  /** https URL of the image to cut out. Required. */
  image_url: string;
}

export interface VectorizeImageRequest extends TeamBillable, ProjectFileable, Quotable {
  /** https URL of the image to trace (JPEG, PNG or WebP). Required. */
  image_url: string;
  /**
   * `default` (finer detail) or `simple` (fewer, cleaner shapes — flat logos
   * and icons). Same price. Omit for `default`.
   */
  mode?: 'default' | 'simple';
}

// ── Documents (Firestation Drive) ─────────────────────────────────────────────

export interface GenFireDocument {
  id: string;
  object: 'document';
  title: string;
  kind?: string;
  /** Permanent shareable view URL. */
  url: string;
  bytes: number;
}

export interface CreateDocumentRequest {
  title?: string;
  /** e.g. 'document' | 'deck'. */
  kind?: string;
  /** The document body as HTML. Long documents compose iteratively: create with
   *  the first sections, then {@link GenFireClient.appendDocument} per chunk. */
  html: string;
  description?: string;
}

export interface DocumentMutationResult {
  id: string;
  object: 'document';
  url: string;
  bytes: number;
}

export interface DocumentEditResult extends DocumentMutationResult {
  /** How many occurrences of `find` were replaced. */
  occurrences: number;
}

// ── Skills ────────────────────────────────────────────────────────────────────

export interface SkillSummary {
  id: string; object: 'skill'; title: string; slug: string | null;
  description: string | null; category: string | null; version: string | null;
  source: string | null; is_public: boolean; installs?: number;
  content_hash: string; file_count: number;
}
export interface SkillDetail extends SkillSummary {
  content: string; files: Array<{ path: string; size_bytes: number }>;
}
export interface SkillReference extends SkillSummary { path: string; content: string; size_bytes: number; }

export interface SkillFile {
  path: string;
  content: string;
}

export interface Skill {
  id: string;
  object: 'skill';
  title: string;
  slug: string | null;
  description: string | null;
  category: string | null;
  version: string | null;
  content: string | null;
  files: SkillFile[];
  prompt: string | null;
  source: string | null;
  is_public: boolean;
  /** Marketplace listings only. */
  installs?: number;
  owner_name?: string;
}

export interface CreateSkillRequest {
  /** Max 80 chars. Required. */
  title: string;
  /** Defaults to a slugified `title`. */
  slug?: string;
  /** Max 300 chars. */
  description?: string;
  /** Max 40 chars. */
  category?: string;
  /** The SKILL.md markdown body. Provide this or `prompt`. */
  content?: string;
  files?: SkillFile[];
  /** Default '1.0.0'. */
  version?: string;
  /** Alternative to `content` for prompt-only skills. */
  prompt?: string;
  /** Publish to the marketplace immediately after saving. */
  publish?: boolean;
}

export interface SkillVisibility {
  id: string;
  object: 'skill';
  is_public: boolean;
}

// ── Apps and websites (app builder) ───────────────────────────────────────────

export type AppKind = 'app' | 'website';

export interface CreateAppGenerationRequest {
  /** What to build. Required. */
  prompt: string;
  /** Pass an existing app id to ITERATE on it instead of creating a new one. */
  app_id?: string;
  /** 'app' (default) or 'website'. */
  kind?: AppKind;
  /** Spend more tokens for a higher-fidelity build. */
  high_quality?: boolean;
  /** Authoring model override. */
  model?: string;
  /** Up to 16 https asset URLs the build may reference. */
  asset_urls?: string[];
}

export interface DeployAppRequest extends TeamBillable {
  /** One complete <!DOCTYPE html> document — the whole app in a single file.
   *  Must be ≤ 1.5MB and end with </html>. Required. */
  html: string;
  title?: string;
  /** Short description of what was built (max 2000 chars). */
  brief?: string;
  kind?: AppKind;
  /** Redeploy over an existing app id. */
  app_id?: string;
}

export interface AppVisibility {
  id: string;
  is_public: boolean;
}

// ── Social publishing ─────────────────────────────────────────────────────────

export interface SocialAccount {
  platform: string;
  account_id: string;
  username: string | null;
  avatar_url: string | null;
  publish_enabled: boolean;
  /** Stable ref to pass in `targets`, e.g. "tiktok:12345". */
  target: string;
}

export interface SocialAccountsResponse {
  object: 'list';
  data: SocialAccount[];
  /** Send the user here to connect more accounts via OAuth. */
  connect_url: string;
}

export interface CreateSocialPostRequest {
  /** Where to publish — refs from {@link GenFireClient.listSocialAccounts}
   *  (`target`), e.g. ["tiktok:123"]. At least one required. */
  targets: string[];
  /** Publish an existing faceless reel. Provide exactly one source: `reel_id`,
   *  `video_url`, `image_urls`, or (LinkedIn/Facebook text posts) `caption`. */
  reel_id?: string;
  video_url?: string;
  image_urls?: string[];
  /** Single-image convenience alias for `image_urls`. */
  image_url?: string;
  caption?: string;
  /** YouTube video title. */
  title?: string;
  label?: string;
  /** Platform privacy value, e.g. 'public'. */
  privacy?: string;
  /** Epoch ms or an ISO timestamp. Omit to publish now. */
  scheduled_at?: number | string;
  /** IANA zone for `scheduled_at`. Default 'UTC'. */
  timezone?: string;
}

export interface SocialPost {
  id: string;
  status: string;
  /** Echoed back as "platform:account_id" refs. */
  targets: string[];
  scheduled_at_ms: number;
}

export interface SocialLookupResponse {
  data: unknown;
}

// ── Ad research ───────────────────────────────────────────────────────────────

export type AdPlatform = 'meta' | 'google' | 'linkedin' | 'reddit';

export interface SearchAdsParams {
  /** Brand/company name or niche phrase. Provide this or `page_id`. */
  query?: string;
  /** Meta page id (brand mode only). */
  page_id?: string;
  /** Default 'meta'. */
  platform?: AdPlatform;
  /** 'brand' (default) searches one advertiser; 'niche' searches a category. */
  mode?: 'brand' | 'niche';
  /** 1–50. Default 20. */
  limit?: number;
  /** Opaque page cursor from a previous response's `next_cursor`. */
  cursor?: string;
}

export interface SearchAdsResponse {
  object: 'list';
  company: Record<string, unknown> | null;
  data: Array<Record<string, unknown>>;
  next_cursor: string | null;
  note?: string;
}

export interface AnalyzeAdRequest {
  /** Both from a {@link GenFireClient.searchAds} result. Required. */
  page_id: string;
  ad_id: string;
}

export interface AdResearch {
  research_id: string;
  ad: Record<string, unknown>;
  analysis: Record<string, unknown>;
  mirrored_video_url: string | null;
  note?: string;
}

// ── Run scope + price quotes ──────────────────────────────────────────────────
// Three mixins rather than three fields copied onto twenty request types. Each
// says exactly what the route it lands on supports, so a request type that does
// NOT extend one is telling you the API answers 400 there rather than silently
// ignoring the field.

/** `team_id`: which credit pool pays. Routes that cannot bill a pool omit it. */
export interface TeamBillable {
  /**
   * Bill this run to a WORKSPACE (team) credit pool instead of the personal
   * balance. Ids come from `GET /v1/teams`; the key must hold
   * the `teams:read` scope and the caller must be a member with a spending
   * role. A failure here is typed: `team_pool_insufficient`,
   * `team_member_cap`, `team_monthly_cap` or `member_budget_exceeded` — each a
   * different fix, and none of them solved by buying personal credits.
   */
  team_id?: string;
}

/** `project_id`: where the output is filed once it completes. */
export interface ProjectFileable {
  /**
   * File this run's output into a project the moment it completes. Only
   * capabilities whose result is an image, video or audio can file; naming a
   * project on any other route is a 400 `project_filing_unsupported` that says
   * which, rather than a quiet no-op.
   */
  project_id?: string;
}

/** `quote_token`: spend a price you were already shown. */
export interface Quotable {
  /**
   * The `quote_token` from the matching estimate call, to be charged the price
   * that estimate returned. Optional — omit it and the live price applies.
   *
   * The binding is ASYMMETRIC: a quote is a CEILING, never a floor, so if the
   * price dropped you pay the lower one. If it rose beyond the honour band, or
   * the priced inputs changed, the submit is a 409 (`quote_expired` /
   * `quote_mismatch`) carrying a FRESH quote in the problem body — resubmit
   * with that rather than round-tripping back to the estimate call.
   *
   * May also be sent as the `X-Genfire-Quote` header via `options.headers`.
   */
  quote_token?: string;
}

/**
 * The signed price every estimate endpoint now returns alongside the number it
 * always returned. Nothing is persisted server-side: the token IS the quote.
 */
export interface PriceQuote {
  quote_id: string;
  credits: number;
  unit: string;
  breakdown: Record<string, unknown>;
  /** ISO timestamp. Past it, a submit carrying this token is a 409. */
  expires_at: string;
  /** Pass back as `quote_token` on the paired submit. */
  quote_token: string;
}

// ── Media inspection ──────────────────────────────────────────────────────────

export interface ExtractVideoFramesRequest {
  video_url: string;
  times?: number[];
  width?: number;
  contact_sheet?: boolean;
}
export interface VideoFrames {
  object: 'video_frames';
  duration: number;
  frames: Array<{ time:number; url:string; width:number; height:number }>;
  contact_sheet: { url:string; width:number; height:number } | null;
}

export interface InspectMediaRequest {
  /** An https URL, an upload `asset_url`, or a past run id (`run_…`). */
  url: string;
}

/**
 * What ffprobe measured. The keys are the probe's own camelCase, unchanged on
 * the wire. A REQUESTED duration is not a measured one — an 8s request often
 * lands at 6.4s — so read this before trimming, composing or lip-syncing.
 */
export interface MediaInspection {
  object: 'media_inspection';
  source: { kind: 'run' | 'upload' | 'url'; run_id?: string; url: string };
  durationSeconds: number | null;
  /** Coded axes — what an ffmpeg filter argument needs. */
  width: number | null;
  height: number | null;
  /** Rotation applied — what a human sees. Use these to lay out a frame. */
  displayWidth: number | null;
  displayHeight: number | null;
  /** Normalized to [0,360). 90 or 270 means display and coded axes are swapped. */
  rotation: number;
  fps: number | null;
  hasVideo: boolean;
  hasAudio: boolean;
  audioSampleRate?: number;
  audioChannels?: number;
  videoCodec?: string;
  audioCodec?: string;
  sizeBytes?: number;
  container?: string;
}

// ── Website captures ──────────────────────────────────────────────────────────

export interface CaptureViewport {
  /** Label for the shot, slugified. Defaults to viewport-1, viewport-2… */
  name?: string;
  width: number;
  height: number;
  /** Emulate a mobile device (touch + device pixel ratio), not just a narrow window. */
  mobile?: boolean;
}

export interface CreateCaptureRequest extends ProjectFileable {
  /** The page to capture. A bare domain is accepted (https is assumed). */
  url: string;
  /** Up to 4 frames. Omit for the default pair: desktop 1440x900, mobile 390x844. */
  viewports?: CaptureViewport[];
  /** Capture the entire scroll height instead of just the fold. */
  full_page?: boolean;
}

// ── Voice conversion (speech-to-speech) ───────────────────────────────────────

export interface CreateVoiceConversionRequest extends TeamBillable, ProjectFileable {
  /** The performance to re-voice. https URL or an upload `asset_url`. */
  audio_url?: string;
  /** Supply video_url OR audio_url. Returns output.video_url with the original picture and converted soundtrack. Requires videos:write as well as audio:write. */
  video_url?: string;
  /** Target speaker, from {@link GenFireClient.listVoices}. */
  voice_id: string;
  /** ElevenLabs speech-to-speech model id. Defaults to `eleven_multilingual_sts_v2`,
   *  Genfire's choice; the ElevenLabs API's own default is `eleven_english_sts_v2`. */
  model?: string;
  /** Strip room tone and background noise from the source first. */
  remove_background_noise?: boolean;
  /** Title for the resulting clip in the user's library. */
  title?: string;
}

// ── Compose ───────────────────────────────────────────────────────────────────

export interface ComposeClip {
  /** The scene's media: an https URL or a past run id. */
  url: string;
  /** Default 'video'. An 'image' holds for `duration_sec` and can take `motion`. */
  kind?: 'video' | 'image';
  /** THIS scene's voiceover. It moves with the clip through every trim and crossfade. */
  audio_url?: string;
  /** 'replace' (default) swaps the clip's sound; 'mix' keeps it underneath, ducked. */
  audio_mode?: 'replace' | 'mix';
  /** When the line outruns the footage, hold the last frame. Default true. */
  hold_last_frame?: boolean;
  /** Image clips: how long the still holds. Defaults to its audio's length, else 5s. */
  duration_sec?: number;
  trim_in_sec?: number;
  trim_out_sec?: number;
  /** Crossfade INTO this clip, in ms. 0 (default) is a hard cut. */
  transition_ms?: number;
  /** Image clips: Ken-Burns move, e.g. 'kenburns-in', 'kenburns-pan', 'handheld-shake'. */
  motion?: string;
  motion_intensity?: 'subtle' | 'default' | 'punchy';
  mute_audio?: boolean;
}

export interface ComposeTrack {
  url: string;
  /** Absolute seconds on the FINISHED timeline. Default 0. */
  start_sec?: number;
  /** 0-1. Put a music bed at 0.1-0.2 so it sits under the voice. */
  volume?: number;
  loop?: boolean;
  fade_in_sec?: number;
  fade_out_sec?: number;
}

export interface ComposeCaptionWord {
  text: string;
  start_sec: number;
  end_sec: number;
}

export interface ComposeCaptions {
  /** Caption style id. 'none' turns captions off. */
  preset_id: string;
  position?: string;
  animation?: string;
  /**
   * The transcript you already have, burned as WRITTEN: the server
   * force-aligns it to the composed audio and solves only the timing. Pass it
   * whenever you authored the lines — it is the difference between the exact
   * requested wording on screen and a transcriber's guess at it. Mutually
   * exclusive with `words`.
   */
  text?: string;
  /**
   * Timings you ALREADY hold, burned verbatim. Must be ascending and
   * non-overlapping — they are drawn in the order given. Mutually exclusive
   * with `text`.
   */
  words?: ComposeCaptionWord[];
  words_per_line?: number;
}

export interface ComposeVideoRequest extends ProjectFileable {
  /** Scenes in playback order, up to 60. */
  clips: ComposeClip[];
  /** Tracks pinned to absolute timeline positions, up to 32. */
  audio?: ComposeTrack[];
  aspect_ratio?: '16:9' | '9:16' | '1:1' | '4:5' | '21:9';
  /** 'cover' (default) crops to fill; 'contain' letterboxes. */
  fit?: 'cover' | 'contain';
  transition_ms?: number;
  /** Duck EVERY clip's own audio to this level so the tracks sit on top. */
  clip_audio_volume?: number;
  captions?: ComposeCaptions;
  title?: string;
}

// ── Timelines ─────────────────────────────────────────────────────────────────
// The persisted, re-renderable edit — what compose cannot express. compose
// assembles clips end to end; a timeline places them ON TOP of each other at
// exact positions, stores that, and can be patched and rendered again.

export interface TimelineClipLayout {
  /** Horizontal offset from centre, percent of frame width (-100..100). */
  x: number;
  /** Vertical offset from centre, percent of frame height (-100..100). */
  y: number;
  /** Size relative to the frame, 0.2..3. */
  scale: number;
  /** Degrees clockwise. */
  rotation?: number;
}

export interface TimelineTextStyle {
  fontSize: number;
  fontWeight: number;
  fontFamily?: string;
  textColor: string;
  activeColor?: string;
  strokeColor?: string;
  strokeWidth?: number;
  backgroundOpacity: number;
  captionPresetId?: string;
  captionWords?: Array<{ word: string; start: number; end: number }>;
  captionAnimation?: 'highlight' | 'pop' | 'typewriter' | 'classic';
  blendMode?: 'normal' | 'overlay' | 'screen' | 'multiply' | 'difference';
  gradientColors?: [string, string];
  gradientDirection?: number;
}

/**
 * One clip. Field names are camelCase — the manifest is the video editor's own
 * wire shape, shared verbatim so a timeline the editor would render is a
 * timeline the API accepts.
 */
export interface TimelineClip {
  /** Your id, unique in the timeline. Keep it stable across edits. */
  id: string;
  type: 'video' | 'image' | 'text' | 'audio';
  /** Which `sources[]` entry this plays. Required for every type except `text`. */
  sourceId?: string;
  /** When it starts on the FINISHED timeline, in seconds. */
  startTime: number;
  duration: number;
  /** Seconds into the source to start from — the in-point. Default 0. */
  sourceStartTime?: number;
  /** Level, 0..2. Default 1. */
  volume?: number;
  muted?: boolean;
  /** Z-ORDER, not a lane: 0 is the base layer, higher numbers paint on top. */
  trackIndex?: number;
  layout?: TimelineClipLayout;
  /** `text` clips only. */
  textContent?: string;
  /** `text` clips only. */
  textStyle?: TimelineTextStyle;
  watermarkOpacity?: number;
  previewContainerWidth?: number;
  /**
   * `video`/`audio` only. Playback rate, 0.25-4 (default 1). `duration` stays
   * TIMELINE seconds, so the clip plays `duration × speed` seconds of source
   * from `sourceStartTime`; its audio is time-stretched to match.
   */
  speed?: number;
  /** `video`/`image` only (dropped on text). Keyframed zoom and pan on top of `layout`. */
  motion?: TimelineClipMotion;
}

/**
 * One motion keyframe. Not a graphics keyframe: `t` is seconds from the CLIP's
 * own start on the timeline (clamped to its duration), not composition time.
 */
export interface TimelineMotionKeyframe {
  t: number;
  /** MULTIPLIES `layout.scale`. Clamped to {@link TIMELINE_MOTION_LIMITS}. */
  scale: number;
  /** Percent of frame from centre, ADDED to `layout.x`. */
  x?: number;
  /** Percent of frame from centre, ADDED to `layout.y`. */
  y?: number;
  /** The segment ARRIVING at this keyframe. Default linear. */
  ease?: GraphicsEase;
}

/** A crash zoom is two keyframes: `{ t: 0, scale: 1 }` → `{ t: 0.4, scale: 1.8, ease: 'power2.in' }`. */
export interface TimelineClipMotion {
  /** At most {@link TIMELINE_MOTION_LIMITS}.maxKeyframes; sorted by `t` on write. */
  keyframes: TimelineMotionKeyframe[];
  /** 0-1: blur while the frame moves. 0 / absent = off. */
  motionBlur?: number;
}

/** The bounds the API clamps motion into (it clamps, never 400s). */
export const TIMELINE_MOTION_LIMITS = { maxKeyframes: 16, minScale: 0.2, maxScale: 4, maxOffset: 100 } as const;

/**
 * Whole-film looks. `dvd_35mm` is the house look: SD softness, compression
 * smear, warm-neutral curves with lifted blacks, highlight bloom, a soft
 * vignette and moving film grain.
 */
export const FINISH_PRESETS = ['none', 'dvd_35mm', 'camcorder', 'flash_editorial'] as const;
export type FinishPreset = (typeof FINISH_PRESETS)[number];

/** A look graded over the film's footage; text, captions and graphics sit on top ungraded. */
export interface TimelineFinish {
  preset: FinishPreset;
  /** 0-1. Default 1. */
  intensity?: number;
  /** 0-1. Default 0.5. */
  grain?: number;
}

/** A source as the CALLER declares it. Stored as the ref, never a resolved URL. */
export interface TimelineSourceInput {
  /** The id clips point at through `sourceId`. Letters, digits, `_` and `-`. */
  id: string;
  /** An https URL, an upload `asset_url`, or a past run id (`run_…`). */
  ref: string;
}

export interface TimelineSourceMeasurement {
  durationSeconds: number | null;
  width: number | null;
  height: number | null;
  fps: number | null;
  hasVideo: boolean;
  hasAudio: boolean;
  probedAt: string;
}

/** A source as the API STORES it: the ref, plus the resolution taken on write. */
export interface TimelineSource extends TimelineSourceInput {
  kind: 'run' | 'upload' | 'url';
  /** Convenience for reads only — a render always re-resolves from `ref`. */
  url: string;
  measured?: TimelineSourceMeasurement;
}

// ── v2: the keyframed graphics overlay ────────────────────────────────────────
// `manifest.graphics` is the whole of what `version: 2` adds. A v1 manifest is
// a v2 manifest with no graphics, and both render through the same compositor,
// so nothing below is a breaking change to a stored timeline.

/**
 * The eases a layer may name, spelled the way GSAP spells them, and
 * deliberately SMALL: every entry survives a round trip through the composer
 * into a headless render and means the same thing on every host. `power1` is
 * quad and `power2` is cubic; `linear` is emitted as GSAP's `none`.
 */
export const GRAPHICS_EASES = [
  'linear',
  'power1.in',
  'power1.out',
  'power1.inOut',
  'power2.in',
  'power2.out',
  'power2.inOut',
  'back.out',
  'expo.out'
] as const;
export type GraphicsEase = (typeof GRAPHICS_EASES)[number];

/**
 * The fonts a layer may name. VENDORED into the renderer, not fetched: a name
 * outside this list is rejected at write time rather than silently resolving to
 * whatever the render container happens to have, and there is no fallback
 * family — the face you ask for is the face you get.
 */
export const GRAPHICS_FONTS = ['Inter', 'Outfit'] as const;
export type GraphicsFont = (typeof GRAPHICS_FONTS)[number];

/** Properties a keyframe may drive. `rotateX`/`rotateY` are the 2.5D pair. */
export const GRAPHICS_KEYFRAME_PROPERTIES = [
  'x',
  'y',
  'scale',
  'rotation',
  'opacity',
  'rotateX',
  'rotateY'
] as const;
export type GraphicsKeyframeProperty = (typeof GRAPHICS_KEYFRAME_PROPERTIES)[number];

/** Ceilings. Each one is a memory or render-time bound, not a taste call. */
export const GRAPHICS_LIMITS = {
  maxLayers: 50,
  maxKeyframesPerLayer: 200,
  maxTextLength: 2000
} as const;

/**
 * One keyframe. `t` is ABSOLUTE composition time, not an offset from the
 * layer's `start` — a caller reading the manifest next to a timeline ruler
 * should not have to do arithmetic to know when something happens. Within one
 * property `t` must STRICTLY increase and every `t` must fall inside the
 * layer's `[start, end]`; both are 400 `invalid_graphics`, not a silent
 * reorder. `ease` describes the segment ARRIVING at this keyframe, so it is
 * ignored on a property's first one.
 */
export interface GraphicsKeyframe {
  property: GraphicsKeyframeProperty;
  t: number;
  value: number;
  /** Default `linear`. */
  ease?: GraphicsEase;
}

/**
 * The layer's resting state, in AUTHORING-FRAME pixels (the manifest's own
 * `width` × `height`, never percentages). `x`/`y` place the layer box's
 * top-left corner; `scale` and `rotation` are taken about the box's centre. A
 * property with keyframes ignores its value here and starts from its first
 * keyframe instead.
 */
export interface GraphicsTransform {
  x: number;
  y: number;
  /** Box width in px. Defaults to the rest of the frame (`manifest.width - x`). */
  width?: number;
  /** Box height in px. Text and counters default to auto; shapes and images fill. */
  height?: number;
  /** Default 1. */
  scale?: number;
  /** Degrees clockwise. Default 0. */
  rotation?: number;
  /** 0-1. Default 1. */
  opacity?: number;
}

/**
 * 2.5D. `perspective` is the viewing distance in px; without it a `rotateX`
 * reads as a flat vertical squash rather than a tilt.
 */
export interface GraphicsTransform3d {
  rotateX?: number;
  rotateY?: number;
  perspective?: number;
}

/**
 * A mask on the layer box, expressed in FRACTIONS of that box (0-1) rather
 * than pixels, so a mask lands identically at preview and final scale — the
 * same invariant the render resolution keeps. `x + width` and `y + height`
 * must be <= 1. `rect` and `ellipse` become a CSS `clip-path`; `image` becomes
 * a `mask-image` whose alpha is the matte.
 */
export interface GraphicsMask {
  kind: 'rect' | 'ellipse' | 'image';
  /** Fractions of the layer box. Default 0, 0, 1, 1 — the whole box. */
  x?: number;
  y?: number;
  width?: number;
  height?: number;
  /** `rect` only. Corner radius as a fraction of the box's short edge. */
  radius?: number;
  /** `image` only. Same ref rules as an image layer's `src`. */
  src?: string;
}

/** How a text layer arrives. `unit` is what gets staggered. */
export interface GraphicsTextEntrance {
  kind: 'fade-up' | 'pop' | 'typewriter' | 'slide' | 'blur-in';
  /** Default `word`. */
  unit?: 'word' | 'char' | 'line';
  /** Seconds between successive units. Default 0.06. */
  stagger?: number;
  /** Seconds each unit takes. Default 0.6. */
  duration?: number;
}

/** How a counter's number is written out. No locale involved. */
export interface GraphicsCounterFormat {
  /** `integer` rounds, `decimal1` keeps one place, `percent` appends `%`. */
  style?: 'integer' | 'decimal1' | 'percent';
  prefix?: string;
  suffix?: string;
  /** Thousands separators. Off by default, so a year does not become "2,026". */
  group?: boolean;
}

export interface GraphicsLayerBase {
  /** Unique in the manifest, and the rendered element's id: `[A-Za-z0-9][A-Za-z0-9_-]{0,63}`. */
  id: string;
  start: number;
  end: number;
  /** Paint order inside the overlay. Higher paints on top; ties break on `id`. */
  z?: number;
  transform: GraphicsTransform;
  transform3d?: GraphicsTransform3d;
  keyframes?: GraphicsKeyframe[];
  mask?: GraphicsMask;
}

/** Colours are hex (`#rgb`, `#rrggbb`, `#rrggbbaa`) or `rgb()`/`rgba()`. Named colours and `var()` are rejected. */
export interface GraphicsTextLayer extends GraphicsLayerBase {
  kind: 'text';
  /** At most {@link GRAPHICS_LIMITS}.maxTextLength characters. */
  text: string;
  font?: GraphicsFont;
  /** px in the authoring frame. Default 48. */
  size?: number;
  /** 100-900 — the vendored faces are variable, so any value is real. Default 700. */
  weight?: number;
  color?: string;
  align?: 'left' | 'center' | 'right';
  lineHeight?: number;
  letterSpacing?: number;
  entrance?: GraphicsTextEntrance;
}

export interface GraphicsImageLayer extends GraphicsLayerBase {
  kind: 'image';
  /**
   * An https URL, or `source:<id>` naming an entry in the manifest's own
   * `sources[]` — the second form is the one that survives a signed URL
   * expiring, for the same reason a source stores its ref and not a URL.
   */
  src: string;
  fit?: 'cover' | 'contain' | 'fill';
  /** Corner radius in authoring-frame px. */
  radius?: number;
}

export interface GraphicsShapeLayer extends GraphicsLayerBase {
  kind: 'shape';
  shape?: 'rect' | 'ellipse' | 'line';
  fill?: string;
  stroke?: string;
  strokeWidth?: number;
  radius?: number;
}

export interface GraphicsCounterLayer extends GraphicsLayerBase {
  kind: 'counter';
  from?: number;
  to: number;
  font?: GraphicsFont;
  size?: number;
  weight?: number;
  color?: string;
  align?: 'left' | 'center' | 'right';
  format?: GraphicsCounterFormat;
  /** The ease of the COUNT itself, independent of any transform keyframes. Default `power2.out`. */
  ease?: GraphicsEase;
}

export type GraphicsLayer =
  | GraphicsTextLayer
  | GraphicsImageLayer
  | GraphicsShapeLayer
  | GraphicsCounterLayer;

/**
 * The graphics block of a `version: 2` manifest.
 *
 * Rendered into ONE full-frame transparent track and composited over the
 * footage in a single pass, so it never touches your clips or your audio.
 * Z-ORDER is footage < graphics < captions, because a caption must always be
 * readable; `aboveCaptions` flips the last pair for the case where the
 * graphics ARE the design.
 *
 * A bad field is 400 `invalid_graphics` naming `graphics.layers[N].field`, and
 * it is raised BEFORE any source is resolved or probed. Whether the layers FIT
 * is answered at RENDER time instead: an overflowing layer fails the render run
 * with `graphics_layout_invalid` carrying what the layout audit measured, and a
 * font the renderer cannot find is `graphics_font_missing`. Both are terminal —
 * neither improves on a retry.
 */
export interface TimelineGraphics {
  /** At most {@link GRAPHICS_LIMITS}.maxLayers. */
  layers: GraphicsLayer[];
  aboveCaptions?: boolean;
}

export interface TimelineManifest {
  /** 1, or 2 when `graphics` is present. Nothing else distinguishes them. */
  version: number;
  duration: number;
  width: number;
  height: number;
  fps: number;
  clips: TimelineClip[];
  sources: TimelineSource[];
  /** `version: 2` only. Absent on every v1 manifest. */
  graphics?: TimelineGraphics;
  /** Stored with `intensity` and `grain` filled in. Absent when no look is set. */
  finish?: Required<TimelineFinish>;
}

export type TimelineOperation =
  | { op: 'add' | 'update' | 'remove'; target: 'clip' | 'source' | 'layer'; id: string; value?: Record<string, unknown> }
  | { op: 'frame'; value: { width?: number; height?: number; fps?: number; duration?: number } }
  /** Merged onto the current finish (a preset is required if none is set); `null` removes it. */
  | { op: 'finish'; value: Partial<TimelineFinish> | null };
export interface PatchTimelineRequest { rev: number; operations: TimelineOperation[]; }

export interface Timeline {
  id: string;
  object: 'timeline';
  /** Monotonic. Every manifest write bumps it; it is the concurrency token. */
  rev: number;
  /** sha256 over the manifest's stable JSON — the identity of the CONTENT. */
  manifest_hash: string;
  title: string | null;
  project_id: string | null;
  manifest: TimelineManifest;
  created_at: string;
  updated_at: string;
}

/** The manifest as a caller writes it. Identical on create and update. */
export interface TimelineManifestInput {
  /** Total length of the finished film, seconds. Must cover every clip. */
  duration: number;
  /** Frame width in pixels, 16-3840. Stated, never derived from a preset: 1440×1080 is 4:3, 1080×1080 is 1:1. */
  width: number;
  /** Frame height in pixels, 16-3840. */
  height: number;
  /** 1-120. Default 30. */
  fps?: number;
  clips: TimelineClip[];
  sources: TimelineSourceInput[];
  /**
   * Keyframed overlay layers. Sending it stores the manifest at `version: 2`;
   * omitting it leaves it at `version: 1`, hashing exactly as it did before.
   *
   * On {@link UpdateTimelineRequest} this replaces WHOLE like everything else
   * in the manifest, so omitting the block on a PATCH DELETES the overlay and
   * takes the timeline back to v1.
   */
  graphics?: TimelineGraphics;
  /** The whole-film look. Replaces whole on update: omitting it removes the look. */
  finish?: TimelineFinish;
  title?: string;
}

export interface CreateTimelineRequest extends TimelineManifestInput, TeamBillable, ProjectFileable {}

export interface UpdateTimelineRequest extends TimelineManifestInput {
  /**
   * The `rev` the last read reported. REQUIRED: without it the API answers 428
   * rather than last-write-wins, and a stale one is a 409. Sent as `If-Match`
   * when {@link GenFireClient.updateTimeline} is given it this way.
   */
  rev: number;
}

export interface RenderTimelineRequest {
  /**
   * `preview` (default) is the SAME compositor at 480p on the short edge — an
   * honest proxy for the final, not a second renderer — and its bytes are
   * cached by manifest content, so re-rendering an unchanged revision reports
   * `output.cached` and costs one pass. `final` is the stated frame.
   */
  mode?: 'preview' | 'final';
  /** Guard, not a selector: render only if the timeline is still at this rev. */
  rev?: number;
}

/** Shape of `run.output` for a completed timeline render. */
export interface TimelineRenderOutput {
  video_url: string;
  duration_seconds: number | null;
  width: number | null;
  height: number | null;
  mode: 'preview' | 'final';
  rev: number;
  /** What ffprobe read back off the finished file, or null if it could not. */
  measured: {
    duration_seconds: number | null;
    width: number | null;
    height: number | null;
    fps: number | null;
    has_audio: boolean;
    probed_at: string;
  } | null;
  /** True when the bytes came from an earlier render of the same content. */
  cached: boolean;
  /**
   * `version: 2` renders only. How much overlay there was and what it cost, so
   * a slow render can be attributed to the graphics or to the footage.
   */
  graphics?: {
    layers: number;
    frames: number;
    render_ms: number;
  };
}

// ── Presets + canvas workflows ────────────────────────────────────────────────

export interface PresetInput {
  /** The key to use in {@link RunPresetRequest.inputs}. */
  name: string;
  type?: string;
  label?: string;
  description?: string;
  default?: unknown;
  node_id?: string;
  param?: string;
}

export interface Preset {
  id: string;
  object: 'preset';
  title: string;
  description?: string | null;
  /** Build {@link RunPresetRequest.inputs} from these, not from the prose. */
  inputs: PresetInput[];
  /** Credits at the preset's own defaults. */
  cost_credits?: number;
  /** One-time unlock price, when this is a paid preset. */
  price_credits?: number | null;
  [key: string]: unknown;
}

/** One node's share of an estimate. */
export interface CostEstimateNode {
  node_id: string;
  kind: string;
  credits: number;
  /** Already computed from these inputs, so free to re-run. */
  cached?: boolean;
}

/** Price a preset run without starting one. Free; creates nothing. */
export interface EstimatePresetRequest extends TeamBillable, ProjectFileable {
  /** Flat `{ name: value }` over the preset's own `inputs[]`. Part of the quote's hash. */
  inputs?: Record<string, string | number | boolean | null>;
}

/**
 * What {@link GenFireClient.estimatePreset} returns.
 *
 * The same `canvas_workflow_run` capability {@link WorkflowCostEstimate}
 * carries, quoted over a preset id and rev instead of a workflow id and node
 * selection — which is exactly why a token from one is a 409 on the other's
 * submit.
 */
export interface PresetCostEstimate extends Omit<PriceQuote, 'breakdown'> {
  object: 'cost_estimate';
  /** Per node, with the ones already `cached` marked. */
  breakdown: CostEstimateNode[];
  preset_id: string;
  /** The preset revision this price was taken against. Part of the quote's hash. */
  preset_rev: number | null;
  /** Every runnable node — a preset run selects them all, so nothing is served from cache. */
  selected_node_ids: string[];
}

/**
 * {@link Quotable} since the preset estimate endpoint landed: that call hashes
 * its quote over `{presetId, presetRev, inputs}`, which is exactly what this
 * route verifies. A token from {@link estimateUserWorkflow} is the same
 * capability hashed over a workflow id and a node selection, so passing one
 * here is a 409 `quote_mismatch` — the token must come from
 * {@link GenFireClient.estimatePreset}.
 */
export interface RunPresetRequest extends TeamBillable, ProjectFileable, Quotable {
  /** Flat `{ name: value }` over the preset's own `inputs[]`. */
  inputs?: Record<string, string | number | boolean | null>;
  /**
   * Pay a paid preset's one-time unlock. Send it only after a 402
   * `preset_purchase_required` has told you the price AND the user agreed.
   */
  confirm_purchase?: boolean;
}

export interface PresetRun {
  object: 'preset_run';
  presetId: string;
  presetVersion: number | null;
  /**
   * The caller's own instantiated copy. A preset run IS a canvas run, filed
   * under that copy — read it with `getUserWorkflowRun(workflowId, runId)`.
   * {@link getRun} looks in the flat run collection and answers 404
   * `run_not_found` for it.
   */
  workflowId: string;
  runId: string;
  totalCostCredits: number;
  pageId: string;
  selectedNodeIds: string[];
}

/**
 * Which page, which nodes and which overrides a canvas call targets.
 *
 * Shared by {@link EstimateUserWorkflowRequest} and
 * {@link RunUserWorkflowRequest} for the reason the API shares one parser
 * between the two routes: a quote is only worth something if it was priced
 * against the identical target the run submits, and two shapes would drift on
 * the first field either side gained.
 */
export interface UserWorkflowRunTarget {
  /** Which page of the canvas. Defaults to the first one. */
  page_id?: string;
  /** Only these nodes AND everything they depend on. Omit for the page's Export nodes and generation leaves. */
  selected_node_ids?: string[];
  /**
   * Per-run parameter overrides, keyed by NODE and two levels deep:
   * `{ "<node_id>": { "<param>": value } }`. A flat `"node.param"` key is a
   * 400 `invalid_param_overrides`. Values are primitives; 50KB in total.
   */
  param_overrides?: Record<string, Record<string, string | number | boolean | null>>;
}

export interface EstimateUserWorkflowRequest extends UserWorkflowRunTarget {}

/**
 * Deliberately NOT {@link TeamBillable} or {@link ProjectFileable}, and both
 * omissions are the route's: the canvas bills the workspace the workflow
 * itself belongs to (`team_id` is a 400 `team_billing_unsupported` telling you
 * to move the workflow), and its nodes file their own outputs (`project_id` is
 * a 400 `project_filing_unsupported`).
 */
export interface RunUserWorkflowRequest extends UserWorkflowRunTarget, Quotable {}

/** What a kickoff returns. 202 — nothing has finished yet. */
export interface UserWorkflowRun {
  /**
   * The canvas the run belongs to — echoed back from the call, since a canvas
   * run is addressed UNDER its workflow. Read it with
   * `getUserWorkflowRun(workflowId, runId)`; {@link getRun} looks in the flat
   * run collection and answers 404 `run_not_found` for it.
   */
  workflowId: string;
  runId: string;
  totalCostCredits: number;
  pageId: string;
  /** The selection the server RESOLVED, which is the default one when you sent none. */
  selectedNodeIds: string[];
}

/** One node's state inside a canvas run. */
export interface UserWorkflowNodeExecution {
  nodeId: string;
  status: string;
  error?: string;
  output: { type: string; url?: string; text?: string } | null;
}

export interface UserWorkflowRunDeliverable {
  node_id: string;
  kind: string;
  output: { type: string; url?: string; text?: string };
}

export interface UserWorkflowRunStatus {
  runId: string;
  workflowId: string;
  pageId: string;
  status: string;
  totalCostCredits: number;
  /**
   * The graph revision this run actually executed — null on runs started
   * before runs pinned one. It is what tells a run apart from the canvas as it
   * stands now.
   */
  workflowRev: number | null;
  startedAt: string | null;
  completedAt: string | null;
  error: string | null;
  nodes: UserWorkflowNodeExecution[];
  /**
   * `deliverables` are the ANSWER — the nodes the user asked for; the
   * `intermediates` are the work that produced it. Show the deliverables and
   * reach into the intermediates only when asked how something was made.
   */
  output: {
    deliverables: UserWorkflowRunDeliverable[];
    intermediates: UserWorkflowRunDeliverable[];
  };
}

export interface WorkflowCostEstimate extends Omit<PriceQuote, 'breakdown'> {
  object: 'cost_estimate';
  /** Per node: which ones are already `cached` and therefore free to re-run. */
  breakdown: CostEstimateNode[];
  /** The graph revision this price was taken against. */
  workflow_rev: number | null;
  page_id: string;
  selected_node_ids: string[];
}

// ── Usage ─────────────────────────────────────────────────────────────────────

export type UsageGroupBy = 'model' | 'capability' | 'day' | 'none';

export interface UsageBreakdownEntry {
  group: string;
  credits_spent: number;
  runs_count: number;
  successful_runs: number;
  failed_runs: number;
  avg_credits_per_run: number;
}

export interface UsageSummary {
  object: 'usage_summary';
  period: { start: string; end: string };
  group_by: UsageGroupBy;
  totals: {
    credits_spent: number;
    runs_count: number;
    successful_runs: number;
    failed_runs: number;
  };
  breakdown: UsageBreakdownEntry[];
}

export interface GetUsageParams {
  /** ISO date. Defaults to 30 days ago. */
  start_date?: string;
  /** ISO date. Defaults to now. */
  end_date?: string;
  /** Default 'model'. */
  group_by?: UsageGroupBy;
  /** Restrict to one capability, e.g. 'video_generation'. */
  capability?: string;
  /**
   * Report a WORKSPACE's spend instead of this account's. Not a filter: a
   * pool's spend lives in the pool's own ledger, never on this account's run
   * docs, so this switches the SOURCE. Needs membership and `teams:read`.
   */
  team_id?: string;
}

// ── Agent API (/v1/agent/sessions) ───────────────────────────────────────────
// Off for an account until Genfire enables it (every route answers 404
// `agent_api_not_enabled`). Scopes: agent:read, agent:write.

export type AgentSessionStatus = 'running' | 'idle' | 'needs_approval' | 'failed' | 'cancelled';
export type AgentTurnStatus = 'queued' | 'running' | 'completed' | 'needs_approval' | 'failed' | 'cancelled';

export interface AgentSpend {
  credits: number;
  generation_credits: number;
  token_credits: number;
}

/** Why a turn stopped instead of spending past what you allowed. */
export interface AgentApproval {
  id: string;
  kind: 'over_budget' | 'price_unknown' | 'publish';
  status: 'pending' | 'approved' | 'superseded';
  summary: string;
  capability: string | null;
  estimated_credits: number | null;
  spent_credits: number;
  max_credits: number;
  /** What `approveAgentSession` uses when you pass no `max_credits`. */
  suggested_max_credits: number;
}

export interface AgentTurn {
  object: 'agent_turn';
  id: string;
  session_id: string;
  status: AgentTurnStatus;
  message: string;
  max_credits: number;
  spend: AgentSpend;
  approval: AgentApproval | null;
  error: { code: string; message: string } | null;
  response: string | null;
  output_run_ids: string[];
  created_at: string;
  started_at: string | null;
  ended_at: string | null;
  duration_ms: number | null;
  continuation_of: string | null;
}

export interface AgentMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  created_at: string | null;
  turn_id: string | null;
}

export interface AgentOutput {
  run_id: string;
  capability: string;
  status: string;
  model: string | null;
  url: string | null;
  thumbnail_url: string | null;
  created_at: string | null;
}

export interface AgentSession {
  object: 'agent_session';
  id: string;
  title: string | null;
  status: AgentSessionStatus;
  model: string | null;
  conversation_id: string | null;
  created_at: string;
  updated_at: string;
  spend: AgentSpend & { turns: number };
  current_turn: AgentTurn | null;
  approval: AgentApproval | null;
  last_message: string | null;
  /** `getAgentSession` only (oldest → newest, up to the 100 newest). */
  messages?: AgentMessage[];
  /** `getAgentSession` only. */
  outputs?: AgentOutput[];
  /** `waitForAgentSession` only: true when the turn was still working at the timeout. */
  timed_out?: boolean;
}

export interface CreateAgentSessionRequest {
  message: string;
  /** Generation credits this turn may spend (default 50, max 2000; out of range is clamped). */
  max_credits?: number;
  model?: string;
  title?: string;
  /** https image URLs (up to 8). */
  attachments?: string[];
}

export interface SendAgentMessageRequest {
  message: string;
  max_credits?: number;
  attachments?: string[];
}

export interface ListAgentSessionsParams {
  limit?: number;
  cursor?: string;
}

export interface AgentSessionList {
  object: 'list';
  data: AgentSession[];
  next_cursor: string | null;
}

export class GenFireClient {
  readonly baseUrl: string;
  /** Genfire Clips: long video → ranked short clips (`/v1/clips`). See clips.ts. */
  readonly clips: ClipsResource;
  /** AI Employees: hire, give tasks, report cards (`/v1/employees`). See employees.ts. */
  readonly employees: EmployeesResource;
  /** Cross-host memory + preferences, shared with the Genfire app's agent (`/v1/memory`, `/v1/preferences`). */
  readonly memory: MemoryResource;
  private readonly token: string;
  private readonly fetchImpl: FetchLike;
  private readonly defaultHeaders: Record<string, string>;

  constructor(config: GenFireClientConfig) {
    this.baseUrl = normalizeBaseUrl(config.baseUrl);
    this.token = (config.apiKey || config.accessToken || '').trim();
    this.fetchImpl = resolveFetch(config.fetch);
    this.defaultHeaders = config.headers || {};

    if (!this.token) {
      throw new Error('Provide `apiKey` or `accessToken` when creating GenFireClient.');
    }
    this.clips = new ClipsResource(
      (method, path, options) => this.request(method, path, options),
      (path, options) => this.requestText(path, options)
    );
    this.employees = new EmployeesResource((method, path, options) => this.request(method, path, options));
    this.memory = new MemoryResource((method, path, options) => this.request(method, path, options));
  }

  /** GET a non-JSON body (a clip export: SRT, VTT, XML) with the same auth; errors parse like `request`. */
  private async requestText(
    path: string,
    options: { query?: Record<string, string | number | undefined | null>; signal?: AbortSignal; headers?: Record<string, string> } = {}
  ): Promise<{ body: string; contentType: string; fileName: string | null }> {
    const url = joinUrl(this.baseUrl, `${path}${buildQuery(options.query || {})}`);
    const response = await this.fetchImpl(url, {
      method: 'GET',
      headers: { Authorization: `Bearer ${this.token}`, Accept: '*/*', ...this.defaultHeaders, ...(options.headers || {}) },
      signal: options.signal
    });
    if (!response.ok) return parseResponse(response);
    const disposition = response.headers?.get?.('content-disposition') || '';
    const named = disposition.match(/filename\*\s*=\s*(?:UTF-8'')?([^;]+)/i) ?? disposition.match(/filename\s*=\s*"?([^";]+)"?/i);
    let fileName: string | null = null;
    if (named) { try { fileName = decodeURIComponent(named[1].trim().replace(/^"|"$/g, '')); } catch { fileName = named[1].trim(); } }
    return { body: await response.text(), contentType: response.headers?.get?.('content-type') || '', fileName };
  }

  private async request<T>(
    method: 'GET' | 'POST' | 'PATCH' | 'DELETE',
    path: string,
    options: {
      query?: Record<string, string | number | undefined | null>;
      body?: unknown;
      idempotencyKey?: string;
      signal?: AbortSignal;
      headers?: Record<string, string>;
    } = {}
  ): Promise<T> {
    const url = joinUrl(this.baseUrl, `${path}${buildQuery(options.query || {})}`);
    const headers: Record<string, string> = {
      Authorization: `Bearer ${this.token}`,
      ...this.defaultHeaders,
      ...(options.headers || {})
    };

    if (options.idempotencyKey) {
      headers['Idempotency-Key'] = options.idempotencyKey;
    }

    let body: string | undefined;
    if (options.body !== undefined) {
      headers['Content-Type'] = 'application/json';
      body = JSON.stringify(options.body);
    }

    const response = await this.fetchImpl(url, {
      method,
      headers,
      body,
      signal: options.signal
    });

    return parseResponse<T>(response);
  }

  getAccount(signal?: AbortSignal): Promise<Account> {
    return this.request<Account>('GET', '/account', { signal });
  }

  getCredits(signal?: AbortSignal): Promise<CreditBalance> {
    return this.request<CreditBalance>('GET', '/account/credits', { signal });
  }

  listPricing(signal?: AbortSignal): Promise<ListResponse<PricingEntry>> {
    return this.request<ListResponse<PricingEntry>>('GET', '/models/pricing', { signal });
  }

  /**
   * Get the EXACT credit cost for a specific generation config (resolution,
   * duration, audio, count, quality, 3D add-ons). Unlike listPricing() which
   * returns a base per-unit rate, this equals what will actually be billed.
   */
  estimateCost(input: EstimateCostRequest, signal?: AbortSignal): Promise<CostEstimate> {
    return this.request<CostEstimate>('POST', '/models/estimate-cost', { body: input, signal });
  }

  listModels(signal?: AbortSignal): Promise<ListResponse<Model>> {
    return this.request<ListResponse<Model>>('GET', '/models', { signal });
  }

  /**
   * List the voices you can pass to {@link createSpeech} as `voice_id`.
   * Returns your cloned voices by default; pass `{ includeStock: true }` to
   * also include built-in ElevenLabs stock voices.
   */
  listVoices(options: ListVoicesOptions = {}): Promise<ListResponse<Voice>> {
    const path = options.includeStock ? '/audio/voices?include=stock' : '/audio/voices';
    return this.request<ListResponse<Voice>>('GET', path, { signal: options.signal });
  }

  listInfluencers(signal?: AbortSignal): Promise<ListResponse<Influencer>> {
    return this.request<ListResponse<Influencer>>('GET', '/influencers', { signal });
  }

  getInfluencer(influencerId: string, signal?: AbortSignal): Promise<Influencer> {
    return this.request<Influencer>('GET', `/influencers/${encodeURIComponent(influencerId)}`, { signal });
  }

  /**
   * Create a reusable influencer character, either FROM PHOTOS (`photoUrls` — a
   * real person cloned from 1–8 reference photos) or FROM SCRATCH (`appearance`
   * — a brand-new person generated from described traits). Provide exactly one.
   *
   * This is **asynchronous** and **billable**: the influencer is returned in
   * `status: "creating"`, and BOTH identity artefacts are generated server-side
   * (~60–90s) — a hero photo (`faceUrl`), then the 4-panel reference sheet
   * derived from it (`sheetUrl`). Poll `getInfluencer(id)` until `status` is
   * `ready` (or `failed`). For from-photos, `photoUrls` must be absolute https
   * URLs; upload local files with `uploadFile()` first.
   */
  createInfluencer(options: CreateInfluencerOptions): Promise<Influencer> {
    const body: Record<string, unknown> =
      options.appearance && !options.photoUrls
        ? { handle: options.handle, appearance: options.appearance }
        : { handle: options.handle, photo_urls: options.photoUrls };
    return this.request<Influencer>('POST', '/influencers', {
      body,
      idempotencyKey: options.idempotencyKey,
      signal: options.signal
    });
  }

  /** List your reusable image elements (named props referenced by `@handle`). */
  listElements(signal?: AbortSignal): Promise<ListResponse<Element>> {
    return this.request<ListResponse<Element>>('GET', '/elements', { signal });
  }

  getElement(elementId: string, signal?: AbortSignal): Promise<Element> {
    return this.request<Element>('GET', `/elements/${encodeURIComponent(elementId)}`, { signal });
  }

  /**
   * Create a reusable image element from a single image URL. Synchronous and
   * free (no generation) — returns the element in `ready` status immediately.
   * Reference it later by writing `@handle` in a video generation prompt on a
   * reference-capable model (Seedance, Veo 3.1 reference, Gemini Omni Flash reference, or Grok reference).
   * `imageUrl` must be an absolute https URL; upload local files with
   * `uploadFile()` first and pass the returned `asset_url`.
   */
  createElement(options: CreateElementOptions): Promise<Element> {
    return this.request<Element>('POST', '/elements', {
      body: {
        name: options.name,
        image_url: options.imageUrl,
        handle: options.handle,
        aspect_ratio: options.aspectRatio
      },
      signal: options.signal
    });
  }

  async deleteElement(elementId: string, options: Omit<RequestOptions, 'idempotencyKey'> = {}): Promise<void> {
    await this.request<void>('DELETE', `/elements/${encodeURIComponent(elementId)}`, {
      signal: options.signal,
      headers: options.headers
    });
  }

  /**
   * Ingest a website URL into a brand profile (logo, colors, fonts, structured
   * voice, screenshots, scraped products). Free — no credits are charged.
   * Asynchronous: returns a queued run; poll `getRun()` (typically 30–90s) and
   * read `output.brand_id` from the completed run, then call `getBrand()`.
   */
  createBrandFromUrl(url: string, options: RequestOptions = {}): Promise<Run> {
    return this.request<Run>('POST', '/brands/ingestions', {
      body: { url },
      idempotencyKey: options.idempotencyKey ?? `brand_ingest_${Date.now()}`,
      signal: options.signal
    });
  }

  /** List your stored brand profiles. */
  listBrands(signal?: AbortSignal): Promise<ListResponse<Brand>> {
    return this.request<ListResponse<Brand>>('GET', '/brands', { signal });
  }

  /** Get a full brand profile (including its scraped products). */
  getBrand(brandId: string, signal?: AbortSignal): Promise<Brand> {
    return this.request<Brand>('GET', `/brands/${encodeURIComponent(brandId)}`, { signal });
  }

  /** Edit brand fields (name, tagline, description, colors, voice, style, …). */
  updateBrand(brandId: string, fields: Partial<Pick<Brand, 'name' | 'tagline' | 'description' | 'style' | 'logo_url' | 'icon_url' | 'colors' | 'fonts' | 'voice' | 'default_language' | 'default_country' | 'image_urls'>>, signal?: AbortSignal): Promise<Brand> {
    return this.request<Brand>('PATCH', `/brands/${encodeURIComponent(brandId)}`, { body: fields, signal });
  }

  async deleteBrand(brandId: string, options: Omit<RequestOptions, 'idempotencyKey'> = {}): Promise<void> {
    await this.request<void>('DELETE', `/brands/${encodeURIComponent(brandId)}`, {
      signal: options.signal,
      headers: options.headers
    });
  }

  /**
   * Add a product to a brand. Pass `{ url }` to scrape a product page (auto-pulls
   * name/price/description/images), or manual fields `{ name, price?, description?,
   * images?, source_url?, usps? }`. Products become real generation references,
   * so on-brand generation (brand_id) features the actual product.
   */
  addBrandProduct(
    brandId: string,
    product: { url: string } | { name: string; price?: string; description?: string; images?: string[]; source_url?: string; usps?: string[] },
    signal?: AbortSignal,
  ): Promise<BrandProduct> {
    return this.request<BrandProduct>('POST', `/brands/${encodeURIComponent(brandId)}/products`, { body: product, signal });
  }

  async deleteBrandProduct(brandId: string, productId: string, options: Omit<RequestOptions, 'idempotencyKey'> = {}): Promise<void> {
    await this.request<void>('DELETE', `/brands/${encodeURIComponent(brandId)}/products/${encodeURIComponent(productId)}`, {
      signal: options.signal,
      headers: options.headers
    });
  }

  listRuns(params: ListRunsParams = {}, signal?: AbortSignal): Promise<ListResponse<Run>> {
    return this.request<ListResponse<Run>>('GET', '/runs', {
      query: {
        status: params.status,
        capability: params.capability,
        limit: params.limit,
        q: params.q,
        starting_after: params.starting_after,
        created_after: params.created_after,
        created_before: params.created_before,
        max_scan: params.max_scan,
        team_id: params.team_id,
        project_id: params.project_id
      },
      signal
    });
  }

  getRun(runId: string, signal?: AbortSignal): Promise<Run> {
    return this.request<Run>('GET', `/runs/${encodeURIComponent(runId)}`, { signal });
  }

  getRunOutput(runId: string, signal?: AbortSignal): Promise<RunOutput> {
    return this.request<RunOutput>('GET', `/runs/${encodeURIComponent(runId)}/output`, { signal });
  }

  /**
   * Cancel a queued or processing run. Reserved credits are refunded and the
   * run ends `failed` with `error.code: "cancelled"`. Repeating is harmless.
   * 409 `run_not_cancellable` / `run_completing` when it can no longer stop.
   */
  cancelRun(runId: string, signal?: AbortSignal): Promise<Run> {
    return this.request<Run>('POST', `/runs/${encodeURIComponent(runId)}/cancel`, { body: {}, signal });
  }

  /** Permanently delete a run you own and its output files (inputs are never deleted). */
  deleteRun(runId: string, signal?: AbortSignal): Promise<DeletedRun> {
    return this.request<DeletedRun>('DELETE', `/runs/${encodeURIComponent(runId)}`, { signal });
  }

  /**
   * Package a timeline for Final Cut Pro / Premiere / Resolve / Avid: a .zip of
   * FCPXML, Premiere XML, OTIO and EDLs with the media bundled and linked.
   * Free. Returns a run — `waitForRun`, then `output.url`.
   */
  createTimelineExport(timelineId: string, input: TimelineExportRequest = {}, options: { idempotencyKey?: string; signal?: AbortSignal } = {}): Promise<Run> {
    return this.request<Run>('POST', `/videos/timelines/${encodeURIComponent(timelineId)}/exports`, {
      body: input,
      idempotencyKey: options.idempotencyKey || newIdempotencyKey(),
      signal: options.signal
    });
  }

  /**
   * A pro deliverable from a finished run or URL (ProRes 422 HQ, DNxHR HQ,
   * WAV 48 kHz/24-bit, PNG/TIFF sequences) or a layered PSD from a Layers
   * project. Free. Returns a run — `waitForRun`, then `output.url`.
   */
  createExport(input: ProExportRequest, options: { idempotencyKey?: string; signal?: AbortSignal } = {}): Promise<Run> {
    return this.request<Run>('POST', '/exports', {
      body: input,
      idempotencyKey: options.idempotencyKey || newIdempotencyKey(),
      signal: options.signal
    });
  }

  listExportFormats(signal?: AbortSignal): Promise<ListResponse<ExportFormat>> {
    return this.request<ListResponse<ExportFormat>>('GET', '/exports/formats', { signal });
  }

  /** Wait concurrently, keeping completed results if another run cannot be read. */
  async waitForRuns(runIds:string[],options:WaitForRunOptions={}):Promise<{runs:Run[];errors:Array<{run_id:string;message:string}>}> {
    if(!runIds.length||runIds.length>8)throw new Error('Choose 1–8 runs.');
    const ids=[...new Set(runIds)];
    const settled=await Promise.allSettled(ids.map(id=>this.waitForRun(id,options)));
    const runs:Run[]=[],errors:Array<{run_id:string;message:string}>=[];
    settled.forEach((result,index)=>{if(result.status==='fulfilled')runs.push(result.value);else errors.push({run_id:ids[index],message:String(result.reason?.message||result.reason)})});
    return {runs,errors};
  }

  async waitForRun(runId: string, options: WaitForRunOptions = {}): Promise<Run> {
    const timeoutMs = options.timeoutMs ?? 5 * 60 * 1000;
    const intervalMs = options.intervalMs ?? 5_000;
    const startedAt = Date.now();

    while (true) {
      const run = await this.getRun(runId, options.signal);
      if (isTerminalRunStatus(run.status)) {
        return run;
      }

      if (Date.now() - startedAt >= timeoutMs) {
        throw new Error(`Timed out waiting for run ${runId}.`);
      }

      await sleep(intervalMs, options.signal);
    }
  }

  listBatches(params: ListBatchesParams = {}, signal?: AbortSignal): Promise<ListResponse<Batch>> {
    return this.request<ListResponse<Batch>>('GET', '/batches', {
      query: {
        status: params.status,
        mode: params.mode,
        target: params.target,
        limit: params.limit
      },
      signal
    });
  }

  getBatch(batchId: string, signal?: AbortSignal): Promise<Batch> {
    return this.request<Batch>('GET', `/batches/${encodeURIComponent(batchId)}`, { signal });
  }

  listBatchItems(batchId: string, params: ListBatchItemsParams = {}, signal?: AbortSignal): Promise<ListResponse<BatchItem>> {
    return this.request<ListResponse<BatchItem>>('GET', `/batches/${encodeURIComponent(batchId)}/items`, {
      query: { status: params.status, limit: params.limit },
      signal
    });
  }

  /**
   * ONE item of a batch — its index, custom_id, attempt, status, run_id,
   * output and error — instead of re-reading the whole grid to answer one
   * question.
   */
  getBatchItem(batchId: string, itemId: string, signal?: AbortSignal): Promise<BatchItem> {
    return this.request<BatchItem>(
      'GET',
      `/batches/${encodeURIComponent(batchId)}/items/${encodeURIComponent(itemId)}`,
      { signal }
    );
  }

  /**
   * Re-run ONE `failed` item. Per item, not per batch: one provider timeout in
   * a 50-item job should not mean re-paying for the 49 that worked.
   *
   * THIS BILLS AGAIN, exactly like submitting that item fresh — there is no
   * idempotency key to replay it against, and a duplicate retry already in
   * flight is a 409. A completed item is never re-run. The item keeps its
   * `index` and `custom_id`; its `attempt` increments.
   */
  retryBatchItem(batchId: string, itemId: string, options: Omit<RequestOptions, 'idempotencyKey'> = {}): Promise<BatchItem> {
    return this.request<BatchItem>(
      'POST',
      `/batches/${encodeURIComponent(batchId)}/items/${encodeURIComponent(itemId)}/retry`,
      { signal: options.signal, headers: options.headers }
    );
  }

  createBatch(input: CreateBatchRequest, options: RequestOptions = {}): Promise<BatchWithItems> {
    return this.request<BatchWithItems>('POST', '/batches', {
      body: input,
      idempotencyKey: options.idempotencyKey,
      signal: options.signal,
      headers: options.headers
    });
  }

  async waitForBatch(batchId: string, options: WaitForBatchOptions = {}): Promise<Batch> {
    const timeoutMs = options.timeoutMs ?? 30 * 60 * 1000;
    const intervalMs = options.intervalMs ?? 5_000;
    const startedAt = Date.now();

    while (true) {
      const batch = await this.getBatch(batchId, options.signal);
      options.onTick?.(batch, Date.now() - startedAt);
      if (batch.status === 'completed' || batch.status === 'failed' || batch.status === 'partial') {
        return batch;
      }

      if (Date.now() - startedAt >= timeoutMs) {
        throw new Error(`Timed out waiting for batch ${batchId}.`);
      }

      await sleep(intervalMs, options.signal);
    }
  }

  createUpload(input: CreateUploadRequest, options: RequestOptions = {}): Promise<Upload> {
    return this.request<Upload>('POST', '/uploads', {
      body: input,
      signal: options.signal,
      headers: options.headers
    });
  }

  async uploadFile(source: string | Blob | Uint8Array, options: UploadFileOptions = {}): Promise<Upload> {
    const { filename, contentType, signal } = options;

    let body: Blob | Uint8Array;
    let resolvedFilename: string;
    let resolvedContentType: string | undefined = contentType;
    let sizeBytes: number;

    if (typeof source === 'string') {
      const { readFile } = await import('node:fs/promises');
      const { basename } = await import('node:path');
      const buffer = await readFile(source);
      body = buffer;
      sizeBytes = buffer.byteLength;
      resolvedFilename = filename || basename(source);
    } else if (source instanceof Uint8Array) {
      body = source;
      sizeBytes = source.byteLength;
      if (!filename) {
        throw new Error('filename is required when uploading a Uint8Array.');
      }
      resolvedFilename = filename;
    } else {
      body = source;
      sizeBytes = source.size;
      resolvedFilename = filename || (source as any).name || 'upload';
      resolvedContentType = resolvedContentType || source.type || undefined;
    }
    // No type from the caller (or the Blob): read it off the extension.
    resolvedContentType = resolvedContentType || contentTypeForFilename(resolvedFilename);

    const upload = await this.createUpload({
      filename: resolvedFilename,
      content_type: resolvedContentType,
      size_bytes: sizeBytes
    }, { signal });

    let putResponse: Response;
    try {
      putResponse = await this.fetchImpl(upload.upload_url, {
        method: 'PUT',
        headers: { 'Content-Type': upload.content_type },
        body: body as any,
        signal
      });
    } catch (err) {
      if ((err as { name?: string })?.name === 'AbortError') throw err;
      // `fetch failed` alone names nothing; its cause (ECONNRESET, …) does.
      const cause = (err as { cause?: { code?: string; message?: string } })?.cause;
      const reason = cause?.code || cause?.message || (err instanceof Error ? err.message : String(err));
      throw new Error(`Upload of ${resolvedFilename} failed: network error (${reason}).`);
    }

    if (!putResponse.ok) {
      const text = await putResponse.text().catch(() => '');
      const reason = storageErrorReason(text);
      throw new Error(`Upload of ${resolvedFilename} failed: HTTP ${putResponse.status}${reason ? ` (${reason})` : ''}.`);
    }

    return upload;
  }

  listWorkflows(signal?: AbortSignal): Promise<ListResponse<Workflow>> {
    return this.request<ListResponse<Workflow>>('GET', '/workflows', { signal });
  }

  getWorkflow(workflowKey: string, signal?: AbortSignal): Promise<Workflow> {
    return this.request<Workflow>('GET', `/workflows/${encodeURIComponent(workflowKey)}`, { signal });
  }

  runWorkflow<TInput extends Record<string, unknown>>(workflowKey: string, input: TInput, options: RequestOptions = {}): Promise<Run> {
    return this.request<Run>('POST', `/workflows/${encodeURIComponent(workflowKey)}/runs`, {
      body: input,
      idempotencyKey: options.idempotencyKey,
      signal: options.signal,
      headers: options.headers
    });
  }

  createImageGeneration(input: CreateImageGenerationRequest, options: RequestOptions = {}): Promise<Run> {
    return this.request<Run>('POST', '/images/generations', {
      body: input,
      idempotencyKey: options.idempotencyKey,
      signal: options.signal,
      headers: options.headers
    });
  }

  createVideoGeneration(input: CreateVideoGenerationRequest, options: RequestOptions = {}): Promise<Run> {
    return this.request<Run>('POST', '/videos/generations', {
      body: input,
      idempotencyKey: options.idempotencyKey,
      signal: options.signal,
      headers: options.headers
    });
  }

  /**
   * Submit a video and wait for it in one call ({@link createVideoGeneration},
   * then {@link waitForRun}). Resolves with the final run: `completed` with
   * `output.video_url`, or `failed` with `error` (check `status`). Throws if
   * the run is still going after `timeoutMs`.
   *
   * Pass your own `idempotencyKey` and reuse it when you retry after a
   * timeout or a dropped connection: the same key with the same input returns
   * the run already started instead of billing a second one. Omitted, a fresh
   * key is minted. Renders can take many minutes, so the wait defaults to 30
   * minutes, polling every 10 seconds.
   */
  async generateVideo(input: CreateVideoGenerationRequest, options: GenerateAndWaitOptions = {}): Promise<Run> {
    const run = await this.createVideoGeneration(input, {
      idempotencyKey: options.idempotencyKey || newIdempotencyKey(),
      signal: options.signal,
      headers: options.headers
    });
    if (isTerminalRunStatus(run.status)) return run;
    return this.waitForRun(run.id, {
      intervalMs: options.intervalMs ?? 10_000,
      timeoutMs: options.timeoutMs ?? 30 * 60 * 1000,
      signal: options.signal
    });
  }

  // ── Seedance 2.5 / Kling 4.5 draft → 1080p (Seedance also 4k) final ─────────

  /**
   * Render the native 1080p — or, on a Seedance 2.5 draft with
   * `{ resolution: '4k' }`, 4k — FINAL of a Seedance 2.5 or Kling 4.5 Preview
   * draft: a {@link createVideoGeneration} run made with `draft: true` on
   * `video.seedance_2_5` or `video.kling_v4_5` (Kling 4.5 finals are 1080p
   * only). The SAME shot (prompt, frames / references, duration, aspect ratio,
   * seed, audio) is re-rendered as a NEW video run; poll it like any other.
   * Bills what a direct render of the draft's request at that resolution
   * costs — price it with {@link estimateDraftFinal} first —
   * and bills whoever paid for the draft (its team pool, or you). Only for a
   * completed draft, within 7 days of its creation (Kling 4.5: 1 hour after
   * it finishes);
   * repeatable.
   *
   * `draftId` is the draft's run id (or its `output.video_id`). Pass your own
   * `idempotencyKey` to make a retry safe: without one, every call buys a final.
   * ```ts
   * const draft = await client.createVideoGeneration(
   *   { model: 'video.seedance_2_5', prompt: 'A slow push-in on a lighthouse at dusk', draft: true },
   *   { idempotencyKey: 'lighthouse-draft-1' }
   * );
   * // …once the draft run completes and looks right:
   * const final = await client.renderDraftFinal(draft.id, { resolution: '4k' }, { idempotencyKey: 'lighthouse-final-4k' });
   * ```
   */
  renderDraftFinal(draftId: string, input: RenderDraftFinalRequest = {}, options: RequestOptions = {}): Promise<Run> {
    return this.request<Run>('POST', `/videos/generations/${encodeURIComponent(draftId)}/final`, {
      body: input,
      idempotencyKey: options.idempotencyKey ?? `draft_final_${draftId}_${Date.now()}`,
      signal: options.signal,
      headers: options.headers
    });
  }

  /**
   * The exact credits {@link renderDraftFinal} will charge for this draft at
   * `resolution` (1080p by default; a Kling 4.5 draft prices 1080p whatever is
   * asked), and `expires_at` — after it the draft can no longer be finished
   * (Seedance 2.5: 7 days; Kling 4.5: 14). Creates nothing. The second argument is an
   * AbortSignal (as before) or `{ resolution, signal }`.
   */
  estimateDraftFinal(draftId: string, signalOrOptions?: AbortSignal | EstimateDraftFinalOptions): Promise<DraftFinalEstimate> {
    const options: EstimateDraftFinalOptions = signalOrOptions && 'aborted' in signalOrOptions
      ? { signal: signalOrOptions }
      : (signalOrOptions as EstimateDraftFinalOptions | undefined) ?? {};
    return this.request<DraftFinalEstimate>('POST', `/videos/generations/${encodeURIComponent(draftId)}/final/estimate`, {
      body: options.resolution ? { resolution: options.resolution } : {},
      signal: options.signal
    });
  }

  // ── Genfire Genjudo ────────────────────────────────────────────────────────────

  /**
   * The Genjudo recipe book: 25 video-EDIT recipes across six families and 6
   * MOTION-TRANSFER recipes, each with the prompt already written in the
   * `@Video1` / `@Image1` idiom Seedance 2.5 binds on. Free.
   *
   * Run one with {@link createVideoGeneration}:
   * ```ts
   * const { edit_presets } = await client.listGenjudoPresets({ group: 'swap' });
   * const preset = edit_presets.find((p) => p.id === 'swap-product')!;
   * await client.createVideoGeneration({
   *   model: 'video.seedance_2_5',
   *   task: preset.task,                       // 'editing'
   *   prompt: preset.prompt,
   *   reference_video_urls: ['https://…/ad-cut.mp4'],   // @Video1
   *   reference_image_urls: ['https://…/new-bottle.png'] // @Image1
   * });
   * ```
   * `model: 'video.seedance_2_5_flash'` runs the same recipe faster and cheaper,
   * at 480p / 720p. An editing run follows the source clip, so omit `aspect_ratio` and `duration`.
   * A one-clip motion transfer matches the clip by default too (its frame and
   * length, and its own sound — when it has one and no reference audio is
   * sent — unless you send `generate_audio` or `keep_source_audio: false`).
   */
  listGenjudoPresets(
    params: { group?: GenjudoEditGroup | string } = {},
    signal?: AbortSignal
  ): Promise<GenjudoPresets> {
    const query = params.group ? { group: params.group } : undefined;
    return this.request<GenjudoPresets>('GET', '/videos/genjudo/presets', { query, signal });
  }

  /**
   * The curated Motion Library — reference clips whose motion can be
   * transferred onto your own character or product. Free; an empty array when
   * nothing is published yet. Bring your own clip instead whenever you have one.
   */
  async listGenjudoMotionLibrary(
    params: { limit?: number } = {},
    signal?: AbortSignal
  ): Promise<GenjudoMotion[]> {
    const query = params.limit !== undefined ? { limit: params.limit } : undefined;
    const response = await this.request<ListResponse<GenjudoMotion>>('GET', '/videos/genjudo/motion-library', { query, signal });
    return response.data;
  }

  createLipsyncGeneration(input: CreateLipsyncGenerationRequest, options: RequestOptions = {}): Promise<Run> {
    return this.request<Run>('POST', '/lipsync/generations', {
      body: input,
      idempotencyKey: options.idempotencyKey,
      signal: options.signal,
      headers: options.headers
    });
  }

  createSpeech(input: CreateSpeechRequest, options: RequestOptions = {}): Promise<Run> {
    return this.request<Run>('POST', '/audio/speech', {
      body: input,
      idempotencyKey: options.idempotencyKey,
      signal: options.signal,
      headers: options.headers
    });
  }

  createMusic(input: CreateMusicRequest, options: RequestOptions = {}): Promise<Run> {
    return this.request<Run>('POST', '/audio/music', {
      body: input,
      idempotencyKey: options.idempotencyKey,
      signal: options.signal,
      headers: options.headers
    });
  }

  createSoundEffect(input: CreateSoundEffectRequest, options: RequestOptions = {}): Promise<Run> {
    return this.request<Run>('POST', '/audio/sfx', {
      body: input,
      idempotencyKey: options.idempotencyKey,
      signal: options.signal,
      headers: options.headers
    });
  }

  // ── Music vocals & styles (ElevenLabs Music Finetunes) ─────────────────────

  /**
   * List the VOCALS (singers) and STYLES (sounds) a song can use: every
   * curated one plus your own. Pass a `completed` entry's `id` as
   * `finetune_id` on {@link createMusic}. Free.
   */
  listMusicVocals(options: ListMusicVocalsOptions = {}): Promise<ListResponse<MusicVocal>> {
    const query = new URLSearchParams();
    if (options.kind) query.set('kind', options.kind);
    if (options.source) query.set('source', options.source);
    const qs = query.toString();
    return this.request<ListResponse<MusicVocal>>('GET', qs ? `/audio/music/vocals?${qs}` : '/audio/music/vocals', { signal: options.signal });
  }

  /** One vocal by id — poll a custom vocal here until `status` is `completed`. */
  getMusicVocal(vocalId: string, signal?: AbortSignal): Promise<MusicVocal> {
    return this.request<MusicVocal>('GET', `/audio/music/vocals/${encodeURIComponent(vocalId)}`, { signal });
  }

  /** The flat price of training a custom vocal, with a `quote_token` for {@link createMusicVocal}. */
  estimateMusicVocalCost(signal?: AbortSignal): Promise<AudioOperationCostEstimate> {
    return this.request<AudioOperationCostEstimate>('POST', '/audio/music/vocals/estimate-cost', { body: {}, signal });
  }

  /**
   * Train a custom VOCAL or STYLE from your own tracks. **Billable** (flat,
   * once): returns the run plus `vocal` in `pending`; training takes ~5–10
   * minutes — poll {@link getMusicVocal}. A replay with the same idempotency
   * key returns the same run and never trains twice.
   */
  createMusicVocal(input: CreateMusicVocalRequest, options: RequestOptions = {}): Promise<MusicVocalTrainingRun> {
    return this.request<MusicVocalTrainingRun>('POST', '/audio/music/vocals', {
      body: input,
      idempotencyKey: options.idempotencyKey,
      signal: options.signal,
      headers: options.headers
    });
  }

  /** Delete one of YOUR vocals. Not refunded; songs already made with it are unaffected. */
  async deleteMusicVocal(vocalId: string, options: Omit<RequestOptions, 'idempotencyKey'> = {}): Promise<void> {
    await this.request<void>('DELETE', `/audio/music/vocals/${encodeURIComponent(vocalId)}`, {
      signal: options.signal,
      headers: options.headers
    });
  }

  // ── Stem separation ────────────────────────────────────────────────────────

  /** Price a stem separation by duration, or by `audio_url` (measured server-side). */
  estimateStemSeparationCost(input: EstimateStemSeparationRequest, signal?: AbortSignal): Promise<AudioOperationCostEstimate> {
    return this.request<AudioOperationCostEstimate>('POST', '/audio/stem-separations/estimate-cost', { body: input, signal });
  }

  /**
   * Split a song into stems. **Billable** per second of the source. The
   * completed run's output is a {@link StemSeparationOutput}:
   * `stems[{ name, audio_url, audio_id }]`. With
   * `model: 'speech.seed_audio_1_5'` Seed Audio 1.5 splits any audio into
   * tracks it names itself, and each stem also carries `type` and
   * `description`.
   */
  createStemSeparation(input: CreateStemSeparationRequest, options: RequestOptions = {}): Promise<Run> {
    return this.request<Run>('POST', '/audio/stem-separations', {
      body: input,
      idempotencyKey: options.idempotencyKey,
      signal: options.signal,
      headers: options.headers
    });
  }

  // ── Seed Audio 1.5: sound for video, video translation ─────────────────────

  /** Price sound for a video by duration, or by `video_url` (measured server-side). Free; returns a `quote_token`. */
  estimateVideoSoundtrackCost(input: EstimateVideoAudioRequest, signal?: AbortSignal): Promise<SeedAudioCostEstimate> {
    return this.request<SeedAudioCostEstimate>('POST', '/audio/video-soundtracks/estimate-cost', { body: input, signal });
  }

  /**
   * Write the sound for a video with Seed Audio 1.5: speech, music and sound
   * effects timed to the picture, returned as ONE audio file (the video is not
   * re-rendered). **Billable** per second of the source video. Runs inline:
   * the returned run is already `completed` (output: {@link VideoSoundtrackOutput})
   * or `failed`.
   */
  createVideoSoundtrack(input: CreateVideoSoundtrackRequest, options: RequestOptions = {}): Promise<Run> {
    return this.request<Run>('POST', '/audio/video-soundtracks', {
      body: input,
      idempotencyKey: options.idempotencyKey,
      signal: options.signal,
      headers: options.headers
    });
  }

  /** Price a video translation by duration, or by `video_url` (measured server-side). Free; returns a `quote_token`. */
  estimateVideoTranslationCost(input: EstimateVideoAudioRequest, signal?: AbortSignal): Promise<SeedAudioCostEstimate> {
    return this.request<SeedAudioCostEstimate>('POST', '/audio/video-translations/estimate-cost', { body: input, signal });
  }

  /**
   * Dub a video with Chinese or English speech into another language with
   * Seed Audio 1.5. **Billable** per second of the source video; needs the
   * `videos:write` scope as well as `audio:write`. Runs inline: the returned
   * run is already `completed` (output: {@link VideoTranslationOutput} — the
   * dubbed video, its audio track and both subtitle files) or `failed`.
   */
  createVideoTranslation(input: CreateVideoTranslationRequest, options: RequestOptions = {}): Promise<Run> {
    return this.request<Run>('POST', '/audio/video-translations', {
      body: input,
      idempotencyKey: options.idempotencyKey,
      signal: options.signal,
      headers: options.headers
    });
  }

  /**
   * Build a fully-playable, self-contained HTML browser game from a prompt.
   * Async — returns a queued Run; the codegen runs on a worker (usually 1–3
   * min). Poll it with `waitForRun`, then read `run.output` for `game_id`,
   * `play_url` (a public, shareable hosted URL — no install), `thumbnail_url`,
   * and `title`. Iterate on an existing game by passing `game_id` with a change
   * prompt.
   */
  generateGame(input: CreateGameGenerationRequest, options: RequestOptions = {}): Promise<Run> {
    return this.request<Run>('POST', '/games/generations', {
      body: input,
      idempotencyKey: options.idempotencyKey,
      signal: options.signal,
      headers: options.headers
    });
  }

  /**
   * Publish a completed game you own to the public Genfire games gallery
   * (genfire.ai/games), or unpublish it with `publish: false`. The game's
   * `play_url` is shareable whether or not it is published — this only controls
   * the public marketplace listing.
   */
  publishGame(gameId: string, publish = true, options: RequestOptions = {}): Promise<PublishGameResponse> {
    return this.request<PublishGameResponse>('POST', `/games/${encodeURIComponent(gameId)}/publish`, {
      body: { publish },
      signal: options.signal,
      headers: options.headers
    });
  }

  /**
   * Transcribe audio or video to text (OpenAI Whisper) with word/segment
   * timestamps. Async — returns a Run; poll it until completed, then read
   * `run.output` (see {@link TranscriptionOutput}).
   */
  createTranscription(input: CreateTranscriptionRequest, options: RequestOptions = {}): Promise<Run> {
    return this.request<Run>('POST', '/audio/transcriptions', {
      body: input,
      idempotencyKey: options.idempotencyKey,
      signal: options.signal,
      headers: options.headers
    });
  }

  /**
   * Analyse a video scene by scene — the model watches it and hears its sound —
   * or listen to an audio recording, and optionally answer a `question` about
   * it. Billed by mode (deep or glance) for the first 10 minutes, plus a
   * surcharge per started 10 minutes past that. Async — returns a Run; poll it
   * until completed, then read `run.output` (see {@link VideoAnalysisOutput}).
   */
  createVideoAnalysis(input: CreateVideoAnalysisRequest, options: RequestOptions = {}): Promise<Run> {
    return this.request<Run>('POST', '/videos/analyses', {
      body: input,
      idempotencyKey: options.idempotencyKey,
      signal: options.signal,
      headers: options.headers
    });
  }

  extractProduct(input: ExtractProductRequest, options: RequestOptions = {}): Promise<Run> {
    return this.request<Run>('POST', '/products/extract', {
      body: input,
      idempotencyKey: options.idempotencyKey,
      signal: options.signal,
      headers: options.headers
    });
  }

  /**
   * Generate a vertical (9:16) faceless reel end-to-end (script → voiceover →
   * style-locked images → music → captioned video). Async — returns a Run in
   * `processing`; poll it with {@link waitForRun} until completed, then read
   * `run.output.video_url`.
   */
  createFacelessReel(input: CreateFacelessReelRequest, options: RequestOptions = {}): Promise<Run> {
    return this.request<Run>('POST', '/faceless-reels/generations', {
      body: input,
      idempotencyKey: options.idempotencyKey,
      signal: options.signal,
      headers: options.headers
    });
  }

  /** Per-config credit estimate for a faceless reel, without generating. */
  estimateFacelessReelCost(input: EstimateFacelessReelCostRequest = {}, signal?: AbortSignal): Promise<FacelessReelCostEstimate> {
    return this.request<FacelessReelCostEstimate>('POST', '/faceless-reels/estimate-cost', { body: input, signal });
  }

  /** List niche presets accepted as `preset_id`. */
  listFacelessReelPresets(signal?: AbortSignal): Promise<ListResponse<Record<string, any>>> {
    return this.request<ListResponse<Record<string, any>>>('GET', '/faceless-reels/presets', { signal });
  }

  /** List visual styles accepted as `style_id`. */
  listFacelessReelStyles(signal?: AbortSignal): Promise<ListResponse<Record<string, any>>> {
    return this.request<ListResponse<Record<string, any>>>('GET', '/faceless-reels/styles', { signal });
  }

  /** List curated background-music tracks (music.source 'preset'). */
  listFacelessReelMusicPresets(signal?: AbortSignal): Promise<ListResponse<Record<string, any>>> {
    return this.request<ListResponse<Record<string, any>>>('GET', '/faceless-reels/music-presets', { signal });
  }

  /** List caption font/animation presets accepted as `caption_preset_id`. */
  listFacelessReelCaptionPresets(signal?: AbortSignal): Promise<ListResponse<Record<string, any>>> {
    return this.request<ListResponse<Record<string, any>>>('GET', '/faceless-reels/caption-presets', { signal });
  }

  /** Estimate a faceless series: per-episode credits × episodes (+ a quote). */
  estimateFacelessSeries(input: CreateFacelessSeriesRequest, signal?: AbortSignal): Promise<Record<string, any>> {
    return this.request<Record<string, any>>('POST', '/faceless-reels/series/estimate', { body: input, signal });
  }

  /**
   * Plan + start a faceless series (1-4 episodes, one continuous story). One
   * run per episode; filed under a channel it auto-posts strictly in order.
   */
  createFacelessSeries(input: CreateFacelessSeriesRequest, options: RequestOptions = {}): Promise<FacelessSeries> {
    return this.request<FacelessSeries>('POST', '/faceless-reels/series', {
      body: input,
      idempotencyKey: options.idempotencyKey ?? `faceless_series_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`,
      signal: options.signal,
    });
  }

  listFacelessSeries(params: { subscription_id?: string; limit?: number } = {}, signal?: AbortSignal): Promise<ListResponse<FacelessSeries>> {
    return this.request<ListResponse<FacelessSeries>>('GET', '/faceless-reels/series', { query: { subscription_id: params.subscription_id, limit: params.limit }, signal });
  }

  getFacelessSeries(id: string, signal?: AbortSignal): Promise<FacelessSeries> {
    return this.request<FacelessSeries>('GET', `/faceless-reels/series/${encodeURIComponent(id)}`, { signal });
  }

  /** Post every series episode that is next in line (normally automatic). */
  releaseFacelessSeries(id: string, signal?: AbortSignal): Promise<{ object: 'faceless_series_release'; released: number[] }> {
    return this.request<{ object: 'faceless_series_release'; released: number[] }>('POST', `/faceless-reels/series/${encodeURIComponent(id)}/release`, { body: {}, signal });
  }

  /** Save a TikTok / Reel / Short's FORMAT (never its audio, script or footage) as a `cp_…` preset. Takes 30-120 s. */
  createFacelessPresetFromLink(input: { url: string; label?: string }, options: RequestOptions = {}): Promise<FacelessCustomPreset & { used_video: boolean; dropped_fields: string[] }> {
    return this.request<FacelessCustomPreset & { used_video: boolean; dropped_fields: string[] }>('POST', '/faceless-reels/custom-presets/from-link', {
      body: input,
      idempotencyKey: options.idempotencyKey ?? `faceless_link_preset_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`,
      signal: options.signal,
    });
  }

  listFacelessCustomPresets(signal?: AbortSignal): Promise<ListResponse<FacelessCustomPreset>> {
    return this.request<ListResponse<FacelessCustomPreset>>('GET', '/faceless-reels/custom-presets', { signal });
  }

  deleteFacelessCustomPreset(id: string, signal?: AbortSignal): Promise<{ id: string; object: 'faceless_custom_preset'; deleted: boolean }> {
    return this.request<{ id: string; object: 'faceless_custom_preset'; deleted: boolean }>('DELETE', `/faceless-reels/custom-presets/${encodeURIComponent(id)}`, { signal });
  }

  /** The narration lines of a finished reel/explainer (reel id or run id). */
  listFacelessVoiceoverLines(reelId: string, signal?: AbortSignal): Promise<{ object: 'list'; reel_id: string; editable: boolean; data: Array<{ index: number; text: string; start_sec: number | null; end_sec: number | null }> }> {
    return this.request('GET', `/faceless-reels/reels/${encodeURIComponent(reelId)}/voiceover-lines`, { signal });
  }

  /** Re-voice ONE line (new `text` or a fresh read) and re-time its captions; only compose + captions re-run. */
  redoFacelessVoiceoverLine(reelId: string, line: number, input: { text?: string } = {}, signal?: AbortSignal): Promise<{ object: 'voiceover_line_redo'; reel_id: string; status: 'generating'; line: number; text: string; tempo: number; shift_sec: number }> {
    return this.request('POST', `/faceless-reels/reels/${encodeURIComponent(reelId)}/voiceover-lines/${line}/redo`, { body: input, signal });
  }

  /** List your recurring reel subscriptions ("Stories"). */
  listFacelessReelSubscriptions(signal?: AbortSignal): Promise<ListResponse<FacelessReelSubscription>> {
    return this.request<ListResponse<FacelessReelSubscription>>('GET', '/faceless-reels/subscriptions', { signal });
  }

  /** Create a recurring reel subscription. */
  createFacelessReelSubscription(input: FacelessReelSubscriptionInput, signal?: AbortSignal): Promise<FacelessReelSubscription> {
    return this.request<FacelessReelSubscription>('POST', '/faceless-reels/subscriptions', { body: input, signal });
  }

  /** Update a reel subscription. Changing cadence/slots/timezone reschedules it. */
  updateFacelessReelSubscription(id: string, input: FacelessReelSubscriptionInput, signal?: AbortSignal): Promise<FacelessReelSubscription> {
    return this.request<FacelessReelSubscription>('PATCH', `/faceless-reels/subscriptions/${encodeURIComponent(id)}`, { body: input, signal });
  }

  /** Delete a reel subscription. */
  deleteFacelessReelSubscription(id: string, signal?: AbortSignal): Promise<{ object: 'reel_subscription'; id: string; deleted: boolean }> {
    return this.request<{ object: 'reel_subscription'; id: string; deleted: boolean }>('DELETE', `/faceless-reels/subscriptions/${encodeURIComponent(id)}`, { signal });
  }

  /**
   * Generate one reel now for a subscription, using its settings. Async —
   * returns a Run; poll {@link waitForRun}. Throws on 409 if a reel is already
   * generating for that subscription.
   */
  runFacelessReelSubscriptionNow(id: string, input: { topic?: string } = {}, options: RequestOptions = {}): Promise<Run> {
    return this.request<Run>('POST', `/faceless-reels/subscriptions/${encodeURIComponent(id)}/run-now`, {
      body: input,
      idempotencyKey: options.idempotencyKey,
      signal: options.signal,
      headers: options.headers
    });
  }

  /**
   * Generate an explainer film end-to-end (script → voiceover → style-locked
   * frames → per-scene video clips → composed film). 20s–10min, 16:9 or 9:16.
   * Pass a structured `script` to author every beat yourself — Genfire then
   * makes zero internal LLM calls and purely renders. Async — returns a Run in
   * `processing`; poll it with {@link waitForRun}. Long films render for a
   * while (up to ~30 minutes for a 10-minute film), so pass a large
   * `timeoutMs` (e.g. `45 * 60 * 1000`). The completed `run.output` is
   * `{ reel_id, video_url, script, scenes, duration_seconds }`.
   */
  createExplainer(input: CreateExplainerRequest, options: RequestOptions = {}): Promise<Run> {
    return this.request<Run>('POST', '/explainers/generations', {
      body: input,
      idempotencyKey: options.idempotencyKey,
      signal: options.signal,
      headers: options.headers
    });
  }

  /** Per-config credit estimate for an explainer, without generating. */
  estimateExplainerCost(input: EstimateExplainerCostRequest = {}, signal?: AbortSignal): Promise<ExplainerCostEstimate> {
    return this.request<ExplainerCostEstimate>('POST', '/explainers/estimate-cost', { body: input, signal });
  }

  /** List explainer visual style presets accepted as `style_id`. */
  async listExplainerStyles(signal?: AbortSignal): Promise<ExplainerStyle[]> {
    const response = await this.request<ListResponse<ExplainerStyle>>('GET', '/explainers/styles', { signal });
    return response.data;
  }

  /**
   * Generate an auto-directed AI music video from a song (song → beat/section
   * analysis → style-locked anchor frame → per-scene video clips cut to the
   * music → composed video with optional lyric captions). 9:16 or 16:9. Bring
   * your own track via `song_url`, or pass an inline `song` prompt and Genfire
   * generates (and separately bills) the track first. Async — returns a Run in
   * `processing`; poll it with {@link waitForRun} (long render — pass a large
   * `timeoutMs`). The completed `run.output` is `{ reel_id, video_url, script,
   * scenes, duration_seconds }`.
   */
  createMusicVideo(input: CreateMusicVideoRequest, options: RequestOptions = {}): Promise<Run> {
    return this.request<Run>('POST', '/music-videos/generations', {
      body: input,
      idempotencyKey: options.idempotencyKey,
      signal: options.signal,
      headers: options.headers
    });
  }

  /** Per-config credit estimate for a music video's video-production stage,
   *  without generating (the song's own cost is not included). */
  estimateMusicVideoCost(input: EstimateMusicVideoCostRequest, signal?: AbortSignal): Promise<MusicVideoCostEstimate> {
    return this.request<MusicVideoCostEstimate>('POST', '/music-videos/estimate-cost', { body: input, signal });
  }

  /** List music-video visual style presets accepted as `style_preset_id`. */
  async listMusicVideoStyles(signal?: AbortSignal): Promise<MusicVideoStyle[]> {
    const response = await this.request<ListResponse<MusicVideoStyle>>('GET', '/music-videos/styles', { signal });
    return response.data;
  }

  // ── Picture books ─────────────────────────────────────────────────────────

  /**
   * Write and illustrate a complete picture book with a consistent cast from
   * an `idea` (the free planner writes the text) or your own `script`. Async —
   * returns a Run in `processing`; poll it with {@link waitForRun} (minutes;
   * `progress` carries the anchor → sheets → pages → covers stages). The run's
   * `resource_id` / `output.book_id` is the book id: read it with
   * {@link getPictureBook} and export files with {@link exportPictureBook}.
   * The studio link is https://genfire.ai/dashboard/books/{book_id}.
   */
  createPictureBook(input: CreatePictureBookRequest, options: RequestOptions = {}): Promise<Run> {
    return this.request<Run>('POST', '/picture-books/generations', {
      body: input,
      idempotencyKey: options.idempotencyKey,
      signal: options.signal,
      headers: options.headers
    });
  }

  /** Plan + price a picture book without generating it (same input as
   *  {@link createPictureBook}); returns the planned title/pages/cast too. */
  estimatePictureBookCost(input: CreatePictureBookRequest, signal?: AbortSignal): Promise<PictureBookCostEstimate> {
    return this.request<PictureBookCostEstimate>('POST', '/picture-books/estimate-cost', { body: input, signal });
  }

  /** The Picture Book Studio catalog: styles, formats, age bands, export kinds. */
  listPictureBookStyles(signal?: AbortSignal): Promise<PictureBookCatalog> {
    return this.request<PictureBookCatalog>('GET', '/picture-books/styles', { signal });
  }

  /** One picture book: status, progress, cast, every page (with art URLs), exports. */
  getPictureBook(bookId: string, signal?: AbortSignal): Promise<PictureBook> {
    return this.request<PictureBook>('GET', `/picture-books/${encodeURIComponent(bookId)}`, { signal });
  }

  /** Export a picture book (free): interior-pdf | cover-pdf | ebook-pdf | images-zip. */
  exportPictureBook(bookId: string, kind: PictureBookExportKind, signal?: AbortSignal): Promise<PictureBookExport> {
    return this.request<PictureBookExport>('POST', `/picture-books/${encodeURIComponent(bookId)}/export`, { body: { kind }, signal });
  }

  // ── Drama Studio (/v1/dramas; 503 `drama_unavailable` until it is enabled for the account) ──

  /**
   * Start a Drama Studio series from a `script`, a `script_url` or an `idea`.
   * Free: the script is split into episodes and analysed into one cast and
   * world in the background (minutes). Read it with {@link getDrama} until
   * `analysis.status` is `done`, then follow its `next_steps`. An
   * `idempotencyKey` makes a retry return the same drama.
   */
  createDrama(input: CreateDramaRequest, options: RequestOptions = {}): Promise<Drama> {
    return this.request<Drama>('POST', '/dramas', {
      body: input,
      idempotencyKey: options.idempotencyKey,
      signal: options.signal,
      headers: options.headers
    });
  }

  /** Your dramas, newest first. `q` filters by title, `studio` by studio. */
  listDramas(params: { q?: string; studio?: DramaStudio } = {}, signal?: AbortSignal): Promise<ListResponse<DramaListItem>> {
    return this.request<ListResponse<DramaListItem>>('GET', '/dramas', { query: { q: params.q, studio: params.studio }, signal });
  }

  /** One drama, compactly: status, analysis, settings, job, cast, episodes and `next_steps`. */
  getDrama(dramaId: string, signal?: AbortSignal): Promise<Drama> {
    return this.request<Drama>('GET', `/dramas/${encodeURIComponent(dramaId)}`, { signal });
  }

  /** One episode in full: scenes and every clip with its lines, cast looks and takes. `episode` is its id or number. */
  getDramaEpisode(dramaId: string, episode: DramaEpisodeRef, signal?: AbortSignal): Promise<DramaEpisode> {
    return this.request<DramaEpisode>('GET', `/dramas/${encodeURIComponent(dramaId)}/episodes/${encodeURIComponent(String(episode))}`, { signal });
  }

  /** Price a job without starting it (free). */
  estimateDramaCost(dramaId: string, job: DramaJob, signal?: AbortSignal): Promise<DramaCostEstimate> {
    return this.request<DramaCostEstimate>('POST', `/dramas/${encodeURIComponent(dramaId)}/estimate`, { body: { job }, signal });
  }

  /**
   * Start one job: the only drama call that spends credits. Price it with
   * {@link estimateDramaCost} first and pass the agreed total as `max_credits`:
   * above it nothing starts (409 `over_max_credits`). Returns at once with the
   * drama; follow `job` with {@link getDrama}. One job runs at a time (409
   * `busy`). Reuse the same `idempotencyKey` when retrying: it replays instead
   * of starting (and billing) a second job.
   */
  runDramaJob(dramaId: string, input: RunDramaJobRequest, options: RequestOptions = {}): Promise<Drama> {
    return this.request<Drama>('POST', `/dramas/${encodeURIComponent(dramaId)}/jobs`, {
      body: input,
      idempotencyKey: options.idempotencyKey,
      signal: options.signal,
      headers: options.headers
    });
  }

  /** Free edits (settings, faces, cast, looks, clip text, takes, edits, clips and episodes). Nothing renders or spends. */
  updateDrama(dramaId: string, input: UpdateDramaRequest, signal?: AbortSignal): Promise<Drama> {
    return this.request<Drama>('PATCH', `/dramas/${encodeURIComponent(dramaId)}`, { body: input, signal });
  }

  /**
   * Dub an episode's current film into another language (paid: price it with
   * {@link estimateDramaCost} first and pass the agreed total as `max_credits`).
   * The same as {@link runDramaJob} with a `dub` job.
   */
  dubDramaEpisode(
    dramaId: string,
    input: { episode: DramaEpisodeRef; language: DramaLanguageCode | (string & {}); subtitles?: boolean; max_credits?: number },
    options: RequestOptions = {}
  ): Promise<Drama> {
    const job: DramaJob = { kind: 'dub', episode_id: input.episode, language: input.language, ...(input.subtitles ? { subtitles: true } : {}) };
    return this.runDramaJob(dramaId, { job, ...(input.max_credits !== undefined ? { max_credits: input.max_credits } : {}) }, options);
  }

  /** Add a clip by hand (free; shoot it with a `clips` job). */
  addDramaClip(dramaId: string, input: DramaAddClipInput, signal?: AbortSignal): Promise<Drama> {
    return this.updateDrama(dramaId, { add_clip: input }, signal);
  }

  /** Drop a clip's takes so the next `clips` job shoots it again (free). */
  clearDramaClip(dramaId: string, episode: DramaEpisodeRef, clip: DramaClipRef, signal?: AbortSignal): Promise<Drama> {
    return this.updateDrama(dramaId, { clear_clip: { episode_id: episode, clip_id: clip } }, signal);
  }

  /** Put the user's own video (https) in place of a clip's shot (free, never billed). */
  uploadDramaTake(dramaId: string, episode: DramaEpisodeRef, clip: DramaClipRef, videoUrl: string, signal?: AbortSignal): Promise<Drama> {
    return this.updateDrama(dramaId, { upload_take: { episode_id: episode, clip_id: clip, video_url: videoUrl } }, signal);
  }

  /** Delete a clip. Cannot be undone. */
  removeDramaClip(dramaId: string, episode: DramaEpisodeRef, clip: DramaClipRef, signal?: AbortSignal): Promise<Drama> {
    return this.updateDrama(dramaId, { remove_clip: { episode_id: episode, clip_id: clip } }, signal);
  }

  /** Write the next episode from the story so far, with the same cast (free; plan it with a `plan` job). */
  addDramaEpisode(dramaId: string, signal?: AbortSignal): Promise<Drama> {
    return this.updateDrama(dramaId, { add_episode: true }, signal);
  }

  /** Add a character, location or prop to the cast (free; draw it with a `faces` or `cast` job). */
  addDramaCast(dramaId: string, input: DramaAddCastInput | DramaAddCastInput[], signal?: AbortSignal): Promise<Drama> {
    return this.updateDrama(dramaId, { add_cast: input }, signal);
  }

  /** Delete an episode. Cannot be undone. */
  removeDramaEpisode(dramaId: string, episode: DramaEpisodeRef, signal?: AbortSignal): Promise<Drama> {
    return this.updateDrama(dramaId, { remove_episode: { episode_id: episode } }, signal);
  }

  /**
   * Grow a drama by one scene (free): a new clip that continues the one before
   * it. A one-clip `scene` becomes a `film`; a full part starts the next one.
   * Shoot it with a `clips` job on `added.episode_id` / `added.clip_id`.
   */
  addDramaScene(dramaId: string, input: DramaAddSceneInput, signal?: AbortSignal): Promise<DramaSceneAdded> {
    return this.request<DramaSceneAdded>('PATCH', `/dramas/${encodeURIComponent(dramaId)}`, { body: { add_scene: input }, signal });
  }

  /** Link a drama to one of your Video Studio projects (its clips and films are filed there); `null` clears the link. */
  setDramaProject(dramaId: string, projectId: string | null, signal?: AbortSignal): Promise<Drama> {
    return this.updateDrama(dramaId, { project_id: projectId }, signal);
  }

  /** Anime: bring an element of your Elements library into the cast, with its picture. */
  importDramaElement(dramaId: string, elementId: string, signal?: AbortSignal): Promise<Drama> {
    return this.updateDrama(dramaId, { import_cast: { element_id: elementId } }, signal);
  }

  /** How a drama is (or would be) published: settings, state, the snapshot the page shows, the open review. */
  getDramaPublication(dramaId: string, signal?: AbortSignal): Promise<DramaPublication> {
    return this.request<DramaPublication>('GET', `/dramas/${encodeURIComponent(dramaId)}/publication`, { signal });
  }

  /**
   * Save publication settings without publishing (a key left out is unchanged,
   * `null` clears it). On a published drama the public title, description,
   * tags, cover and gallery change at once; `show_prompts` and `show_canvas`
   * apply at the next publish.
   */
  updateDramaPublication(dramaId: string, settings: DramaPublicationSettingsInput, signal?: AbortSignal): Promise<DramaPublication> {
    return this.request<DramaPublication>('PATCH', `/dramas/${encodeURIComponent(dramaId)}/publication`, { body: { settings }, signal });
  }

  /** Save the settings sent along and read the page as it would publish now, beside the page that is up. Nothing is made public. */
  previewDramaPublication(dramaId: string, settings?: DramaPublicationSettingsInput, signal?: AbortSignal): Promise<DramaPublicationPreview> {
    return this.request<DramaPublicationPreview>('POST', `/dramas/${encodeURIComponent(dramaId)}/publication/preview`, { body: settings ? { settings } : {}, signal });
  }

  /**
   * Publish a drama as a public page (free): a review of its media, then a
   * frozen snapshot (`state: 'published'`). When the review flags media the
   * answer is `state: 'awaiting_confirm'` with `review.flagged`: call
   * {@link confirmDramaReview} or {@link cancelDramaReview}. Changes made after
   * publishing are not public until you publish again.
   */
  publishDrama(dramaId: string, settings?: DramaPublicationSettingsInput, signal?: AbortSignal): Promise<DramaPublication> {
    return this.request<DramaPublication>('POST', `/dramas/${encodeURIComponent(dramaId)}/publish`, { body: settings ? { settings } : {}, signal });
  }

  /** Publish with the flagged items hidden from the public page (the drama keeps them). */
  confirmDramaReview(dramaId: string, signal?: AbortSignal): Promise<DramaPublication> {
    return this.request<DramaPublication>('POST', `/dramas/${encodeURIComponent(dramaId)}/publication/review/confirm`, { body: {}, signal });
  }

  /** Drop the open review: saved settings stay, and a page that is already up stays up. */
  cancelDramaReview(dramaId: string, signal?: AbortSignal): Promise<DramaPublication> {
    return this.request<DramaPublication>('POST', `/dramas/${encodeURIComponent(dramaId)}/publication/review/cancel`, { body: {}, signal });
  }

  /** Take the public page down. The drama, its settings and its link name are kept. */
  unpublishDrama(dramaId: string, signal?: AbortSignal): Promise<DramaPublication> {
    return this.request<DramaPublication>('POST', `/dramas/${encodeURIComponent(dramaId)}/unpublish`, { body: {}, signal });
  }

  /** A published drama as anyone reads it, by its slug (or id). Counts a view unless it is your own. */
  getPublishedDrama(slug: string, signal?: AbortSignal): Promise<DramaPublicPage> {
    return this.request<DramaPublicPage>('GET', `/dramas/published/${encodeURIComponent(slug)}`, { signal });
  }

  /** Other published dramas: newest (`all`), most liked, most viewed, or from the same author. */
  listRelatedDramas(slug: string, params: { filter?: DramaRelatedFilter } = {}, signal?: AbortSignal): Promise<ListResponse<DramaPublishedListItem>> {
    return this.request<ListResponse<DramaPublishedListItem>>('GET', `/dramas/published/${encodeURIComponent(slug)}/related`, { query: { filter: params.filter }, signal });
  }

  /** A published drama's comments, with their replies (one level). */
  listDramaComments(slug: string, params: { sort?: DramaCommentSort } = {}, signal?: AbortSignal): Promise<DramaCommentList> {
    return this.request<DramaCommentList>('GET', `/dramas/published/${encodeURIComponent(slug)}/comments`, { query: { sort: params.sort }, signal });
  }

  /** Comment on a published drama; `parent_id` makes it a reply. */
  addDramaComment(slug: string, input: { text: string; parent_id?: string }, signal?: AbortSignal): Promise<DramaComment & { total: number }> {
    return this.request<DramaComment & { total: number }>('POST', `/dramas/published/${encodeURIComponent(slug)}/comments`, { body: input, signal });
  }

  /** Delete your own comment, or any comment on your own drama. A comment goes with its replies. */
  deleteDramaComment(slug: string, commentId: string, signal?: AbortSignal): Promise<{ deleted: number; total: number }> {
    return this.request<{ deleted: number; total: number }>('DELETE', `/dramas/published/${encodeURIComponent(slug)}/comments/${encodeURIComponent(commentId)}`, { signal });
  }

  /** Like (`on: true`) or unlike a comment or reply; without `on` it toggles. */
  likeDramaComment(slug: string, commentId: string, on?: boolean, signal?: AbortSignal): Promise<{ liked: boolean; likes: number }> {
    return this.request<{ liked: boolean; likes: number }>('POST', `/dramas/published/${encodeURIComponent(slug)}/comments/${encodeURIComponent(commentId)}/like`, { body: on === undefined ? {} : { on }, signal });
  }

  /** Your reaction on a published drama: `like`, `dislike` or `null` (clear). The same reaction again clears it. */
  reactToDrama(slug: string, reaction: DramaReaction, signal?: AbortSignal): Promise<{ reaction: DramaReaction; likes: number }> {
    return this.request<{ reaction: DramaReaction; likes: number }>('POST', `/dramas/published/${encodeURIComponent(slug)}/reaction`, { body: { reaction }, signal });
  }

  /** Report a published drama to the moderators. */
  reportDrama(slug: string, input: { reason?: string; details?: string } = {}, signal?: AbortSignal): Promise<{ reported: true }> {
    return this.request<{ reported: true }>('POST', `/dramas/published/${encodeURIComponent(slug)}/report`, { body: input, signal });
  }

  /** Follow (or unfollow) the author of a published drama. */
  followDramaAuthor(slug: string, on = true, signal?: AbortSignal): Promise<{ following: boolean; followers: number }> {
    return this.request<{ following: boolean; followers: number }>('POST', `/dramas/published/${encodeURIComponent(slug)}/follow`, { body: { on }, signal });
  }

  /** Ready stories a drama can start from (free); pass one's id as `template_id` to {@link createDrama}. */
  listDramaTemplates(params: { category?: DramaTemplateCategory | (string & {}) } = {}, signal?: AbortSignal): Promise<DramaTemplateList> {
    return this.request<DramaTemplateList>('GET', '/dramas/templates', { query: { category: params.category }, signal });
  }

  /** One template with its `brief`: the whole story the script is written from (free). */
  getDramaTemplate(templateId: string, signal?: AbortSignal): Promise<DramaTemplate> {
    return this.request<DramaTemplate>('GET', `/dramas/templates/${encodeURIComponent(templateId)}`, { signal });
  }

  /** The looks a drama can be made in (free); pass one's id as `style`. */
  listDramaLooks(signal?: AbortSignal): Promise<ListResponse<DramaLook>> {
    return this.request<ListResponse<DramaLook>>('GET', '/dramas/looks', { signal });
  }

  /** The anime studio's catalogs (free): styles, palettes, tempos, genres, frame rates, formats and engines for an anime drama. */
  listAnimeCatalogs(signal?: AbortSignal): Promise<AnimeCatalogs> {
    return this.request<AnimeCatalogs>('GET', '/dramas/looks', { query: { studio: 'anime' }, signal });
  }

  /** The anime engines this account can use, with what each can do (free). */
  listDramaEngines(signal?: AbortSignal): Promise<ListResponse<DramaEngineInfo>> {
    return this.request<ListResponse<DramaEngineInfo>>('GET', '/dramas/engines', { signal });
  }

  /** The characters, places and props of your anime dramas, to reuse in another one (free). */
  listDramaElements(
    params: { kind?: 'character' | 'location' | 'prop'; q?: string; source?: 'cast' | 'library' | 'all'; drama_id?: string } = {},
    signal?: AbortSignal,
  ): Promise<ListResponse<DramaElement>> {
    return this.request<ListResponse<DramaElement>>('GET', '/dramas/elements', { query: { kind: params.kind, q: params.q, source: params.source, drama_id: params.drama_id }, signal });
  }

  /** Stop the running job between units: work already sent finishes and is billed. */
  stopDrama(dramaId: string, signal?: AbortSignal): Promise<Drama> {
    return this.request<Drama>('POST', `/dramas/${encodeURIComponent(dramaId)}/stop`, { body: {}, signal });
  }

  /** Export (free): `episode` (one MP4), `season` (every finished episode in one MP4) or `pack` (a zip). */
  exportDrama(dramaId: string, kind: DramaExportKind, options: { episodeId?: DramaEpisodeRef; signal?: AbortSignal } = {}): Promise<DramaExport> {
    const body: Record<string, unknown> = { kind };
    if (options.episodeId !== undefined && options.episodeId !== null && options.episodeId !== '') body.episode_id = options.episodeId;
    return this.request<DramaExport>('POST', `/dramas/${encodeURIComponent(dramaId)}/export`, { body, signal: options.signal });
  }

  // ── Music Video Studio (/v1/music-video-projects; the app's 404 until it is enabled for the account) ──

  /**
   * Start a Music Video Studio project for one song (`song_url` or `run_id`).
   * Free: the song read (lyrics, sections, beats, hooks) runs in the
   * background. Read it with {@link getMusicVideoProject} until `read.status`
   * is `ready`, then follow its `next_steps`. An `idempotencyKey` makes a
   * retry return the same project.
   */
  createMusicVideoProject(input: CreateMusicVideoProjectRequest, options: RequestOptions = {}): Promise<MusicVideoProject> {
    return this.request<MusicVideoProject>('POST', '/music-video-projects', {
      body: input,
      // Always keyed (as Python): a network retry inside this call returns the same project.
      idempotencyKey: keyUnlessInHeaders(options),
      signal: options.signal,
      headers: options.headers
    });
  }

  /** Your music video projects (and your teams'), most recent first. */
  listMusicVideoProjects(signal?: AbortSignal): Promise<ListResponse<MusicVideoProjectListItem>> {
    return this.request<ListResponse<MusicVideoProjectListItem>>('GET', '/music-video-projects', { signal });
  }

  /** Modes, tiers, styles, caption presets, release outputs, limits and unit prices. */
  getMusicVideoCatalogs(signal?: AbortSignal): Promise<Record<string, unknown>> {
    return this.request<Record<string, unknown>>('GET', '/music-video-projects/catalogs', { signal });
  }

  /** One project, compactly: song read, range, direction, cast, sets, shot counts, cut, outputs, job and `next_steps`. */
  getMusicVideoProject(projectId: string, signal?: AbortSignal): Promise<MusicVideoProject> {
    return this.request<MusicVideoProject>('GET', `/music-video-projects/${encodeURIComponent(projectId)}`, { signal });
  }

  /** Delete a project and its files. */
  deleteMusicVideoProject(projectId: string, signal?: AbortSignal): Promise<{ object: 'music_video_project'; id: string; deleted: true }> {
    return this.request('DELETE', `/music-video-projects/${encodeURIComponent(projectId)}`, { signal });
  }

  /** The song map: sections with their lyric and times, lyric lines and hook windows. */
  getMusicVideoSong(projectId: string, signal?: AbortSignal): Promise<MusicVideoSong> {
    return this.request<MusicVideoSong>('GET', `/music-video-projects/${encodeURIComponent(projectId)}/song`, { signal });
  }

  /** Replace the song (`url` or `run_id`): resets everything derived from it; refused once paid takes exist. */
  setMusicVideoSong(projectId: string, song: { url?: string; run_id?: string; title?: string; lyrics?: string }, signal?: AbortSignal): Promise<MusicVideoProject> {
    return this.request<MusicVideoProject>('POST', `/music-video-projects/${encodeURIComponent(projectId)}/song`, { body: song, signal });
  }

  /** Free project edits: title, settings, range, chosen treatment, brief. */
  updateMusicVideoProject(projectId: string, input: UpdateMusicVideoProjectRequest, signal?: AbortSignal): Promise<MusicVideoProject> {
    return this.request<MusicVideoProject>('PATCH', `/music-video-projects/${encodeURIComponent(projectId)}`, { body: input, signal });
  }

  /** Add a cast member (free; a `generated` portrait is drawn by a paid `cast` job). */
  addMusicVideoCast(projectId: string, input: MusicVideoCastInput, signal?: AbortSignal): Promise<MusicVideoProject> {
    return this.request<MusicVideoProject>('POST', `/music-video-projects/${encodeURIComponent(projectId)}/cast`, { body: input, signal });
  }

  /** Remove a cast member. */
  removeMusicVideoCast(projectId: string, castId: string, signal?: AbortSignal): Promise<MusicVideoProject> {
    return this.request<MusicVideoProject>('DELETE', `/music-video-projects/${encodeURIComponent(projectId)}/cast/${encodeURIComponent(castId)}`, { signal });
  }

  /** Add a set (free; a set with no `ref_urls` gets a picture from a paid `cast` job). */
  addMusicVideoSet(projectId: string, input: { name: string; description?: string; ref_urls?: string[] }, signal?: AbortSignal): Promise<MusicVideoProject> {
    return this.request<MusicVideoProject>('POST', `/music-video-projects/${encodeURIComponent(projectId)}/sets`, { body: input, signal });
  }

  /** Remove a set. */
  removeMusicVideoSet(projectId: string, setId: string, signal?: AbortSignal): Promise<MusicVideoProject> {
    return this.request<MusicVideoProject>('DELETE', `/music-video-projects/${encodeURIComponent(projectId)}/sets/${encodeURIComponent(setId)}`, { signal });
  }

  /** The shot list (the animatic), optionally one song section. */
  listMusicVideoShots(projectId: string, params: { section_index?: number } = {}, signal?: AbortSignal): Promise<ListResponse<MusicVideoShot>> {
    return this.request<ListResponse<MusicVideoShot>>('GET', `/music-video-projects/${encodeURIComponent(projectId)}/shots`, { query: { section_index: params.section_index }, signal });
  }

  /** One shot (id or number) with its full prompt and every take. */
  getMusicVideoShot(projectId: string, shot: MusicVideoShotRef, signal?: AbortSignal): Promise<MusicVideoShot> {
    return this.request<MusicVideoShot>('GET', `/music-video-projects/${encodeURIComponent(projectId)}/shots/${encodeURIComponent(String(shot))}`, { signal });
  }

  /** Edit one shot (free). Redraw or reshoot it to see the change. */
  updateMusicVideoShot(projectId: string, shot: MusicVideoShotRef, input: MusicVideoShotPatch, signal?: AbortSignal): Promise<MusicVideoShot> {
    return this.request<MusicVideoShot>('PATCH', `/music-video-projects/${encodeURIComponent(projectId)}/shots/${encodeURIComponent(String(shot))}`, { body: input, signal });
  }

  /** Storyboard edits (split, merge, delete, reorder, retime, reuse, and `set` for per-shot fields on many shots), in order. Ops that cannot apply come back in `skipped_ops`. */
  editMusicVideoShots(projectId: string, ops: MusicVideoShotOp[], signal?: AbortSignal): Promise<MusicVideoProject> {
    return this.request<MusicVideoProject>('POST', `/music-video-projects/${encodeURIComponent(projectId)}/shots/ops`, { body: { ops }, signal });
  }

  /** Choose the keyframe or clip take a shot uses (free). */
  selectMusicVideoTake(projectId: string, shot: MusicVideoShotRef, kind: 'keyframe' | 'clip', takeId: string, signal?: AbortSignal): Promise<MusicVideoShot> {
    return this.request<MusicVideoShot>('POST', `/music-video-projects/${encodeURIComponent(projectId)}/shots/${encodeURIComponent(String(shot))}/${kind}/select`, { body: { take_id: takeId }, signal });
  }

  /** Use your own image (an https URL or an upload's asset_url) as a shot's keyframe. */
  uploadMusicVideoKeyframe(projectId: string, shot: MusicVideoShotRef, url: string, signal?: AbortSignal): Promise<MusicVideoShot> {
    return this.request<MusicVideoShot>('POST', `/music-video-projects/${encodeURIComponent(projectId)}/shots/${encodeURIComponent(String(shot))}/keyframe/upload`, { body: { url }, signal });
  }

  /** The cut the player shows and the release pack renders from. */
  selectMusicVideoCut(projectId: string, cutId: string, signal?: AbortSignal): Promise<MusicVideoProject> {
    return this.request<MusicVideoProject>('POST', `/music-video-projects/${encodeURIComponent(projectId)}/cuts/select`, { body: { cut_id: cutId }, signal });
  }

  /** Price a job without starting it (free), with the function the job runs. */
  quoteMusicVideoJob(projectId: string, job: MusicVideoJob, signal?: AbortSignal): Promise<MusicVideoQuote> {
    return this.request<MusicVideoQuote>('POST', `/music-video-projects/${encodeURIComponent(projectId)}/quote`, { body: { job }, signal });
  }

  /**
   * Start one job: the only music video call that can spend credits (`cast`,
   * `keyframes`, `shoot`, `final`). Price it with {@link quoteMusicVideoJob}
   * first and pass the agreed total as `max_credits`: the run never charges
   * above it (units that do not fit are skipped and not charged). Returns at
   * once with the project; follow `job` with {@link getMusicVideoProject}. One
   * job runs at a time (409 `busy`). Reuse the same `idempotencyKey` when
   * retrying: it replays instead of starting (and billing) a second job.
   */
  runMusicVideoJob(projectId: string, input: RunMusicVideoJobRequest, options: RequestOptions = {}): Promise<MusicVideoProject> {
    return this.request<MusicVideoProject>('POST', `/music-video-projects/${encodeURIComponent(projectId)}/jobs`, {
      body: input,
      // Always keyed (as Python): pass your own key to make a later retry replay instead of starting a second job.
      idempotencyKey: keyUnlessInHeaders(options),
      signal: options.signal,
      headers: options.headers
    });
  }

  /** Stop the running job between units: work already sent finishes and is billed. */
  stopMusicVideoJob(projectId: string, signal?: AbortSignal): Promise<MusicVideoProject> {
    return this.request<MusicVideoProject>('POST', `/music-video-projects/${encodeURIComponent(projectId)}/stop`, { body: {}, signal });
  }

  /** The release-pack zip (free): the cut, the release outputs, keyframes and a shot list. */
  exportMusicVideoProject(projectId: string, signal?: AbortSignal): Promise<MusicVideoExport> {
    return this.request<MusicVideoExport>('POST', `/music-video-projects/${encodeURIComponent(projectId)}/export`, { body: { kind: 'pack' }, signal });
  }

  // ── Coloring books ────────────────────────────────────────────────────────

  /**
   * Draw a complete black-and-white coloring book from your own `plan` (a list
   * of page subjects, drawn as written) or a `theme` the free planner turns
   * into one. Async — returns a Run in `processing`; poll it with
   * {@link waitForRun} (minutes). The run's `resource_id` / `output.book_id`
   * is the book id: read it with {@link getColoringBook} and export files with
   * {@link exportColoringBook}. The studio link is
   * https://genfire.ai/dashboard/coloring-books/{book_id}.
   *
   * This is NOT a picture book: there is no story, no words on the pages and
   * no continuity between them. One line anchor fixes the stroke weight and
   * every page is drawn from it; the only colour image is the cover.
   */
  createColoringBook(input: CreateColoringBookRequest, options: RequestOptions = {}): Promise<Run> {
    return this.request<Run>('POST', '/coloring-books/generations', {
      body: input,
      idempotencyKey: options.idempotencyKey,
      signal: options.signal,
      headers: options.headers
    });
  }

  /**
   * Plan + price a coloring book without drawing it (same input as
   * {@link createColoringBook}). Returns every page's subject and how many
   * interior pages the book will actually PRINT — worth reading back before
   * committing to a hundred-page run.
   */
  estimateColoringBookCost(input: CreateColoringBookRequest, signal?: AbortSignal): Promise<ColoringBookCostEstimate> {
    return this.request<ColoringBookCostEstimate>('POST', '/coloring-books/estimate-cost', { body: input, signal });
  }

  /** The Coloring Book Studio catalog: subject worlds, trims, complexities, export kinds. */
  listColoringBookStyles(signal?: AbortSignal): Promise<ColoringBookCatalog> {
    return this.request<ColoringBookCatalog>('GET', '/coloring-books/styles', { signal });
  }

  /** One coloring book: status, progress, every page (with art URLs), print settings, exports. */
  getColoringBook(bookId: string, signal?: AbortSignal): Promise<PictureBook> {
    return this.request<PictureBook>('GET', `/coloring-books/${encodeURIComponent(bookId)}`, { signal });
  }

  /** Export a coloring book (free): interior-pdf (black & white) | cover-pdf (colour wrap) | ebook-pdf | images-zip. */
  exportColoringBook(bookId: string, kind: PictureBookExportKind, signal?: AbortSignal): Promise<PictureBookExport> {
    return this.request<PictureBookExport>('POST', `/coloring-books/${encodeURIComponent(bookId)}/export`, { body: { kind }, signal });
  }

  listWebhooks(signal?: AbortSignal): Promise<ListResponse<WebhookEndpoint>> {
    return this.request<ListResponse<WebhookEndpoint>>('GET', '/webhooks', { signal });
  }

  listWebhookDeliveries(params: ListWebhookDeliveriesParams = {}, signal?: AbortSignal): Promise<ListResponse<WebhookDelivery>> {
    return this.request<ListResponse<WebhookDelivery>>('GET', '/webhooks/deliveries', {
      query: {
        endpoint_id: params.endpointId,
        limit: params.limit
      },
      signal
    });
  }

  createWebhook(input: CreateWebhookRequest, options: Omit<RequestOptions, 'idempotencyKey'> = {}): Promise<WebhookEndpointWithSecret> {
    return this.request<WebhookEndpointWithSecret>('POST', '/webhooks', {
      body: input,
      signal: options.signal,
      headers: options.headers
    });
  }

  updateWebhook(endpointId: string, input: UpdateWebhookRequest, options: Omit<RequestOptions, 'idempotencyKey'> = {}): Promise<WebhookEndpoint> {
    return this.request<WebhookEndpoint>('PATCH', `/webhooks/${encodeURIComponent(endpointId)}`, {
      body: input,
      signal: options.signal,
      headers: options.headers
    });
  }

  replayWebhookDelivery(deliveryId: string, options: Omit<RequestOptions, 'idempotencyKey'> = {}): Promise<WebhookDelivery> {
    return this.request<WebhookDelivery>('POST', `/webhooks/deliveries/${encodeURIComponent(deliveryId)}/replay`, {
      body: {},
      signal: options.signal,
      headers: options.headers
    });
  }

  async deleteWebhook(endpointId: string, options: Omit<RequestOptions, 'idempotencyKey'> = {}): Promise<void> {
    await this.request<void>('DELETE', `/webhooks/${encodeURIComponent(endpointId)}`, {
      signal: options.signal,
      headers: options.headers
    });
  }

  // ── Agent API ───────────────────────────────────────────────────────────────

  /**
   * Give the Genfire agent a job. Answers at once (202) with the session
   * `running`; follow with `waitForAgentSession`. BILLS: the turn may spend
   * up to `max_credits` on generations (default 50) plus the agent's own
   * tokens — past that, or for an unpriced step or a social post, it stops
   * with status `needs_approval` instead of spending.
   */
  createAgentSession(input: CreateAgentSessionRequest, options: RequestOptions = {}): Promise<AgentSession> {
    return this.request<AgentSession>('POST', '/agent/sessions', {
      body: input,
      idempotencyKey: options.idempotencyKey,
      signal: options.signal,
      headers: options.headers
    });
  }

  /** The next message in a session. Throws a 409 `turn_in_progress` while a turn is still queued or running. */
  sendAgentMessage(sessionId: string, input: SendAgentMessageRequest, options: RequestOptions = {}): Promise<AgentSession> {
    return this.request<AgentSession>('POST', `/agent/sessions/${encodeURIComponent(sessionId)}/messages`, {
      body: input,
      idempotencyKey: options.idempotencyKey,
      signal: options.signal,
      headers: options.headers
    });
  }

  /** A session with its transcript (up to the 100 newest messages) and outputs. Free. */
  getAgentSession(sessionId: string, signal?: AbortSignal): Promise<AgentSession> {
    return this.request<AgentSession>('GET', `/agent/sessions/${encodeURIComponent(sessionId)}`, { signal });
  }

  /** Recent sessions, newest first (no transcripts). Free. */
  listAgentSessions(params: ListAgentSessionsParams = {}, signal?: AbortSignal): Promise<AgentSessionList> {
    return this.request<AgentSessionList>('GET', '/agent/sessions', {
      query: { limit: params.limit, cursor: params.cursor },
      signal
    });
  }

  /**
   * Wait up to `timeoutSeconds` (1–300, default 60) for the current turn to
   * end. `timed_out: true` means it is still working — a timeout never
   * cancels it. Free.
   */
  waitForAgentSession(sessionId: string, timeoutSeconds?: number, signal?: AbortSignal): Promise<AgentSession> {
    return this.request<AgentSession>('POST', `/agent/sessions/${encodeURIComponent(sessionId)}/wait`, {
      body: timeoutSeconds === undefined ? {} : { timeout_seconds: timeoutSeconds },
      signal
    });
  }

  /** Stop the running turn at its next step (what already ran is kept). Idempotent. */
  cancelAgentSession(sessionId: string, options: Omit<RequestOptions, 'idempotencyKey'> = {}): Promise<AgentSession> {
    return this.request<AgentSession>('POST', `/agent/sessions/${encodeURIComponent(sessionId)}/cancel`, {
      body: {},
      signal: options.signal,
      headers: options.headers
    });
  }

  /**
   * Continue a turn that stopped with `needs_approval`. BILLS: the
   * continuation may spend up to `maxCredits` (default the approval's
   * `suggested_max_credits`). Throws a 409 `nothing_to_approve` otherwise.
   */
  approveAgentSession(sessionId: string, maxCredits?: number, options: Omit<RequestOptions, 'idempotencyKey'> = {}): Promise<AgentSession> {
    return this.request<AgentSession>('POST', `/agent/sessions/${encodeURIComponent(sessionId)}/approve`, {
      body: maxCredits === undefined ? {} : { max_credits: maxCredits },
      signal: options.signal,
      headers: options.headers
    });
  }

  // ── 3D models ───────────────────────────────────────────────────────────────

  /**
   * Generate a 3D mesh from one image, or from 1–4 images of the same object
   * shot from different angles (multi-image-to-3D, when the model supports it).
   *
   * **Asynchronous and billable.** Returns a queued {@link Run}; poll
   * {@link getRun} until `status` is `completed`. The output exposes `model_url`
   * (GLB), `model_urls` (all formats), plus texture/thumbnail/seed. Rigging,
   * animation, and PBR add cost — price the exact config with
   * {@link estimateCost} first.
   */
  create3dModelGeneration(input: Create3dModelRequest, options: RequestOptions = {}): Promise<Run> {
    return this.request<Run>('POST', '/models/3d/generations', {
      body: input,
      idempotencyKey: options.idempotencyKey,
      signal: options.signal,
      headers: options.headers
    });
  }

  // ── Upscaling and background removal ────────────────────────────────────────

  /**
   * Upscale an image 2× or 4× (Topaz). **Billable**; returns a completed
   * {@link Run} synchronously in the common case.
   */
  upscaleImage(input: UpscaleImageRequest, options: RequestOptions = {}): Promise<Run> {
    return this.request<Run>('POST', '/images/upscale', {
      body: input,
      idempotencyKey: options.idempotencyKey,
      signal: options.signal,
      headers: options.headers
    });
  }

  /**
   * Upscale a video. **Billable** and slow — poll {@link getRun}.
   *
   * Defaults to Topaz at 2×. Pass `model: 'video_upscale.flux_video_upscale'`
   * for the FLUX 3 engine, which accepts a fractional `scale_factor` from 1.5
   * to 3, a `mode`, and an optional guiding `prompt`; or
   * `model: 'video_upscale.ltx_2_5'` with a `resolution` of 1080p, 4k or 8k.
   */
  upscaleVideo(input: UpscaleVideoRequest, options: RequestOptions = {}): Promise<Run> {
    return this.request<Run>('POST', '/videos/upscale', {
      body: input,
      idempotencyKey: options.idempotencyKey,
      signal: options.signal,
      headers: options.headers
    });
  }

  /**
   * Cut the background out of an image (BRIA). **Billable.** The model is fixed
   * — there is no model choice for this operation.
   */
  removeBackground(input: RemoveBackgroundRequest, options: RequestOptions = {}): Promise<Run> {
    return this.request<Run>('POST', '/images/background-remove', {
      body: input,
      idempotencyKey: options.idempotencyKey,
      signal: options.signal,
      headers: options.headers
    });
  }

  /**
   * Trace an image into a true SVG (Ideogram Vectorize,
   * `image_edit.ideogram_vectorize`). **Billable**, flat price. The model is
   * fixed. To generate a NEW vector from a prompt, call `createImageGeneration` with
   * `model: 'image.ideogram_vector'`.
   */
  vectorizeImage(input: VectorizeImageRequest, options: RequestOptions = {}): Promise<Run> {
    return this.request<Run>('POST', '/images/vectorize', {
      body: input,
      idempotencyKey: options.idempotencyKey,
      signal: options.signal,
      headers: options.headers
    });
  }

  // ── Documents ───────────────────────────────────────────────────────────────

  /** List the HTML documents in the account's Drive. Free. */
  listDocuments(signal?: AbortSignal): Promise<ListResponse<GenFireDocument>> {
    return this.request<ListResponse<GenFireDocument>>('GET', '/documents', { signal });
  }

  /**
   * Author an HTML document (report, page, deck) into the account's Drive and
   * get back a permanent shareable URL. Free. For long documents, create with
   * the opening sections then {@link appendDocument} the rest in chunks.
   */
  createDocument(input: CreateDocumentRequest, options: Omit<RequestOptions, 'idempotencyKey'> = {}): Promise<GenFireDocument> {
    return this.request<GenFireDocument>('POST', '/documents', {
      body: input,
      signal: options.signal,
      headers: options.headers
    });
  }

  /** Append HTML to the end of an existing document. Free. */
  appendDocument(documentId: string, html: string, options: Omit<RequestOptions, 'idempotencyKey'> = {}): Promise<DocumentMutationResult> {
    return this.request<DocumentMutationResult>('POST', `/documents/${encodeURIComponent(documentId)}/append`, {
      body: { html },
      signal: options.signal,
      headers: options.headers
    });
  }

  /**
   * Find-and-replace inside a document. Returns the number of `occurrences`
   * replaced — 0 means the `find` string was not present. Free.
   */
  editDocument(documentId: string, find: string, replace: string, options: Omit<RequestOptions, 'idempotencyKey'> = {}): Promise<DocumentEditResult> {
    return this.request<DocumentEditResult>('POST', `/documents/${encodeURIComponent(documentId)}/edit`, {
      body: { find, replace },
      signal: options.signal,
      headers: options.headers
    });
  }

  // ── Skills ──────────────────────────────────────────────────────────────────

  /** Metadata-only, bounded discovery. Read a matching skill separately. */
  listSkillSummaries(options: { scope?: 'mine' | 'market'; after?: string; limit?: number } = {}, signal?: AbortSignal): Promise<ListResponse<SkillSummary>> {
    const query = new URLSearchParams({ view: 'summary', limit: String(options.limit ?? 20) });
    if (options.after) query.set('after', options.after);
    return this.request('GET', `/skills${options.scope === 'market' ? '/market' : ''}?${query}`, { signal });
  }
  getSkill(skillId: string, signal?: AbortSignal): Promise<SkillDetail> {
    return this.request('GET', `/skills/${encodeURIComponent(skillId)}`, { signal });
  }
  getSkillFile(skillId: string, path: string, signal?: AbortSignal): Promise<SkillReference> {
    return this.request('GET', `/skills/${encodeURIComponent(skillId)}?file=${encodeURIComponent(path)}`, { signal });
  }

  /** List the skills installed in this account. Free. */
  listSkills(signal?: AbortSignal): Promise<ListResponse<Skill>> {
    return this.request<ListResponse<Skill>>('GET', '/skills', { signal });
  }

  /** Browse published marketplace skills (up to 60). Free. */
  listSkillMarket(signal?: AbortSignal): Promise<ListResponse<Skill>> {
    return this.request<ListResponse<Skill>>('GET', '/skills/market', { signal });
  }

  /** Save a skill to the account, optionally publishing it at the same time. Free. */
  createSkill(input: CreateSkillRequest, options: Omit<RequestOptions, 'idempotencyKey'> = {}): Promise<Skill> {
    return this.request<Skill>('POST', '/skills', {
      body: input,
      signal: options.signal,
      headers: options.headers
    });
  }

  /** Publish (or, with `publish: false`, unpublish) one of your skills. Free. */
  publishSkill(skillId: string, publish = true, options: Omit<RequestOptions, 'idempotencyKey'> = {}): Promise<SkillVisibility> {
    return this.request<SkillVisibility>('POST', `/skills/${encodeURIComponent(skillId)}/publish`, {
      body: { publish },
      signal: options.signal,
      headers: options.headers
    });
  }

  /** Install a published marketplace skill into this account. Free. */
  installSkill(publishedId: string, options: Omit<RequestOptions, 'idempotencyKey'> = {}): Promise<Skill> {
    return this.request<Skill>('POST', `/skills/market/${encodeURIComponent(publishedId)}/install`, {
      body: {},
      signal: options.signal,
      headers: options.headers
    });
  }

  // ── Apps and websites ───────────────────────────────────────────────────────

  /**
   * Build an app or website from a prompt. **Asynchronous and billable** —
   * returns a queued {@link Run}; poll {@link getRun} for `app_id` and
   * `live_url`. Pass `app_id` to iterate on an existing build instead of
   * starting a new one.
   */
  createAppGeneration(input: CreateAppGenerationRequest, options: RequestOptions = {}): Promise<Run> {
    return this.request<Run>('POST', '/apps/generations', {
      body: input,
      idempotencyKey: options.idempotencyKey,
      signal: options.signal,
      headers: options.headers
    });
  }

  /**
   * Deploy HTML you already have — skips generation entirely and hosts the
   * document at a permanent URL. The document is smoke-booted first: a page
   * that throws on load is rejected with `boot_failed` rather than deployed,
   * so retry with a NEW idempotency key after fixing the code.
   */
  deployApp(input: DeployAppRequest, options: RequestOptions = {}): Promise<Run> {
    return this.request<Run>('POST', '/apps/deployments', {
      body: input,
      idempotencyKey: options.idempotencyKey,
      signal: options.signal,
      headers: options.headers
    });
  }

  /** Publish (or, with `publish: false`, unpublish) a completed app. Free. */
  publishApp(appId: string, publish = true, options: Omit<RequestOptions, 'idempotencyKey'> = {}): Promise<AppVisibility> {
    return this.request<AppVisibility>('POST', `/apps/${encodeURIComponent(appId)}/publish`, {
      body: { publish },
      signal: options.signal,
      headers: options.headers
    });
  }

  // ── Social publishing ───────────────────────────────────────────────────────

  /**
   * List connected social accounts. Each entry carries a `target` ref to pass
   * to {@link createSocialPost}. When the list is empty, send the user to
   * `connect_url` to link accounts via OAuth. Free.
   */
  listSocialAccounts(signal?: AbortSignal): Promise<SocialAccountsResponse> {
    return this.request<SocialAccountsResponse>('GET', '/social/accounts', { signal });
  }

  /**
   * Publish or schedule a post to one or more connected accounts. Free (the
   * media it publishes was billed when generated). Omit `scheduled_at` to
   * publish immediately.
   */
  createSocialPost(input: CreateSocialPostRequest, options: Omit<RequestOptions, 'idempotencyKey'> = {}): Promise<SocialPost> {
    return this.request<SocialPost>('POST', '/social/posts', {
      body: input,
      signal: options.signal,
      headers: options.headers
    });
  }

  /**
   * Read-only access to the allowlisted ScrapeCreators catalog (profiles, posts,
   * transcripts, trends, searches across 27+ platforms). Free.
   *
   * @param path A documented ScrapeCreators path, e.g. '/v1/tiktok/profile'.
   * @param params Extra query parameters forwarded to the upstream endpoint.
   */
  socialLookup(
    path: string,
    params: Record<string, string | number | undefined | null> = {},
    signal?: AbortSignal
  ): Promise<SocialLookupResponse> {
    return this.request<SocialLookupResponse>('GET', '/social/lookup', {
      query: { path, ...params },
      signal
    });
  }

  // ── Ad research ─────────────────────────────────────────────────────────────

  /**
   * Search competitor ad libraries. `days_running` on each result is the
   * performance proxy — 45+ days means the ad is proven. Page with
   * `cursor: <next_cursor>`. Free.
   */
  searchAds(params: SearchAdsParams, signal?: AbortSignal): Promise<SearchAdsResponse> {
    return this.request<SearchAdsResponse>('GET', '/ads/search', {
      query: {
        query: params.query,
        page_id: params.page_id,
        platform: params.platform,
        mode: params.mode,
        limit: params.limit,
        cursor: params.cursor
      },
      signal
    });
  }

  /**
   * Analyze one ad from a {@link searchAds} result and store the reusable
   * format. Pass the returned `research_id` as `reference_ad_research_id` to the
   * `ugc_ad_video` workflow to clone the STRUCTURE for your own product —
   * wording and assets are never copied.
   */
  analyzeAd(input: AnalyzeAdRequest, options: Omit<RequestOptions, 'idempotencyKey'> = {}): Promise<AdResearch> {
    return this.request<AdResearch>('POST', '/ads/analyze', {
      body: input,
      signal: options.signal,
      headers: options.headers
    });
  }

  /** Re-read a stored ad analysis by its `research_id`. Free. */
  getAdResearch(researchId: string, signal?: AbortSignal): Promise<AdResearch> {
    return this.request<AdResearch>('GET', `/ads/research/${encodeURIComponent(researchId)}`, { signal });
  }

  // ── Media inspection ────────────────────────────────────────────────────────

  /**
   * MEASURE a media file: duration, coded and display dimensions, fps, streams
   * and codecs. Free, synchronous, and not a generation.
   *
   * Reach for it before trimming, composing or lip-syncing: a REQUESTED
   * duration is not a measured one — an 8s video request often lands at 6.4s —
   * and every timing built on the request rather than the measurement is off by
   * that difference. Takes an https URL, an upload `asset_url`, or a past run
   * id. An unreadable source is a 422 `media_unreadable` carrying ffprobe's own
   * reason.
   */
  inspectMedia(input: InspectMediaRequest, options: Omit<RequestOptions, 'idempotencyKey'> = {}): Promise<MediaInspection> {
    return this.request<MediaInspection>('POST', '/media/inspect', {
      body: input,
      signal: options.signal,
      headers: options.headers
    });
  }

  /** Extract actual frames and a labeled contact sheet from a completed video. */
  extractVideoFrames(input: ExtractVideoFramesRequest, options: Omit<RequestOptions, 'idempotencyKey'> = {}): Promise<VideoFrames> {
    return this.request<VideoFrames>('POST', '/media/frames', { body:input, signal:options.signal, headers:options.headers });
  }

  getRuntime():Promise<RuntimeCapabilities> {return this.request('GET','/runtime')}
  createWorkspace(input:{name:string;kind?:'media'|'scene'|'app'}):Promise<RuntimeWorkspace> {return this.request('POST','/runtime/workspaces',{body:input})}
  getWorkspace(id:string):Promise<RuntimeWorkspace> {return this.request('GET',`/runtime/workspaces/${encodeURIComponent(id)}`)}
  listWorkspaces():Promise<ListResponse<RuntimeWorkspace>> {return this.request('GET','/runtime/workspaces')}
  executeWorkspace(id:string,input:RuntimeExecutionRequest,options:RequestOptions & {idempotencyKey:string}):Promise<RuntimeOperation> {return this.request('POST',`/runtime/workspaces/${encodeURIComponent(id)}/operations`,{body:input,...options})}
  getOperation(id:string,signal?:AbortSignal):Promise<RuntimeOperation> {return this.request('GET',`/runtime/operations/${encodeURIComponent(id)}`,{signal})}
  getArtifact(id:string,path:string):Promise<RuntimeArtifact> {return this.request('GET',`/runtime/operations/${encodeURIComponent(id)}/artifacts`,{query:{path}})}
  async waitForOperation(id:string,options:WaitForRunOptions={}):Promise<RuntimeOperation> {
    const deadline=Date.now()+(options.timeoutMs??20*60*1000);
    while(true){const operation=await this.getOperation(id,options.signal);if(['succeeded','failed','timed_out'].includes(operation.status))return operation;
      if(Date.now()>=deadline)throw new Error(`Timed out waiting for operation ${id}.`);
      await sleep(Math.min(options.intervalMs??2000,deadline-Date.now()),options.signal);
    }
  }
  editBlenderScene(id:string,input:{rev:number;code:string;mode?:'edit'|'query';preview?:boolean;timeout_ms?:number},options:RequestOptions & {idempotencyKey:string}):Promise<RuntimeOperation> {return this.request('POST',`/runtime/scenes/${encodeURIComponent(id)}/operations`,{body:input,...options})}
  deployFullstackApp(id:string,input:{operation_id:string;rev:number;worker_entry:string;modules_dir:string;assets_dir?:string},options:RequestOptions & {idempotencyKey:string}):Promise<FullstackApplication> {return this.request('POST',`/runtime/apps/${encodeURIComponent(id)}/deployments`,{body:input,...options})}
  getFullstackApp(id:string):Promise<FullstackApplication> {return this.request('GET',`/runtime/apps/${encodeURIComponent(id)}`)}
  listAppSecrets(id:string):Promise<ListResponse<{name:string;type:string}>> {return this.request('GET',`/runtime/apps/${encodeURIComponent(id)}/secrets`)}
  queryAppDatabase(id:string,input:{sql:string;params?:Array<string|number|null>}):Promise<{object:'database_query';data:unknown}> {return this.request('POST',`/runtime/apps/${encodeURIComponent(id)}/query`,{body:input})}

  // ── Code sandbox (/v1/sandbox/*; 503 until provisioned and enabled) ─────────
  getSandbox():Promise<SandboxCapabilities> {return this.request('GET','/sandbox')}
  /** Run bash in the per-project sandbox. Not retried: a command is not idempotent. */
  sandboxExec(input:SandboxExecRequest,options:Omit<RequestOptions,'idempotencyKey'>={}):Promise<SandboxExecResult> {return this.request('POST','/sandbox/exec',{body:input,signal:options.signal,headers:options.headers})}
  getSandboxJob(workspaceId:string,jobId:string,signal?:AbortSignal):Promise<SandboxJob> {return this.request('GET',`/sandbox/workspaces/${encodeURIComponent(workspaceId)}/jobs/${encodeURIComponent(jobId)}`,{signal})}
  killSandboxJob(workspaceId:string,jobId:string):Promise<SandboxJob> {return this.request('POST',`/sandbox/workspaces/${encodeURIComponent(workspaceId)}/jobs/${encodeURIComponent(jobId)}/kill`)}
  listSandboxWorkspaces():Promise<ListResponse<SandboxWorkspace>> {return this.request('GET','/sandbox/workspaces')}
  deleteSandboxWorkspace(workspaceId:string):Promise<SandboxWorkspace & {deleted:true}> {return this.request('DELETE',`/sandbox/workspaces/${encodeURIComponent(workspaceId)}`)}

  // ── Blade reference edits (/v1/blade/*; 503 until bladeV1 is on) ────────────
  listBladePresets(signal?:AbortSignal):Promise<ListResponse<BladePreset>> {return this.request('GET','/blade/presets',{signal})}
  getBladePreset(slug:string,signal?:AbortSignal):Promise<BladePreset> {return this.request('GET',`/blade/presets/${encodeURIComponent(slug)}`,{signal})}
  /** Start a Blade edit. Creates a project unless project_id is given; an idempotencyKey makes retries return the same session. */
  startBladeSession(input:BladeStartRequest,options:RequestOptions={}):Promise<BladeSessionStart> {return this.request('POST','/blade/sessions',{body:input,...options})}
  getBladeSession(sessionId:string,signal?:AbortSignal):Promise<BladeSession> {return this.request('GET',`/blade/sessions/${encodeURIComponent(sessionId)}`,{signal})}
  /** Your Blade sessions, newest first; page with `next_cursor`. */
  listBladeSessions(params:BladeListSessionsParams={},signal?:AbortSignal):Promise<ListResponse<BladeSessionSummary>&{next_cursor:string|null}> {return this.request('GET','/blade/sessions',{query:{limit:params.limit,cursor:params.cursor},signal})}
  /** Record the plan's credit estimate and the user's cap before anything bills. Records only. */
  quoteBladeSession(sessionId:string,input:BladeQuoteRequest):Promise<BladeSession & {notes:string[]}> {return this.request('POST',`/blade/sessions/${encodeURIComponent(sessionId)}/quote`,{body:input})}
  /** Deliver: files the final video into the project, sums the listed runs' credits, marks delivered. Idempotent. */
  completeBladeSession(sessionId:string,input:BladeCompleteRequest):Promise<BladeSession & {delivery:BladeDelivery;notes:string[]}> {return this.request('POST',`/blade/sessions/${encodeURIComponent(sessionId)}/complete`,{body:input})}

  // ── Website captures ────────────────────────────────────────────────────────

  /**
   * Screenshot a LIVE web page in a real headless browser. FREE. Async —
   * returns a queued run; poll {@link waitForRun}, then read
   * `output.shots[].url` along with the capture's provenance (`final_url`
   * after redirects, `captured_at`, the page title).
   *
   * Real pixels, never a stand-in: a page that will not render FAILS the run
   * with a typed code (`capture_unavailable`, `navigation_failed`) rather than
   * handing back something plausible.
   */
  createCapture(input: CreateCaptureRequest, options: RequestOptions = {}): Promise<Run> {
    return this.request<Run>('POST', '/captures', {
      body: input,
      idempotencyKey: options.idempotencyKey,
      signal: options.signal,
      headers: options.headers
    });
  }

  // ── Voice conversion ────────────────────────────────────────────────────────

  /**
   * Re-voice EXISTING audio: keeps the performance — timing, phrasing, pauses,
   * emphasis — and changes only the speaker. It never changes the WORDS; for
   * new wording use {@link createSpeech}, which re-performs them and loses the
   * take. Billed per second of the source, 5-minute cap. Synchronous.
   */
  createVoiceConversion(input: CreateVoiceConversionRequest, options: RequestOptions = {}): Promise<Run> {
    return this.request<Run>('POST', '/audio/voice-conversions', {
      body: input,
      idempotencyKey: options.idempotencyKey,
      signal: options.signal,
      headers: options.headers
    });
  }

  // ── Compose ─────────────────────────────────────────────────────────────────

  /**
   * Cut clips you have already generated into ONE finished video — the
   * assembly step, and the only call that concatenates media. FREE: nothing
   * generates, and the clips were billed when they were made.
   *
   * Two ways to place audio, and they compose. PER CLIP (`clips[].audio_url`)
   * is the line that belongs to a scene: it moves with that scene through
   * every trim and crossfade, so you never compute an offset. ABSOLUTE
   * (`audio[]`) pins a track to the finished timeline — narration spanning
   * scenes, a music bed at `volume: 0.15, loop: true`, a stinger on a beat.
   *
   * Captions are free and burned on. By default the words are TRANSCRIBED from
   * the cut's own audio — a guess at what was said. If you wrote the lines,
   * pass `captions.text` and the server force-aligns your transcript, so the
   * screen carries the exact wording; pass `captions.words` instead when you
   * already hold timings. The two are mutually exclusive and both are part of
   * the request fingerprint, so changing either renders a new cut.
   *
   * Async — poll {@link waitForRun}. `output.clips` reports where each scene
   * actually LANDED after trims, holds and crossfades.
   */
  composeVideo(input: ComposeVideoRequest, options: RequestOptions = {}): Promise<Run> {
    return this.request<Run>('POST', '/videos/compose', {
      body: input,
      idempotencyKey: options.idempotencyKey,
      signal: options.signal,
      headers: options.headers
    });
  }

  // ── Timelines ───────────────────────────────────────────────────────────────

  /**
   * Store a re-renderable EDIT — the half {@link composeVideo} does not have.
   * compose assembles clips end to end and has no vocabulary for two things on
   * screen at once; a timeline says "this logo sits at 62% width, 8% height, at
   * 40% scale, rotated 3°, from 2.0s to 6.5s, above the footage", stores it,
   * and lets you patch and render it again.
   *
   * `sources[]` names each piece of media once and is stored as the REF, not a
   * resolved URL — a signed upload link expires and a run's output URL is
   * re-minted, so a render months later re-resolves rather than 403ing. Every
   * source is probed BEFORE the timeline exists: an unreadable one is a 422
   * `media_unreadable` naming the first clip that depends on it, not a render
   * that dies three minutes in. FREE.
   */
  createTimeline(input: CreateTimelineRequest, options: Omit<RequestOptions, 'idempotencyKey'> = {}): Promise<Timeline> {
    return this.request<Timeline>('POST', '/videos/timelines', {
      body: input,
      signal: options.signal,
      headers: options.headers
    });
  }

  /**
   * Read a stored timeline: its full manifest and its current `rev`. Call this
   * before {@link updateTimeline} — the rev is the optimistic-concurrency
   * token, and a patch without the current one is refused rather than quietly
   * overwriting another agent's edit.
   */
  getTimeline(timelineId: string, signal?: AbortSignal): Promise<Timeline> {
    return this.request<Timeline>('GET', `/videos/timelines/${encodeURIComponent(timelineId)}`, { signal });
  }

  /** Targeted edits preserve unnamed entities. A stale rev returns 409. */
  patchTimeline(timelineId: string, input: PatchTimelineRequest, options: Omit<RequestOptions, 'idempotencyKey'> = {}): Promise<Timeline> {
    return this.request<Timeline>('PATCH', `/videos/timelines/${encodeURIComponent(timelineId)}`, {
      body: input, signal: options.signal, headers: { ...options.headers, 'If-Match': String(input.rev) },
    });
  }

  /**
   * Replace a timeline's manifest. This is a WHOLE-manifest replace, not a
   * merge: a partial clip list is ambiguous the moment clips are reordered or
   * removed, and you already hold the whole manifest from the read that told
   * you the rev. So {@link getTimeline}, change what you need, send it back.
   *
   * `rev` is required — it travels as `If-Match`. Omitting it is a 428; a stale
   * one is a 409 (re-read and re-apply). Sources are re-probed. Free.
   */
  updateTimeline(timelineId: string, input: UpdateTimelineRequest, options: Omit<RequestOptions, 'idempotencyKey'> = {}): Promise<Timeline> {
    const { rev, ...manifest } = input;
    return this.request<Timeline>('PATCH', `/videos/timelines/${encodeURIComponent(timelineId)}`, {
      body: { ...manifest, rev },
      signal: options.signal,
      headers: { 'If-Match': String(rev), ...(options.headers || {}) }
    });
  }

  /**
   * Render a revision. `preview` (the default) is the SAME compositor at 480p
   * on the short edge — an honest proxy for the final, not a second renderer
   * that can disagree with it — and its bytes are cached by manifest content,
   * so looking at an unchanged revision twice costs one pass and the second
   * run reports `output.cached`. FREE either way.
   *
   * Renders are runs keyed on the revision, so re-rendering an unchanged one
   * dedupes onto the earlier run and a patched manifest is a new one. The
   * render inherits the timeline's project and workspace; neither is named
   * here. Async — poll {@link waitForRun}.
   */
  renderTimeline(timelineId: string, input: RenderTimelineRequest = {}, options: RequestOptions = {}): Promise<Run> {
    return this.request<Run>('POST', `/videos/timelines/${encodeURIComponent(timelineId)}/renders`, {
      body: input,
      idempotencyKey: options.idempotencyKey,
      signal: options.signal,
      headers: options.headers
    });
  }

  /** Every render of one timeline, newest first, each carrying its `rev` and mode. */
  listTimelineRenders(timelineId: string, params: { limit?: number } = {}, signal?: AbortSignal): Promise<ListResponse<Run>> {
    return this.request<ListResponse<Run>>('GET', `/videos/timelines/${encodeURIComponent(timelineId)}/renders`, {
      query: { limit: params.limit },
      signal
    });
  }

  // ── Presets ─────────────────────────────────────────────────────────────────

  /**
   * The published preset library: ready-made multi-step pipelines, runnable by
   * name. Free. Reach for one before assembling the same chain by hand.
   */
  listPresets(signal?: AbortSignal): Promise<ListResponse<Preset>> {
    return this.request<ListResponse<Preset>>('GET', '/presets', { signal });
  }

  /**
   * One preset in full: the flat `inputs[]` list {@link runPreset}'s `inputs`
   * is built from, the cost at defaults, and the unlock price if it is paid.
   * Build the inputs object from THIS — an unknown key is a 400 that names it,
   * and an ambiguous one wants the full `"<node_id>.<param>"` form.
   */
  getPreset(presetId: string, signal?: AbortSignal): Promise<Preset> {
    return this.request<Preset>('GET', `/presets/${encodeURIComponent(presetId)}`, { signal });
  }

  /**
   * Price a published preset BEFORE running it — the exact number
   * {@link runPreset} will charge, from the same estimator the run uses, with
   * a per-node breakdown. Free, and it creates nothing: no copy of the preset
   * is instantiated and no credits are held, so a caller who has never run
   * this preset is quoted the same as one who has run it ten times.
   *
   * Returns a `quote_token` and the `preset_rev` it priced. Pass the token to
   * {@link runPreset} to be charged the number the user was shown; if the
   * inputs or the preset's own revision moved in between, the run answers 409
   * `quote_mismatch` carrying a fresh quote rather than a surprise price.
   *
   * A PAID preset answers 402 `preset_purchase_required` here too — a quote is
   * never issued for a preset the caller could not actually run. Unlocking is
   * a WRITE, so there is no `confirm_purchase` on this call; it belongs on
   * {@link runPreset}.
   */
  estimatePreset(presetId: string, input: EstimatePresetRequest = {}, options: Omit<RequestOptions, 'idempotencyKey'> = {}): Promise<PresetCostEstimate> {
    return this.request<PresetCostEstimate>('POST', `/presets/${encodeURIComponent(presetId)}/estimate`, {
      body: input,
      signal: options.signal,
      headers: options.headers
    });
  }

  /**
   * Run a published preset with your own inputs.
   *
   * Async, and NOT on {@link waitForRun}: a preset run is a CANVAS run, filed
   * under the copy this call instantiates. Poll
   * {@link getUserWorkflowRun} with the `workflowId` AND `runId` the 202
   * carries — {@link getRun} reads the flat run collection and answers 404
   * `run_not_found` for it.
   *
   * A PAID preset bills twice over: the first call returns 402
   * `preset_purchase_required` carrying the unlock price, and you retry with
   * `confirm_purchase: true`. That unlock is ONE TIME — later runs are free of
   * it. Running a preset never touches the author's published graph: your own
   * copy is instantiated once and reused.
   *
   * Price it with {@link estimatePreset} first and pass that call's
   * `quote_token`, so the user is charged the number they were shown.
   */
  runPreset(presetId: string, input: RunPresetRequest = {}, options: Omit<RequestOptions, 'idempotencyKey'> = {}): Promise<PresetRun> {
    return this.request<PresetRun>('POST', `/presets/${encodeURIComponent(presetId)}/runs`, {
      body: input,
      signal: options.signal,
      headers: options.headers
    });
  }

  // ── Canvas workflows ────────────────────────────────────────────────────────

  /**
   * Price one of the account's OWN canvas workflows without running it. Free,
   * creates nothing, charges nothing.
   *
   * The number comes from the same estimator the run itself calls, so a quote
   * and the run that follows cannot disagree. The breakdown is per node and
   * marks the ones already `cached` (free to re-run). Returns a `quote_token`
   * to pass back on the submit, and the `workflow_rev` it priced — an edit to
   * the canvas between quote and run is then caught rather than silently
   * repriced.
   */
  estimateUserWorkflow(workflowId: string, input: EstimateUserWorkflowRequest = {}, options: Omit<RequestOptions, 'idempotencyKey'> = {}): Promise<WorkflowCostEstimate> {
    return this.request<WorkflowCostEstimate>('POST', `/user-workflows/${encodeURIComponent(workflowId)}/estimate`, {
      body: input,
      signal: options.signal,
      headers: options.headers
    });
  }

  /**
   * Run one of the account's OWN canvas workflows — the submit half of
   * {@link estimateUserWorkflow}. BILLS CREDITS.
   *
   * Quote it first, show the user the number, then pass that quote's
   * `quote_token` here so they are charged what they agreed to rather than the
   * live price. The whole page runs unless `selected_node_ids` narrows it to
   * those nodes and their dependencies — the way to redo one branch without
   * re-paying for the rest. Nodes whose inputs have not changed are cached and
   * cost nothing either way; the estimate marks them.
   *
   * Async: the 202 carries `runId` and `totalCostCredits`, and this method
   * echoes the `workflowId` onto it. Poll {@link getUserWorkflowRun} with both
   * — a canvas run is addressed under its workflow, so {@link getRun} reads the
   * flat run collection and answers 404 `run_not_found` for it.
   *
   * NOT {@link runWorkflow}, which runs a PUBLISHED workflow by key. Same noun
   * to a user, two collections underneath.
   */
  async runUserWorkflow(workflowId: string, input: RunUserWorkflowRequest = {}, options: Omit<RequestOptions, 'idempotencyKey'> = {}): Promise<UserWorkflowRun> {
    const run = await this.request<Omit<UserWorkflowRun, 'workflowId'> & { workflowId?: string }>(
      'POST',
      `/user-workflows/${encodeURIComponent(workflowId)}/runs`,
      {
        body: input,
        signal: options.signal,
        headers: options.headers
      }
    );
    // The 202 does not carry the workflow id — but the run cannot be READ
    // without it (a canvas run is addressed under its workflow), so a caller
    // handed only this object would have nothing to poll with. Echoed from the
    // argument, and a server-supplied value wins if the route ever adds one.
    return { workflowId, ...run };
  }

  /**
   * One canvas run node by node: every executed node with its own status,
   * error and output, the `workflowRev` that ran, and the results split into
   * `deliverables` and `intermediates`. Free.
   *
   * A run is addressed UNDER its workflow, so both ids are required — the
   * workflow read is also the access gate.
   */
  getUserWorkflowRun(workflowId: string, runId: string, signal?: AbortSignal): Promise<UserWorkflowRunStatus> {
    return this.request<UserWorkflowRunStatus>(
      'GET',
      `/user-workflows/${encodeURIComponent(workflowId)}/runs/${encodeURIComponent(runId)}`,
      { signal }
    );
  }

  // ── Usage ───────────────────────────────────────────────────────────────────

  /**
   * Credit spend and run counts over a date range, grouped by model (default),
   * capability, or day. Defaults to the last 30 days. Free.
   */
  getUsage(params: GetUsageParams = {}, signal?: AbortSignal): Promise<UsageSummary> {
    return this.request<UsageSummary>('GET', '/usage', {
      query: {
        start_date: params.start_date,
        end_date: params.end_date,
        group_by: params.group_by,
        capability: params.capability,
        team_id: params.team_id
      },
      signal
    });
  }

  // ── Shopify (/v1/shopify; 503 `shopify_unavailable` until it is enabled for the account) ──
  //
  // The merchant's connected store. Reading and proposing change nothing in
  // the store: a proposal is a DRAFT plan with a quote and an `approve_url`.
  // Approving (and releasing a held plan) publishes to the live store, so it
  // takes an API key the merchant created. An OAuth access token is refused
  // with 403 `shopify_approval_required`; `error.payload.approve_url` is the
  // Genfire page where the merchant approves it. Images are what cost credits:
  // quoted on the plan, charged only after approval.

  /** Your connected Shopify stores. Scope `shopify:read`. */
  listShopifyStores(signal?: AbortSignal): Promise<ListResponse<ShopifyStore>> {
    return this.request<ListResponse<ShopifyStore>>('GET', '/shopify/stores', { signal });
  }

  /** Search a store's imported catalog by title (`limit` 1-50, default 20). Use the ids in a plan or campaign. */
  searchShopifyProducts(shopId: string, params: SearchShopifyProductsParams = {}, signal?: AbortSignal): Promise<ShopifyProductList> {
    return this.request<ShopifyProductList>('GET', `/shopify/stores/${encodeURIComponent(shopId)}/products`, {
      query: { query: params.query, limit: params.limit, in_stock_only: params.in_stock_only ? 'true' : undefined },
      signal
    });
  }

  /** One imported product: copy, SEO fields, images and variants. */
  getShopifyProduct(shopId: string, productId: string, signal?: AbortSignal): Promise<ShopifyProductDetail> {
    return this.request<ShopifyProductDetail>('GET', `/shopify/stores/${encodeURIComponent(shopId)}/products/${encodeURIComponent(productId)}`, { signal });
  }

  /**
   * Propose better listings (copy and/or new images) for 1-20 products. Free
   * and rate limited (it writes copy with a model call per product); returns
   * a draft plan with its quote and `approve_url`. Nothing changes in the store
   * until the plan is approved. Scope `shopify:write`.
   */
  proposeShopifyPlan(shopId: string, input: ProposeShopifyPlanRequest, signal?: AbortSignal): Promise<ShopifyPlanProposal> {
    return this.request<ShopifyPlanProposal>('POST', `/shopify/stores/${encodeURIComponent(shopId)}/plans`, { body: input, signal });
  }

  /**
   * Propose a whole promotion as ONE draft plan: listing improvements and
   * images for the promoted products, the discount code, and the social posts
   * that carry it. Same rules as {@link proposeShopifyPlan}.
   */
  proposeShopifyCampaign(shopId: string, input: ProposeShopifyCampaignRequest, signal?: AbortSignal): Promise<ShopifyPlanProposal> {
    return this.request<ShopifyPlanProposal>('POST', `/shopify/stores/${encodeURIComponent(shopId)}/campaigns`, { body: input, signal });
  }

  /** Your plans for a store, newest first (`limit` 1-50, default 20). */
  listShopifyPlans(shopId: string, params: { limit?: number } = {}, signal?: AbortSignal): Promise<ListResponse<ShopifyPlan>> {
    return this.request<ListResponse<ShopifyPlan>>('GET', `/shopify/stores/${encodeURIComponent(shopId)}/plans`, {
      query: { limit: params.limit },
      signal
    });
  }

  /** The store's campaigns: window, discount code and where they posted. */
  listShopifyCampaigns(shopId: string, signal?: AbortSignal): Promise<ListResponse<ShopifyCampaign>> {
    return this.request<ListResponse<ShopifyCampaign>>('GET', `/shopify/stores/${encodeURIComponent(shopId)}/campaigns`, { signal });
  }

  /** Where a plan stands: steps, per-product outcomes, credits and the campaign. */
  getShopifyPlan(planId: string, signal?: AbortSignal): Promise<ShopifyPlan> {
    return this.request<ShopifyPlan>('GET', `/shopify/plans/${encodeURIComponent(planId)}`, { signal });
  }

  /**
   * Approve a draft plan and start it (202). Publishes to the live store, so
   * only an API KEY may call it: an OAuth token gets 403
   * `shopify_approval_required` with `error.payload.approve_url` for the
   * merchant. A plan that posts to social also needs `social:write`.
   */
  approveShopifyPlan(planId: string, signal?: AbortSignal): Promise<ShopifyPlanActionResult> {
    return this.request<ShopifyPlanActionResult>('POST', `/shopify/plans/${encodeURIComponent(planId)}/approve`, { body: {}, signal });
  }

  /**
   * Publish a finished plan that was held for review (a store's first plan is).
   * Same API-key-only rule as {@link approveShopifyPlan}. `queued: false` when
   * it was already released; 409 `shopify_plan_not_held` when nothing is held.
   */
  releaseShopifyPlan(planId: string, signal?: AbortSignal): Promise<ShopifyPlanActionResult> {
    return this.request<ShopifyPlanActionResult>('POST', `/shopify/plans/${encodeURIComponent(planId)}/release`, { body: {}, signal });
  }

  /**
   * Start an approved plan that has not started, or retry the steps whose
   * images were still generating (202, `queued: true`). Never runs a draft,
   * never re-runs finished steps, never charges twice; `queued: false` when
   * there is nothing to do. Any credential may call it.
   */
  runShopifyPlan(planId: string, signal?: AbortSignal): Promise<ShopifyPlanActionResult> {
    return this.request<ShopifyPlanActionResult>('POST', `/shopify/plans/${encodeURIComponent(planId)}/run`, { body: {}, signal });
  }

  /** Discard a draft plan (`POST /shopify/plans/{id}/cancel`). Nothing was changed or charged. */
  discardShopifyPlan(planId: string, signal?: AbortSignal): Promise<ShopifyPlan> {
    return this.request<ShopifyPlan>('POST', `/shopify/plans/${encodeURIComponent(planId)}/cancel`, { body: {}, signal });
  }

  // ── Voice cloning, image tools, virality, credit ledger, feedback, projects ──
  //
  // Every billed tool here has a free `…/estimate-cost` twin that takes the
  // SAME body (scope `models:read`): pass its `quote_token` back as
  // `quote_token` and the charge is capped at the quoted price. The billed
  // calls always send an `Idempotency-Key` — yours, or a fresh one: reuse
  // yours on a retry and the run already started comes back instead of a
  // second charge. Inputs adapt rather than refuse (clamped, defaulted, cut);
  // each change is listed in the run's `output.notes`.

  /** Price {@link createVoice} (flat). Free. */
  estimateVoice(input: CreateVoiceRequest, signal?: AbortSignal): Promise<ToolCostEstimate> {
    return this.request<ToolCostEstimate>('POST', '/audio/voices/estimate-cost', { body: input, signal });
  }

  /**
   * Clone a voice from a recording — a clean 10–60 s sample of one speaker is
   * best. **Billable** (flat); scope `audio:write`. The run's output is a
   * {@link ClonedVoiceOutput}: its `voice_id` (`clone_…`) works as `voice_id`
   * on {@link createSpeech} and {@link createVoiceConversion}, and is listed by
   * {@link listVoices}.
   *
   * Pass `rights_confirmed: true` once the user has said they may clone this
   * voice. Without it the API asks instead of starting a run, and this throws a
   * {@link GenFireApiError} with `code` `confirmation_required`; its `payload`
   * holds the question (`ask_user`). Nothing was started or charged.
   */
  async createVoice(input: CreateVoiceRequest, options: RequestOptions = {}): Promise<Run> {
    const answer = await this.request<Run | ConfirmationRequired>('POST', '/audio/voices', {
      body: input,
      idempotencyKey: keyUnlessInHeaders(options),
      signal: options.signal,
      headers: options.headers
    });
    if (answer.status !== 'confirmation_required') return answer as Run;
    const question = answer as ConfirmationRequired;
    throw new GenFireApiError({ ...question, code: 'confirmation_required', detail: question.ask_user }, 200);
  }

  /** Price {@link expandImage} (flat per image). Free. */
  estimateExpandImage(input: ExpandImageRequest, signal?: AbortSignal): Promise<ToolCostEstimate> {
    return this.request<ToolCostEstimate>('POST', '/images/expand/estimate-cost', { body: input, signal });
  }

  /**
   * Expand an image onto a bigger canvas (outpaint): the picture is kept as it
   * is and new surroundings are painted around it. Give a target
   * `aspect_ratio`, per-side `padding`, or `zoom_out` (1.5 when none is
   * given). **Billable**; scope `images:write`. Capability `image_editing`;
   * the completed run's output is an {@link ExpandImageOutput}.
   */
  expandImage(input: ExpandImageRequest, options: RequestOptions = {}): Promise<Run> {
    return this.request<Run>('POST', '/images/expand', {
      body: input,
      idempotencyKey: keyUnlessInHeaders(options),
      signal: options.signal,
      headers: options.headers
    });
  }

  /** Price {@link createCharacterSheet}. Free. */
  estimateCharacterSheet(input: CreateCharacterSheetRequest, signal?: AbortSignal): Promise<ToolCostEstimate> {
    return this.request<ToolCostEstimate>('POST', '/images/character-sheets/estimate-cost', { body: input, signal });
  }

  /**
   * Draw one character sheet (close-up, rear and front views on grey,
   * 1536x1024) of any character, from up to 8 reference `image_urls` and/or a
   * `description` — at least one of the two. **Billable**; scope
   * `images:write`. Returns a standard image run.
   */
  createCharacterSheet(input: CreateCharacterSheetRequest, options: RequestOptions = {}): Promise<Run> {
    return this.request<Run>('POST', '/images/character-sheets', {
      body: input,
      idempotencyKey: keyUnlessInHeaders(options),
      signal: options.signal,
      headers: options.headers
    });
  }

  /** Price {@link createCameraAngles}: one image edit per angle. Free. */
  estimateCameraAngles(input: CreateCameraAnglesRequest, signal?: AbortSignal): Promise<ToolCostEstimate> {
    return this.request<ToolCostEstimate>('POST', '/images/camera-angles/estimate-cost', { body: input, signal });
  }

  /**
   * The same scene from other camera positions: 1–8 `angles` in plain words,
   * or `count` of the standard ones (4 by default). **Billable** per angle;
   * scope `images:write`. Returns a BATCH (one image run per angle, in the
   * order of `angles`): follow it with {@link waitForBatch} and
   * {@link listBatchItems}.
   */
  createCameraAngles(input: CreateCameraAnglesRequest, options: RequestOptions = {}): Promise<CameraAnglesBatch> {
    return this.request<CameraAnglesBatch>('POST', '/images/camera-angles', {
      body: input,
      idempotencyKey: keyUnlessInHeaders(options),
      signal: options.signal,
      headers: options.headers
    });
  }

  /** Price {@link predictVirality} by `video_url` (measured) or `duration_seconds`, and `mode`. Free. */
  estimateVirality(input: EstimateViralityRequest, signal?: AbortSignal): Promise<ToolCostEstimate> {
    return this.request<ToolCostEstimate>('POST', '/videos/virality/estimate-cost', { body: input, signal });
  }

  /**
   * Predict how likely a short video is to travel on a `platform`: a 0–100
   * score, the hook, where viewers drop off and what to fix first.
   * **Billable**; scope `videos:write`. Async: returns a Run (capability
   * `video_analysis`); wait with {@link waitForRun}, then read `run.output`
   * as a {@link ViralityOutput}.
   */
  predictVirality(input: PredictViralityRequest, options: RequestOptions = {}): Promise<Run> {
    return this.request<Run>('POST', '/videos/virality', {
      body: input,
      idempotencyKey: keyUnlessInHeaders(options),
      signal: options.signal,
      headers: options.headers
    });
  }

  /**
   * The credit ledger, newest first: charges, refunds, purchases, grants,
   * subscription credits and adjustments, each with the balance after it.
   * `credits` is signed (negative = spent). Pass `next_cursor` back as
   * `cursor` for the next page; `team_id` reads a workspace pool's ledger.
   * Free; scope `credits:read`.
   */
  listTransactions(params: ListCreditTransactionsParams = {}, signal?: AbortSignal): Promise<CreditTransactionList> {
    return this.request<CreditTransactionList>('GET', '/credits/transactions', {
      query: { limit: params.limit, cursor: params.cursor, team_id: params.team_id },
      signal
    });
  }

  /** Send feedback, a bug report or a feature request to the Genfire team. Free; scope `account:read`. */
  sendFeedback(input: SendFeedbackRequest, options: Omit<RequestOptions, 'idempotencyKey'> = {}): Promise<Feedback> {
    return this.request<Feedback>('POST', '/feedback', { body: input, signal: options.signal, headers: options.headers });
  }

  /**
   * Tell Genfire that something you needed was not possible (an agent's
   * "no tool for this"). Free, no effect on the account; scope `account:read`.
   */
  reportCapabilityGap(input: ReportCapabilityGapRequest, options: Omit<RequestOptions, 'idempotencyKey'> = {}): Promise<CapabilityGapReceipt> {
    return this.request<CapabilityGapReceipt>('POST', '/capability-gaps', { body: input, signal: options.signal, headers: options.headers });
  }

  /**
   * Rename a project, set its creative `brief`, or move it under another
   * project (`parent_id`; null for the top level). Scope `projects:write`.
   */
  updateProject(projectId: string, input: UpdateProjectRequest, options: Omit<RequestOptions, 'idempotencyKey'> = {}): Promise<Project> {
    return this.request<Project>('PATCH', `/projects/${encodeURIComponent(projectId)}`, {
      body: input,
      signal: options.signal,
      headers: options.headers
    });
  }

  /**
   * Delete a project (its folders go with it) or a folder (its sub-folders
   * move up one level). Media filed in it are never deleted. Scope `projects:write`.
   */
  deleteProject(projectId: string, options: Omit<RequestOptions, 'idempotencyKey'> = {}): Promise<DeletedProject> {
    return this.request<DeletedProject>('DELETE', `/projects/${encodeURIComponent(projectId)}`, {
      signal: options.signal,
      headers: options.headers
    });
  }
}

/**
 * The brand is "Genfire", so `GenfireClient` is the name to import. The
 * original `GenFireClient` spelling stays exported so existing code keeps
 * working; new code and the docs use the correctly cased name.
 */
export const GenfireClient = GenFireClient;
export type GenfireClient = GenFireClient;
export type GenfireClientConfig = GenFireClientConfig;

// ── Run lifecycle + exports (WS5) ───────────────────────────────────────────

/**
 * The caller's key, or a fresh one unless the caller already set an
 * `Idempotency-Key` header (theirs wins).
 */
function keyUnlessInHeaders(options: RequestOptions): string | undefined {
  if (options.idempotencyKey) return options.idempotencyKey;
  const inHeaders = Object.keys(options.headers || {}).some((h) => h.toLowerCase() === 'idempotency-key');
  return inHeaders ? undefined : newIdempotencyKey();
}

/** A fresh Idempotency-Key for calls that need one (exports are free, so a new key per call is safe). */
function newIdempotencyKey(): string {
  const uuid = (globalThis as any).crypto?.randomUUID?.();
  return typeof uuid === 'string' ? uuid : `gf_${Date.now()}_${Math.random().toString(36).slice(2)}`;
}

export interface DeletedRun {
  id: string;
  object: 'run';
  deleted: true;
  outputs_deleted: number;
  resources_deleted: number;
}

export type InterchangeFormat = 'fcpxml' | 'xmeml' | 'otio' | 'edl';
export type ProExportFormat = 'prores_422_hq' | 'dnxhr_hq' | 'wav' | 'png_sequence' | 'tiff_sequence' | 'psd';

export interface TimelineExportRequest {
  /** Default: all four. */
  formats?: InterchangeFormat[];
  /** Bundle source media in media/ (default true). */
  include_media?: boolean;
}

export interface ProExportRequest {
  format: ProExportFormat;
  /** A finished run whose media to export (all formats except psd). */
  run_id?: string;
  /** Or an https media URL. */
  source_url?: string;
  /** psd only. */
  layer_project_id?: string;
  /** Image sequences only. */
  fps?: number;
}

export interface ExportFormat {
  id: string;
  object: 'export_format';
  kind: 'pro' | 'timeline_interchange';
  label: string;
  extension: string;
  content_type: string;
  source: string;
  credits: number;
}

// ── Shopify (/v1/shopify; 503 `shopify_unavailable` until it is enabled for the account) ──

export type ShopifyPlanStatus = 'draft' | 'approved' | 'executing' | 'completed' | 'failed' | 'cancelled';
export type ShopifyCampaignStatus = 'draft' | 'scheduled' | 'live' | 'ended' | 'cancelled';
export type ShopifyStepOutcome = 'published' | 'held' | 'skipped' | 'conflict' | 'failed';

export interface ShopifyStore {
  object: 'shopify_store';
  shop_id: string;
  shop_domain: string;
  status: string;
  /** The store must be reconnected in Genfire before anything can run against it. */
  needs_reconnect: boolean;
  last_sync_at: string | null;
}

export interface SearchShopifyProductsParams {
  /** Match product titles containing this. */
  query?: string;
  /** 1-50, default 20. */
  limit?: number;
  /** Only products that can be sold now. */
  in_stock_only?: boolean;
}

export interface ShopifyProductRow {
  object: 'shopify_product';
  product_id: string;
  title: string;
  status: string;
  product_type: string | null;
  total_inventory: number | null;
  /** The first variant's price. */
  price: string | null;
  image_url: string | null;
}

export interface ShopifyProductList {
  object: 'list';
  data: ShopifyProductRow[];
  has_more: boolean;
}

export interface ShopifyProductDetail extends ShopifyProductRow {
  description_html: string | null;
  vendor: string | null;
  tags: string[];
  seo_title: string | null;
  seo_description: string | null;
  images: Array<{ url: string; alt: string | null }>;
  variants: Array<{ title: string; sku: string | null; price: string | null; available: boolean; inventory: number | null }>;
  updated_at: string | null;
}

export interface ProposeShopifyPlanRequest {
  /** 1-20 product ids from the imported catalog. */
  product_ids: string[];
  /** Direction for the copy and the images. */
  instruction?: string;
  /** New images per product, 0-4 (default 0). Images are what cost credits. */
  images_per_product?: number;
  /** `false` = images only; the listing text stays as it is. Default true. */
  improve_copy?: boolean;
}

export interface ProposeShopifyCampaignRequest {
  name: string;
  /** Products to promote (and improve, unless `improve_copy: false` and no images). */
  product_ids?: string[];
  /** Whole-number percent off, 1-100. */
  discount_percent?: number;
  /** The discount applies to every product in the store. */
  store_wide?: boolean;
  /** ISO 8601. */
  starts_at?: string;
  /** ISO 8601. */
  ends_at?: string;
  applies_once_per_customer?: boolean;
  /** Default true. */
  improve_copy?: boolean;
  /** 0-4 per promoted product. */
  images_per_product?: number;
  instruction?: string;
  /** Connected social accounts: `"platform:accountId"` or a bare platform (`"instagram"`). */
  post_to?: string[];
  /** The discount code is added to it. */
  caption?: string;
  /** ISO 8601; default: when the promotion starts. */
  scheduled_at?: string;
  /** Genfire-hosted images to post besides the generated ones. */
  extra_image_urls?: string[];
}

/** What proposeShopifyPlan / proposeShopifyCampaign return (201): a DRAFT plan and its quote. */
export interface ShopifyPlanProposal {
  object: 'shopify_plan';
  plan_id: string;
  status: ShopifyPlanStatus;
  /** A store's first plan: everything is generated and charged, nothing publishes until it is released. */
  hold_for_review: boolean;
  products: Array<{ product_id: string; title: string; changed_fields: string[]; images: number; rationale: string }>;
  /** Images the plan will generate after approval. */
  images: number;
  estimated_credits: number;
  /** Hard ceiling: the plan never spends more. */
  credit_ceiling: number;
  campaign?: {
    name: string;
    starts_at: string;
    ends_at: string | null;
    discount: { percentage: number; code: string; applies_to: string } | null;
    posts: { accounts: string[]; caption: string; scheduled_at: string } | null;
  };
  /** Requested ids that are not in the imported catalog. */
  skipped_unknown_ids?: string[];
  notes?: string[];
  /** Where the merchant reviews and approves the plan in Genfire. */
  approve_url: string;
}

export interface ShopifyStepResult {
  product_id: string;
  outcome: ShopifyStepOutcome;
  published_fields: string[];
  /** Generated image URLs (what a held step publishes on release). */
  images?: string[];
  images_attached: number;
  error?: string;
}

/** Where a plan stands (getShopifyPlan, listShopifyPlans, discardShopifyPlan). */
export interface ShopifyPlan {
  object: 'shopify_plan';
  plan_id: string;
  status: ShopifyPlanStatus;
  hold_for_review: boolean;
  released: boolean;
  steps_total: number;
  steps_done: number;
  published: number;
  held_for_review: number;
  conflicts: number;
  failed: number;
  credits_spent: number;
  credit_ceiling: number;
  error?: string;
  results: ShopifyStepResult[];
  campaign?: {
    name: string;
    campaign_id: string | null;
    discount_code: string | null;
    discount_created: boolean;
    outcome: {
      status: 'done' | 'partial' | 'failed' | 'waiting';
      posts: Array<{ account: string; post_id: string; scheduled_at: string }>;
      skipped: Array<{ account: string; reason: string }>;
      error?: string;
    } | null;
  };
  /** Set while the plan is a draft. */
  approve_url: string | null;
  created_at: string;
}

/** approveShopifyPlan / releaseShopifyPlan / runShopifyPlan: the plan, and whether a run was queued. */
export interface ShopifyPlanActionResult extends ShopifyPlan {
  queued: boolean;
}

export interface ShopifyCampaign {
  object: 'shopify_campaign';
  campaign_id: string;
  name: string;
  status: ShopifyCampaignStatus;
  starts_at: string;
  ends_at: string | null;
  /** How many products it promotes. */
  products: number;
  discount: { code: string; percentage: number } | null;
  posted_to: string[];
  plan_id: string | null;
}

// ── Voice cloning, image tools, virality, credit ledger, feedback, projects ──

/** What a tool's `…/estimate-cost` returns: the credits, and a `quote_token` for the paired submit. */
export interface ToolCostEstimate extends PriceQuote {
  object: 'cost_estimate';
  capability: string;
}

/** Body of {@link GenFireClient.createVoice} (and {@link GenFireClient.estimateVoice}). */
export interface CreateVoiceRequest extends TeamBillable, Quotable {
  /** The recording to clone: a clean 10–60 s sample of one speaker is best. An https URL or an upload `asset_url`. */
  audio_url: string;
  /** What to call the voice. Default "Voice YYYY-MM-DD"; cut to 100 characters. */
  name?: string;
  /** What the sample says, word for word (optional; helps the clone). Cut to 2,000 characters. */
  reference_text?: string;
  /**
   * `true` once the user has said this is their own voice, or that they have
   * the speaker's permission. {@link GenFireClient.createVoice} starts nothing
   * without it; pricing does not need it.
   */
  rights_confirmed?: boolean;
}

/** A 200 answer that asks instead of acting: nothing was started or charged. */
export interface ConfirmationRequired {
  status: 'confirmation_required';
  /** What needs confirming, e.g. `voice_rights`. */
  reason: string;
  /** The question to put to the user. */
  ask_user: string;
  next_step?: string;
}

/** `output` of a completed voice-cloning run. */
export interface ClonedVoiceOutput {
  /** `clone_…` — pass as `voice_id` to createSpeech or createVoiceConversion. */
  voice_id: string;
  name: string;
  provider: 'cloned';
  preview_url: string | null;
  sample_seconds: number | null;
  /** What the API adapted (a name cut, a default applied, …). */
  notes: string[];
}

/** Where the original sits on an expanded canvas. */
export type ExpandAnchor = 'center' | 'top' | 'bottom' | 'left' | 'right';

/** Room to add per side: pixels when > 1, a fraction of that side when 0 < v <= 1. */
export interface ExpandPadding {
  top?: number;
  right?: number;
  bottom?: number;
  left?: number;
}

/** Body of {@link GenFireClient.expandImage} (and its estimate). */
export interface ExpandImageRequest extends TeamBillable, Quotable {
  /** The picture to expand. An https URL, an upload `asset_url` or a completed run id. */
  image_url: string;
  /** Target shape as `W:H`, e.g. `16:9`. */
  aspect_ratio?: string;
  padding?: ExpandPadding;
  /** Default `center`. */
  anchor?: ExpandAnchor | (string & {});
  /** 1.05–3. Default 1.5 when neither `aspect_ratio` nor `padding` is given. */
  zoom_out?: number;
  /** What the new surroundings should show (optional). */
  prompt?: string;
}

/** `output` of a completed expand run. */
export interface ExpandImageOutput {
  images: Array<{ url: string; width: number; height: number }>;
  image_url: string;
  canvas: { width: number; height: number };
  /** Where the original picture sits on the new canvas. */
  original: { x: number; y: number; width: number; height: number };
  notes: string[];
}

/** Body of {@link GenFireClient.createCharacterSheet}: reference images and/or a description (at least one). */
export interface CreateCharacterSheetRequest extends TeamBillable, ProjectFileable, Quotable {
  /** Up to 8 reference images of the character. */
  image_urls?: string[];
  /** One reference image (same as a one-item `image_urls`). */
  image_url?: string;
  /** Who the character is and how they look; up to 2,000 characters. */
  description?: string;
  /** Anything else the sheet must get right; up to 600 characters. */
  notes?: string;
  /** Default `medium`. */
  quality?: 'low' | 'medium' | 'high' | (string & {});
}

/** Body of {@link GenFireClient.createCameraAngles} (and its estimate). */
export interface CreateCameraAnglesRequest extends TeamBillable, Quotable {
  /** The scene to re-shoot. An https URL, an upload `asset_url` or a completed run id. */
  image_url: string;
  /** 1–8 camera positions in plain words, e.g. "low angle from the left". Default: 4 standard angles. */
  angles?: string[];
  /** How many standard angles (1–8) when `angles` is omitted. */
  count?: number;
}

/** What {@link GenFireClient.createCameraAngles} returns: the batch (one image run per angle) and the angles, in item order. */
export interface CameraAnglesBatch extends BatchWithItems {
  angles: string[];
}

export type ViralityPlatform = 'tiktok' | 'reels' | 'shorts' | 'youtube' | 'general';
export type ViralityLevel = 'low' | 'medium' | 'high';

/** Body of {@link GenFireClient.predictVirality}. Give the video as `video_url` (or `youtube_url`). */
export interface PredictViralityRequest extends TeamBillable, Quotable {
  /** The video: an https URL, an upload `asset_url` or a completed run id. */
  video_url?: string;
  /** A YouTube link (alias of `video_url`). */
  youtube_url?: string;
  /** Default `general`. */
  platform?: ViralityPlatform | (string & {});
  /** What the video is for, e.g. "drive app installs". */
  goal?: string;
  /** `glance` (default, quick) or `deep`. */
  mode?: 'glance' | 'deep' | (string & {});
}

/** Body of {@link GenFireClient.estimateVirality}: the video (measured) or its length, and the mode. */
export interface EstimateViralityRequest {
  video_url?: string;
  youtube_url?: string;
  duration_seconds?: number;
  mode?: 'glance' | 'deep' | (string & {});
}

/** `output` of a completed virality run. */
export interface ViralityOutput {
  /** 0–100. */
  score: number;
  verdict: ViralityLevel;
  hook: {
    /** 0–10. */
    strength: number;
    read: string;
    spoken?: string | null;
    on_screen_text?: string | null;
    fix: string;
  };
  retention_risks: Array<{ at_seconds: number; risk: string; severity: ViralityLevel; fix: string }>;
  strengths: string[];
  suggestions: string[];
  /** Each 0–10. */
  rubric: { hook: number; payoff: number; standalone: number; novelty: number; energy: number };
  platform: string;
  duration_seconds: number | null;
  notes?: string[];
}

export type CreditTransactionType = 'charge' | 'refund' | 'purchase' | 'grant' | 'subscription' | 'adjustment';

/** One ledger row. */
export interface CreditTransaction {
  id: string;
  created_at: string;
  type: CreditTransactionType | (string & {});
  /** Signed: negative = spent. */
  credits: number;
  balance_after: number | null;
  description: string;
  run_id: string | null;
  operation: string | null;
}

export interface ListCreditTransactionsParams {
  /** 1–100, default 20. */
  limit?: number;
  /** A previous page's `next_cursor`. */
  cursor?: string;
  /** A workspace (team) pool's ledger instead of your own. */
  team_id?: string;
}

export interface CreditTransactionList {
  object: 'list';
  data: CreditTransaction[];
  has_more: boolean;
  next_cursor: string | null;
}

export type FeedbackCategory = 'bug' | 'feature' | 'billing' | 'general';

export interface SendFeedbackRequest {
  /** Up to 10,000 characters. */
  message: string;
  /** Default `general`. */
  category?: FeedbackCategory | (string & {});
  /** Up to 200 characters; taken from the message when omitted. */
  subject?: string;
  /** The run this is about, if any. */
  run_id?: string;
  /** Where it was sent from, e.g. your app's name. */
  source?: string;
}

export interface Feedback {
  id: string;
  object: 'feedback';
  status: 'open' | (string & {});
  created_at: string;
}

export interface ReportCapabilityGapRequest {
  /** What was needed and not possible; up to 2,048 characters. */
  context: string;
  /** The tool or call that fell short, if any. */
  tool?: string;
}

export interface CapabilityGapReceipt {
  recorded: true;
}

/** A project (filing folder) as the /v1/projects routes return it. */
export interface Project {
  id: string;
  object: 'project';
  name: string;
  description: string | null;
  /** The project's creative brief. */
  brief: string | null;
  /** Set on a folder: the project (or folder) it sits in. */
  parent_id: string | null;
  is_folder: boolean;
  cover_url: string | null;
  team_id: string | null;
  /** Your role on it: `owner` when you created it. */
  role: string | null;
  item_count: number;
  items?: Array<{
    asset_id: string;
    asset_type: 'video' | 'image' | 'audio' | 'element';
    title: string;
    url: string | null;
    thumbnail_url: string | null;
    added_at: string | null;
  }>;
  created_at: string | null;
  updated_at: string | null;
}

/** Body of {@link GenFireClient.updateProject}: at least one field. */
export interface UpdateProjectRequest {
  name?: string;
  brief?: string;
  /** Move it under this project; null (or empty) for the top level. */
  parent_id?: string | null;
}

export interface DeletedProject {
  id: string;
  object: 'project';
  deleted: true;
}

export * from './webhooks.js';
export * from './clips.js';
export * from './employees.js';
