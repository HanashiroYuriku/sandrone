/**
 * Shared API contracts, matching docs/API-CONTRACT.md (the Seleniasync API contract, as
 * implemented by the ayaka backend). Every feature module builds on them.
 */

export type SortDirection = "asc" | "desc";

export interface SortParam {
  /** Column/field id the backend sorts by. */
  id: string;
  desc: boolean;
}

/** Query params for any server-side paginated list. */
export interface ListParams {
  /** 1-based page index. */
  page: number;
  pageSize: number;
  search?: string;
  sort?: SortParam[];
  /** Multi-select filters keyed by field, e.g. `{ status: ["active", "draft"] }`. */
  filters?: Record<string, string[]>;
}

/** `status` of every response: "SUCCESS", or an error kind such as "UNPROCESSABLE_ENTITY". */
export type ApiStatus =
  | "SUCCESS"
  | "BAD_REQUEST"
  | "UNAUTHORIZED"
  | "FORBIDDEN"
  | "DATA_NOT_FOUND"
  | "METHOD_NOT_ALLOWED"
  | "DATA_CONFLICT"
  | "PAYLOAD_TOO_LARGE"
  | "UNPROCESSABLE_ENTITY"
  | "TOO_MANY_REQUESTS"
  | "SERVER_ERROR"
  | "SERVICE_UNAVAILABLE";

/** Counters of a paginated list, sent as `meta` next to `data`. */
export interface PaginationMeta {
  totalRecords: number;
  totalPages: number;
  /** 1-based. */
  currentPage: number;
  pageSize: number;
  hasNext: boolean;
  hasPrevious: boolean;
}

/** Every response: `{ status, message, data?, meta?, errorField?, requestId? }`. */
export interface ApiEnvelope<T = unknown> {
  status: ApiStatus | (string & {});
  message: string;
  data?: T;
  meta?: PaginationMeta;
  /** Validation errors: one message per field, keyed by the request's field names. */
  errorField?: Record<string, string>;
  requestId?: string;
}

export interface PaginatedResponse<T> {
  data: T[];
  meta: PaginationMeta;
}

/** Wrapper for single-resource endpoints: `{ data: T }` inside the envelope. */
export interface DataResponse<T> {
  data: T;
}

/** Field-level validation messages, keyed by field path (e.g. "price", "lines.0.qty"). */
export type FieldErrors = Record<string, string[]>;

/** Error body the API client understands. Unknown shapes are normalized to this. */
export interface ApiErrorBody {
  message: string;
  code?: string;
  errors?: FieldErrors;
}

export type Id = string;

/** Columns every persisted entity carries. */
export interface Timestamps {
  createdAt: string;
  updatedAt: string;
}
