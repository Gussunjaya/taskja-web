# ROADMAP — Taskja (`taskja-web`)

Living milestone tracker + session handoff log for multi-model continuity.
**Rule:** one phase per session/turn → verify with real output → update this file → stop for approval.
Specs live in `AGENTS.md` (rules/stack) and `PRD.md` (requirements/contracts). This file only tracks *state*.

---

## Current State

| | |
| --- | --- |
| **Phase** | **1 — complete, awaiting approval** |
| **Next phase** | **2 — Domain schemas, WITA streak engine (tested) & mock repository** |
| **Awaiting** | User approval of Phase 1, then `git init` + Commit #1 + Commit #2 |
| **Package manager** | npm (pnpm absent) |
| **Firebase** | not wired (by design — Phase 4) |
| **Active repository** | none yet (mock `localStorage` arrives in Phase 2) |
| **Blocking decisions** | none — Phase 1 ran on Tailwind v4, see D5 |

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
- [ ] `src/shared/lib/wita-date.ts`: `getWitaDateKey(date = new Date())`, `getWitaDayStart`, `parseDateKey`, `addDaysToKey`, `diffInDaysKeys`, `getWitaNowParts`, `formatWitaDate` — implement with `Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Makassar' })`; UTC+8 has no DST, so day math is key-based, never ms-based
- [ ] `src/shared/lib/wita-date.test.ts`: 23:59 vs 00:01 WITA boundary, UTC input crossing midnight, month/year rollover, leap day, `addDaysToKey` across DST-free year boundary
- [ ] `src/features/habits/streak-engine.ts`: `computeNextStreak`, `applyCheckIn`, `applyUndoCheckIn`, `recomputeFromLogs`, `isStreakAtRisk`
- [ ] `src/features/habits/streak-engine.test.ts`: first check-in = 1 · consecutive = +1 · same-day = no-op · gap ≥2 days = reset to 1 · undo after yesterday = restore prior · undo after gap = 0 · `longestStreak` never decreases · archived habits excluded · multi-log recompute matches incremental result
- [ ] `src/shared/lib/origin.ts` + test: `shouldNotifyBot(origin)`, `withWebOrigin(payload)` stamping `origin: "web"` + `updatedAt`, rejects `"discord"` from client path
- [ ] Zod schemas + tests: `task-schema.ts` (title 1–160 trimmed, priority enum, `dueDate` regex, `order` finite), `habit-schema.ts` (name 1–80, `longest >= current`), `habit-log-schema.ts` (doc-ID ↔ fields consistency), `profile-schema.ts`

### Repository layer
- [ ] `src/shared/repositories/types.ts`: `TaskRepository`, `HabitRepository`, `HabitLogRepository`, `ProfileRepository`, `RepositoryBundle`; all methods async, `subscribe*` returns `Unsubscribe`
- [ ] `src/shared/repositories/mock-seed.ts`: realistic seed (2–3 weeks of habit history with believable streaks, 8–12 tasks across priorities/dates, a couple completed, one overdue, one due today) — **no Lorem Ipsum**
- [ ] `src/shared/repositories/local-storage-repo.ts`: versioned storage key, seeding on first run, deterministic IDs (`crypto.randomUUID`), `updateTask` merges + bumps `updatedAt`, simulated latency (~120–250ms) + injectable failure hook for rollback testing
- [ ] `src/shared/repositories/index.ts`: active-repo factory (env-driven; mock in Phases 1–3)
- [ ] Feature hooks `useTasks()` / `useHabits()` subscribing via repo, exposing optimistic mutations + rollback

### Verification
- [ ] `npx vitest run` → all green (paste summary incl. file/test counts)
- [ ] `npx tsc --noEmit` → 0 errors
- [ ] `npm run build` → success

**Gate:** ⛔ stop for approval → Commit #3 (`feat(data): wita date + streak engine with tests and mock repository`)

---

## Phase 3 — UI-First Core Pages & All 4 Signature Interactions

**Goal:** the complete product experience on mock data — this is the UX review gate.

### Today Overview (Bento)
- [ ] Greeting + WITA date + day progress; responsive bento grid (1 col → 2 → 3/4 asymmetric, no dead gaps)
- [ ] Cards: today progress (tasks + habits), priority focus (≤3, overdue→high→due today), habits strip (one-tap check-in), streak highlight
- [ ] Loading skeletons shaped like each card; friendly empty states with working CTAs

### Tasks
- [ ] `QuickAddTask`: single-line → `layout` expand (priority pills, due-date popover calendar, notes); `Enter` submit, `Escape` collapse+clear; inline validation
- [ ] `TaskItem`: `SpringCheckbox` (spring bounce + SVG draw), flowing L→R strikethrough, `layout` slide to completed group
- [ ] Inline edit (title/notes/priority/date) with `Enter` save / `Escape` cancel; delete dialog + Undo toast (5s)
- [ ] `TaskFilters`: status / priority / due, persisted in Zustand for the session; counts shown in pills
- [ ] Overdue + due-today visual language via amber, never color-only (icon/label too)

### Habits
- [ ] `HabitCard`: press feedback, one-tap check-in, sparkle burst (`StreakBurst`), `RollingCounter` streak digits (fixed width, `tabular-nums`)
- [ ] Create/edit habit dialog (name, curated icon picker, curated color picker), archive with confirm + undo
- [ ] Milestone celebration (3/7/14/30/100) with richer burst
- [ ] Weekly activity strip (last 7 WITA days) so history is visible, not just a number

### Settings, Login, cross-cutting
- [ ] `SettingsPage`: profile card, `ThemeSelector` (light/dark/system, live), sign-out (mock), owner Discord card **preview toggle** (dev-only) rendering online/offline/stale/missing states
- [ ] `LoginPage`: real branded screen (Warm Soft Bento, product value line, Google button placeholder wired to mock sign-in) — no dead button
- [ ] Toasts for success/rollback; offline/pending indicator stub
- [ ] Full reduced-motion pass; keyboard-only pass; 375px pass; both themes pass

### Verification
- [ ] `npx tsc --noEmit` · `npm run lint` · `npx vitest run` · `npm run build` — all clean (paste output)
- [ ] Drive the real app (webapp-testing): all 4 interactions, both themes, mobile drawer, keyboard-only, reduced motion

**Gate:** 🚩 **major UX review** — user runs `npm run dev`, exercises everything, approves feel → Commit #4 (`feat(ui): overview, tasks, habits, settings with signature motion`). **Firebase is not wired until this gate passes.**

---

## Phase 4 — Firebase Auth, Firestore Real-Time Sync & Security Rules

**Goal:** swap the repository, keep the UI identical.

- [ ] `src/app/firebase.ts`: initialize app from `VITE_*`, `getAuth`, `initializeFirestore` with `persistentLocalCache({ tabManager: persistentMultipleTabManager() })`, export `db`/`auth`
- [ ] `useAuth`: `onAuthStateChanged` listener, loading state, popup sign-in with redirect fallback, sign-out
- [ ] `RequireAuth` route guard with `state.from` return; `/login` redirects signed-in users to `/`
- [ ] Profile bootstrap on first sign-in (merge-safe, never overwrites existing doc), including `timezone: "Asia/Makassar"`
- [ ] `firestore-repo.ts`: `onSnapshot` for tasks/habits/habitLogs scoped to `users/{uid}`, deterministic habitLog IDs, `origin: "web"` + `updatedAt` on every write, offline-safe writes, error → rollback + toast
- [ ] `owner.ts` helper (`uid === VITE_OWNER_UID`) + `OwnerDiscordSyncCard` reading `users/{ownerUid}/meta/discordSync` via listener; hidden entirely for non-owners; graceful missing/denied state; preview toggle removed
- [ ] Fresh-from-Discord freshness indicator (≤60s) on changed cards; **no browser notifications**
- [ ] `firestore.rules`: default deny; per-user isolation; client `origin == "web"` enforcement; task/habit/habitLog field+length+enum+regex validation; `meta/*` owner-read-only + `allow write: if false`
- [ ] `.env.example` + setup notes (enable Google provider, authorized domains, publish rules, create DB)
- [ ] Auth/profile loading skeletons; no flash of login for signed-in users

### Verification
- [ ] `npx tsc --noEmit` · `npm run lint` · `npx vitest run` · `npm run build` — all clean (paste output)
- [ ] Emulator or live spark project: sign in, create task, complete habit, reload → data persists; simulate `origin: "discord"` write → UI updates without notification; non-owner cannot read meta (rules test)

**Gate:** ⛔ stop for approval → Commit #5 (`feat(firebase): auth, realtime repository and security rules`)

---

## Phase 5 — Edge-Case Polish, A11y Audit & Vercel Readiness

- [ ] Skeletons, empty states, error/rollback toasts, offline banner — audited on every surface
- [ ] A11y: axe pass, contrast AA in both themes, focus order, `aria-live` for streaks/toasts, focus trap everywhere, labels on icon buttons
- [ ] Responsive audit 375 / 390 / 768 / 1024 / 1280 / 1536; safe-area padding; keyboard-open input visibility
- [ ] Reduced-motion audit across all 4 interactions
- [ ] Performance: route-level lazy loading, listener cleanup audit, no Zustand over-subscription, no layout thrash
- [ ] `vercel.json` (SPA rewrite + asset cache headers), production `npm run build` clean, deep-link reload verified
- [ ] Final `AGENTS.md`/`PRD.md` sync (any drift fixed), README quickstart, `.env.example` final
- [ ] Deploy to Vercel Hobby + smoke test; handoff note for the future `taskja-bot` VPS sync

**Gate:** ⛔ final approval → Commit #6 (`chore(phase-5): polish, a11y and deployment config`)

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
