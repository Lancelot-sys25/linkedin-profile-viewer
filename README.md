# LinkedIn Profile Viewer

[![CI](https://github.com/Lancelot-sys25/linkedin-profile-viewer/actions/workflows/ci.yml/badge.svg)](https://github.com/Lancelot-sys25/linkedin-profile-viewer/actions/workflows/ci.yml)

**Live Demo:** https://linkedin-profile-viewer.vercel.app/

A full-stack TypeScript web application built with Next.js (App Router) where users paste a public LinkedIn profile URL and inspect the person's headline, photo, bio, experience timeline, education, and skills — with URL validation, caching, dark mode, skeleton loading, and JSON / one-page PDF export.

---

## Features

- **Two-layer LinkedIn URL validation & normalization:** Shared pure parser (`src/lib/linkedin-url.ts`) validates on the client for instant feedback and again on the server as the source of truth. Handles missing `https://`, country subdomains (`vn.linkedin.com`), uppercase slugs, trailing slashes, and tracking query parameters (`?trk=...`).
- **Clear UI states:** Dedicated states for idle, skeleton loading, invalid URL, profile not found, rate limit / quota exceeded, and upstream data-source errors.
- **Responsive mobile-first layout:** Profile header → About → Experience (timeline with company logos & initials fallback) → Education → Skills, with zero horizontal scrolling.
- **Stretch goals implemented:**
  - **Result caching:** TTL-based in-memory cache keyed by normalized username so repeated lookups of the same profile (even with different URL variants) do not call the external data source twice.
  - **Export:** Download profile data as formatted `.json` or export a clean one-page PDF via browser print (`@media print` rules hide form controls and chrome).
  - **Polished UI:** Experience timeline, company logo fallbacks, skeleton loading state, and persistent Dark / Light mode toggle.

---

## Data Acquisition: Options Investigated, Choice & Trade-offs

LinkedIn does not offer a public API to look up arbitrary profiles by URL. I evaluated five approaches before choosing the architecture:

| Option | How it works | Pros | Cons / Risks | Verdict |
| :--- | :--- | :--- | :--- | :--- |
| **1. Official LinkedIn API** | OAuth 2.0 / OpenID Connect | 100% official & stable | Only returns basic fields (`name`, `email`, `picture`) of the *signed-in user*; arbitrary profile lookup is restricted to approved LinkedIn Partners. | **Rejected** — cannot solve the core requirement. |
| **2. Direct Server Scraping (`fetch` + Cheerio / Playwright)** | Server requests `linkedin.com/in/...` directly and parses HTML | Zero third-party cost | Datacenter IPs (Vercel/AWS) are immediately blocked (HTTP 999 / Authwall); public guest HTML omits full experience, education, and skills; fragile DOM selectors. | **Rejected** — breaks immediately on Vercel. |
| **3. Search Engine Indexing (Google / Serper)** | Queries `site:linkedin.com/in/<slug>` | Low block risk, free tiers available | Only returns a page title and short search snippet — missing structured experience, education, and skills. | **Rejected** — insufficient data. |
| **4. Proxycurl / RapidAPI vendors** | Dedicated LinkedIn enrichment REST APIs | Clean JSON responses | **Proxycurl permanently shut down** following legal action from LinkedIn/Microsoft. Most active RapidAPI LinkedIn vendors require a credit card or no longer offer a reliable free tier. | **Rejected** — dead or violates zero-cost/frictionless setup. |
| **5. Cookieless Scraper API (Apify `harvestapi/linkedin-profile-scraper`)** | Synchronous REST API backed by managed proxy infrastructure, no personal LinkedIn cookies required | **$5/month recurring free tier (no credit card)**; at $4/1k profiles (no-email mode), supports ~1,250 lookups/month; returns full structured JSON; zero risk to personal LinkedIn accounts | Slower than a traditional REST API (~5–12s on cache miss); dependent on a third-party actor; limited to publicly visible profiles; subject to LinkedIn ToS / anti-bot changes. | **Chosen** — paired with caching and a swappable Provider interface. |

### Honest View of Risks & Limitations
- **Terms of Service & Legal Gray Area:** Automated extraction of LinkedIn pages sits in a well-known ToS gray area. Using a cookieless public-profile actor avoids compromising personal user credentials, and results are cached to minimize requests, but any production commercial product should pursue official partner agreements or user-uploaded data (e.g., LinkedIn PDF export).
- **Third-Party Dependency & Schema Drift:** If LinkedIn changes its anti-bot layer or the Apify actor changes field shapes, lookups can degrade. This is mitigated via **defensive Zod schema mapping** (`src/lib/profile-mapper.ts`) and the **`LinkedInProvider` adapter interface** (`src/lib/providers/types.ts`), allowing a drop-in swap to another provider (e.g., ScrapeCreators) without touching UI or API routes.
- **Latency & Private Profiles:** Fresh lookups take ~5–12 seconds (handled with `maxDuration = 60`, a 45s `AbortSignal.timeout`, and skeleton loading). Profiles set to private or hidden from public view return `NOT_FOUND`.

---

## Architecture

```text
Browser (Next.js React Client)
  │  1. Client-side URL validation (shared parseLinkedInProfileUrl)
  ▼
POST /api/profile  (src/app/api/profile/route.ts, maxDuration = 60s)
  │
  ▼
handleProfileRequest()  (src/lib/profile-service.ts — DI-friendly)
  ├── 2. Server-side URL validation & normalization (username + canonicalUrl)
  ├── 3. Cache lookup by normalized username (src/lib/cache.ts)
  │        └── Hit  ──► Return 200 { ok: true, cached: true, profile }
  └── 4. Cache miss ──► LinkedInProvider.fetchProfile()
                           ├── ApifyLinkedInProvider (production) ──► Zod mapApifyProfile()
                           ├── MockLinkedInProvider (local offline dev)
                           └── StubProvider (Vitest integration tests, no keys)
```

### Key Technical Decisions & Trade-offs
1. **Next.js App Router (Full-Stack TypeScript) vs. Separate React + Express:** Keeping frontend and API Route Handlers in one TypeScript repo avoids CORS configuration, shares validation/domain types directly, and deploys cleanly on Vercel's free tier without cold-sleeping backend dynos.
2. **In-Memory TTL Cache vs. Redis:** An in-memory `Map` with TTL and a 100-entry FIFO cap costs $0 and needs zero external infrastructure. The trade-off on Vercel Serverless is that cache is per warm instance and resets on cold starts; defining a `ProfileCache` interface makes swapping to Upstash Redis straightforward later.
3. **Defensive Zod Mapping (`safeParse` + `z.union`):** Scraper payloads vary across profiles (e.g., `skills` as `string[]` vs `{ name }[]`, `photo` as string vs `{ url }`, missing fields). Validating and normalizing at the boundary guarantees the UI never crashes on unexpected shapes.
4. **Native `<img>` + `onError` Fallback vs. `next/image`:** LinkedIn CDN image URLs are signed and expire or block hotlinking. Native `<img>` with `referrerPolicy="no-referrer"` and an automatic initials fallback avoids broken images and image-optimizer 500s.
5. **Browser `@media print` vs. Heavy PDF Libraries:** Keeps the client bundle lightweight while producing crisp, selectable-text one-page PDFs.

---

## Local Setup

### Prerequisites
- Node.js 22+ (tested on Node 24)
- npm 10+
- A free [Apify](https://apify.com) account (no credit card required) for live lookups

### Installation & Running
```bash
git clone https://github.com/Lancelot-sys25/linkedin-profile-viewer.git
cd linkedin-profile-viewer
npm ci
cp .env.example .env.local
```

Edit `.env.local` and set your Apify token:
```env
LINKEDIN_PROVIDER=apify
APIFY_API_TOKEN=your_apify_personal_api_token
APIFY_ACTOR_ID=harvestapi~linkedin-profile-scraper
CACHE_TTL_SECONDS=86400
```
*(To test the UI offline without an Apify key, set `LINKEDIN_PROVIDER=mock`.)*

Start the development server:
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000).

---

## Testing & CI/CD

```bash
npm run lint              # ESLint (Next.js + React 19 hooks rules)
npm run typecheck         # TypeScript strict typecheck (tsc --noEmit)
npm run test:unit         # 15 Vitest unit tests (URL parser, Zod mapper, TTL cache)
npm run test:integration  # 5 Vitest integration tests (/api/profile flow with stubbed provider)
npm run build             # Production Next.js build verification
```

- **CI (GitHub Actions):** `.github/workflows/ci.yml` runs `npm ci`, `lint`, `typecheck`, `test:unit`, `test:integration`, and `build` on every push and pull request to `main`. Branch protection requires the `Quality & Tests` check to pass before merging.
- **CD (Vercel):** Merging to `main` automatically triggers a production deployment on Vercel. Secrets are stored strictly in Vercel Environment Variables and never committed to the repository.

---

## What I Would Do Next

1. **Shared Distributed Cache (Upstash Redis):** Implement `ProfileCache` with Redis so cached profiles persist across Vercel serverless cold starts and instances.
2. **Per-IP Rate Limiting:** Protect the free-tier Apify quota from abuse on the public endpoint.
3. **Fallback Data Provider:** Add a secondary provider (e.g., ScrapeCreators) behind `LinkedInProvider` to automatically fail over if the primary actor experiences downtime.
4. **Playwright E2E Suite in CI:** Add browser end-to-end tests covering form submission, dark mode persistence, and mocked API states.
5. **Side-by-Side Profile Comparison:** Allow users to compare two normalized `LinkedInProfile` objects side by side.