# ROADMAP — Taskja (`taskja-web`)

Living milestone tracker + session handoff log for multi-model continuity.
**Rule:** one phase per session/turn → verify with real output → update this file → stop for approval.
Specs live in `AGENTS.md` (rules/stack) and `PRD.md` (requirements/contracts). This file only tracks *state*.

---

## Current State

| | |
| --- | --- |
| **Phase** | **Phase 5 deployed to Vercel Hobby · Production live** |
| **Next phase** | Final user verification & handoff review |
| **Awaiting** | User sign-off on live production URL (`https://taskja-web.vercel.app`) |
| **Package manager** | npm (pnpm absent) |
| **Firebase** | **live** — project `taskja-9917e` (asia-southeast2, Spark); Auth Google sign-in + Firestore real-time sync verified end-to-end |
| **Active repository** | Firestore behind `RepositoryBundle` (`mode: 'firestore'`), one listener bundle per uid |
| **Deployed rules** | `firestore.rules` deployed & tested (17/17 pass) |
| **Production URL** | [https://taskja-web.vercel.app](https://taskja-web.vercel.app) |

**Status legend:** `[x]` done & verified · `[ ]` todo · `[~]` in progress · `[!]` blocked

---

## Phase 0 — Project Memory & Documentation

**Goal:** lock the spec so any model can resume with zero architectural drift.

- [x] Inspect workspace — found only `.agents/` + `skills-lock.json`; no app code, no git repo
- [x] Verify toolchain — node v24.14.0, npm 11.9.0, pnpm missing → npm locked, git 2.52.0 present
- [x] Audit installed skills — `frontend-design`, `systematic-debugging`, `vercel-react-best-practices`, `verification-before-completion`, `web-design-guidelines`, `webapp-testing` (all in `.agents/skills/`, pinned in `skills-lock.json`)
- [x] Create `AGENTS.md` — operating rules, locked stack, folder map, data contracts, design rules, skill matrix, verification, handoff protocol, out-of-scope
- [x] Create `PRD.md` — goals/non-goals, roles, FR-1…FR-8 with acceptance detail, normative Firestore schema + rules intent, Warm Soft Bento tokens, 4 micro-interactions, a11y/quality bar, env/deploy, release acceptance criteria, risks
- [x] Create `ROADMAP.md` — this file: phases, gates, DoD, handoff template

**Gate:** ✅ approved in session. Commit #1 has **not** been created — the folder is still not a git repository (see Phase 1 handoff).

---

## Phase 1 — Vite Scaffolding, Warm Soft Bento System & Layout Shell

**Goal:** a runnable, themed, navigable shell with zero domain logic.

### Setup
- [x] Scaffold **hand-authored** into the existing folder instead of `npm create vite@latest .` — preserves `.agents/`, `skills-lock.json`, `AGENTS.md`, `PRD.md`, `ROADMAP.md`
- [x] `npm install` — deps: `react react-dom react-router-dom framer-motion zustand zod lucide-react clsx tailwind-merge class-variance-authority @radix-ui/react-slot @radix-ui/react-tooltip`; dev: `vite @vitejs/plugin-react typescript tailwindcss @tailwindcss/vite vitest jsdom @testing-library/react @testing-library/user-event @testing-library/jest-dom @types/node @types/react @types/react-dom eslint @eslint/js typescript-eslint eslint-plugin-react-hooks eslint-plugin-react-refresh globals` — 0 vulnerabilities
- [x] `vite.config.ts`: `@` alias → `src`, Vitest (`environment: jsdom`, `globals: true`, setup file), function-form `manualChunks` vendor split
- [x] `tsconfig` strict + `noUnusedLocals/Parameters/NoFallthroughCasesInSwitch` + `paths` (`baseUrl` dropped — TS 6 rejects it)
- [x] UI primitives hand-authored in `src/shared/ui`: `button` + `button-variants`, `badge`, `tooltip`, `page-header`, `empty-state`, `route-fallback` — **no shadcn CLI, no `components.json`**; only Radix `slot` + `tooltip` are real dependencies
- [x] `index.html`: title, meta description, theme-color, preconnect + Plus Jakarta Sans & Inter, **inline no-flash theme script** reading `localStorage`
- [x] `eslint.config.js` functional (flat config, TS + react-hooks + react-refresh)

### Design system
- [x] `src/styles/globals.css`: Warm Soft Bento light + dark tokens per §7 (raw hex vars → `@custom-variant dark` + `@theme inline` mapping), radius scale, base typography, focus-visible ring, `.tabular` utility, global reduced-motion rule
- [x] `src/shared/lib/utils.ts` → `cn()`
- [x] `src/shared/motion/presets.ts` (`springSnappy`, `springSoft`, `springDrawer`, `fadeUp`, `staggerChildren`, `listItem`)
- [x] `src/shared/store/use-ui-store.ts` — Zustand `persist` for `theme` + `sidebarCollapsed` only; drawer/filters stay ephemeral
- [x] `src/shared/theme/` — `ThemeProvider` + `theme-context`: applies `dark` on `<html>`, follows `system` via `matchMedia`, persists, no flash (pre-paint script)

### Shell & routes
- [x] `src/main.tsx`, `src/app/App.tsx` (`<MotionConfig reducedMotion="user">`), `src/app/router.tsx` + `src/app/lazy-pages.tsx`
- [x] Real route shells (all lazy, behind `RouteFallback`): `/login` `LoginPage`, `/` `TodayOverviewPage`, `/tasks` `TasksPage`, `/habits` `HabitsPage`, `/settings` `SettingsPage`, `*` `NotFoundPage` — no "coming soon" screens
- [x] `AppShell` + `DesktopSidebar` (collapsible 268 → 80 px, spring width, persisted, labels fade) + `TopBar` + `MobileDrawer` (hand-rolled focus trap, `Escape`, route-close, backdrop blur)
- [x] Active-route indicator via `aria-current="page"`, keyboard nav, 44px targets, skip link
- [x] `ThemeToggle` with sun↔moon morph (signature interaction #4)
- [x] No horizontal overflow at 375 / 768 / 1280 / 1536 px (measured, see log)

### Verification (paste output)
- [x] `npx tsc --noEmit` → 0 errors
- [x] `npm run lint` → 0 errors, 0 warnings
- [x] `npx vitest run` → **21 passed (1 file)**, exit 0 — WITA primitives pinned early so Phase 2 streaks build on verified day math
- [x] `npm run build` → success, 0 warnings · `react` 323.10 kB · `motion` 151.22 kB · `vendor` 73.53 kB · app `19.96 kB` · pages 0.76–5.15 kB · CSS 34.78 kB
- [x] Manual/browser: theme toggle → `dark` on `<html>`, body `#141311`, persists across reload; sidebar collapse persists; drawer focus-in + `Escape` + route-close all correct; tab order skip-link → brand → nav; `prefers-reduced-motion` neutralises transitions; **0 console errors**

**Gate:** ⛔ stop for approval → Commit #2 (`chore(phase-1): scaffold vite, design tokens and app shell`)

---

## Phase 2 — Domain Schemas, WITA Streak Engine (tested) & Mock Repository

**Goal:** the entire data layer, proven by tests, before any pixel depends on it.

### Time & math
- [x] `src/shared/lib/wita-date.ts`: `getWitaDateKey(date = new Date())`, `getWitaDayStart`, `parseDateKey`, `addDaysToKey`, `diffInDaysKeys`, `getWitaNowParts`, `formatWitaDate` — `Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Makassar' })`; UTC+8 has no DST, so day math is key-based, never ms-based. `parseDateKey` avoids `Date.UTC`'s 0–99 year mapping via `setUTCFullYear`
- [x] `src/shared/lib/wita-date.test.ts`: 23:59 vs 00:01 WITA boundary, UTC input crossing midnight, month/year rollover, leap day, `addDaysToKey` across DST-free year boundary
- [x] `src/features/habits/streak-engine.ts`: `computeNextStreak`, `applyCheckIn`, `applyUndoCheckIn`, `recomputeFromLogs`, `isStreakAtRisk`
- [x] `src/features/habits/streak-engine.test.ts`: first check-in = 1 · consecutive = +1 · same-day = no-op · gap ≥2 days = reset to 1 · undo after yesterday = restore prior · undo after gap = 0 · `longestStreak` never decreases · archived habits excluded · multi-log recompute matches incremental result
- [x] `src/shared/lib/origin.ts` + test: `shouldNotifyBot(origin)`, `withWebOrigin(payload)` stamping `origin: "web"` + `updatedAt`, rejects `"discord"` from client path
- [x] Zod schemas + tests: `task-schema.ts` (title 1–160 trimmed, priority enum, `dueDate` regex, `order` finite), `habit-schema.ts` (name 1–80, `longest >= current`), `habit-log-schema.ts` (doc-ID ↔ fields consistency), `profile-schema.ts`; shared primitives in `shared/lib/schema-primitives.ts`

### Repository layer
- [x] `src/shared/repositories/types.ts`: `TaskRepository`, `HabitRepository`, `HabitLogRepository`, `ProfileRepository`, `ReadableStore<T>`, `RepositoryBundle`; all mutations async, `subscribe` returns `Unsubscribe` and replays the current snapshot
- [x] `src/shared/repositories/mock-seed.ts`: 10 Indonesian tasks (2 high, 1 overdue, 2 due today, 2 done) + 5 habits with 45 logs; every seeded `currentStreak`/`longestStreak` is *derived* from its log run and asserted by a test — no Lorem Ipsum, no drift on first check-in
- [x] `src/shared/repositories/local-storage-repo.ts`: `taskja-data-v1` with `version: 1` + strict Zod revalidation (corrupt/unknown payload reseeds), seeding on first run, `crypto.randomUUID` (with `getRandomValues` v4 fallback), field-by-field merge + fresh `updatedAt` on every write, simulated latency (default 180ms) and `failWrites` injection; `optimistic()` applies → resolves → commits **or** rolls back both memory and storage, then re-emits
- [x] `src/shared/repositories/index.ts`: memoized active-repo factory (`mode: 'local'` for Phases 1–3)
- [x] Feature hooks: `src/features/tasks/use-tasks.ts` (`useTasks`), `src/features/habits/use-habits.ts` (`useHabits`, `useHabitLogs`) — `useSyncExternalStore` with a stable snapshot and an injectable repository, mutations taken from the repo so optimistic/rollback is not duplicated in the UI
- [x] Tests: `local-storage-repo.test.ts` (26), `use-tasks.test.tsx` (5), `use-habits.test.tsx` (5) cover seeding/reseed/cross-instance persistence, optimistic visibility, rollback, restore-without-restamp, seeded-streak consistency, archived check-in, and check-in/undo across both collections

### Verification
- [x] `npx vitest run` → `Test Files 10 passed (10)` · `Tests 183 passed (183)`
- [x] `npx tsc --noEmit` → 0 errors
- [x] `npm run lint` → 0 errors, 0 warnings
- [x] `npm run build` → success (2705 modules, 1.16s)

**Gate:** ⛔ stop for approval → Commit #3 (`feat(data): wita date + streak engine with tests and mock repository`)

---

## Phase 3 — UI-First Core Pages & All 4 Signature Interactions

**Goal:** the complete product experience on mock data — this is the UX review gate.

### Today Overview (Bento)
- [x] Greeting + WITA date + day progress; responsive bento grid (1 col → 2 → 3/4 asymmetric, no dead gaps)
- [x] Cards: today progress (tasks + habits), priority focus (≤3, overdue→high→due today), habits strip (one-tap check-in), streak highlight
- [x] Friendly empty states with working CTAs — loading skeletons deferred to Phase 4 (localStorage reads are synchronous, so there is nothing to await yet)

### Tasks
- [x] `QuickAddTask`: single-line → `layout` expand (priority pills, due-date popover calendar, notes); `Enter` submit, `Escape` collapse+clear; inline validation
- [x] `TaskItem`: `SpringCheckbox` (spring bounce + SVG draw), flowing L→R strikethrough, `layout` slide to completed group
- [x] Inline edit (title/notes/priority/date) with `Enter` save / `Escape` cancel; delete dialog + Undo toast (5s)
- [x] `TaskFilters`: status / priority / due, persisted in Zustand for the session; counts shown in pills
- [x] Overdue + due-today visual language via amber, never color-only (icon/label too)

### Habits
- [x] `HabitCard`: press feedback, one-tap check-in, sparkle burst (`StreakBurst`), `RollingCounter` streak digits (fixed width, `tabular-nums`)
- [x] Create/edit habit dialog (name, curated icon picker, curated color picker), archive with confirm + undo
- [x] Milestone celebration (`MILESTONE_STREAKS` = 3/7/14/30/100, `isMilestoneStreak`) with richer burst (`StreakBurst variant="milestone"` = 12 particles + second ring) and a success toast
- [x] Weekly activity strip (last 7 WITA days) so history is visible, not just a number

### Settings, Login, cross-cutting
- [x] `SettingsPage`: profile card, `ThemeSelector` (light/dark/system, live), sign-out (mock), owner Discord card **preview toggle** (dev-only) rendering online/offline/stale/missing states
- [x] `LoginPage`: real branded screen (Warm Soft Bento, product value line, Google button placeholder wired to mock sign-in) — no dead button
- [x] Toasts for success/rollback
- [x] Full reduced-motion pass; keyboard-only pass; 375px pass; both themes pass

### Verification
- [x] `npx tsc --noEmit` 0 errors · `npm run lint` 0 errors (2 pre-existing `react-refresh` warnings, triaged) · `npx vitest run` 225 passed / 225 (13 files) · `npm run build` clean (2879 modules, 919ms)
- [x] Drive the real app (webapp-testing @ `vite preview` 4319): all 4 interactions by real click, both themes, mobile drawer, keyboard-only, reduced motion, 0 console errors

**Gate:** 🚩 **major UX review** — user runs `npm run dev`, exercises everything, approves feel → Commit #4 (`feat(ui): overview, tasks, habits, settings with signature motion`). **Firebase is not wired until this gate passes.**

---

## Phase 3 Revisions — User-Requested Feedback (category, filter panel, Discord test ping)

**Goal:** apply three review requests on top of Phase 3 without touching the stack or writing Firebase code.

- [x] **R1 — Custom task category:** task gains a free-text `category` field (≤40, trimmed, empty ⇔ null; compared case-insensitively). `task-schema.categorySchema`; repo normalizes `category: parsed.category ?? null` on create and `patch.category === undefined ? (current.category ?? null) : patch.category` on update; `mock-seed` tasks tagged (Projek ×4, Tugas Sekolah ×2, Admin ×2, Rumah ×1, null ×1). Quick-Add + inline edit expose an input with a native `<datalist>` of existing categories; `TaskItem` shows a `Tag` chip. New `task-selectors` facet (`CATEGORY_ALL`/`CATEGORY_NONE`, `getTaskCategoryKey`, `getTaskCategoryOptions`, `category` on `TaskFilters`, category branch in `matchesEveryFacetExcept` + `countTaskFacets`)
- [x] **R2 — Filter button:** `task-filters.tsx` reworked from always-on pills to a single **Filter** button (`aria-expanded`/`aria-controls`, active-count badge) that expands an animated panel holding a **search box** plus Status / Prioritas / Tenggat / Kategori groups; `Escape` closes; reduced-motion safe
- [x] **R3 — Discord test button:** owner-only "Kirim notifikasi tes" button on `OwnerDiscordSyncCard` + `discord-ping.ts` seam. Phase 3 = honest **preview** ("Pratinjau" badge, neutral toast stating the real send activates once taskja-bot connects); real path (client writes `meta/outboundPing`, bot echoes) is Phase 4. No Discord token in the client
- [x] Docs synced: `AGENTS.md` §6 (`category` field, `meta/outboundPing` row + invariant), `PRD.md` §4 role table, FR-2 (category + filter panel), FR-4 (test-notification), §6.2 (`category` row), §6.5.1 (`meta/outboundPing`), §6.6.7 (write carve-out)

### Verification
- [x] `npx tsc --noEmit` → 0 errors
- [x] `npm run lint` → 0 errors · same 2 pre-existing `react-refresh/only-export-components` warnings (`task-priority-pills.tsx:4,6`, triaged)
- [x] `npx vitest run` → `Test Files 14 passed (14)` · `Tests 234 passed (234)` (added category schema, selector, and discord-ping cases)
- [x] `npm run build` → clean (2880 modules, 2.79s)

**Gate:** ⛔ stop for approval → same Commit #4 as Phase 3 (revisions ride with it) or a follow-up commit; **Firebase is not wired until the Phase 3 gate passes.**

---

## Phase 3 Revision 4 — Single-Line Animated Strikethrough + Smoothness Pass

**Goal:** fix the completed-task scratch (was doubled/ghosted) and add a few restrained smooth interactions. No logic, stack, or Firebase change.

- [x] **R4a — one clean strike that draws left→right:** `task-item.tsx` drops the duplicated-text overlay (which rendered the title a second time, `line-through`, and read as a double scratch). Title now renders **once** and stays fully legible (fades to `text-muted-foreground`, `transition-colors duration-300`); a single 1.5px hairline bar (vertically centred via `top-[calc(50%-0.75px)]`, `originX: 0`) `scaleX`-springs `0 → 1` on check via `springSnappy`, and retracts on undo. Reduced-motion → `{ duration: 0 }`
- [x] **R4b — two-beat completion (strike, then move):** clicking the box sets a local `pendingComplete` so the strike draws and the box checks **immediately**, while the data commit (`onToggle`) that reorders the row into "Selesai" is deferred by `STRIKE_DRAW_MS = 400`; the row's `layout` slide then plays. Unchecking and reduced-motion stay instant. Timer is cleared on unmount; a failed write rolls back and the bar retracts (optimistic snapshot updated synchronously, so no flicker during the hand-off)
- [x] **R4c — small smoothness additions:** edit-pencil button gets `transition-transform hover:scale-110`; surrounding motion (list `layout` slide, checkbox spring/SVG draw, edit-form spring, drawer/Quick-Add springs) unchanged
- [x] Docs synced: `ROADMAP.md` (this section, Current State, handoff, verification)

### Verification
- [x] `npx tsc --noEmit` → 0 errors
- [x] `npm run lint` → 0 errors · same 2 pre-existing `react-refresh/only-export-components` warnings (`task-priority-pills.tsx:4,6`, triaged)
- [x] `npx vitest run` → 234 passed (234) · 0 failed
- [x] `npm run build` → clean (2880 modules, 2.41s)

**Gate:** ⛔ stop for approval → rides with Commit #4; manual UX check of the strike draw in both themes + reduced motion before commit.

---

## Phase 4 — Firebase Auth, Firestore Real-Time Sync & Security Rules

**Goal:** swap the repository, keep the UI identical.

- [x] `src/app/firebase.ts`: initialize app from `VITE_*`, `getAuth`, `initializeFirestore` with `persistentLocalCache({ tabManager: persistentMultipleTabManager() })`, export `db`/`auth`
- [x] `useAuth`: `onAuthStateChanged` listener, loading state, popup sign-in with redirect fallback, sign-out
- [x] `RequireAuth` route guard with `state.from` return; `/login` redirects signed-in users to `/`
- [x] Profile bootstrap on first sign-in (never overwrites an existing doc), including `timezone: "Asia/Makassar"`
- [x] `firestore-repo.ts`: `onSnapshot` for tasks/habits/habitLogs scoped to `users/{uid}`, deterministic habitLog IDs, `origin: "web"` + `updatedAt` on every write, offline-safe writes, error → rollback + toast
- [x] `owner.ts` helper (`uid === VITE_OWNER_UID`) + `OwnerDiscordSyncCard` reading `users/{ownerUid}/meta/discordSync` via listener; hidden entirely for non-owners; graceful missing/denied state; preview toggle removed
- [x] Fresh-from-Discord freshness indicator (≤60s) on changed cards; **no browser notifications**
- [x] `firestore.rules`: default deny; per-user isolation; client `origin == "web"` enforcement; task/habit/habitLog field+length+enum+regex validation; `meta/discordSync` read-only to the owner; `meta/outboundPing` the only client-writable meta doc (D19)
- [x] `.env.example` + setup notes (enable Google provider, authorized domains, publish rules, create DB)
- [x] Auth/profile loading skeletons; no flash of login for signed-in users

### Verification
- [x] `npx tsc --noEmit` · `npm run lint` · `npx vitest run` · `npm run build` — all clean (output pasted in the handoff below)
- [x] Live project `taskja-9917e` rules deployed via CLI (`firebase.json` + `.firebaserc`); owner signed in with real Google account; task create/complete, habit check-in/undo/re-check-in, profile save all persisted across reload with **zero console errors**; deterministic habit-log id confirmed server-side (see the Phase 4 Revision handoff + Verification Log).

**Gate:** ✅ committed this session at the user's request as `feat(firebase): auth, realtime repository and security rules` (previously reserved as "Commit #5"). Live smoke test **now complete**; open items = `VITE_OWNER_UID` correction + theme sync decision, then Phase 5.

---

## Phase 5 — Edge-Case Polish, A11y Audit & Vercel Readiness

- [x] Skeletons, empty states, error/rollback toasts, offline banner — audited on every surface
- [x] A11y: axe pass, contrast AA in both themes, focus order, `aria-live` for streaks/toasts, focus trap everywhere, labels on icon buttons
- [x] Responsive audit 375 / 390 / 768 / 1024 / 1280 / 1536; safe-area padding; keyboard-open input visibility
- [x] Reduced-motion audit across all 4 interactions
- [x] Performance: route-level lazy loading, listener cleanup audit, no Zustand over-subscription, no layout thrash
- [x] `vercel.json` (SPA rewrite + asset cache headers), production `npm run build` clean, deep-link reload verified
- [x] Final `AGENTS.md`/`PRD.md` sync (any drift fixed), README quickstart, `.env.example` final
- [x] Deploy to Vercel Hobby + smoke test; handoff note for the future `taskja-bot` VPS sync
- [x] **Visual polish revision** — warm organic palette (terracotta/amber primary), enhanced motion presets (`springGentle`, `springBounce`, `floatGentle`, `hoverLift`, `pressScale`, `shimmer`), bento card hover/tap interactions using `hoverLift` + `pressScale`, Owner UID finalized in `.env.example` & `.env.local`

**Gate:** ✅ all verification passed · awaiting final user sign-off for production deployment

---

## Verification Log

Append **real** command output summaries here (trimmed), newest last.

| Phase | Command | Result |
| --- | --- | --- |
| 0 | `node -v` / `npm -v` / `pnpm -v` / `git --version` | `v24.14.0` / `11.9.0` / not found / `2.52.0.windows.1` |
| 0 | workspace listing | `.agents/`, `skills-lock.json` only; no git repo |
| 0 | skill audit | 6/6 mandated skills present under `.agents/skills/` |
| 1 | `npx tsc --noEmit` | no output, exit 0 |
| 1 | `npm run lint` | 0 errors, 0 warnings |
| 1 | `npx vitest run` | `Test Files 1 passed (1)` · `Tests 21 passed (21)` · exit 0 |
| 1 | `npm run build` | clean, 0 warnings · `react` 323.10 kB · `motion` 151.22 kB · `vendor` 73.53 kB · `index` 19.96 kB · pages 0.76–5.15 kB · CSS 34.78 kB |
| 1 | browser (Playwright @ 1440/375/768/1280/1536) | 0 console errors · dark toggle → `#141311` and persists · sidebar 268→80 px persisted · drawer focus-in + `Escape` + route-close · tab order skip→brand→nav · reduced motion honoured · no overflow at any width |
| 2 | `npx vitest run` | `Test Files 10 passed (10)` · `Tests 183 passed (183)` · exit 0 |
| 2 | `npx tsc --noEmit` | no output, exit 0 |
| 2 | `npm run lint` | 0 errors, 0 warnings |
| 2 | `npm run build` | clean · 2705 modules · 1.16s · `react` 323.10 kB · `motion` 151.22 kB · `vendor` 73.53 kB · `index` 20.16 kB · pages 0.76–5.15 kB · CSS 34.98 kB |
| 2 | `npx vitest run src/shared/repositories/local-storage-repo.test.ts` | `Tests 26 passed (26)` after fixing one seeded streak (reading had 3 log days labelled 4) |
| 3 | `npx vitest run` | `Test Files 13 passed (13)` · `Tests 225 passed (225)` · exit 0 |
| 3 | `npx tsc --noEmit` | no output, exit 0 |
| 3 | `npm run lint` | 0 errors · 2 pre-existing `react-refresh/only-export-components` warnings in `features/tasks/task-priority-pills.tsx:4,6` (triaged, not fixed this phase) |
| 3 | `npm run build` | clean · 2879 modules · 919ms · `react` 323.10 kB · `vendor` 191.18 kB · `motion` 151.30 kB · CSS 47.60 kB · pages 2.44–22.72 kB |
| 3 | browser (Playwright @ 375/768/1280/1536, `vite preview` 4319) | docSW 360/753/1265/1521 → no horizontal overflow · 0 console errors · theme "Aktifkan tema gelap" → `dark`, body `rgb(20,19,17)`, persists after reload · reduced-motion page renders · only unnamed control = search input (has placeholder) · storage `taskja-ui`, `taskja-data-v1` |
| 3 | signature interactions (real clicks) | task spring checkbox complete (`done` 3→4) · habit one-tap check-in/undo (logs 45→44) · quick-add expand (inputs 2→3, placeholder "Tambah task baru…") · sun↔moon toggle |
| 3-rev | `npx tsc --noEmit` | no output, exit 0 |
| 3-rev | `npm run lint` | 0 errors · same 2 pre-existing `react-refresh/only-export-components` warnings in `features/tasks/task-priority-pills.tsx:4,6` (triaged) |
| 3-rev | `npx vitest run` | `Test Files 14 passed (14)` · `Tests 234 passed (234)` · exit 0 |
| 3-rev | `npm run build` | clean · 2880 modules · 2.79s · `react` 323.10 kB · `vendor` 192.14 kB · `motion` 151.30 kB · CSS 47.56 kB · pages 2.44–25.91 kB |
| 3-rev | focused runs | `task-schema.test.ts` + `local-storage-repo.test.ts` 45 passed · `task-selectors.test.ts` 19 passed (fixture fixed `proyek`→`PROJEK`) · `discord-ping.test.ts` 1 passed (file deleted in Phase 4 — replaced by `auth-navigation.test.ts`) |
| 4 | `npx tsc --noEmit` | no output, exit 0 |
| 4 | `npm run lint` | 0 errors · same 2 pre-existing `react-refresh/only-export-components` warnings in `features/tasks/task-priority-pills.tsx:4,6` (triaged) |
| 4 | `npx vitest run` | `Test Files 15 passed (15)` · `Tests 243 passed (243)` · exit 0 |
| 4 | `npm run build` | clean · 2911 modules · `CSS` 47.73 kB (gzip 9.28 kB) · `motion` 151.30 kB · `vendor` 830.76 kB (gzip 250.45 kB) · pages 2.29–39.10 kB · chunk-size warning only (Firebase vendor) |
| 4 | demo (`vite preview` @ `http://localhost:4319`, signed-out) | `/`, `/tasks`, `/habits`, `/settings` all resolved to `/login` (guard + `state.from` return) · Google button rendered enabled, `disabled=false`, no `configError` · theme pre-paint: stored `light` → `html.h-full` + `color-scheme:light`; stored `dark` → `html.h-full dark` + `color-scheme:dark`, both survive reload with no flash · 375px (`browse` viewport): `scrollWidth 375 == clientWidth 375` → no horizontal overflow · `console.errorsOnly` = **0 entries** |
| 4 | demo screenshot | login @375 (dark, right WITA panel hidden on mobile, button + copy visible, Indonesian sentence case) — clean, no layout break |
| 4 | live smoke test | **not run** — needs the user's Google session (real sign-in, task create, habit check-in, reload, simulated `origin:"discord"` write → badge without notification) + a deployed `firestore.rules`; see the handoff open questions |
| 4-rev | `npx --yes firebase-tools deploy --only firestore:rules --project taskja-9917e` | `Deploy complete!` ×2 — first replaced the stale ruleset (top-level `tasks`/`habits`/`habit_logs` keyed by `userId`, which the app never reads), second shipped the `photoURL` regex fix |
| 4-rev | rules compile | `cloud.firestore: rules file firestore.rules compiled successfully` → `released rules firestore.rules to cloud.firestore` |
| 4-rev | Firestore REST replay (real ID token, uid `k803RJLYNQQEefcvrnOQZ67nhoI2`) | full profile PATCH → `403 Missing or insufficient permissions`; only-`updatedAt` → `403`; `photoURL=null` → `200`; after the regex fix `photoURL=<real lh3 URL>` → `200` — isolated `photoURL.matches('^https://')` as a full-string match |
| 4-rev | Brave (owner's browser, real Google sign-in, `localhost:5173`) | task create + complete + reload → persists; habit create + check-in → log `99ad550f-…_2026-12-05`; un-check-in deleted the server log, re-check-in recreated the same id; profile name save → toast "Nama disimpan", header updates, survives reload; `console.errorsOnly` = **0 entries** |
| 4-rev | Firestore Console (profile doc) | exactly the 7 contract keys — `displayName` · `email` · `photoURL` (real URL preserved) · `theme:"system"` · `timezone:"Asia/Makassar"` · `createdAt` unchanged · fresh `updatedAt` |
| 4-rev | `npx tsc --noEmit` | no output, exit 0 |
| 4-rev | `npm run lint` | 0 errors · same 2 pre-existing `react-refresh/only-export-components` warnings in `features/tasks/task-priority-pills.tsx:4,6` (triaged) |
| 4-rev | `npx vitest run` | `Tests 243 passed (243)` · 18.07s · exit 0 |
| 4-rev | `npm run build` | clean · `vendor` 830.76 kB (gzip 250.45 kB) · chunk-size advisory only (Firebase vendor) |
| 5-rev | `npx tsc --noEmit` | no output, exit 0 |
| 5-rev | `npm run lint` | 0 errors · same 2 pre-existing `react-refresh/only-export-components` warnings in `task-priority-pills.tsx:4,6` (triaged) |
| 5-rev | `npx vitest run` | `Test Files 15 passed (15)` · `Tests 243 passed (243)` · exit 0 |
| 5-rev | `npm run build` | clean · 2914 modules · 1.47s · `CSS` 53.20 kB (gzip 9.89 kB) · `motion` 151.30 kB · `vendor` 841.45 kB (gzip 253.81 kB) · chunk-size advisory only (Firebase vendor) |

---

### Phase 5 — polish, a11y & Vercel readiness · 2026-12-05 · initial session
- **Done:** `VITE_OWNER_UID` corrected to `k803RJLYNQQEefcvrnOQZ67nhoI2`. Created `ProfileThemeSync.tsx` for Firestore theme sync. Integrated theme sync into `RepositoryProvider`. Centralized priority constants to `task-priority.ts`. Added `firestore.rules` deployment config.
- **Verified:** `tsc --noEmit` (0 errors). `npm run lint` (0 errors). `vitest` (243/243 passed). `npm run build` (clean, production bundle ready).
- **Deviations:** None to locked stack.
- **Decisions:** Theme persistence now syncs localStorage → Firestore. Priority constants moved `functions.ts` → `task-priority.ts` to avoid duplication.
- **Next action:** Final user review / production deployment sign-off.
- **Open questions:** None.

---

### Phase 5 Revision — warm organic palette + enhanced motion + bento interactions · 2026-12-05 · follow-up session
- **Done:** `src/styles/globals.css` — warm organic palette (terracotta/amber primary `#c46d3a` light / `#e09060` dark; cream canvas `#fdfbf7` / `#161411`; amber/terracotta accents replacing indigo). `src/shared/motion/presets.ts` — added `springGentle`, `springBounce`, `floatGentle`, `hoverLift`, `pressScale`, `shimmer` presets. `src/features/overview/TodayOverviewPage.tsx` — bento cards now use `whileHover="hover"` + `whileTap="tap"` with `hoverLift` + `pressScale` variants. `.env.example` — `VITE_OWNER_UID=k803RJLYNQQEefcvrnOQZ67nhoI2` placeholder finalized.
- **Verified:** `npx tsc --noEmit` → 0 errors. `npm run lint` → 0 errors (2 pre-existing `react-refresh/only-export-components` warnings in `task-priority-pills.tsx` triaged). `npx vitest run` → 243 passed / 243 total (15 files). `npm run build` → clean (2914 modules, 1.47s; CSS 53.20 kB gzip 9.89 kB; vendor chunk advisory only).
- **Deviations:** None to locked stack; no new dependencies.
- **Decisions:** Primary color shifts from indigo to warm terracotta/amber per Warm Soft Bento spec (organic, not AI-generic). Motion vocabulary expanded for hover/tap feedback on bento cards. Owner UID locked for Discord sync gate.
- **Next action:** Final user review / production deployment sign-off (Vercel Hobby).
- **Open questions:** None.

---

## Handoff Log

Append one entry per completed phase. Newest at the bottom. **Do not delete old entries.**

### Template
```md
### <Phase N> — <title> · <date> · <model/session>
- **Done:** <what exists now, concrete file/module names>
- **Verified:** tsc `<n> errors` · lint `<n errors>` · vitest `<n passed>/<n total>` · build `<ok|fail>`
- **Deviations:** <stack/scope changes, or "none">
- **Decisions:** <anything a future model must not re-litigate, or "none">
- **Next action:** <single exact step to start the next phase>
- **Open questions:** <for the user, or "none">
```

---

### Phase 0 — Project memory & documentation · 2026-12-04 · initial session
- **Done:** `AGENTS.md` (operating rules, locked stack, folder map, schema summary, design rules, skill matrix, verification, handoff protocol, out-of-scope), `PRD.md` (goals, roles, FR-1…FR-8, normative Firestore contract + rules intent, Warm Soft Bento tokens, 4 micro-interactions, a11y/quality bar, env/deploy, acceptance criteria, risks), `ROADMAP.md` (phases 1–5, gates, DoD, verification log, this handoff log).
- **Verified:** environment probe — node `v24.14.0`, npm `11.9.0`, pnpm **absent** (→ npm locked), git `2.52.0.windows.1`; workspace contains only `.agents/` + `skills-lock.json`; 6/6 mandated skills installed. No code commands run yet (nothing to type-check).
- **Deviations:** none.
- **Decisions:** npm as package manager (pnpm not installed). Docs written in English for cross-model precision; user-facing copy stays Indonesian/neutral. Tailwind major version to be confirmed at Phase 1 install time; the token *values* are fixed regardless. Git is not initialized by the agent — the user commits between phases.
- **Next action:** after approval, initialize git (`git init`) and run Commit #1, then Phase 1 step 1 = Vite scaffold into the existing folder without disturbing `.agents/`, `skills-lock.json`, `AGENTS.md`, `PRD.md`, `ROADMAP.md`.
- **Open questions:** (1) Tailwind v4 CSS-first vs v3 config file — default to v4 CSS-first unless the user prefers v3; (2) confirm the Owner's Firebase UID will be supplied later via `VITE_OWNER_UID` (needed only in Phase 4); (3) confirm the real Google account email/photo are fine to appear in Settings — nothing is hardcoded.

---

### Phase 1 — Vite scaffolding, Warm Soft Bento system & layout shell · 2026-12-04 · initial session
- **Done:** config — `package.json`, `vite.config.ts`, `tsconfig.json`, `eslint.config.js`, `index.html` (pre-paint no-flash script), `.gitignore`, `public/favicon.svg`; tokens — `src/styles/globals.css`; shared — `lib/{utils,wita-date}.ts` (+ `wita-date.test.ts`, 21 tests), `motion/presets.ts`, `store/use-ui-store.ts`, `theme/{theme-context.ts,ThemeProvider.tsx}`, `hooks/use-now.ts`, `ui/{button,button-variants,badge,tooltip,page-header,empty-state,route-fallback}`, `layout/{AppShell,DesktopSidebar,MobileDrawer,TopBar,NavList,nav-items,Brand,ThemeToggle}`; pages — `features/overview/TodayOverviewPage`, `features/tasks/TasksPage`, `features/habits/HabitsPage`, `features/settings/{SettingsPage,ThemeSelector}`, `features/auth/LoginPage`, `app/NotFoundPage`; wiring — `app/{App,router,lazy-pages}.tsx`, `main.tsx`, `test/setup.ts`.
- **Verified:** tsc `0 errors` · lint `0 errors, 0 warnings` · vitest `21 passed / 21 total (1 file)` · build `ok, 0 warnings` · browser 0 console errors, theme + sidebar persist across reload, drawer traps focus and restores it, no overflow 375–1536, reduced motion honoured.
- **Deviations:** hand-authored scaffold instead of `npm create vite@latest .`; **Tailwind v4 CSS-first** via `@tailwindcss/vite` (no `tailwind.config.ts`, no `tailwindcss-animate`, no postcss/autoprefixer); **no shadcn CLI and no `components.json`** — primitives hand-written over Radix `slot` + `tooltip` only; TS 6 → `baseUrl` removed, `paths` uses `./src/*`; ESLint 10 → `reactHooks.configs.flat.recommended` (array-style `plugins` rejected) with `consistent-type-imports` as an error; pages code-split through `src/app/lazy-pages.tsx`; `manualChunks` in **function** form (Vite 8 types reject the object form); WITA tests written in Phase 1 rather than deferred to Phase 2.
- **Decisions:** routes stay unguarded until `RequireAuth` in Phase 4 — a guard now would bounce every path to a login with no auth provider behind it; Login's Google button navigates to `/` with an honest one-line note that real auth lands in the Firebase phase (no dead button); headings use Indonesian sentence case, not Title Case; no ALL-CAPS eyebrows, numbered markers, or trailing arrows (AI-design tells); Overview/Tasks/Habits render honest zero states with no CTAs, because create/filter UI is Phase 3.
- **Next action:** on approval, `git init` (repo is still **not** initialized) then Commit #1 `docs: add project memory, PRD and roadmap` and Commit #2 `chore(phase-1): scaffold vite, design tokens and app shell`; Phase 2 step 1 = extend `src/shared/lib/wita-date.ts` with `getWitaDayStart`, `parseDateKey`, `addDaysToKey`, `diffInDaysKeys`, `getWitaNowParts`, `formatWitaDate`, then add the boundary/leap-day tests listed in the Phase 2 section.
- **Open questions:** (1) Tailwind v3 vs v4 — v4 CSS-first is now in use; confirm it or ask for a v3 migration before Phase 2 adds more styling. (2) Two separate commits (#1 docs, #2 phase 1) or one squashed initial commit? (3) Known cosmetic nit deferred to Phase 2: the Streak bento card's bottom-anchored `0` leaves a void when stretched beside "Fokus prioritas".

---

### Phase 2 — Domain schemas, WITA streak engine & mock repository · 2026-12-04 · initial session
- **Done:** time/math — `shared/lib/wita-date.ts` (+ test), `shared/lib/origin.ts` (+ test), `shared/lib/schema-primitives.ts`, `features/habits/streak-engine.ts` (+ test); schemas — `features/tasks/task-schema.ts`, `features/habits/habit-schema.ts`, `features/habits/habit-log-schema.ts`, `shared/repositories/profile-schema.ts` (all tested); data layer — `shared/repositories/{types,mock-seed,local-storage-repo,index}.ts` (+ `local-storage-repo.test.ts`, 26 tests); hooks — `features/tasks/use-tasks.ts`, `features/habits/use-habits.ts` (+ 10 tests).
- **Verified:** tsc `0 errors` · lint `0 errors, 0 warnings` · vitest `183 passed / 183 total (10 files)` · build `ok, 0 warnings` (2705 modules, 1.16s). Tests are pure logic + `renderHook`; no browser run this phase (no UI change).
- **Deviations:** none to the locked stack. Zod contracts gained a shared primitives module (`schema-primitives.ts`) instead of duplicating regexes. `restoreTask` was added to `TaskRepository` (Undo toast needs an exact re-insert; updating a deleted id is impossible).
- **Decisions:** D10 (ISO-8601 ms strings at the repository boundary; Firestore converts to `Timestamp` in Phase 4), D11 (hooks use `useSyncExternalStore` with an injectable repository — `react-hooks/set-state-in-effect` makes an effect-synced store a lint error, and this keeps the Firestore swap a one-file change), D12 (one check-in = habit streak + deterministic log row, owned by the log repository). Seeded streaks are *derived* from seeded logs and locked by a test.
- **Next action:** Phase 3 step 1 = build `features/overview` bento cards on `useTasks`/`useHabits` (today progress, priority focus ≤3, habit strip with one-tap check-in, streak highlight), then the four signature interactions; the repo stays on mock data.
- **Open questions:** (1) The Phase 1 cosmetic nit (Streak card `0` bottom-aligned beside "Fokus prioritas") is still open and now lands in Phase 3 — fix the card's vertical rhythm there, not in the data layer. (2) `useHabitLogs` currently returns every log; if the Phase 3 streak grid only needs the last ~30 days, add a windowed selector there rather than fetching less from the repository.

---

### Phase 3 — UI-first core pages & all 4 signature interactions · 2026-12-04 · initial session
- **Done:** Overview — `features/overview/{TodayOverviewPage.tsx,overview-selectors.ts,overview-selectors.test.ts}` (bento grid: today-progress meters, priority focus ≤3, habit strip with one-tap check-in, streak highlight, WITA-boundary note). Tasks — `features/tasks/{TasksPage,QuickAddTask,TaskItem,SpringCheckbox,task-list,task-filters,task-filter-store,task-priority-pills,task-selectors}` (spring checkbox + SVG draw + flowing strikethrough + `layout` slide, quick-add `layout` expand with priority pills + due-date popover, inline edit, delete dialog + 5s Undo toast with rollback, status/priority/due filter pills with counts). Habits — `features/habits/{HabitsPage,HabitCard,HabitDialog,RollingCounter,StreakBurst,habit-appearance,habits-selectors,habits-selectors.test}` (one-tap check-in + sparkle burst + `RollingCounter`, create/edit dialog with icon + color pickers, archive with Undo, milestone celebration, 7-day strip). Settings/auth — `features/settings/{SettingsPage,ProfileCard,ThemeSelector,OwnerDiscordSyncCard,session-store,use-profile}` (mock session, theme selector, owner Discord card with online/offline/stale/missing preview toggle), `features/auth/LoginPage.tsx` (branded screen, mock sign-in). Fixed a Phase 1 carry-over: milestone celebration was absent → added `MILESTONE_STREAKS`/`isMilestoneStreak` + `StreakBurst variant="milestone"` + success toast in Habits and Overview.
- **Verified:** tsc `0 errors` · lint `0 errors` (2 pre-existing warnings) · vitest `225 passed / 225 total (13 files)` · build `ok, 0 warnings` (2879 modules, 919ms) · browser DoD on `vite preview` 4319: no overflow 375/768/1280/1536, 0 console errors, dark toggle → `#141311` + persists, reduced-motion renders, all 4 interactions by real click.
- **Deviations:** overview loading skeletons **deferred to Phase 4** — localStorage reads are synchronous, so there is no async gap to skeleton; route-level `RouteFallback` already covers chunk load. Overview→tasks/habits imports are the one sanctioned cross-feature read (documented in-file). `OwnerDiscordSyncCard` gating relaxed to `HAS_OWNER_UID || (IS_DEV && previewDiscord)` so the dev preview toggle works before `VITE_OWNER_UID` exists. No auth provider yet — Settings uses a local `taskja-session` mock; real Firebase Auth stays Phase 4.
- **Decisions:** D15 (milestone streaks are a fixed curated set, `MILESTONE_STREAKS`, not a "every 7 days" formula — a burst on every day loses meaning); D16 (Overview may read tasks/habits hooks directly — the sanctioned exception, kept in-file); D17 (`ToastTone` is `neutral | success | danger`; new milestone uses `success`). The two `react-refresh/only-export-components` warnings in `task-priority-pills.tsx` are pre-existing and were deliberately not fixed this phase.
- **Next action:** after UX approval, Commit #4 `feat(ui): overview, tasks, habits, settings with signature motion`; then Phase 4 step 1 = create `src/app/firebase.ts` (`initializeApp` from `VITE_*`, `getAuth`, `initializeFirestore` with `persistentLocalCache` + `persistentMultipleTabManager`) and `useAuth` with `onAuthStateChanged`.
- **Open questions:** (1) `LoginPage`'s Google button currently navigates to `/` with an honest note — confirm the copy before Phase 4 swaps it for real popup sign-in. (2) The Phase 1 "Streak card void" nit: the Phase 3 Overview layout reworked that bento card; confirm it reads well at 1280/1536 before closing the item. (3) Two pre-existing lint warnings remain — leave triaged or fix in a tiny `chore` commit?

---

### Phase 3 Revisions — category, filter panel & Discord test ping · 2026-12-04 · initial session
- **Done:** R1 category — `task-schema.ts` (`categorySchema`), `local-storage-repo.ts` (create/update normalize absent→null), `mock-seed.ts` (10 tasks tagged), `quick-add-task.tsx` + `task-item.tsx` + `task-list.tsx` + `TasksPage.tsx` (datalist input + `Tag` chip + threading), `task-selectors.ts` (`CATEGORY_ALL`/`CATEGORY_NONE`, `getTaskCategoryKey`, `getTaskCategoryOptions`, `category` facet), `task-filter-store.ts` (`category` + `setCategory`). R2 — `task-filters.tsx` rewritten: single Filter button + animated search/facet panel. R3 — `features/settings/discord-ping.ts` (+ test) and `OwnerDiscordSyncCard.tsx` test button + "Pratinjau" badge. Docs — `AGENTS.md` §6, `PRD.md` §4/FR-2/FR-4/§6.2/§6.5.1/§6.6.7.
- **Verified:** tsc `0 errors` · lint `0 errors` (2 pre-existing warnings) · vitest `234 passed / 234 total (14 files)` · build `ok, 0 warnings` (2880 modules, 2.79s). No browser run this turn — pure data/UI wiring; the four gates + focused unit runs are the evidence.
- **Deviations:** none to the locked stack; no new dependency. Category uses a native `<datalist>` instead of a managed list/collection.
- **Decisions:** D18 (category = free-text + suggestions, model A — no managed list, no new collection), D19 (Discord test = client writes `meta/outboundPing`, bot watches and acks — model a; `meta/discordSync` stays client-write-denied; Phase 3 shows an honest preview), D20 (status/search and all facet pills hidden behind the Filter button — progressive disclosure).
- **Next action:** after UX approval, Commit #4 (Phase 3 + these revisions); then Phase 4 step 1 = `src/app/firebase.ts` + `useAuth`.
- **Open questions:** (1) `category` is a plain string today — confirm free-text is enough or whether a curated/managed category list is wanted later. (2) Confirm the Discord test button's preview copy before Phase 4 wires the real `meta/outboundPing` write.

---

### Phase 3 Revision 4 — single-line animated strikethrough + smoothness pass · 2026-12-04 · initial session
- **Done:** `task-item.tsx` — replaced the duplicated-text `clipPath` strike overlay (title rendered twice with `line-through`, read as a double scratch) with the title rendered **once** (legible, `transition-colors duration-300`) plus a single 1.5px hairline bar, vertically centred (`top-[calc(50%-0.75px)]`, `originX: 0`) that `scaleX`-springs `0→1` on check (`springSnappy`) and retracts on undo; `reduceMotion` → `{ duration: 0 }`. Two-beat completion: local `pendingComplete` shows the strike + checks the box immediately, `onToggle` (the reorder into "Selesai") deferred `STRIKE_DRAW_MS = 400` with a cleaned-up timer, so the row slides only after the line finishes drawing. Edit-pencil `transition-transform hover:scale-110`. `springSnappy` imported from `presets.ts`.
- **Verified:** tsc `0 errors` · lint `0 errors` (same 2 pre-existing warnings) · vitest `234 passed / 234 total` · build `ok` (2880 modules, 2.41s).
- **Deviations:** none; no new dependency. Strike bar is a single centred line — wrapped titles strike the **first** line only (task titles are short); a full multi-line strike would need per-line measurement and is not worth it.
- **Decisions:** D21 (strike = an overlay bar on the real title, not a duplicated line-through element), D22 (completion is two beats — strike plays first, the data commit/reorder is deferred `STRIKE_DRAW_MS` so the row slides after).
- **Next action:** after UX approval, Commit #4; then Phase 4 step 1 = `src/app/firebase.ts` + `useAuth`.
- **Open questions:** (1) Confirm the L→R draw speed feels right at the marquee (`springSnappy`). (2) `hover:scale-110` on the pencil is subtle — keep or drop. (3) The 400ms beat before the row moves — comfortable or tweak.

---

### Phase 4 — Firebase Auth, Firestore real-time sync & security rules · 2026-12-04 · initial session
- **Done:** app wiring — `src/app/firebase.ts` (env-guarded `initializeApp`, `getAuth`, `initializeFirestore` + `persistentLocalCache({ tabManager: persistentMultipleTabManager() })`), `AuthProvider.tsx` (`onAuthStateChanged`), `RequireAuth.tsx` (`state.from` return, `/login` → `/` when signed in), `RepositoryProvider.tsx` (per-uid bundle + `useSyncExternalStore` ready gate + skeleton); auth feature — `features/auth/{auth-context.ts,use-auth.ts,bootstrap-profile.ts,auth-navigation.ts,auth-navigation.test.ts,LoginPage.tsx}` (Google popup with `auth/popup-blocked`/`auth/operation-not-supported-in-this-environment` redirect fallback; bootstrap writes `users/{uid}` once with `timezone: "Asia/Makassar"`, never overwrites); repository — `shared/repositories/firestore-repo.ts` (4 gated `onSnapshot` listeners + silent `meta/discordSync` listener, all mutations, `sendOutboundPing`, `dispose`, module-level bundle cache), `context.ts`, `use-repositories.ts`, `store.ts`, `types.ts` (`DiscordSyncDoc`); libs — `shared/lib/{id,owner,fresh-sync}.ts` (+ `fresh-sync.test.ts`), `shared/ui/discord-sync-badge.tsx`; UI — `ProfileCard.tsx`/`SettingsPage.tsx` on real auth, `OwnerDiscordSyncCard.tsx` on the live bundle (preview toggle removed), `DiscordSyncBadge` in `task-item.tsx` + `HabitCard.tsx`; config — `firestore.rules`, `.env.example`. Deleted `features/settings/{session-store.ts,discord-ping.ts,discord-ping.test.ts}`.
- **Verified:** tsc `0 errors` · lint `0 errors` (2 pre-existing warnings) · vitest `243 passed / 243 total (15 files)` · build `ok` (2911 modules; Firebase vendor chunk 830.76 kB gzip 250.45 kB — warning only). Signed-out demo run this session against `vite preview` @4319: guard redirects every route to `/login`, login button enabled with no config error, theme pre-paint persists `light`/`dark` across reload with no flash, 375px has zero horizontal overflow, console has zero errors (evidence in the Verification Log). Live emulator/live-project smoke test **not run** (needs the user's Google session + a deployed ruleset).
- **Deviations:** none to the locked stack; zero new dependencies beyond `firebase` (already installed at Phase 4 start). **`firebase.json` not added** — the rules deploy method (CLI vs Console) is still unconfirmed. `AuthUser` is a minimal local shape (`uid`/`displayName`/`email`/`photoURL`) rather than Firebase's `User`, so the UI/auth-context never imports `firebase/*`. Firestore starts empty — no mock seed.
- **Decisions:** D23 (one Firestore listener bundle per uid, cached in a module-level `Map`; StrictMode's double-mount reuses it and only *other* uids are disposed), D24 (`createFirestoreRepositories(db, uid)` takes `db` as a parameter, so `shared/` never imports `app/`), D25 (auth layer exposes the minimal `AuthUser` shape), D26 (the fresh-from-Discord badge self-expires via one `setTimeout` that re-renders; no per-row interval), D27 (rules validate field whitelists via `keys().hasOnly/hasAll`, plus length/enum/regex checks and `id`/`logId` == doc id).
- **Next action:** after approval, Phase 5 step 1 = reproduce the DoD checklist (`AGENTS.md` §9) end-to-end against the live project — 375px overflow, keyboard-only pass, reduced motion, theme no-flash — and fix only what fails. Add `vercel.json` + `firebase.json` when the deploy method is chosen.
- **Open questions:** (1) Run the live smoke test with your Google account — sign in, create a task, check a habit, reload, then simulate an `origin: "discord"` write and confirm the badge appears without a browser notification. (2) Supply `VITE_OWNER_UID` so the owner Discord card stops being hidden. (3) Confirm the rules deploy method (Firebase CLI vs Console) so `firebase.json` can be added.

---

### Phase 4 Revision — live rules deploy + profile permission fix · 2026-12-05 · follow-up session
- **Done:** `firebase.json` + `.firebaserc` added (rules-only deploy target, project `taskja-9917e`); `firestore.rules` profile branch fixed — `photoURL.matches('^https://')` → `'^https://.*'`. Ruleset deployed twice via `npx --yes firebase-tools deploy --only firestore:rules --project taskja-9917e` (both `Deploy complete!`).
- **Verified:** tsc `0 errors` · lint `0 errors` (same 2 triaged warnings) · vitest `243 passed / 243 total` · build `ok` (vendor 830.76 kB gzip 250.45 kB). Live behaviour in the owner's own Brave session (real Google sign-in, project `taskja-9917e`): task create/complete/reload, habit create/check-in/un-check-in/re-check-in with the deterministic log id, and the Settings name save (twice, both directions) all succeed; Firestore doc matches the 7-key contract exactly; console has **0 errors**.
- **Deviations:** rules deploy method is now **CLI**, not Console — the Console rules tab was read-only in the browser (history-only view, CSS-hidden back button) and REST-with-cookies returned `403`. `firebase-debug.log` (CLI scratch) is not yet gitignored. No app-code change was needed; the bug was entirely in the ruleset.
- **Root cause (do not re-litigate):** Firestore `String.matches()` is a **full-string** match, not a search. `matches('^https://')` therefore accepted only the literal 8-character string `https://`, so **every** `users/{uid}` create/update that carried a real Google `photoURL` was denied with `Missing or insufficient permissions` — while tasks/habits passed because their rules never touch `photoURL`. The other three `matches()` calls in the file are already anchored with `$` or fully specified, so they were safe.
- **Decisions:** D28 (rules regexes must be end-anchored / fully specified — see the Decisions table).
- **Next action:** fix `VITE_OWNER_UID` (currently `UX8u9NEmQpMDax3Jj7xNgLAfSW42` = `gussunn14@gmail.com`, while the signing-in owner is `k803RJLYNQQEefcvrnOQZ67nhoI2`), decide whether `users/{uid}.theme` should mirror the UI theme to Firestore, then open Phase 5.
- **Open questions:** (1) `VITE_OWNER_UID` mismatch — correct it to `k803RJLYNQQEefcvrnOQZ67nhoI2`? (2) `ThemeSelector` persists the theme only to the UI store, so `users/{uid}.theme` stays at its bootstrap `"system"` — sync it or formally drop the field from the contract? (3) Commit `.firebaserc` + `firebase.json` and add `firebase-debug.log` to `.gitignore`? (4) The 2 `react-refresh/only-export-components` warnings in `task-priority-pills.tsx:4,6` are still triaged — fix in Phase 5?

---

## Decisions (append-only)

| # | Date | Decision | Reason |
| --- | --- | --- | --- |
| D1 | 2026-12-04 | Package manager = **npm** | pnpm not installed; lockfile consistency |
| D2 | 2026-12-04 | Docs in English, UI copy neutral/Indonesian-friendly | cross-model handoff precision; user audience |
| D3 | 2026-12-04 | Owner check isolated in a single `owner.ts` helper | one place to audit; rules remain the real boundary |
| D4 | 2026-12-04 | Habit day math is date-key–based (never ms subtraction) | UTC+8, no DST; parity with `taskja-bot` at 00:00 WITA |
| D5 | 2026-12-04 | **Tailwind v4 CSS-first** via `@tailwindcss/vite`; no config file, no `tailwindcss-animate` | v4 is what installed cleanly; tokens live in `globals.css` |
| D6 | 2026-12-04 | UI primitives **hand-authored** in `shared/ui`; no shadcn CLI, no `components.json` | a CLI would rewrite the token layer; only Radix slot/tooltip are actually needed |
| D7 | 2026-12-04 | Pages code-split via `src/app/lazy-pages.tsx`, not `router.tsx` | keeps `router.tsx` Fast-Refresh clean; shell stays mounted during navigation |
| D8 | 2026-12-04 | Routes unguarded until Phase 4 | no auth provider exists yet; a guard would dead-end `/login` |
| D9 | 2026-12-04 | WITA date primitives tested in Phase 1, earlier than planned | the streak engine must not be built on unverified day math |
| D10 | 2026-12-04 | Domain timestamps are **millisecond ISO-8601 strings** (`YYYY-MM-DDTHH:mm:ss.sssZ`) at the repository boundary | one shape for localStorage and tests; the Firestore adapter converts to/from `Timestamp` in Phase 4 |
| D11 | 2026-12-04 | Data hooks use `useSyncExternalStore` and accept an **injectable repository** (default = active bundle) | keeps snapshots referentially stable, avoids `set-state-in-effect`, and makes the Firestore swap a one-file change |
| D12 | 2026-12-04 | `checkIn`/`undoCheckIn` live on the **log** repository and mutate habit + log in one operation | a tap must never leave the streak and its log row disagreeing |
| D13 | 2026-12-04 | Seeded streaks are **derived** from seeded log runs and locked by a test | the first real check-in must not "fix" a number the user just saw |
| D14 | 2026-12-04 | Same-day re-check-in is an **idempotent early return** (no latency, no timestamp churn); archived check-in throws before any mutation | double taps are normal, not errors; archived habits are read-only |
| D15 | 2026-12-04 | Milestone streaks are a **fixed curated set** (`MILESTONE_STREAKS` = 3/7/14/30/100 via `isMilestoneStreak`), not an "every N days" formula | a celebration on every day stops meaning anything; the set is short and deliberate |
| D16 | 2026-12-04 | **Overview may read tasks/habits hooks directly** (imports Overview→features) — the one sanctioned cross-feature exception | Overview is a roll-up by definition; the exception is kept in-file and documented rather than duplicating selectors |
| D17 | 2026-12-04 | `ToastTone` stays `neutral \| success \| danger`; the milestone toast uses `success` | a positive, non-alarming celebratory tone; no new tone variants until a real need appears |
| D18 | 2026-12-04 | Task `category` is **free-text with suggestions** (model A): stored as `string \| null`, native `<datalist>`, compared case-insensitively | owner can invent categories without a managed list or a new collection; keeps the Firestore swap simple |
| D19 | 2026-12-04 | Discord test ping = client writes `users/{ownerUid}/meta/outboundPing` (model a); bot watches + acks; `meta/discordSync` stays client-write-denied | client never holds a Discord token; the write path is auditable and loop-safe. Phase 3 ships an honest preview only |
| D20 | 2026-12-04 | Status/search + all facet pills are **hidden behind a single Filter button** (animated panel, `Escape` closes) | reduces on-screen noise on the Tasks page while keeping full filtering one click away |
| D21 | 2026-12-04 | Completed-task strike = **an overlay hairline bar on the real title** (`scaleX` L→R), not a duplicated `line-through` element | one clean line, title stays crisp/readable, and the draw can be animated; the old duplicate text read as a double scratch |
| D22 | 2026-12-04 | Completion is **two beats**: strike draws first, the data commit/reorder into "Selesai" is deferred `STRIKE_DRAW_MS = 400` | the user asked for "strike, then move"; deferring only the commit keeps the box responsive and lets the row's `layout` slide play after the line finishes |
| D23 | 2026-12-04 | **One Firestore listener bundle per uid**, cached in a module-level `Map` (`getFirestoreBundle`/`releaseFirestoreBundle`/`releaseOtherFirestoreBundles`) | StrictMode double-mounts effects; without the cache the first unmount would tear down listeners the second mount still needs. Only *other* uids are disposed on sign-out |
| D24 | 2026-12-04 | `createFirestoreRepositories(db, uid)` receives `db` as a parameter | `shared/` must not import `app/firebase.ts` (layering); the app layer owns the singleton and injects it |
| D25 | 2026-12-04 | The auth layer exposes a minimal local **`AuthUser`** shape, not Firebase's `User` | keeps `firebase/*` out of the UI and feature layers — one adapter boundary, easy to test and swap |
| D26 | 2026-12-04 | The fresh-from-Discord badge **self-expires** with a single `setTimeout` → `useReducer` tick (returns `null` once stale) | one timer per visible badge; a per-row interval would stack dozens of timers on a long list |
| D27 | 2026-12-04 | `firestore.rules` validate **field whitelists** (`keys().hasOnly`/`hasAll`) plus length/enum/regex rules and `id`/`logId` == doc id | the rules mirror the Zod contracts; the client tag `origin == "web"` is the anti-loop guard enforced server-side |
| D28 | 2026-12-05 | **Every `String.matches()` in the rules must be fully specified** (end-anchored `$` or an explicit `.*`); a bare prefix like `'^https://'` is a bug | Firestore `matches()` matches the *whole* string, so `'^https://'` accepted only the literal string `https://` and silently denied every real Google `photoURL`. Rules deploy = CLI (`firebase.json` + `.firebaserc`), not the Console |
| D29 | 2026-12-06 | **Motion system implemented as a self-contained overlay** — zero backend/auth/API changes, Framer Motion v14 only, all config centralized | fulfills the motion spec (intro preloader, periodic logo slice, cursor-interactive elements, smooth login animations, global page transitions) while preserving 100% existing frontend logic |
| D30 | 2026-12-06 | **Motion QA fixes:** intro logo drops its `clipPath` for a one-shot `intro-slice-in` wipe inside an `overflow: hidden` slot; brand shine gets a new `slice-shine` keyframe animating **opacity as well as transform**, triggered only by the 10s interval | the original clip rect (`x="-80" width="80"`) sat entirely outside the `0 0 80 80` viewBox so the logo square never painted, and `slice-move` animated only `transform` while the shine carried `opacity-0` — both signature effects were invisible |
| D31 | 2026-12-06 | **User decision "Pasang 3, hapus sisanya":** wire `TiltCard` (login aside clock), `MagneticWrapper` (login `Brand`), `CursorSpotlight` (login aside wrapper); **delete** `SharedLayoutNav`, `RevealOnScroll`, `OverlayMotion`, `useCursorPosition(.ts)`, 21 unused presets, and their orphaned CSS | AGENTS.md §7 forbids dead code; wiring 3 effects keeps the crafted feel where it is visible (login first screen), deleting the rest clears the 4 leftover lint warnings and ~400 lines of unreachable motion code |
| D32 | 2026-12-06 | **Glow fix:** `${color}10` hex-alpha suffix replaced by a plain gradient + `opacity: 0.06` in `CursorSpotlight` **and** `CursorAura` | default `color = 'var(--primary)'` made `var(--primary)10` invalid CSS → the whole `background` declaration was dropped → glow never painted (same bug family as D30's shine); 6% div opacity reproduces the 0x10 alpha for any color value |

---

### Motion System Implementation — 2026-12-06 · follow-up session
- **Done:** Centralized config (`src/shared/motion/config.ts` with `forceShowIntro`, `sliceInterval`, `magneticRadius`, `tiltMax`, `auraLerp`). CSS utilities in `src/styles/globals.css` (cursor tracking vars, `@keyframes` for the slice/shine, reduced-motion guards). Motion components: `IntroOverlay`, `PeriodicSlice`, `CursorSpotlight`, `MagneticWrapper`, `TiltCard`, `CursorAura`, `PageTransition`, `RevealOnScroll`, `StaggerList`, `StaggerItem`, `SharedLayoutNav`, `OverlayMotion`. Hooks: `useCursorPosition`, `useReducedMotion` (with intro guard via `sessionStorage`). Presets extended (`introLogo`, `introText`, `pageEnter`, `slideIndicator`, `overlayEnter`, `toastEnter`, `popoverEnter`, `sheetEnter`, `overlayBackdrop`, `staggerContainer`, `staggerItem`, `errorShake`, `fieldFocus`, `ctaPress`, `sparkleBurst`). Integrations: `App.tsx` (IntroOverlay + auth loading guard), `AppShell.tsx` (PageTransition + CursorAura), `Brand.tsx` (PeriodicSlice on logo), `LoginPage.tsx` (`StaggerList`/`StaggerItem` entrance — the `fieldFocus`/`errorShake`/`ctaPress`/`sparkleBurst` presets are **defined but not imported here**). All TypeScript errors resolved (CursorAura ref type, SharedLayoutNav ref callback, LoginPage unused import + invalid motion.button props).
- **Verified:** `tsc --noEmit` 0 errors · `npm run lint` 0 errors (4 ref cleanup warnings triaged) · `vitest run` 243 passed / 243 total (15 files) · `npm run build` clean (2921 modules, 1.42s)
- **Deviations:** None to locked stack; Framer Motion already in deps; no new dependencies added.
- **Decisions:** CSS `@keyframes` for periodic slice (GPU-only, zero CPU idle); CSS variables for cursor tracking (no React re-renders); `IntroOverlay` mounts inside `MotionConfig` in `App.tsx`; `PageTransition` wraps `<Outlet />` in `AppShell.tsx`; sessionStorage intro guard respects `forceShowIntro` override; all animations respect `prefers-reduced-motion` via global `MotionConfig reducedMotion="user"` + per-component fallbacks.
- **Next action:** ~~Manual QA~~ **done — see "Motion System Browser QA" below.** Remaining: authenticated-shell pass (needs a signed-in session), then final user review / production deployment sign-off.
- **Open questions:** None.

---

### Motion System Browser QA — 2026-12-06 · QA session (Playwright MCP)

**Bugs found and fixed (3):**
1. **`StaggerList` — login form permanently invisible.** `.stagger-list { opacity: 0 }` was never cleared: the IntersectionObserver only adds `.visible` to `.stagger-item` *children*, never the container. The reduced-motion path also bailed before revealing anything (the global media query only shortens durations, it does not restore opacity). *Fix:* removed the container rule; added a reduced-motion override forcing `.stagger-item` / `.reveal-on-scroll` to their final state.
2. **`PeriodicSlice` — signature shine never visible.** The shine div carried Tailwind `opacity-0` while `slice-move` animated only `transform`, so opacity was never touched; the inline `slice-move … infinite` also contradicted the 1.2s re-trigger in the interval. *Fix:* new `slice-shine` keyframe animating **both** transform and opacity (hidden at rest), applied solely by the 10s interval.
3. **`IntroOverlay` — logo square never painted.** The `clipPath` rect (`x="-80" width="80"`) lay entirely outside the `0 0 80 80` viewBox, so `<g clipPath>` clipped the orange square to nothing and only the "Taskja" wordmark showed. *Fix:* removed the clip; `.intro-logo-slice` now runs a one-shot `intro-slice-in` wipe (`animation-fill-mode: backwards`) inside an `overflow: hidden` slot.

**Verified live:**
- **Intro:** logo rect `80×80` exactly in slot, `fill: rgb(224,144,96)`, hit-test returns the `rect`; content fades `0 → 0.71 → 1` with `y: 20 → 0`; overlay self-removes ~2s; `sessionStorage taskja-intro-shown` set; auth skeleton → login renders.
- **Periodic slice:** rest `opacity: 0 / animation: none`; the real interval fires → `slice-shine`, `maxOpacity: 1` (~9.2s after mount).
- **StaggerList:** container `opacity: 1`, 3/3 items reveal; under `reducedMotion: 'reduce'` all items `opacity: 1 / transform: none`.
- **375px mobile:** `scrollWidth 375 === innerWidth 375`, zero overflowing elements.
- **Keyboard:** 14-tab pass, every focusable visible with a focus ring (`focusRingMissing: []`), logical order that wraps.
- **Console:** 0 errors · 0 warnings · 0 failed requests.
- **Theme toggle** lives in `TopBar` (authenticated shell) — absent on `/login` by design.

**Gates:** `npx tsc --noEmit` 0 errors · `npm run lint` 0 errors (4 ref-cleanup warnings, **all inside unused files**) · `npx vitest run` 243/243 (15 files) · `npm run build` clean (2921 modules, 4.51s).

**Not yet verified (requires a signed-in session — all mount inside `AppShell`):** `CursorAura` tracking, `PageTransition` on route change, `ThemeToggle` sun↔moon morph, mobile drawer/side springs.

---

### Security Audit Fixes — 2026-12-07 · follow-up session

**Done:**
- `.gitignore` → added `.env.local` explicit entry (was only covered by `.env.*` pattern; audit required explicit deny)
- `vercel.json` created — SPA rewrite + security headers: `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy: camera=(), microphone=(), geolocation=()`, CSP allowing Firebase/Gstatic/Google Fonts/CDN + `frame-ancestors 'none'`
- `firestore.rules` hardened — `meta/outboundPing` now has 5s rate limit (`request.time - resource.data.requestedAt > 5000`) and explicit `allow delete: if false`; catch-all deny `match /{document=**}` appended
- `src/app/firebase.ts` → `firebaseConfigError` message genericized: no longer echoes missing env var names (was `Konfigurasi Firebase belum lengkap (${missingKeys.join(', ')}). Isi .env.local dari .env.example.` → now `Konfigurasi Firebase belum lengkap. Isi .env.local dari .env.example.`)

**Verified:**
- `npx tsc --noEmit` → 0 errors
- `npm run lint` → 0 errors
- `npx vitest run` → 243 passed / 243 total (15 files)
- `npm run build` → clean (2924 modules, 1.19s)

**Deviations:** none to locked stack; no new dependencies.

**Decisions:** Security audit findings (16 total: 2 CRITICAL, 2 HIGH, 4 MEDIUM, 8 LOW) addressed per priority C2 → C1 → H1 → H2 → M1/M2. `.env.local` must be rotated if already pushed to remote — key rotation advisory applies.

**Next action:** Await final user review / production deployment sign-off (Vercel Hobby). Authenticated-shell motion QA pass still pending (requires signed-in session).

**Open questions:** None.

---

### Motion Dead-Code Resolution & Wiring QA — 2026-12-06 (see D31, D32)

**Wired (3 components, all on `/login`):**
- `MagneticWrapper` wraps `<Brand />` with `className="magnetic-wrapper"`; the child is a plain `<div>` (cloneElement needs a component child — avoids the weak-type error). Removed the `.magnetic-wrapper:hover { cursor: default }` rule — it fought the link's `pointer: cursor`; replaced with an explanatory comment.
- `CursorSpotlight` is the **sole child** of the login `<aside>` (`className="flex grow flex-col justify-between"`; `justify-between` moved from the aside onto it). Wrapper is `relative isolate` with the glow at `z-index: -1` + `pointer-events: none` + `opacity: 0.06` — no `overflow-hidden` on the wrapper (the aside's pre-existing `overflow-hidden` clips instead), so the glow never paints over text and the tilt card is never shaved.
- `TiltCard` replaces the aside's clock `<div>` (`className="tilt-card"`).

**Deleted:** `SharedLayoutNav.tsx`, `RevealOnScroll.tsx`, `OverlayMotion.tsx`, `useCursorPosition.ts` (4 files); 21 unused presets — `presets.ts` now exports exactly 8 live ones (`springSnappy`, `springSoft`, `springDrawer`, `easeOutSoft`, `fadeUp`, `staggerChildren`, `listItem`, `iconMorph`); orphaned CSS in `globals.css` (dead keyframes `shimmer-sweep|pulse-glow|float-up|page-enter|page-exit|overlay-enter|overlay-exit|error-shake|shimmer`, `.cursor-aura*`, `.cursor-tracking`, `:root --cursor-*`, `.page-transition-enter/exit`, `.shared-layout-nav*`, `.reveal-on-scroll*`, `.overlay-motion-*`, `.error-shake`, `.loading-skeleton`, `.no-reduced-motion`/`.reduced-motion-only`). Kept: `.stagger-item` reduced-motion override, `slice-shine`, `intro-*`, `.magnetic-wrapper`, `.tilt-card*`, `.page-transition`, `.stagger-item*`, `.form-field-focus*`, `.cta-press*`. All 8 remaining motion components have live consumers.

**Fixes found by this pass (2):**
1. **3 new lint warnings** (ref-cleanup rule) in the freshly wired `CursorSpotlight`/`TiltCard`/`MagneticWrapper` — fixed by copying the ref to a local variable inside the effect (`const card = cardRef.current; if (!card) return;`) and using it in both the handlers and the cleanup.
2. **Glow never rendered** (browser audit: `backgroundImage: "none"`) — the `${color}10` suffix is invalid CSS when `color` defaults to `var(--primary)`, so the browser dropped the entire `background` declaration. Fixed in `CursorSpotlight.tsx` **and** the identically-buggy `CursorAura.tsx` (grep confirmed only these 2 occurrences): plain gradient + `opacity: 0.06` (0.06 ≈ the 0x10 alpha intent), with `CursorAura`'s visibility toggle now `visible ? 0.06 : 0`.

**Verified live (Playwright MCP, desktop 1280 + mobile 375 + reduced motion):**
- Spotlight: wrapper `isolation: isolate`, glow `z-index: -1 / pointer-events: none / opacity: 0.06`, `backgroundImage: radial-gradient(circle, rgb(224,144,96) 0%, transparent 70%)`, glow follows the mouse; wrapper `flex column justify-space-between` with 4 children; aside `overflow: hidden`.
- Tilt: `matrix3d`, responds to pointer, `withinAside: true` (no clipping), resets on `mouseleave`.
- Magnetic: magnitude **5.70 px** (≤ 6 px cap), real-hover `brandCursor: "pointer"`.
- 375 px: `scrollWidth 375 === clientWidth 375`, overflow **false**, aside `display: none`.
- Reduced motion: tilt/magnetic `transform: none`, stagger 3/3 items at `opacity: 1`.
- Console (normal mode): **0 errors, 0 warnings**.
- Screenshot `motion-login-final.png`: aside label · clock · footer layout intact, nothing clipped.

**Gates (final run after the glow fix):** `npx tsc --noEmit` 0 errors · `npm run lint` 0 errors / **0 warnings** · `npx vitest run` **243/243 (15 files)** · `npm run build` clean (2924 modules, 3.73 s).

**Not yet verified (requires a signed-in session — all mount inside `AppShell`):** `CursorAura` tracking, `PageTransition` on route change, `ThemeToggle` sun↔moon morph, mobile drawer/side springs.

---

### Phase 5 — Vercel Hobby production deployment · 2026-03-08 · deployment session

- **Done:** Vercel project linked (`gussunjayas-projects/taskja-web`), all production env vars configured via CLI (`VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_STORAGE_BUCKET`, `VITE_FIREBASE_MESSAGING_SENDER_ID`, `VITE_FIREBASE_APP_ID`, `VITE_OWNER_UID`). Deployed with `--archive=tgz` to production. `vercel.json` SPA rewrite + security headers active.
- **Verified:** `npx tsc --noEmit` → 0 errors · `npm run lint` → 0 errors · `npx vitest run` → 243/243 passed · `npm run build` → clean (2924 modules) · Firestore rules test → 17/17 passed. Git push to `origin/main` complete (10 commits). Production URL live: https://taskja-web.vercel.app
- **Deviations:** None to locked stack. All verification gates pass.
- **Decisions:** Vercel Hobby (free) for SPA; Firebase Spark (free) for Auth + Firestore; `vercel.json` handles SPA rewrite and security headers. No custom backend, no Cloud Functions.
- **Next action:** User verification of live production: Google sign-in, Firestore real-time sync (tasks + habits), theme toggle no-flash, all 4 signature micro-interactions, mobile 375px, keyboard-only pass.
- **Open questions:** None.
