"use client";

import { AlertCircle, Search, UserSearch } from "lucide-react";
import { useState, type FormEvent } from "react";
import { ProfileSkeleton } from "@/components/ProfileSkeleton";
import { ProfileView } from "@/components/ProfileView";
import { ThemeToggle } from "@/components/ThemeToggle";
import { parseLinkedInProfileUrl } from "@/lib/linkedin-url";
import type {
  LinkedInProfile,
  ProfileApiResponse,
  ProfileErrorCode,
} from "@/types/profile";

type ViewState =
  | { status: "idle" }
  | { status: "loading" }
  | {
      status: "success";
      profile: LinkedInProfile;
      cached: boolean;
      source: string;
    }
  | {
      status: "error";
      code: ProfileErrorCode;
      message: string;
    };

const SAMPLE_URLS = [
  {
    label: "Bill Gates",
    url: "https://www.linkedin.com/in/williamhgates",
  },
  {
    label: "Satya Nadella",
    url: "https://www.linkedin.com/in/satyanadella",
  },
];

function getErrorHeading(code: ProfileErrorCode): string {
  switch (code) {
    case "INVALID_URL":
      return "Invalid LinkedIn URL";
    case "NOT_FOUND":
      return "Profile Not Found";
    case "RATE_LIMITED":
      return "Data Source Limit Reached";
    case "PROVIDER_CONFIG_ERROR":
      return "Data Source Not Configured";
    default:
      return "Could Not Load Profile";
  }
}

export default function HomePage() {
  const [urlInput, setUrlInput] = useState("");
  const [viewState, setViewState] = useState<ViewState>({ status: "idle" });

  async function lookupProfile(rawUrl: string) {
    // Validate lớp 1 ngay ở Client (dùng chung hàm với Server)
    const validation = parseLinkedInProfileUrl(rawUrl);
    if (!validation.ok) {
      setViewState({
        status: "error",
        code: "INVALID_URL",
        message: validation.error,
      });
      return;
    }

    setViewState({ status: "loading" });

    try {
      const response = await fetch("/api/profile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: validation.canonicalUrl }),
      });

      const data = (await response.json()) as ProfileApiResponse;

      if (!data.ok) {
        setViewState({
          status: "error",
          code: data.code,
          message: data.message,
        });
        return;
      }

      setViewState({
        status: "success",
        profile: data.profile,
        cached: data.cached,
        source: data.source,
      });
    } catch {
      setViewState({
        status: "error",
        code: "UPSTREAM_ERROR",
        message:
          "Network error while contacting the server. Please check your connection and try again.",
      });
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void lookupProfile(urlInput);
  }

  function handleTrySample(sampleUrl: string) {
    setUrlInput(sampleUrl);
    void lookupProfile(sampleUrl);
  }

  return (
    <div className="min-h-screen w-full overflow-x-hidden">
      <header className="no-print border-b border-slate-200 dark:border-slate-800 bg-white/80 dark:bg-slate-900/80 backdrop-blur-xs sticky top-0 z-10">
        <div className="mx-auto flex max-w-3xl items-center justify-between px-4 py-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-blue-600 text-white">
              <UserSearch className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <h1 className="text-base sm:text-lg font-bold tracking-tight text-slate-900 dark:text-white truncate">
                LinkedIn Profile Viewer
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                Inspect public LinkedIn profiles cleanly
              </p>
            </div>
          </div>
          <ThemeToggle />
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-4 py-8 space-y-8">
        {/* Form nhập URL */}
        <section className="no-print rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 shadow-xs space-y-4">
          <form onSubmit={handleSubmit} noValidate className="space-y-3">
            <label
              htmlFor="linkedin-url"
              className="block text-sm font-medium text-slate-700 dark:text-slate-200"
            >
              LinkedIn Profile URL
            </label>
            <div className="flex flex-col sm:flex-row gap-2.5">
              <div className="relative flex-1 min-w-0">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  id="linkedin-url"
                  name="url"
                  type="url"
                  value={urlInput}
                  onChange={(e) => setUrlInput(e.target.value)}
                  placeholder="https://www.linkedin.com/in/williamhgates"
                  autoComplete="off"
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 pl-10 pr-4 py-2.5 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:border-blue-500 focus:bg-white dark:focus:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                />
              </div>
              <button
                type="submit"
                disabled={viewState.status === "loading"}
                className="inline-flex items-center justify-center rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60 disabled:cursor-not-allowed transition-colors cursor-pointer shrink-0"
              >
                {viewState.status === "loading" ? "Loading..." : "View Profile"}
              </button>
            </div>
          </form>

          {/* Nút thử nhanh URL mẫu */}
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            <span>Try an example:</span>
            {SAMPLE_URLS.map((sample) => (
              <button
                key={sample.url}
                type="button"
                disabled={viewState.status === "loading"}
                onClick={() => handleTrySample(sample.url)}
                className="rounded-full border border-slate-200 dark:border-slate-700 px-2.5 py-1 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer disabled:opacity-50"
              >
                {sample.label}
              </button>
            ))}
          </div>
        </section>

        {/* Trạng thái Loading */}
        {viewState.status === "loading" && <ProfileSkeleton />}

        {/* Trạng thái Lỗi rõ ràng (Invalid URL / Not Found / Data-Source Error) */}
        {viewState.status === "error" && (
          <section
            role="alert"
            className="rounded-2xl border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/30 p-5 flex items-start gap-3"
          >
            <AlertCircle className="h-5 w-5 text-red-600 dark:text-red-400 shrink-0 mt-0.5" />
            <div className="min-w-0 space-y-1">
              <h2 className="text-sm font-semibold text-red-800 dark:text-red-300">
                {getErrorHeading(viewState.code)}
              </h2>
              <p className="text-sm text-red-700 dark:text-red-200 break-words">
                {viewState.message}
              </p>
            </div>
          </section>
        )}

        {/* Trạng thái Thành công */}
        {viewState.status === "success" && (
          <ProfileView
            profile={viewState.profile}
            cached={viewState.cached}
            source={viewState.source}
          />
        )}

        {/* Trạng thái ban đầu */}
        {viewState.status === "idle" && (
          <section className="no-print rounded-2xl border border-dashed border-slate-300 dark:border-slate-800 p-8 text-center space-y-2">
            <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
              Paste any public LinkedIn profile URL above to get started.
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Supports formats like linkedin.com/in/username, country subdomains
              (vn.linkedin.com), and URLs with tracking parameters.
            </p>
          </section>
        )}
      </main>
    </div>
  );
}