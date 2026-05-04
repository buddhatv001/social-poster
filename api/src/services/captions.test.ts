import { describe, it, expect } from "vitest";
import { pickCaption, renderCaption } from "./captions.js";
import { proxySessionFor } from "./proxy.js";

describe("captions", () => {
  it("picks deterministically", () => {
    const caps = ["a", "b", "c"];
    expect(pickCaption(caps, 1, 0)).toBe("b");
    expect(pickCaption(caps, 1, 2)).toBe("a");
  });

  it("renders placeholders", () => {
    const out = renderCaption("Vote for {name} in MOTY 2026!", { name: ["Alice"] });
    expect(out).toBe("Vote for Alice in MOTY 2026!");
  });

  it("leaves unknown placeholders intact", () => {
    expect(renderCaption("Hello {x}", {})).toBe("Hello {x}");
  });
});

describe("proxy", () => {
  it("yields stable session ids", () => {
    expect(proxySessionFor(42)).toBe(proxySessionFor(42));
    expect(proxySessionFor(42)).not.toBe(proxySessionFor(43));
  });
});
