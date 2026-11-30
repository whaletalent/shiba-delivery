import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { makeTestApp } from "./helpers";

describe("health", () => {
  let ctx: Awaited<ReturnType<typeof makeTestApp>>;

  beforeAll(async () => {
    ctx = await makeTestApp();
  });

  afterAll(async () => {
    await ctx.close();
  });

  it("GET /health answers ok", async () => {
    const res = await ctx.app.request("/health");
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true });
  });

  it("unknown routes answer 404 not_found", async () => {
    const res = await ctx.app.request("/nope");
    expect(res.status).toBe(404);
    expect(await res.json()).toMatchObject({ error: { code: "not_found" } });
  });
});
