import type { LinkedInProfile, ProfileErrorCode } from "@/types/profile";

export class ProviderError extends Error {
  constructor(
    public readonly code: ProfileErrorCode,
    message: string,
    public readonly statusCode: number
  ) {
    super(message);
    this.name = "ProviderError";
  }
}

export interface LinkedInProvider {
  readonly name: string;
  fetchProfile(canonicalUrl: string, username: string): Promise<LinkedInProfile>;
}