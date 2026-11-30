import { describe, expect, it } from "vitest";
import { ApiError } from "./api";
import { shouldRetry } from "./query-client";

describe("shouldRetry", () => {
  it("never retries client errors", () => {
    expect(shouldRetry(0, new ApiError(404, "not_found", "x"))).toBe(false);
    expect(shouldRetry(0, new ApiError(409, "restaurant_closed", "x"))).toBe(
      false,
    );
  });

  it("retries server and network errors once", () => {
    expect(shouldRetry(0, new ApiError(500, "internal_error", "x"))).toBe(true);
    expect(shouldRetry(0, new ApiError(0, "network_error", "x"))).toBe(true);
    expect(shouldRetry(1, new ApiError(500, "internal_error", "x"))).toBe(
      false,
    );
  });
});
