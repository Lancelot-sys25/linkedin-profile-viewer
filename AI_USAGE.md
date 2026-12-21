# AI Usage Disclosure

## Tools Used
- **Antigravity (Gemini-powered coding assistant):** Used as an interactive mentor and pair-programmer throughout the project. Rather than generating the repository in one dump, I built the application step by step in small commits, reviewing and running every file locally.

## How AI Was Used
- **Research & Architecture:** Comparing current (2026) LinkedIn data acquisition options (confirming Proxycurl's shutdown and evaluating cookieless Apify actors vs. ScrapeCreators), and designing the `LinkedInProvider` adapter + Dependency Injection structure so integration tests run without API keys.
- **Scaffolding & Implementation Guidance:** Drafting initial TypeScript interfaces, Zod schemas, Tailwind CSS v4 layouts, and Vitest test cases, which I manually integrated, tested, and verified.
- **Documentation & Review:** Structuring README trade-off tables and checking edge cases against the project brief.

## Concrete Examples Where I Rejected or Fixed AI Output

### 1. Fixing Wrong Apify Actor Input Payload (`profileUrls` → `urls`)
- **What the AI produced:** In `src/lib/providers/apify-provider.ts`, the initial code sent `{ profileUrls: [canonicalUrl] }` to `harvestapi~linkedin-profile-scraper`.
- **What went wrong:** Unit and integration tests passed because the provider was stubbed, but when I tested end-to-end against the real Apify API with my token, Apify returned HTTP 200 with an empty array `[]`, causing valid profiles like Bill Gates to show `Profile Not Found`.
- **How I fixed it:** Inspected the actual input schema of `harvestapi/linkedin-profile-scraper`, discovered it expects `urls` (and supports `profileScraperMode: "Profile details no email ($4 per 1k)"` to maximize free-tier usage), updated the payload, and verified live data + caching in the browser.

### 2. Fixing React 19 ESLint Violation in `ThemeToggle.tsx`
- **What the AI produced:** The initial dark-mode toggle called `setIsDark(shouldUseDark)` synchronously inside `useEffect(() => { ... }, [])`.
- **What went wrong:** Running `npm run lint` failed with React 19's `react-hooks/set-state-in-effect` rule (calling `setState` synchronously inside an effect causes cascading renders).
- **How I fixed it:** Replaced the `useState` + `useEffect` pattern with React's `useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot)`, keeping `useEffect` strictly for syncing the `.dark` class onto `document.documentElement`. This also eliminated SSR hydration mismatch risks and added cross-tab theme sync.

### 3. Fixing Clean-CI Typecheck Failure (`LayoutProps<"/">`) & Dependency Conflict
- **What went wrong:**
  1. The default Next.js 16 `RootLayout` used `LayoutProps<"/">`, which passed locally (because `.next/types/` already existed) but failed on GitHub Actions CI (`TS2304: Cannot find name 'LayoutProps'`). I replaced it with explicit `Readonly<{ children: React.ReactNode }>` so `tsc --noEmit` works cleanly without build artifacts.
  2. Installing `vitest@5` conflicted with Next.js's default `@types/node@^20`. Instead of bypassing with `--legacy-peer-deps`, I upgraded `@types/node` to `^24` to match the Node 24 runtime used locally and in CI.