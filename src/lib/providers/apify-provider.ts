import { mapApifyProfile } from "@/lib/profile-mapper";
import type { LinkedInProfile } from "@/types/profile";
import { ProviderError, type LinkedInProvider } from "./types";

interface ApifyProviderConfig {
  token: string;
  actorId: string;
  timeoutMs?: number;
}

export class ApifyLinkedInProvider implements LinkedInProvider {
  public readonly name = "apify";
  private readonly timeoutMs: number;

  constructor(private readonly config: ApifyProviderConfig) {
    this.timeoutMs = config.timeoutMs ?? 45_000;
  }

  async fetchProfile(
    canonicalUrl: string,
    username: string
  ): Promise<LinkedInProfile> {
    if (!this.config.token) {
      throw new ProviderError(
        "PROVIDER_CONFIG_ERROR",
        "Data provider is not configured. Missing APIFY_API_TOKEN on the server.",
        503
      );
    }

    const endpoint = `https://api.apify.com/v2/actors/${encodeURIComponent(
      this.config.actorId
    )}/run-sync-get-dataset-items?token=${encodeURIComponent(
      this.config.token
    )}`;

    let response: Response;
    try {
      response = await fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
                body: JSON.stringify({
          profileScraperMode: "Profile details no email ($4 per 1k)",
          urls: [canonicalUrl],
        }),
        signal: AbortSignal.timeout(this.timeoutMs),
        cache: "no-store",
      });
    } catch (error) {
      const isTimeout =
        error instanceof Error &&
        (error.name === "TimeoutError" || error.name === "AbortError");
      throw new ProviderError(
        "UPSTREAM_ERROR",
        isTimeout
          ? "The data source took too long to respond. Please try again."
          : "Could not reach the LinkedIn data source. Please try again later.",
        504
      );
    }

    if (response.status === 401 || response.status === 403) {
      throw new ProviderError(
        "PROVIDER_CONFIG_ERROR",
        "The server's data-source credentials were rejected.",
        503
      );
    }

    if (response.status === 402 || response.status === 429) {
      throw new ProviderError(
        "RATE_LIMITED",
        "The free-tier data source quota or rate limit was reached. Please try again later.",
        429
      );
    }

    if (!response.ok) {
      throw new ProviderError(
        "UPSTREAM_ERROR",
        `Data source returned an unexpected status (${response.status}).`,
        502
      );
    }

    const payload: unknown = await response.json();
    const firstItem = Array.isArray(payload) ? payload[0] : payload;

    const mapped = mapApifyProfile(firstItem, { username, canonicalUrl });
    if (!mapped) {
      throw new ProviderError(
        "NOT_FOUND",
        "LinkedIn profile was not found or is not publicly visible.",
        404
      );
    }

    return mapped;
  }
}