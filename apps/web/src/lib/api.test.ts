import { describe, expect, it } from "vitest";
import { http, HttpResponse } from "msw";
import { server } from "@/test/msw";
import { ApiError, api, resolveApiUrl, unwrap } from "./api";

const BASE = "http://localhost:8080";

describe("resolveApiUrl", () => {
  it("falls back to localhost for undefined and empty values", () => {
    expect(resolveApiUrl(undefined)).toBe("http://localhost:8080");
    expect(resolveApiUrl("")).toBe("http://localhost:8080");
  });

  it("uses the configured value", () => {
    expect(resolveApiUrl("https://api.example.com")).toBe(
      "https://api.example.com",
    );
  });
});

describe("unwrap", () => {
  it("returns the JSON body on success", async () => {
    server.use(
      http.get(`${BASE}/categories`, () => HttpResponse.json([{ id: 1 }])),
    );
    await expect(unwrap(api.categories.$get())).resolves.toEqual([{ id: 1 }]);
  });

  it("rejects with internal_error on a 2xx with an empty body", async () => {
    server.use(
      http.get(
        `${BASE}/categories`,
        () => new HttpResponse(null, { status: 200 }),
      ),
    );
    await expect(unwrap(api.categories.$get())).rejects.toMatchObject({
      name: "ApiError",
      status: 200,
      code: "internal_error",
    });
  });

  it("does not throw a TypeError when an error body is JSON null", async () => {
    server.use(
      http.get(`${BASE}/categories`, () =>
        HttpResponse.json(null, { status: 500 }),
      ),
    );
    await expect(unwrap(api.categories.$get())).rejects.toMatchObject({
      status: 500,
      code: "internal_error",
    });
  });

  it("maps a network failure to network_error", async () => {
    server.use(http.get(`${BASE}/categories`, () => HttpResponse.error()));
    const err = await unwrap(api.categories.$get()).catch((e: unknown) => e);
    expect(err).toBeInstanceOf(ApiError);
    expect(err).toMatchObject({ status: 0, code: "network_error" });
  });

  it("maps an API error body to its code", async () => {
    server.use(
      http.get(`${BASE}/categories`, () =>
        HttpResponse.json(
          { error: { code: "restaurant_closed", message: "Closed now" } },
          { status: 409 },
        ),
      ),
    );
    const err = await unwrap(api.categories.$get()).catch((e: unknown) => e);
    expect(err).toBeInstanceOf(ApiError);
    expect(err).toMatchObject({
      status: 409,
      code: "restaurant_closed",
      message: "Closed now",
    });
  });
});
