import { ApifyLinkedInProvider } from "./apify-provider";
import { MockLinkedInProvider } from "./mock-provider";
import type { LinkedInProvider } from "./types";

export function getLinkedInProvider(): LinkedInProvider {
  const mode = (process.env.LINKEDIN_PROVIDER ?? "apify").toLowerCase();

  if (mode === "mock") {
    return new MockLinkedInProvider();
  }

  return new ApifyLinkedInProvider({
    token: process.env.APIFY_API_TOKEN ?? "",
    actorId:
      process.env.APIFY_ACTOR_ID ?? "harvestapi~linkedin-profile-scraper",
  });
}