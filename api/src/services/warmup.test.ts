import { describe, it, expect } from "vitest";
import { spreadTimes } from "./warmup.js";

describe("spreadTimes", () => {
  it("spreads N posts within the working window", () => {
    const t = new Date("2026-05-04T00:00:00Z");
    const slots = spreadTimes(t, 5);
    expect(slots).toHaveLength(5);
    for (const s of slots) {
      expect(s.getDate()).toBe(t.getDate());
    }
  });
  it("returns nothing when count is zero", () => {
    expect(spreadTimes(new Date(), 0)).toHaveLength(0);
  });
});
