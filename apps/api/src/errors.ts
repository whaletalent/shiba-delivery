import type { ErrorCode } from "@shiba/shared";
import type { Context, ErrorHandler, NotFoundHandler } from "hono";
import { HTTPException } from "hono/http-exception";
import type { ContentfulStatusCode } from "hono/utils/http-status";
import { ZodError } from "zod";

export function apiError<S extends ContentfulStatusCode>(
  c: Context,
  status: S,
  code: ErrorCode,
  message: string,
) {
  return c.json({ error: { code, message } }, status);
}

export const notFound: NotFoundHandler = (c) =>
  apiError(c, 404, "not_found", "Route not found");

export const onError: ErrorHandler = (err, c) => {
  if (err instanceof ZodError) {
    return apiError(c, 400, "validation_error", err.message);
  }
  if (err instanceof HTTPException && err.status === 400) {
    return apiError(c, 400, "validation_error", err.message);
  }
  console.error(err);
  return c.json(
    { error: { code: "internal_error", message: "Internal server error" } },
    500,
  );
};
