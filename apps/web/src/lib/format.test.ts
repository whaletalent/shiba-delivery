import { describe, expect, it } from "vitest";
import { formatBRL } from "./format";

const normalize = (s: string) => s.replace(/[\u00a0\u202f]/g, " ");

describe("formatBRL", () => {
  it("formats cents in English", () => {
    expect(normalize(formatBRL(6850, "en"))).toBe("R$68.50");
  });

  it("formats cents in Brazilian Portuguese", () => {
    expect(normalize(formatBRL(6850, "pt-BR"))).toBe("R$ 68,50");
  });
});
