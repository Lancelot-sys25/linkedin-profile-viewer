import { describe, it, expect, vi } from "vitest";
import { InMemoryProfileCache } from "@/lib/cache";
import { handleProfileRequest } from "@/lib/profile-service";
import { ProviderError, type LinkedInProvider } from "@/lib/providers/types";
import type { LinkedInProfile } from "@/types/profile";

const SAMPLE_PROFILE: LinkedInProfile = {
  username: "williamhgates",
  profileUrl: "https://www.linkedin.com/in/williamhgates",
  fullName: "Bill Gates",
  headline: "Chair, Gates Foundation",
  location: "Seattle, WA",
  photoUrl: "https://example.com/bill.jpg",
  experience: [
    {
      title: "Co-chair",
      company: "Gates Foundation",
      startDate: "2000",
      endDate: "Present",
    },
  ],
  education: [
    {
      school: "Harvard University",
      degree: "Attended",
    },
  ],
  skills: ["Philanthropy", "Strategy"],
  fetchedAt: "2026-12-21T00:00:00.000Z",
};

function makeJsonRequest(body: unknown): Request {
  return new Request("http://localhost:3000/api/profile", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

describe("POST /api/profile integration flow", () => {
  it("fetches a profile and serves subsequent normalized URLs from cache without calling the provider twice", async () => {
    const fetchProfile = vi.fn().mockResolvedValue(SAMPLE_PROFILE);
    const stubProvider: LinkedInProvider = { name: "stub", fetchProfile };
    const cache = new InMemoryProfileCache(60_000);

    // Lần 1: Cache miss -> gọi provider
    const res1 = await handleProfileRequest(
      makeJsonRequest({ url: "https://www.linkedin.com/in/williamhgates" }),
      { provider: stubProvider, cache }
    );
    const data1 = await res1.json();

    expect(res1.status).toBe(200);
    expect(data1.ok).toBe(true);
    expect(data1.cached).toBe(false);
    expect(data1.profile.fullName).toBe("Bill Gates");
    expect(fetchProfile).toHaveBeenCalledTimes(1);

    // Lần 2: URL biến thể (subdomain vn, viết hoa, có query param) -> vẫn trúng cache!
    const res2 = await handleProfileRequest(
      makeJsonRequest({
        url: "https://vn.linkedin.com/in/WilliamHGates/?trk=public_profile",
      }),
      { provider: stubProvider, cache }
    );
    const data2 = await res2.json();

    expect(res2.status).toBe(200);
    expect(data2.ok).toBe(true);
    expect(data2.cached).toBe(true);
    expect(data2.source).toBe("cache");
    // Xác nhận provider KHÔNG bị gọi thêm lần 2
    expect(fetchProfile).toHaveBeenCalledTimes(1);
  });

  it("returns 400 INVALID_URL for non-profile LinkedIn URLs without calling provider", async () => {
    const fetchProfile = vi.fn();
    const stubProvider: LinkedInProvider = { name: "stub", fetchProfile };
    const cache = new InMemoryProfileCache(60_000);

    const res = await handleProfileRequest(
      makeJsonRequest({ url: "https://www.linkedin.com/company/microsoft" }),
      { provider: stubProvider, cache }
    );
    const data = await res.json();

    expect(res.status).toBe(400);
    expect(data.ok).toBe(false);
    expect(data.code).toBe("INVALID_URL");
    expect(fetchProfile).not.toHaveBeenCalled();
  });

  it("returns 404 NOT_FOUND when provider reports missing profile", async () => {
    const stubProvider: LinkedInProvider = {
      name: "stub",
      fetchProfile: vi
        .fn()
        .mockRejectedValue(
          new ProviderError("NOT_FOUND", "Profile not found", 404)
        ),
    };
    const cache = new InMemoryProfileCache(60_000);

    const res = await handleProfileRequest(
      makeJsonRequest({ url: "https://www.linkedin.com/in/does-not-exist-999" }),
      { provider: stubProvider, cache }
    );
    const data = await res.json();

    expect(res.status).toBe(404);
    expect(data.ok).toBe(false);
    expect(data.code).toBe("NOT_FOUND");
  });

  it("returns 429 RATE_LIMITED when provider quota is exceeded", async () => {
    const stubProvider: LinkedInProvider = {
      name: "stub",
      fetchProfile: vi
        .fn()
        .mockRejectedValue(
          new ProviderError("RATE_LIMITED", "Quota exceeded", 429)
        ),
    };
    const cache = new InMemoryProfileCache(60_000);

    const res = await handleProfileRequest(
      makeJsonRequest({ url: "https://www.linkedin.com/in/williamhgates" }),
      { provider: stubProvider, cache }
    );
    const data = await res.json();

    expect(res.status).toBe(429);
    expect(data.ok).toBe(false);
    expect(data.code).toBe("RATE_LIMITED");
  });

  it("returns 400 when request body is invalid JSON", async () => {
    const badRequest = new Request("http://localhost:3000/api/profile", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "{not-valid-json",
    });

    const res = await handleProfileRequest(badRequest);
    const data = await res.json();

    expect(res.status).toBe(400);
    expect(data.ok).toBe(false);
    expect(data.code).toBe("INVALID_URL");
  });
});