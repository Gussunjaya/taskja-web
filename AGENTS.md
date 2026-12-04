# AGENTS.md — Taskja (`taskja-web`)

> **Status:** Phase 0 complete · next gate = Phase 1 (Vite scaffolding)
> This file is **persistent shared memory** for every AI model/session working on this repo.
> Read it fully before touching code. Then read `PRD.md` (what/why) and `ROADMAP.md` (where we are).

---

## 1. Project Identity

| Field | Value |
| --- | --- |
| Product | **Taskja** — personal + public-safe task & daily habit tracker SPA |
| Repo / folder | `taskja-web` (this repo) |
| Companion service | `taskja-bot` — 24/7 Discord bot on a VPS, **lives in a separate repo, out of scope here** |
| Visual language | **Warm Soft Bento** — calm, tactile, studio-grade. Not generic SaaS. |
| Hosting | Vercel Hobby (static SPA + `vercel.json` rewrite) |
| Backend | Firebase Auth (Google) + Cloud Firestore, **Spark (free) plan, zero custom backend, zero Cloud Functions** |
| Locale/time | Owner timezone **Asia/Makassar (WITA, UTC+8)**, day boundary **00:00 WITA** |

**One-sentence scope:** one user's private task/habit workspace that stays perfectly in sync with their Discord bot, built entirely on free tier, with a UI that feels crafted rather than generated.

---

## 2. Operating Rules (non-negotiable)

1. **Docs before code.** `AGENTS.md` / `PRD.md` / `ROADMAP.md` are the source of truth. If a requirement changes, edit the doc in the same phase that changes the code — never let them drift.
2. **One phase per turn.** Execute exactly one phase from `ROADMAP.md`, run the full verification suite, report **real terminal output**, update `ROADMAP.md` (checked items + handoff note), then **STOP and ask the user for approval** before the next phase. The user commits between phases.
3. **UI-first, backend later.** Phases 1–3 built the complete interactive product against a `localStorage` repository with realistic mock data; Firebase was wired in Phase 4, after explicit UX approval. Keep the rule: no backend behaviour leaks into a UI phase.
4. **No unrequested tech swaps.** The stack in §3 is locked. Any substitution requires explicit user approval, recorded in `ROADMAP.md`.
5. **Repository abstraction is law.** UI components never import `firebase/*` or `localStorage` directly. They consume hooks; hooks consume a repository interface. The Phase 4 swap landed as a swap, not a rewrite — keep it that way.
6. **Evidence over assertion.** Never claim "done", "passing", or "fixed" without pasting the command and its output (`tsc`, `lint`, `vitest`, `build`). See §9.
7. **No leftovers.** No `TODO`, no placeholder pages, no `Lorem Ipsum`, no commented-out dead code, no `any`.

---

## 3. Locked Stack

| Layer | Choice | Notes |
| --- | --- | --- |
| Build | **Vite** | Pure SPA. **Never Next.js.** |
| UI runtime | **React 18/19 + TypeScript `strict: true`** | `noUnusedLocals`, `noUnusedParameters`, `noFallthroughCasesInSwitch` on |
| Routing | `react-router-dom` v6/v7 | `createBrowserRouter` or `<Routes>`; protected route wrapper |
| Styling | **Tailwind CSS** + CSS variables | Tokens in `src/styles/globals.css` only |
| Components | **shadcn/ui** (Radix primitives) + `lucide-react` | Copied into `src/shared/ui`, then customized — never imported from a raw CDN |
| Motion | **Framer Motion** | Central presets in `src/shared/motion/presets.ts`; global `<MotionConfig reducedMotion="user">` |
| UI state | **Zustand** | theme, sidebar collapsed, mobile drawer, active filters. Server data is **not** in Zustand. |
| Forms/validation | **Zod** | Every form + every Firestore payload contract |
| Server data | Firestore `onSnapshot` listeners | No TanStack Query, no Redux |
| Backend | Firebase Web SDK **v13** (installed) | Auth (Google) + Firestore with `persistentLocalCache` |
| Tests | **Vitest** | Pure-logic tests only: streak engine, WITA date keys, sync-origin guard, Zod schemas |
| Package manager | **npm** (pnpm not installed on this machine) | Keep `package-lock.json` committed; do not mix managers |
| Node | v24.x | Verified: node v24.14.0 / npm 11.9.0 |

**Not allowed without approval:** Next.js, Remix, Astro, TanStack Query, Redux, styled-components, MUI, Chakra, Firebase Cloud Functions, any Express/custom server, `moment`/`moment-timezone` (use `Intl` + explicit offset math).

---

## 4. Verified Environment Facts

- Working dir: `C:\Users\user\Documents\Workspace\Ekosistem Discord\taskja-web`
- `node -v` → `v24.14.0`; `npm -v` → `11.9.0`; `pnpm` → **not installed** (use npm)
- `git --version` → `2.52.0.windows.1`; the folder is **not yet a git repository** (user initializes/commits between phases)
- Pre-existing content in repo root: `.agents/` (installed skills) and `skills-lock.json`. **Do not delete or modify these.**
- Installed skills (`.agents/skills/`, pinned in `skills-lock.json`): `frontend-design`, `systematic-debugging`, `vercel-react-best-practices`, `verification-before-completion`, `web-design-guidelines`, `webapp-testing`
- Extra global skills available for UI flow diagrams: `diagram-userflow`, `figcraft-ui-ux` (`~/.config/opencode/skills/`)

---

## 5. Folder Structure (target)

```text
taskja-web/
├── AGENTS.md  PRD.md  ROADMAP.md
├── firestore.rules            # Phase 4 (deploy method still open)
├── vercel.json                # Phase 5
├── .env.example               # Phase 4 (placeholders; real values in gitignored .env.local)
├── index.html                 # fonts: Plus Jakarta Sans + Inter
├── components.json            # shadcn config
├── tailwind.config.ts / vite.config.ts / tsconfig*.json
├── eslint.config.js
└── src/
    ├── main.tsx
    ├── app/
    │   ├── App.tsx            # Theme + MotionConfig + Router + Auth listener
    │   ├── router.tsx         # public: /login · protected: /, /tasks, /habits, /settings
    │   └── firebase.ts        # env-guarded Firebase singletons (db, auth)
    ├── features/
    │   ├── auth/              # LoginPage, useAuth, RequireAuth, owner.ts
    │   ├── overview/          # TodayOverviewPage, BentoSummaryCards, TodayHabitStrip
    │   ├── tasks/             # TasksPage, QuickAddTask, TaskList, TaskItem, SpringCheckbox,
    │   │                      # TaskFilters, useTasks, task-schema.ts
    │   ├── habits/            # HabitsPage, HabitCard, RollingCounter, StreakBurst,
    │   │                      # streak-engine.ts (+ .test.ts), useHabits, habit-schema.ts
    │   └── settings/          # SettingsPage, ThemeSelector, ProfileCard, OwnerDiscordSyncCard
    └── shared/
        ├── ui/                # shadcn primitives: button, input, badge, dialog, toast, skeleton, …
        ├── layout/            # AppShell, DesktopSidebar, MobileDrawer, TopBar
        ├── motion/            # presets.ts, variants.ts
        ├── store/             # useUiStore.ts (persist: theme + sidebar only)
        ├── lib/               # wita-date.ts (+ .test.ts), utils.ts (cn), origin.ts
        ├── repositories/      # types.ts, mock-seed.ts, local-storage-repo.ts,
        │                      # firestore-repo.ts (real-time), index.ts (active repo factory)
        └── hooks/             # useReducedMotion helpers, useToast bridge if needed
```

**Rules of the structure**
- Feature folders own their page, components, hooks, schemas. Shared needs a second consumer before it moves to `shared/`.
- Cross-feature imports go through `shared/`, never feature → feature (exception: `overview` may read tasks/habits hooks, documented in-file).
- File naming: `PascalCase.tsx` for components, `kebab-case.ts` for logic/tests.
- Path alias `@/*` → `src/*`.

---

## 6. Data Contracts (summary — full detail in `PRD.md` §6)

Root path for all user data: `users/{uid}`.

| Path | Kind | Key fields |
| --- | --- | --- |
| `users/{uid}` | doc | `displayName`, `email`, `photoURL`, `theme`, `timezone: "Asia/Makassar"`, `createdAt`, `updatedAt` |
| `users/{uid}/tasks/{taskId}` | subcollection | `title` 1–160, `notes?`, `priority: low\|medium\|high`, `dueDate: "YYYY-MM-DD"\|null`, `category: string ≤40 \| null`, `completed`, `completedAt`, `order`, `origin`, `createdAt`, `updatedAt` |
| `users/{uid}/habits/{habitId}` | subcollection | `name` 1–80, `icon`, `color`, `archived`, `currentStreak`, `longestStreak`, `lastCompletedDate`, `origin`, `createdAt`, `updatedAt` |
| `users/{uid}/habitLogs/{habitId}_{YYYY-MM-DD}` | subcollection | `habitId`, `dateKey`, `completed`, `origin`, `checkedInAt` |
| `users/{ownerUid}/meta/discordSync` | doc | `botOnline`, `lastHeartbeat`, `activeEmbedMessageId`, `lastSyncedAt` |
| `users/{ownerUid}/meta/outboundPing` | doc | `requestId`, `requestedAt`, `origin: "web"`, `ackedAt?` |

**Sync invariants (must never be broken):**
- Every web write sets `origin: "web"` **and** `updatedAt`. `taskja-bot` notifies Discord only for `origin === "web"`, so the tag is the anti-loop guard.
- Writes from the bot carry `origin: "discord"` and must appear live in the web UI via `onSnapshot` — **no browser notifications**.
- `habitLogs` doc IDs are deterministic: `${habitId}_${dateKeyWita}` → simultaneous web + Discord check-ins cannot duplicate.
- `meta/discordSync` is **read-only on the client** (`allow write: if false`); only the Admin SDK writes it. Visible only when `user.uid === import.meta.env.VITE_OWNER_UID`.
- `meta/outboundPing` is the **client-writable** test-notification channel: the owner's web app writes `{ requestId, requestedAt, origin: "web" }`, `taskja-bot` watches it and posts to the Discord channel, then writes `ackedAt`. The client never holds a Discord token. Owner-only.

---

## 7. Design System Rules (enforced in every UI phase)

- Tokens only. No raw hex in components; use `hsl(var(--…))` / theme variables from `globals.css`.
- Light: canvas `#FAF8F5`, card `#FFFFFF`, hairline `#EAE5DD`, text `#1E1B18`, muted `#6E675F`.
- Dark: canvas `#141311` (**never `#000`**), card `#1E1C19`, border `rgba(255,255,255,.08)`, text `#F4F1EC`, muted `#A19A90`.
- Accents: indigo = primary/focus, emerald = done/streak, amber = high priority/due-soon, rose = destructive.
- Type: `Plus Jakarta Sans` headings, `Inter` body. **`tabular-nums` on every counter, streak, percentage, and date.**
- Geometry: `rounded-2xl`/`rounded-3xl` cards, `p-5`/`p-6`, hairline borders, soft layered shadow. Touch targets ≥ 44px. Focus rings always visible.
- Radius/shadow/spacing come from Tailwind scale — no arbitrary one-off values that break rhythm.
- Every animation must respect `prefers-reduced-motion` (global `<MotionConfig reducedMotion="user">` + per-component fallback, no layout jump when motion is off).
- All 4 signature interactions are mandatory and regression-tested manually each UI phase: (1) spring checkbox + SVG draw + flowing strikethrough + `layout` slide, (2) habit press + sparkle burst + `RollingCounter`, (3) Quick-Add `layout` expand + sidebar/drawer springs, (4) sun↔moon morph.

---

## 8. Skill Activation Matrix

Load the skill with the `skill` tool **before** writing code in the listed phases.

| Skill | When | How to apply here |
| --- | --- | --- |
| `frontend-design` | Phases 1, 3, 5 | Warm Soft Bento craft, non-generic composition, light/dark polish |
| `vercel-react-best-practices` | Phases 1–5 | Component boundaries, memo discipline, lazy routes, no wasted re-renders. **Ignore Next.js/SSR/RSC rules — this is a Vite SPA.** |
| `web-design-guidelines` | Phases 1–5 | Accessibility, semantics, focus order, labels, contrast |
| `verification-before-completion` | every phase gate | Paste real command output before saying "done" |
| `systematic-debugging` | whenever something breaks | Reproduce → isolate → hypothesis → fix → verify. No shotgun edits. |
| `webapp-testing` | Phases 3, 5 | Drive the real app: theme toggle, mobile 375px, all 4 interactions, keyboard only |
| `diagram-userflow` / `figcraft-ui-ux` (optional) | Phase 1/3 planning | Navigation & flow sketches before building |

If a skill is unavailable, apply its standards manually anyway — the standards are not optional.

---

## 9. Verification & Definition of Done

Run from repo root. **A phase is not done until all four pass with output pasted.**

```bash
npx tsc --noEmit          # 0 errors
npm run lint              # 0 errors (warnings may be triaged, but no new ones)
npx vitest run            # 100% pass (Phase 2+)
npm run build             # clean production build
```

Plus the manual/DoD checklist:

- [ ] No `TODO`, placeholder screen, dead import, `any`, or `Lorem Ipsum`.
- [ ] All 4 signature micro-interactions work in **both** themes and degrade correctly with reduced motion.
- [ ] No horizontal overflow at `375px`; layout verified at `768px`, `1280px`, `1536px`.
- [ ] Desktop sidebar collapses smoothly; mobile drawer opens/closes via hamburger and `Escape`, traps focus, and closes on route change.
- [ ] Theme persists across reload with **no flash** of the wrong theme.
- [ ] Keyboard-only pass: every interactive element reachable, visible focus, `Escape` cancels inline edit/close overlays.
- [ ] `ROADMAP.md` updated: phase items checked, handoff note written, next gate stated.
- [ ] No secrets in repo; only `.env.example` with placeholders.

---

## 10. Multi-Model Handoff Protocol

Any new session/model must do exactly this, in order:

1. Read `AGENTS.md` → `PRD.md` → `ROADMAP.md` §"Current State" and the latest handoff entry.
2. Run `git status` / inspect files to confirm the working tree matches the last handoff note. If it diverges, **report the divergence and ask** — do not "fix forward" silently.
3. Re-run the four verification commands to establish the real baseline before editing.
4. Execute only the **next unchecked phase**. Do not skip, merge, or reorder phases.
5. Update `ROADMAP.md`: check completed items, append a handoff entry using the template in `ROADMAP.md`, state the exact next action and any open decision.
6. Stop and request user approval. Never continue into the next phase on your own.

**Conflict rule:** if a new instruction contradicts `AGENTS.md`/`PRD.md`, the user's newest explicit instruction wins — but update the docs in the same turn and log the change in `ROADMAP.md` under "Decisions".

---

## 11. Conventions

- **Commits:** Conventional Commits, imperative, scope by area — `feat(tasks): add spring checkbox completion`, `chore(phase-1): scaffold vite + tailwind`. One phase per commit (user performs the commit).
- **Branches:** `main` is deployable; work on `phase-N-<slug>` if the user prefers.
- **Comments:** only for non-obvious *why* (e.g. why the WITA offset is computed manually). No narrating comments.
- **Error handling:** user-facing failures surface as a toast with a friendly message + retry; never swallow a rejected write. Optimistic updates must roll back on failure.
- **Naming:** `origin`, `dateKey`, `updatedAt` are reserved contract names — do not rename.
- **Free tier budget:** no polling loops; listeners are `onSnapshot` only and cleaned up on unmount; no client-side cron.

---

## 12. Out of Scope (do not build)

- `taskja-bot` code, Discord webhooks, slash commands, embed templates.
- Any Node/Express server, Firebase Cloud Functions, Cloud Run, scheduled jobs.
- Nested sub-tasks, complex recurring rules, task dependencies, kanban drag between boards (v1).
- Social feeds, friends, leaderboards, sharing, comments, real-time collaboration.
- Browser push notifications for Discord-originated changes.
- Any Discord UI/indicator exposed to non-Owner users.
- Analytics SDKs, auth methods beyond Google, multi-language i18n.
