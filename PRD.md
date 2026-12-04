# PRD — Taskja (`taskja-web`)

**Product Requirements Document · v1.0 · Phase 0 baseline**
Owner-operator: a single power user running a personal Discord bot. Companion bot repo: `taskja-bot` (out of scope).
Status: approved spec for Phases 1–5. Any change here must be mirrored in `AGENTS.md`/`ROADMAP.md`.

---

## 1. Problem & Opportunity

The owner already runs a 24/7 Discord bot (`taskja-bot`) on a VPS as their daily command surface. They use Discord for quick capture, but Discord is a poor place to *review* work, scan priorities, and feel progress. Generic to-do apps solve the wrong problem: they are cold, corporate, and their data lives apart from Discord.

**Taskja** is the missing visual home: a calm, tactile workspace that reads and writes the same Firestore documents the bot uses, on free tier, with zero backend to maintain.

**Core insight:** the bot is the notifier, the web app is the workspace. Both operate on one schema, guarded by an `origin` tag so neither creates a notification loop.

---

## 2. Goals

| # | Goal | Measure of success |
| --- | --- | --- |
| G1 | Seeing the day takes < 3 seconds | Today Overview loads instant (cached repo), first paint < 1.5s on mid mobile |
| G2 | Capturing a task takes one line of typing + Enter | Quick-Add submit in ≤ 2 interactions |
| G3 | Habit streaks are trustworthy | Streak math passes Vitest edge cases incl. 00:00 WITA rollover and undo |
| G4 | Discord and web never double-notify | Every web write carries `origin: "web"`; guard helper unit-tested |
| G5 | The UI feels crafted, not templated | Warm Soft Bento tokens, 4 signature interactions, both themes pass manual review |
| G6 | Zero recurring cost | Vercel Hobby + Firebase Spark only; no always-on services added |
| G7 | Zero data leaks between users | Rules enforce `uid == auth.uid`; Owner meta is read-only and owner-gated |

## 3. Non-Goals (v1)

- ❌ Building/modifying `taskja-bot`, Discord webhooks, embeds, or slash commands.
- ❌ Cloud Functions, custom servers, cron, queues.
- ❌ Sub-tasks, dependencies, complex recurrence (daily/weekly rules beyond "a habit"), calendar sync.
- ❌ Social: friends, leaderboards, sharing, public profiles, comments.
- ❌ Browser push notifications, service-worker notifications, email digests.
- ❌ Any Discord UI visible to non-Owner accounts.
- ❌ Native apps, offline-first sync engine beyond Firestore's own persistence, i18n, analytics.

---

## 4. Users & Roles

| Role | How identified | Sees | Can do |
| --- | --- | --- | --- |
| **Regular user** | Any Google account ≠ `VITE_OWNER_UID` | Own tasks, habits, profile, theme | Full CRUD on own data. **No Discord anything.** |
| **Owner** | `user.uid === import.meta.env.VITE_OWNER_UID` | Everything above **+ read-only Discord Sync Status card + owner-only test-notification button** | Same CRUD; cannot write bot-owned meta except `meta/outboundPing` (the test-ping request doc) |
| **`taskja-bot`** (external) | Firebase Admin SDK | `users/{ownerUid}/**` | Writes with `origin: "discord"`; writes `meta/discordSync` and `meta/outboundPing.ackedAt`. Never touched by this repo's code. |

Role isolation is a **hard security requirement**, not a UI preference: a non-owner must be unable to read the owner's meta document even if they guess the path.

---

## 5. Functional Requirements

### FR-1 · Authentication & Role Isolation
- Google Sign-In only, via Firebase Auth popup (fallback to redirect if popup blocked).
- Unauthenticated users hitting a protected route are redirected to `/login` with `state.from` preserved; after sign-in they land where they intended.
- First sign-in creates `users/{uid}` profile (`displayName`, `email`, `photoURL`, `theme` default `"system"`, `timezone: "Asia/Makassar"`, `createdAt`, `updatedAt`). Existing profiles are never overwritten on login.
- `isOwner` is derived from a single helper comparing `uid` with `VITE_OWNER_UID`. No other code path may hardcode an owner check.
- Sign-out clears local session state and returns to `/login`; no stale data flash for the next user.
- Auth loading has a proper full-page skeleton — never a flash of `/login` for a signed-in user.

### FR-2 · Task Manager
- **Quick-Add:** one input, `Enter` creates `priority: "medium"`, `dueDate: null`, `category: null`. On focus, `layout` expands to reveal priority pills + due-date picker + an optional free-text **category** field (native suggestions from existing categories) + optional notes; `Escape` collapses and clears. Empty/whitespace submit is rejected inline.
- **Edit:** inline edit of title, notes, priority, due date, category. `Enter` saves, `Escape` cancels and restores the previous value. Optimistic; rolls back with a toast on failure.
- **Delete:** confirm dialog (desktop) / sheet (mobile), then soft-remove with an **Undo** toast (5s). Undo restores exact prior state.
- **Complete:** spring-bounce checkbox (`stiffness 500 / damping 24`), SVG checkmark stroke draw, left-to-right flowing strikethrough, then `layout` slide into the Completed group. Un-complete reverses cleanly and restores `completedAt: null`.
- **Filters:** hidden behind a single **Filter** button that expands a panel (animated, reduced-motion-safe, `Escape` closes) containing a search box and the facet pills: status (all / active / completed), priority (low/medium/high), category (all / each existing category / no category), plus a due filter (today / overdue / upcoming / no date). The button carries a count badge of active non-default filters. Filters live in Zustand and survive navigation within the session.
- **Sorting:** manual `order`, with overdue+high priority surfaced first in Overview only; the Tasks list respects `order` and active filters.
- **Due date semantics:** stored as `YYYY-MM-DD` **WITA** date-key strings (never UTC timestamps). "Today" is computed from the WITA helper, so the UI and bot agree at all hours.

### FR-3 · Daily Habits & Streak Engine
- Create habit: name 1–80 chars, icon (curated lucide set), color (curated palette). Archive instead of delete; archived habits are hidden by default and never counted in stats.
- **Check-in** for the WITA "today": creates `habitLogs/{habitId}_{dateKey}` with `completed: true`, `origin: "web"`, `checkedInAt`. Idempotent because the ID is deterministic.
- **Un-check:** deletes the log and rewinds streak state; must not corrupt `longestStreak` (longest never decreases).
- **Streak rules (unit-tested):**
  - `currentStreak` increments only when `today - lastCompletedDate === 1 day` (WITA day math, DST-free UTC+8).
  - Same-day re-check-in is a no-op for the streak, not a double increment.
  - If `today - lastCompletedDate > 1 day`, a check-in today starts a fresh streak at `1`.
  - **Undo** (un-check today) recomputes from the previous completed day: if that was yesterday, streak is restored to the pre-today value; else `0`. `longestStreak = max(longestStreak, currentStreak)` always.
  - Gaps are detected on load without mutating data during render — no writes from a render path.
- **Reset semantics:** streaks are *displayed* against the WITA day key. At 00:00 WITA the "today" key changes, so a habit not yet checked in shows as not-done while `currentStreak` only breaks once a full day is missed (bot parity).
- **Celebration:** sparkle/particle burst + `<RollingCounter />` digit roll on increment. Milestones (3/7/14/30/100) get a slightly richer burst. All of it reduced-motion-safe.

### FR-4 · 2-Way Sync Readiness
- All task/habit/habitLog writes from the web tag `origin: "web"` and set `updatedAt` (and `checkedInAt` for logs).
- Sync-origin helper (unit-tested) decides "should the bot act on this write?" `=== "web"`. Web never performs notification work itself.
- Discord-originated writes arrive via `onSnapshot` and render live, with a subtle, non-blocking indicator (`DiscordSyncBadge`: "Baru dari Discord") on the affected card **only while the change is fresh** (≤ 60s, `FRESH_SYNC_WINDOW_MS`). No browser notification, no sound, no toast storm.
- Conflict posture: last-write-wins on the document. `habitLogs` avoids conflicts structurally via deterministic IDs. Deletes from Discord remove the row from the UI without a toast about deletes the user didn't perform (only freshness indicator).
- Owner-only card (`OwnerDiscordSyncCard`) reads `users/{ownerUid}/meta/discordSync` and shows: bot online dot, `lastHeartbeat` relative time, `activeEmbedMessageId` (truncated, copyable), `lastSyncedAt`. Read-only, with an explicit "Managed by taskja-bot" note. Renders a neutral `unavailable` state if the doc is missing or permission-denied — never an error screen.
- **Owner-only test notification:** a "Kirim notifikasi tes" button on the card. It writes `users/{ownerUid}/meta/outboundPing` = `{ requestId, requestedAt, origin: "web" }`; `taskja-bot` watches that doc and posts a test message to the channel, then writes `ackedAt`. The client holds **no** Discord token and does not call Discord directly. Phase 3 shipped an honest preview; **Phase 4 ships the real write** — the toast confirms the request was written ("taskja-bot akan menyalurkannya ke channel saat bot online") and never claims the message reached Discord. A failed write surfaces a `danger` toast.

### FR-5 · Navigation, Theme & Responsiveness
- Routes: `/login` (public) · `/` Overview · `/tasks` · `/habits` · `/settings` (protected).
- Desktop `lg+`: collapsible left sidebar — expanded (icon + label + streak/today mini-stats) ↔ icon rail. Width animates with a spring; collapsed state persists in `localStorage`.
- Mobile `<lg`: compact top bar with hamburger; slide-over drawer from the left, backdrop blur, focus trap, `Escape` closes, route change closes.
- Theme: light / dark / system, persisted, applied before first paint (inline script in `index.html`, no flash), and the toggle morphs sun↔moon via Framer Motion.
- Layout must have **zero horizontal overflow at 375px** and read well at 768/1280/1536px.
- Active route is clearly indicated; nav items have ≥ 44px hit areas on mobile.

### FR-6 · Optimistic UI & Offline Persistence
- Mutations apply to the local store immediately, then persist; failures roll back the specific change and show a retry toast.
- Phase 4 enabled Firestore `persistentLocalCache` (+ multi-tab manager) so a flaky mobile connection still shows data and queues writes.
- Offline state is communicated: a slim indicator when `!isOnline` or when Firestore reports pending writes — no blocking modal.

### FR-7 · Overview (Today)
A Bento grid answering "how is today going?" in one glance:
- Greeting + WITA date + day progress.
- **Today progress** card: tasks done / total, habit check-ins done / total, with a soft radial or bar indicator (`tabular-nums`).
- **Priority focus** card: up to 3 active tasks — overdue first, then high priority, then due today.
- **Habits strip** card: today's habits with one-tap check-in and streak chips.
- **Streak highlight** card: best current streak + longest, with subtle emerald accent.
- Empty states are friendly and actionable ("Add your first task" → opens Quick-Add on Tasks, or inline add on Overview).

### FR-8 · Settings
- Profile: avatar, display name, email (read-only from Google), timezone display (`Asia/Makassar`, read-only).
- Appearance: theme selector (light / dark / system) with live preview.
- **Owner-only:** `OwnerDiscordSyncCard` (FR-4). Non-owners never see a disabled ghost of it — it is absent, not grayed out.
- Sign out.
- Phase 3 shipped a mock-data preview toggle for the Discord card so it could be designed before Firebase existed; the toggle was **removed** in Phase 4 when the card moved to the live `meta/discordSync` listener.

---

## 6. Data Contract (Firestore) — normative

All user data under `users/{uid}`. No top-level collections other than `users`. Timestamps are Firestore `Timestamp` on server data; UI converts.

### 6.1 `users/{uid}` — profile
| Field | Type | Rules |
| --- | --- | --- |
| `displayName` | string | 1–80 |
| `email` | string | valid email, mirrors auth token |
| `photoURL` | string \| null | https URL or null |
| `theme` | `"light" \| "dark" \| "system"` | default `"system"` |
| `timezone` | `"Asia/Makassar"` | literal |
| `createdAt` | Timestamp | set once on create |
| `updatedAt` | Timestamp | bumped on update |

### 6.2 `users/{uid}/tasks/{taskId}`
| Field | Type | Rules |
| --- | --- | --- |
| `title` | string | 1–160, trimmed, non-empty |
| `notes` | string? | ≤ 1000 |
| `priority` | `"low" \| "medium" \| "high"` | required |
| `dueDate` | string \| null | `YYYY-MM-DD` WITA, or null |
| `category` | string \| null | owner-defined free text, ≤ 40, trimmed; empty ⇔ null. Compared/deduplicated case-insensitively |
| `completed` | boolean | required |
| `completedAt` | Timestamp \| null | set when completed, null when not |
| `order` | number | finite, ascending display order |
| `origin` | `"web" \| "discord"` | **`"web"` on every client write** |
| `createdAt` / `updatedAt` | Timestamp | client sets both on create; `updatedAt` on every write |

### 6.3 `users/{uid}/habits/{habitId}`
| Field | Type | Rules |
| --- | --- | --- |
| `name` | string | 1–80 |
| `icon` | string | key from curated icon map |
| `color` | string | key or hex from curated palette |
| `archived` | boolean | default `false` |
| `currentStreak` | number | integer ≥ 0 |
| `longestStreak` | number | integer ≥ `currentStreak` always |
| `lastCompletedDate` | string \| null | `YYYY-MM-DD` WITA |
| `origin` | `"web" \| "discord"` | `"web"` on client writes |
| `createdAt` / `updatedAt` | Timestamp | as above |

### 6.4 `users/{uid}/habitLogs/{habitId}_{YYYY-MM-DD}`
| Field | Type | Rules |
| --- | --- | --- |
| `habitId` | string | must equal the ID prefix |
| `dateKey` | string | `YYYY-MM-DD` WITA, must equal the ID suffix |
| `completed` | boolean | `true` for present logs |
| `origin` | `"web" \| "discord"` | `"web"` on client writes |
| `checkedInAt` | Timestamp | write time |

> Deterministic ID is the duplicate-prevention mechanism across web + Discord. Never generate random log IDs.

### 6.5 `users/{ownerUid}/meta/discordSync` (owner only)
| Field | Type | Notes |
| --- | --- | --- |
| `botOnline` | boolean | written by bot |
| `lastHeartbeat` | Timestamp | written by bot |
| `activeEmbedMessageId` | string \| null | written by bot |
| `lastSyncedAt` | Timestamp | written by bot |

**Access:** read only by `auth.uid == ownerUid`; **write denied for all clients**. Non-owner reads must fail closed.

### 6.5.1 `users/{ownerUid}/meta/outboundPing` (owner only)
| Field | Type | Notes |
| --- | --- | --- |
| `requestId` | string | client-generated UUID, one per test request |
| `requestedAt` | Timestamp | written by client |
| `origin` | `"web"` | literal — anti-loop tag, same convention as tasks/habits |
| `ackedAt` | Timestamp? | written by bot once the channel post is sent |

**Access:** the owner's client may **create/update** this doc; read only by `auth.uid == ownerUid`. This is the sole client-writable meta doc (see §6.6.7). Non-owner reads/writes fail closed.

### 6.6 `firestore.rules` intent (implemented Phase 4)
1. Default deny.
2. `users/{uid}` and every subcollection: `request.auth != null && request.auth.uid == uid`.
3. `allow write` requires `origin == "web"` on tasks/habits/habitLogs — the bot (Admin SDK) bypasses rules, so this never blocks it.
4. Task create/update validation: full field whitelist (`keys().hasOnly`/`hasAll`), `id == taskId`, `title` string 1–160, `notes` optional string ≤ 1000, `priority` in enum, `dueDate` null or `^\d{4}-\d{2}-\d{2}$`, `category` null or string ≤ 40, `completed` bool, `completedAt` null or ISO ms, `order` number, `origin == "web"`, `createdAt`/`updatedAt` ISO ms.
5. Habit validation: field whitelist, `id == habitId`, `name` 1–80, `icon`/`color` in enum, `archived` bool, `currentStreak`/`longestStreak` non-negative ints, `longestStreak >= currentStreak`, `lastCompletedDate` null or date key, `origin == "web"`.
6. `habitLogs` validation: field whitelist, `id == habitId + '_' + dateKey` (so the document ID must equal it), real date key, `completed == true`, `origin == "web"`, `checkedInAt` ISO ms.
7. `users/{uid}/meta/{doc}`: `discordSync` is readable only by that user and never client-writable; `outboundPing` is the one client-writable meta doc, per-user (rules cannot see `VITE_OWNER_UID` — the bot only watches the owner's path, so a ping under any other uid is inert). Every other bot-owned meta doc stays locked.

---

## 7. Design System — "Warm Soft Bento"

### 7.1 Colour tokens (CSS variables in `src/styles/globals.css`)
**Light**
| Token | Value | Use |
| --- | --- | --- |
| `--background` | `#FAF8F5` | warm alabaster canvas |
| `--card` | `#FFFFFF` | bento surfaces |
| `--border` | `#EAE5DD` | hairline |
| `--foreground` | `#1E1B18` | warm charcoal text |
| `--muted-foreground` | `#6E675F` | secondary text |
| `--primary` | indigo (~`#5B5BD6`) | actions, active nav, focus |
| `--success` | emerald (~`#2F9E6E`) | completed, active streak |
| `--warning` | amber (~`#C98A2E`) | high priority, due soon |
| `--destructive` | rose (~`#C24B5A`) | delete, danger |

**Dark**
| Token | Value | Use |
| --- | --- | --- |
| `--background` | `#141311` | deep warm charcoal (**never `#000000`**) |
| `--card` | `#1E1C19` | elevated warm slate |
| `--border` | `rgba(255,255,255,0.08)` | translucent hairline |
| `--foreground` | `#F4F1EC` | warm ivory text |
| `--muted-foreground` | `#A19A90` | muted ash |
| accents | lighter/desaturated variants of the same hues | keep AA contrast on `#1E1C19` |

Every semantic accent must pass WCAG AA for body text on its intended surface; checked in Phase 5.

### 7.2 Typography & geometry
- Heading: **Plus Jakarta Sans** (600/700). Body: **Inter** (400/500). Loaded via `index.html` `<link>` with preconnect; no layout-shifting swaps (`font-display: swap` + fallback metrics).
- `tabular-nums` on: streak counts, counters, percentages, dates, timer-like values.
- Cards `rounded-2xl`/`rounded-3xl`, `p-5`/`p-6`, hairline borders, layered soft shadows (light: warm low-opacity; dark: near-black + 1px inner highlight).
- Spacing on a consistent scale; Bento gaps `gap-4`/`gap-5`; no arbitrary pixel values.
- Touch targets ≥ 44×44px; icon-only buttons get `aria-label` + tooltip.

### 7.3 Motion presets (`src/shared/motion/presets.ts`)
- `springSnappy` — checkbox, buttons (`stiffness 500, damping 24`).
- `springSoft` — cards, layout, both sidebar and drawer (`stiffness 300, damping 30`).
- `springDrawer` — mobile drawer slide+backdrop.
- Variants: `fadeUp`, `staggerChildren`, `listItem` (with `layout` on reorder), `checkmarkPath` (path length draw).
- Global `<MotionConfig reducedMotion="user">`; components must also avoid opacity-0 dead ends when motion is disabled.

---

## 8. Signature Micro-Interactions (acceptance detail)

| # | Interaction | Must observe |
| --- | --- | --- |
| 1 | **Task completion** | Spring-bounce checkbox; SVG check draws in ≤ 350ms; strikethrough sweeps left→right; item then slides (`layout`) into Completed with siblings re-flowing without jank. Un-check reverses. Reduced motion: instant state change, no draw. |
| 2 | **Habit check-in + streak** | Card press scale feedback (~0.98) before state change; sparkle burst radiating from the check control; streak digits roll vertically (old out, new in) inside a fixed-width `tabular-nums` box so layout never shifts. |
| 3 | **Quick-Add + navigation** | Quick-Add expands via `layout` to reveal pills without the input jumping or losing focus; sidebar collapse animates width + label fade (labels never squish); drawer slides with backdrop blur and closes on `Escape`/route change. |
| 4 | **Theme toggle** | Sun and moon morph (rotate/scale/blur) into each other in ~250–350ms; page colours cross-fade rather than flash; toggle is a single accessible button with `aria-pressed`. |

---

## 9. UX, Accessibility & Quality Bar

- **A11y:** semantic landmarks (`header/nav/main`), one `h1` per page, labelled inputs, `aria-live="polite"` for toast + streak announcements, focus-visible rings on every interactive element, focus trap in drawer/dialog, `Escape` closes overlays and cancels edits, no keyboard traps.
- **Contrast:** body text ≥ 4.5:1, large text ≥ 3:1, non-text UI (borders/indicators) ≥ 3:1 in both themes.
- **States:** every data surface has loading (skeleton shaped like the real card), empty (illustrative, actionable), error (message + retry), and offline variants. No spinner-only screens.
- **Copy:** concise, warm, no exclamation spam, no "Oops!" filler. Errors say what happened and what to do.
- **Performance:** route-level `lazy()` for non-Overview pages, no layout thrash from animations, listeners cleaned up, no re-render loops from Zustand selectors.
- **Mobile:** thumb-reachable primary actions, no horizontal scroll, safe-area padding, inputs not obscured by the keyboard.

---

## 10. Configuration & Deployment

`.env.example` (Phase 4):
```
VITE_FIREBASE_API_KEY=
VITE_FIREBASE_AUTH_DOMAIN=
VITE_FIREBASE_PROJECT_ID=
VITE_FIREBASE_STORAGE_BUCKET=
VITE_FIREBASE_MESSAGING_SENDER_ID=
VITE_FIREBASE_APP_ID=
VITE_OWNER_UID=
```
- Vite only exposes `VITE_*`. No service-account keys, ever, in a client repo.
- `vercel.json`: SPA rewrite all paths → `/index.html`, plus sane cache headers for hashed assets.
- Firebase console prerequisites (documented in `README`/Settings): enable Google provider, add Vercel domain to authorized domains, publish `firestore.rules`, create Firestore in production mode.
- Free-tier discipline: no polling, no unnecessary reads on scroll, listeners scoped to the signed-in user.

---

## 11. Acceptance Criteria (release-level)

1. Signed-out visitor can only reach `/login`; signed-in non-owner cannot see any Discord UI or read bot meta (verified by rules + attempting a direct read).
2. A task can be created, edited, completed, filtered, and deleted-with-undo entirely by keyboard.
3. Habit check-in today increments the streak exactly once; un-check restores the prior streak and never lowers `longestStreak`; Vitest covers rollover, gap, same-day, and undo.
4. A write made in the web app carries `origin: "web"`; a simulated `origin: "discord"` document appears in the UI without any browser notification.
5. Both themes are pixel-consistent at 375/768/1280/1536px with no overflow and no flash on reload.
6. All 4 signature interactions work in both themes and pass with reduced motion enabled.
7. `npx tsc --noEmit`, `npm run lint`, `npx vitest run`, `npm run build` all clean in the final phase.
8. `ROADMAP.md` shows every phase complete with handoff notes; deploy to Vercel succeeds and deep links (e.g. `/habits`) work after reload.

---

## 12. Risks & Mitigations

| Risk | Mitigation |
| --- | --- |
| SSR-less SPA + Firestore client config exposed | Rules are the real security boundary; `.env` holds only public client keys; owner gating is defense-in-depth |
| Timezone drift between UI and bot | Single `wita-date.ts` helper, `YYYY-MM-DD` keys only, tests around midnight WITA |
| Notification loops web ↔ bot | `origin` tagging + unit-tested guard + bot ignores non-web writes |
| Free-tier read explosion | Scoped `onSnapshot` per user, no polling, no per-item listeners |
| Streak corruption from rapid toggle | Deterministic log IDs, idempotent writes, recompute-from-logs helper |
| Animation jank on low-end mobile | Transform/opacity only, spring presets, reduced-motion path, `layout` used sparingly |
| Multi-session model drift | Docs-first handoff protocol in `AGENTS.md` §10 + phase gates |
