import { NextResponse } from "next/server";
import { z } from "zod";
import { profileCache, type ProfileCache } from "@/lib/cache";
import { parseLinkedInProfileUrl } from "@/lib/linkedin-url";
import { getLinkedInProvider } from "@/lib/providers";
import { ProviderError, type LinkedInProvider } from "@/lib/providers/types";
import type { ProfileApiResponse } from "@/types/profile";

const RequestBodySchema = z.object({
  url: z.string(),
});

export interface ProfileServiceDeps {
  provider?: LinkedInProvider;
  cache?: ProfileCache;
}

export async function handleProfileRequest(
  request: Request,
  deps: ProfileServiceDeps = {}
): Promise<NextResponse<ProfileApiResponse>> {
  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return NextResponse.json(
      {
        ok: false,
        code: "INVALID_URL",
        message: "Request body must be valid JSON containing a LinkedIn URL.",
      },
      { status: 400 }
    );
  }

  const bodyResult = RequestBodySchema.safeParse(rawBody);
  if (!bodyResult.success) {
    return NextResponse.json(
      {
        ok: false,
        code: "INVALID_URL",
        message: "Missing required field: url.",
      },
      { status: 400 }
    );
  }

  // Server-side validation (Source of Truth)
  const urlResult = parseLinkedInProfileUrl(bodyResult.data.url);
  if (!urlResult.ok) {
    return NextResponse.json(
      {
        ok: false,
        code: "INVALID_URL",
        message: urlResult.error,
      },
      { status: 400 }
    );
  }

  const cache = deps.cache ?? profileCache;
  const cachedProfile = cache.get(urlResult.username);
  if (cachedProfile) {
    return NextResponse.json(
      {
        ok: true,
        cached: true,
        source: "cache",
        profile: cachedProfile,
      },
      { status: 200 }
    );
  }

  const provider = deps.provider ?? getLinkedInProvider();

  try {
    const profile = await provider.fetchProfile(
      urlResult.canonicalUrl,
      urlResult.username
    );
    cache.set(urlResult.username, profile);

    return NextResponse.json(
      {
        ok: true,
        cached: false,
        source: provider.name,
        profile,
      },
      { status: 200 }
    );
  } catch (error) {
    if (error instanceof ProviderError) {
      return NextResponse.json(
        {
          ok: false,
          code: error.code,
          message: error.message,
        },
        { status: error.statusCode }
      );
    }

    return NextResponse.json(
      {
        ok: false,
        code: "UPSTREAM_ERROR",
        message: "An unexpected error occurred while fetching the profile.",
      },
      { status: 500 }
    );
  }
}