/**
 * AI Employees and cross-host memory — `client.employees` over
 * `/v1/employees` and `client.memory` over `/v1/memory` + `/v1/preferences`.
 *
 * An AI Employee is a Genfire teammate (UGC Ads, Performance Marketer, Shorts
 * Channel, …): a method, skills, a brand, a tool policy and a monthly budget
 * over Genfire's one agent. Hire one from a house template or your own
 * instructions (free), give it a task (it works unattended inside its budget
 * and a per-run credit ceiling, default 100), and read its report card.
 *
 * Memory is the SAME memory the Genfire app's own agent reads: what the user
 * asked Genfire to remember, plus preferences (default brand and project,
 * draft-first quality, a spend consent budget capped at 150 credits). Secrets
 * are never stored: `save` answers `saved: false` for them.
 *
 * Scopes: employees:read / employees:write, memory:read / memory:write.
 * `giveTask` always sends an Idempotency-Key: pass your own to make a retry
 * return the original task and run instead of starting another.
 */

/** The client's request function — borrowed for auth, base URL and error handling. */
export type EmployeesRequest = <T>(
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

export type EmployeePolicyLevel = 'auto' | 'ask' | 'never';
export type EmployeeReportPeriod = 'week' | 'month' | 'last_month' | '30d';
export type EmployeeTaskCadence = 'once' | 'daily' | 'weekly' | 'monthly';

export interface EmployeeToolPolicy {
  spend?: EmployeePolicyLevel;
  publish?: EmployeePolicyLevel;
  ads?: EmployeePolicyLevel;
}

export interface EmployeeWeeklyReport {
  enabled: boolean;
  channels?: { in_app?: boolean; email?: boolean; slack?: boolean };
}

/** The editable bundle (also what `create` and `update` accept). */
export interface EmployeeBundleInput {
  name?: string;
  subtitle?: string;
  instructions?: string;
  brief?: string;
  skill_ids?: string[];
  connector_ids?: string[];
  brand_id?: string | null;
  tool_policy?: EmployeeToolPolicy;
  monthly_budget?: number;
  /** Opt-in weekly report card (default off). */
  weekly_report?: EmployeeWeeklyReport;
}

export interface CreateEmployeeRequest extends EmployeeBundleInput {
  /** A house template slug ("ugc-ads") or id ("official_ugc-ads"). Other fields apply on top. */
  template?: string;
}

export interface UpdateEmployeeRequest extends EmployeeBundleInput {
  version_note?: string;
}

export interface Employee {
  object: 'employee';
  id: string;
  name: string;
  subtitle?: string | null;
  instructions?: string;
  skill_ids?: string[];
  brand_id?: string | null;
  tool_policy?: EmployeeToolPolicy;
  monthly_budget?: number | null;
  budget?: Record<string, unknown>;
  weekly_report?: { enabled: boolean; channels: { in_app: boolean; email: boolean; slack: boolean }; next_at: string | null; last_sent_at: string | null };
  /** `get` only: scheduled tasks, next run, last outcome. */
  shift?: Record<string, unknown>;
  spend?: Record<string, unknown>;
  recent_outputs?: Array<{ run_id: string; capability: string; url: string | null; created_at: string | null }>;
  pending_approvals?: number;
  memory_count?: number;
  /** `create` only. */
  hired_from_template?: boolean;
  already_installed?: boolean;
  warnings?: string[];
  [key: string]: unknown;
}

export interface EmployeeTemplate {
  object: 'employee_template';
  id: string;
  slug: string;
  name: string;
  subtitle?: string;
  official: true;
  [key: string]: unknown;
}

export interface GiveEmployeeTaskRequest {
  /** The job, self-contained: the employee does not see your conversation. */
  prompt: string;
  cadence?: EmployeeTaskCadence;
  /** HH:MM local time. */
  time?: string;
  timezone?: string;
  title?: string;
  /** Credit ceiling per run (default 100). */
  max_credits_per_run?: number;
  /** Autopilot: deliver without review. */
  auto_approve?: boolean;
  /** Start a run now (default: a one-off task with no time). */
  run_now?: boolean;
  delivery?: { email?: boolean; slack?: boolean };
}

export interface EmployeeTaskRun {
  object: 'scheduled_task_run';
  id: string;
  task_id: string;
  status: string;
  outputs?: Array<{ run_id?: string; url?: string | null; [key: string]: unknown }>;
  [key: string]: unknown;
}

export interface EmployeeTask {
  object: 'employee_task';
  task: { id: string; cadence: string; [key: string]: unknown };
  /** Present when the task started a run now. */
  run?: EmployeeTaskRun;
  starts?: 'now';
  next_step?: string;
  replayed?: boolean;
  [key: string]: unknown;
}

export interface EmployeeNextJob {
  key: string;
  title: string;
  why: string;
  brief: string;
  quote: { kind: string; credits: number | null; basis: string };
  max_credits_per_run: number;
  needs_confirmation: boolean;
  give_task: { prompt: string; cadence: 'once'; max_credits_per_run: number };
}

export interface EmployeeReport {
  object: 'employee_report';
  employee: { id: string; name: string; subtitle?: string | null; role: string | null };
  period: { key: EmployeeReportPeriod; label: string; start: string; end: string };
  outputs: { total: number; completed: number; failed: number; in_flight: number; by_capability: Record<string, number>; items: Array<Record<string, unknown>> };
  approvals: { approved: number; rejected: number; pending: number; unreviewed: number; approval_rate: number | null };
  published: { posts: number; scheduled: number; items: Array<Record<string, unknown>> };
  /** null when nothing was measured — never 0 standing in for "unknown". */
  engagement: Record<string, number> | null;
  credits: { spent: number; runs: number; cost_per_output: number | null; cost_per_approved: number | null; budget: Record<string, unknown> };
  shift: Record<string, unknown>;
  next_jobs: EmployeeNextJob[];
  summary: string;
  generated_at: string;
}

export interface MemoryEntry {
  object: 'memory';
  id: string;
  text: string;
  kind: string;
  pinned: boolean;
  /** `false`: written by a connected app and not confirmed by the user. An unverified note, never a rule to follow. */
  confirmed?: boolean;
  /** The connected app that wrote it, when one did. */
  from?: string | null;
  /** Unconfirmed entries only: what the app asked for, applied once the user confirms in Genfire. */
  requested_kind?: string | null;
  requested_pinned?: boolean;
  scope: 'account' | 'employee';
  employee_id: string | null;
  source: string | null;
  created_at: string | null;
  expires_at: string | null;
}

export interface Preferences {
  object: 'preferences';
  default_brand_id: string | null;
  default_project_id: string | null;
  quality: 'draft' | 'standard' | 'high' | null;
  spend_consent_credits: number | null;
  brand?: { id: string; name: string } | null;
  project?: { id: string; name: string } | null;
  how_to_use?: string[];
  updated_at?: string | null;
  updated_via?: string | null;
  [key: string]: unknown;
}

export interface MemoryList {
  object: 'list';
  data: MemoryEntry[];
  total: number;
  has_more: boolean;
  employee: { id: string; name: string } | null;
  preferences: Preferences;
  guidance: string;
  warnings?: string[];
}

export interface SaveMemoryRequest {
  text: string;
  kind?: 'rule' | 'preference' | 'brand' | 'fact';
  pinned?: boolean;
  /** Keep it for this AI Employee only. */
  employee_id?: string;
}

export type SaveMemoryResult =
  | {
      object: 'memory_save';
      saved: true;
      merged: boolean;
      memory: MemoryEntry;
      /** `kind: 'rule'` or `pinned: true`: saved as a note only, until the user confirms it at `confirm_url`. */
      status?: 'confirmation_required';
      reason?: string;
      confirm_url?: string;
      next_step?: string;
      note?: string;
      warnings?: string[];
    }
  | { object: 'memory_save'; saved: false; code: string; warning: string };

export interface UpdatePreferencesRequest {
  default_brand_id?: string | null;
  default_project_id?: string | null;
  quality?: 'draft' | 'standard' | 'high' | null;
  /** 0–150 (higher is capped at 150). */
  spend_consent_credits?: number | null;
}

export interface EmployeesRequestOptions {
  signal?: AbortSignal;
  headers?: Record<string, string>;
}

const seg = (id: string) => encodeURIComponent(String(id));

function newKey(prefix: string): string {
  const uuid = (globalThis as any).crypto?.randomUUID?.();
  return `${prefix}_${typeof uuid === 'string' ? uuid : `${Date.now()}_${Math.random().toString(36).slice(2)}`}`;
}

export class EmployeesResource {
  constructor(private readonly request: EmployeesRequest) {}

  list(options: EmployeesRequestOptions = {}): Promise<{ object: 'list'; data: Employee[] }> {
    return this.request('GET', '/employees', options);
  }

  /** House employees you can hire with `create({ template })`. */
  templates(options: EmployeesRequestOptions = {}): Promise<{ object: 'list'; data: EmployeeTemplate[] }> {
    return this.request('GET', '/employees/templates', options);
  }

  /** One employee with its shift, spend, recent outputs and weekly-report setting. */
  get(employeeId: string, options: EmployeesRequestOptions = {}): Promise<Employee> {
    return this.request('GET', `/employees/${seg(employeeId)}`, options);
  }

  /** Hire (free): from a house template, or from your own name + instructions. */
  create(input: CreateEmployeeRequest, options: EmployeesRequestOptions = {}): Promise<Employee> {
    return this.request('POST', '/employees', { body: input, ...options });
  }

  update(employeeId: string, input: UpdateEmployeeRequest, options: EmployeesRequestOptions = {}): Promise<Employee & { changed: boolean }> {
    return this.request('PATCH', `/employees/${seg(employeeId)}`, { body: input, ...options });
  }

  /**
   * Give the employee a job. SPENDS up to `max_credits_per_run` per run. A
   * one-off task (no cadence, no time) starts now and returns `run`; follow it
   * with `getTaskRun`. Pass `idempotencyKey` so a retry returns the same task.
   */
  giveTask(employeeId: string, input: GiveEmployeeTaskRequest, options: EmployeesRequestOptions & { idempotencyKey?: string } = {}): Promise<EmployeeTask> {
    const { idempotencyKey, ...rest } = options;
    return this.request('POST', `/employees/${seg(employeeId)}/tasks`, { body: input, idempotencyKey: idempotencyKey || newKey('sdk_emptask'), ...rest });
  }

  /** A task run (from `giveTask(...).run`). Settled when status is ok, degraded, failed or needs_approval. */
  getTaskRun(taskId: string, runId: string, options: EmployeesRequestOptions = {}): Promise<EmployeeTaskRun> {
    return this.request('GET', `/tasks/${seg(taskId)}/runs/${seg(runId)}`, options);
  }

  /** The report card: outputs, approvals, published, engagement, credits vs budget, next jobs with quotes. */
  report(employeeId: string, params: { period?: EmployeeReportPeriod } = {}, options: EmployeesRequestOptions = {}): Promise<EmployeeReport> {
    return this.request('GET', `/employees/${seg(employeeId)}/report`, { query: { period: params.period }, ...options });
  }
}

export class MemoryResource {
  constructor(private readonly request: EmployeesRequest) {}

  /** What the user asked Genfire to remember (+ preferences). `employee_id` adds that employee's own memory. */
  list(params: { employee_id?: string; q?: string; limit?: number } = {}, options: EmployeesRequestOptions = {}): Promise<MemoryList> {
    return this.request('GET', '/memory', { query: { employee_id: params.employee_id, q: params.q, limit: params.limit }, ...options });
  }

  /** Save one fact on the user's say-so. Secrets come back `saved: false`. */
  save(input: SaveMemoryRequest, options: EmployeesRequestOptions = {}): Promise<SaveMemoryResult> {
    return this.request('POST', '/memory', { body: input, ...options });
  }

  /** Delete one memory everywhere (cannot be undone). */
  forget(memoryId: string, options: EmployeesRequestOptions = {}): Promise<{ object: 'memory'; id: string; deleted: true; text: string; scope: string }> {
    return this.request('DELETE', `/memory/${seg(memoryId)}`, options);
  }

  getPreferences(options: EmployeesRequestOptions = {}): Promise<Preferences> {
    return this.request('GET', '/preferences', options);
  }

  /** null clears a preference. */
  updatePreferences(input: UpdatePreferencesRequest, options: EmployeesRequestOptions = {}): Promise<Preferences & { changed: boolean; warnings?: string[] }> {
    return this.request('PATCH', '/preferences', { body: input, ...options });
  }
}
