import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { InMemoryProfileCache } from "@/lib/cache";
import type { LinkedInProfile } from "@/types/profile";

function makeProfile(username: string): LinkedInProfile {
  return {
    username,
    profileUrl: `https://www.linkedin.com/in/${username}`,
    fullName: username,
    headline: "Engineer",
    experience: [],
    education: [],
    skills: [],
    fetchedAt: "2026-12-21T00:00:00.000Z",
  };
}

describe("InMemoryProfileCache", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("stores and retrieves a profile before TTL expires", () => {
    const cache = new InMemoryProfileCache(10_000);
    const profile = makeProfile("billgates");

    cache.set("billgates", profile);
    expect(cache.get("billgates")).toEqual(profile);
  });

  it("expires entries after TTL passes", () => {
    const cache = new InMemoryProfileCache(5_000);
    cache.set("billgates", makeProfile("billgates"));

    vi.advanceTimersByTime(5_001);
    expect(cache.get("billgates")).toBeUndefined();
  });

  it("evicts the oldest entry when exceeding maxEntries", () => {
    const cache = new InMemoryProfileCache(60_000, 2);
    cache.set("user-1", makeProfile("user-1"));
    cache.set("user-2", makeProfile("user-2"));
    cache.set("user-3", makeProfile("user-3"));

    expect(cache.get("user-1")).toBeUndefined();
    expect(cache.get("user-2")).toBeDefined();
    expect(cache.get("user-3")).toBeDefined();
  });
});