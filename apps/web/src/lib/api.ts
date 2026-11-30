import { hc, type ClientResponse } from "hono/client";
import type {
  ClientErrorStatusCode,
  ContentfulStatusCode,
  ServerErrorStatusCode,
} from "hono/utils/http-status";
import type { AppType } from "@shiba/api";
import type { ErrorCode } from "@shiba/shared";

export const API_URL: string =
  import.meta.env.VITE_API_URL ?? "http://localhost:8080";

export const api = hc<AppType>(API_URL);

export type ApiErrorCode = ErrorCode | "internal_error" | "network_error";

export class ApiError extends Error {
  readonly status: number;
  readonly code: ApiErrorCode;

  constructor(status: number, code: ApiErrorCode, message: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
  }
}

type ErrorBody = { error?: { code?: string; message?: string } };

type SuccessStatusCode = Exclude<
  ContentfulStatusCode,
  ClientErrorStatusCode | ServerErrorStatusCode
>;

/** JSON body of the non-error responses an endpoint declares. */
export type SuccessBody<R> =
  R extends ClientResponse<infer T, infer S>
    ? S extends SuccessStatusCode
      ? T
      : never
    : never;

/**
 * Awaits a typed Hono client call: returns the success JSON body or throws
 * ApiError (network failures become `network_error`).
 */
export async function unwrap<R extends ClientResponse<unknown>>(
  res: Promise<R>,
): Promise<SuccessBody<R>> {
  let response: R;
  try {
    response = await res;
  } catch (cause) {
    const message = cause instanceof Error ? cause.message : "Network error";
    throw new ApiError(0, "network_error", message);
  }

  if (response.ok) return (await response.json()) as SuccessBody<R>;

  const body = (await response.json().catch(() => ({}))) as ErrorBody;
  throw new ApiError(
    response.status,
    (body.error?.code as ApiErrorCode | undefined) ?? "internal_error",
    body.error?.message ?? response.statusText,
  );
}
