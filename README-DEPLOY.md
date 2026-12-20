# CareSync static demo → GitHub Pages

Live URL once deployed: **https://hitdev007.github.io/CareSync/**

This is a visual demo: the React frontend built with a mock API
(`VITE_STATIC_DEMO=true`) that answers every `/api/*` call with sample
data in the browser. No backend, database, or real login. Nothing
saves — submitted authorizations and role choices live only in the
browser tab/localStorage. The normal Replit full-stack build is
unchanged (all demo code is gated on the env flag).

## Deploy (GitHub Actions — recommended)

1. Get these files into the `hitdev007/CareSync` repo on the `main`
   branch — either push them with git, or unzip
   `caresync-github-pages-demo.zip` and upload/replace the files via
   GitHub's web UI ("Add file → Upload files"). The changed/new files
   are:
   - `client/src/lib/mockApi.ts` (new)
   - `client/src/main.tsx`
   - `client/src/App.tsx`
   - `client/src/pages/RoleSelection.tsx`
   - `vite.config.ts`
   - `.github/workflows/deploy-pages.yml` (new)
2. In the repo: **Settings → Pages → Build and deployment → Source:
   GitHub Actions**. (The workflow also tries to auto-enable Pages via
   `actions/configure-pages` with `enablement: true`, but setting it
   manually is the reliable path.)
3. Push to `main` (or run the workflow manually: **Actions → Deploy
   static demo to GitHub Pages → Run workflow**).
4. Wait ~2–3 minutes for the workflow to finish, then open
   https://hitdev007.github.io/CareSync/

Every later push to `main` redeploys automatically.

## Using the demo

- Landing page → **Log in / Get started** → pick Patient, Provider, or
  Administrator. Switch roles anytime via the avatar menu → Change Role.
- Provider: dashboard with 7 sample authorizations, submit form works
  (adds to the in-memory list), click any row for detail with AI
  analysis, eligibility, COB, and X12 278 download.
- Patient: care journey, cost breakdown, eligibility/COB cards.
- Admin: KPI cards, pending/in-progress queue, audit log with filters.
- Sample member IDs for the submit form: `MBR-100482`, `MBR-100517`,
  `MBR-100633` (any value is accepted in demo mode).

## Limitations

- Sample data only — no real patients, nothing persists between visits
  (except your chosen role, in localStorage).
- Hash-based URLs (e.g. `/#/provider`) so deep links work on GitHub
  Pages without server rewrites.
- The full app (Express + Postgres + Replit Auth) still runs on Replit
  exactly as before; this only adds a static demo build.

<!-- deploy trigger 2026-12-20 -->
