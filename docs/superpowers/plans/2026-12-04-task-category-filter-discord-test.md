# Task Category, Filter Panel & Discord Test Ping — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add per-task categories (free-text + suggestions), hide all task filters and search behind a Filter button, and add a Discord test-notification button (honest Phase-3 preview, real send in Phase 4).

**Architecture:** Category is one optional field on a task, normalized to `null` when empty and compared case-insensitively. Filtering adds a `category` facet next to status/priority/due. The Discord button calls a single seam function that Phase 4 swaps from a simulated preview to a Firestore write to `users/{uid}/meta/outboundPing`. No new dependency, no new collection in Phase 3.

**Tech Stack:** Vite SPA, React 19 + TS strict, Tailwind v4 (CSS-first), Zustand, Zod, Framer Motion, Vitest.

**Spec:** `docs/superpowers/plans/2026-12-04-task-category-filter-discord-test.md` (confirmed design, this session).

## Global Constraints

- Docs in English; UI copy in Indonesian sentence case. Reserved names `origin`, `dateKey`, `updatedAt` unchanged.
- Add a dependency? No. Native platform first.
- `taskja-web` only. No bot code, no Cloud Functions, no custom server.
- Zero `any`, zero `TODO`, zero placeholder, no dead button. Every interactive control does something real.
- Tokens only in components (`hsl(var(--…))` / theme classes); no raw hex. `tabular-nums` on counters.
- Every animation respects `prefers-reduced-motion`.
- The user performs commits between phases — **do not run `git commit`**. Leave the tree ready and report.
- `taskja-data-1` payload stays `version: 1`; the optional field migrates in place.
- Verification gate (paste real output): `npx tsc --noEmit` · `npm run lint` · `npx vitest run` · `npm run build`. Existing known state: 2 pre-existing `react-refresh/only-export-components` warnings in `src/features/tasks/task-priority-pills.tsx:4,6` are accepted; no new warnings.

## Review Focus

- A task with no category (absent or `null`) must read as "Tanpa kategori", never match a named category, and never crash the facet counter.
- Categories differing only by case/whitespace ("Projek" vs " proyek ") must be one category for both filtering and the suggestion list.
- A category string over 40 chars must be rejected by the schema, not truncated silently at write time.
- The Filter panel must be fully keyboard operable (toggle, pills, clear) and collapse without leaving focus stranded.
- The Discord test button must never claim a real send happened in Phase 3; its success copy must be explicitly a preview.

---

### Task 1: Category field in the task schema, repository and seed

**Files:**
- Modify: `src/features/tasks/task-schema.ts`
- Modify: `src/shared/repositories/local-storage-repo.ts` (`createTaskRecord`, `updateTask`)
- Modify: `src/shared/repositories/mock-seed.ts` (10 task literals)
- Test: `src/features/tasks/task-schema.test.ts`

**Interfaces:**
- Consumes: nothing.
- Produces: `taskDraftSchema` / `taskSchema` with `category?: string | null` (trimmed, max 40). `Task`, `TaskDraft`, `TaskPatch` inherit it via `z.infer`. Stored tasks always carry `category: string | null` after a repository write.

- [ ] **Step 1: Write the failing tests**

Add to `src/features/tasks/task-schema.test.ts`, inside `describe('taskDraftSchema', ...)`:

```ts
it('accepts a category and a null category', () => {
  expect(taskDraftSchema.safeParse({ ...draft, category: 'Projek' }).success).toBe(true)
  expect(taskDraftSchema.safeParse({ ...draft, category: null }).success).toBe(true)
})

it('trims the category', () => {
  expect(taskDraftSchema.parse({ ...draft, category: '  Tugas Sekolah  ' }).category).toBe(
    'Tugas Sekolah',
  )
})

it('accepts a 40-character category and rejects 41', () => {
  expect(taskDraftSchema.safeParse({ ...draft, category: 'a'.repeat(40) }).success).toBe(true)
  expect(taskDraftSchema.safeParse({ ...draft, category: 'a'.repeat(41) }).success).toBe(false)
})
```

- [ ] **Step 2: Run the tests to verify they fail**

Run: `npx vitest run src/features/tasks/task-schema.test.ts`
Expected: FAIL — the three new cases fail (`.category` undefined / parse succeeds where it should reject).

- [ ] **Step 3: Add the field to `task-schema.ts`**

Add above `taskDraftSchema`:

```ts
const categorySchema = z
  .string()
  .trim()
  .max(40, 'Kategori maksimal 40 karakter')
  .nullable()
  .optional()
```

Add `category: categorySchema,` to `taskDraftSchema`. `taskSchema` inherits it through `.extend`.

- [ ] **Step 4: Propagate in the repository**

In `createTaskRecord`, force the stored value to `null` when absent — add `category: parsed.category ?? null,` inside the object passed to `taskSchema.parse` (next to `completedAt: null`).

In `updateTask`, add to the parsed object:

```ts
category: patch.category === undefined ? (current.category ?? null) : patch.category,
```

- [ ] **Step 5: Seed categories**

Add a `category` to each of the 10 task literals in `mock-seed.ts`. Use: `'Projek'` for the taskja-bot/Firestore/release items, `'Tugas Sekolah'` for the keyboard-navigation and Firestore-rules-reading items, `'Rumah'` for the habit-ideas item, `'Admin'` for the backup and dependency-cleanup items, and leave one item `category: null` (the low-priority idea note) so "Tanpa kategori" is exercised.

- [ ] **Step 6: Run the tests to verify they pass**

Run: `npx vitest run src/features/tasks/task-schema.test.ts src/shared/repositories/local-storage-repo.test.ts`
Expected: PASS (existing repo tests keep passing — `toMatchObject` tolerates the extra field).

- [ ] **Step 7: Handoff (no commit)**

Leave the tree dirty. Note in the report that Task 1 touched schema + repo + seed.

---

### Task 2: Category selector, facet and filter-store state

**Files:**
- Modify: `src/features/tasks/task-selectors.ts`
- Modify: `src/features/tasks/task-filter-store.ts`
- Test: `src/features/tasks/task-selectors.test.ts`

**Interfaces:**
- Consumes: `Task` with `category?: string | null` (Task 1).
- Produces:
  - `export const CATEGORY_ALL = '__all__'` and `export const CATEGORY_NONE = '__none__'`
  - `export type TaskCategoryOption = { key: string; label: string }`
  - `export function getTaskCategoryKey(category: string | null | undefined): string`
  - `export function getTaskCategoryOptions(tasks: readonly Task[]): TaskCategoryOption[]`
  - `export type TaskFilters = { status; priority; due; category: string; query: string }`
  - `export type TaskFacetCounts = { status; priority; due; category: Record<string, number> }`
  - Filter store keeps `category: string` (default `CATEGORY_ALL`) and exposes `setCategory`.

- [ ] **Step 1: Write the failing tests**

In `src/features/tasks/task-selectors.test.ts`:
- Add `category: CATEGORY_ALL` to `BASE_FILTERS` and to the two inline filter literals (the `selectVisibleTasks` "combines facets" case and the `countTaskFacets` "narrows by the search query too" case). Import `CATEGORY_ALL`, `CATEGORY_NONE`, `getTaskCategoryKey`, `getTaskCategoryOptions`.
- Give two fixture tasks categories, e.g. `overdueTask` → `category: 'Projek'`, `todayTask` → `category: 'proyek'` (case-different on purpose), leave the rest without.
- Add:

```ts
describe('getTaskCategoryKey', () => {
  it('maps missing categories to the none sentinel and lowercases the rest', () => {
    expect(getTaskCategoryKey(null)).toBe(CATEGORY_NONE)
    expect(getTaskCategoryKey(undefined)).toBe(CATEGORY_NONE)
    expect(getTaskCategoryKey('Projek')).toBe('projek')
  })
})

describe('category filtering', () => {
  it('matches case-insensitively and treats both spellings as one category', () => {
    const filters = { ...BASE_FILTERS, category: 'projek' }
    expect(matchesTaskFilters(overdueTask, filters, TODAY)).toBe(true)
    expect(matchesTaskFilters(todayTask, filters, TODAY)).toBe(true)
    expect(matchesTaskFilters(noDueTask, filters, TODAY)).toBe(false)
  })

  it('selects the none sentinel for tasks without a category', () => {
    const filters = { ...BASE_FILTERS, category: CATEGORY_NONE }
    expect(matchesTaskFilters(noDueTask, filters, TODAY)).toBe(true)
    expect(matchesTaskFilters(overdueTask, filters, TODAY)).toBe(false)
  })
})

describe('getTaskCategoryOptions', () => {
  it('lists distinct categories once, sorted by label', () => {
    const options = getTaskCategoryOptions([
      { ...overdueTask, category: 'Projek' },
      { ...todayTask, category: 'proyek' },
      { ...noDueTask, category: 'Admin' },
    ])
    expect(options.map((option) => option.label)).toEqual(['Admin', 'Projek'])
    expect(options.map((option) => option.key)).toEqual(['admin', 'projek'])
  })
})
```

- [ ] **Step 2: Run the tests to verify they fail**

Run: `npx vitest run src/features/tasks/task-selectors.test.ts`
Expected: FAIL — `CATEGORY_ALL` etc. are not exported; `TaskFilters` literals type-error.

- [ ] **Step 3: Implement the selectors**

In `task-selectors.ts`:
- Add the two constants and `TaskCategoryOption`.
- `getTaskCategoryKey`: `category == null || category.trim() === '' ? CATEGORY_NONE : category.trim().toLowerCase()`.
- `getTaskCategoryOptions`: iterate tasks, keep a `Map<key, label>` where `label` is the first-seen original string; return sorted by `label.localeCompare`. Skip the none key.
- Extend `TaskFilters` with `category: string`.
- Add `matchesCategory`; extend `matchesTaskFilters` and `matchesEveryFacetExcept` (add the `'category'` branch; `Facet = keyof TaskFilters` already covers it).
- Extend `TaskFacetCounts.category: Record<string, number>` and `countTaskFacets`: for a task passing every other facet, `counts.category[CATEGORY_ALL] = (… ?? 0) + 1` and `counts.category[getTaskCategoryKey(task.category)] = (… ?? 0) + 1`.

- [ ] **Step 4: Extend the filter store**

In `task-filter-store.ts`: add `category: CATEGORY_ALL` to `DEFAULT_TASK_FILTERS`, add `setCategory: (category: string) => void` to the state type and implementation, and include `category: state.category` in the `useTaskFilters` shallow selector.

- [ ] **Step 5: Run the tests to verify they pass**

Run: `npx vitest run src/features/tasks/task-selectors.test.ts`
Expected: PASS.

- [ ] **Step 6: Handoff (no commit)**

---

### Task 3: Category input in quick-add and task item, category chip on the row

**Files:**
- Modify: `src/features/tasks/quick-add-task.tsx`
- Modify: `src/features/tasks/task-item.tsx`
- Modify: `src/features/tasks/TasksPage.tsx` (pass categories to `QuickAddTask`)
- Modify: `src/features/tasks/TaskFilters` call site stays as-is here (Task 4 owns it).

**Interfaces:**
- Consumes: `getTaskCategoryOptions` (Task 2); `TaskDraft.category`, `Task.category` (Task 1).
- Produces: `QuickAddTask` gains a required prop `categories: string[]` (display labels for the suggestion list).

- [ ] **Step 1: Quick-add gains a category field**

In `quick-add-task.tsx`:
- Add prop `categories: string[]`.
- Add state `const [category, setCategory] = useState('')`; reset it in `reset()`.
- On submit pass `category: category.trim() === '' ? null : category.trim()` in the `onCreate` draft.
- In the expanded block, add a labelled input with `list` pointing at a `useId()`-based id, `maxLength={40}`, placeholder `Kategori (opsional)`, plus a `<datalist id={…}>` rendering `categories.map((label) => <option key={label} value={label} />)`. Reuse the notes field's input classes.

- [ ] **Step 2: Task item shows and edits the category**

In `task-item.tsx`:
- Import `Tag` from `lucide-react` and `useId` from `react`.
- Add state `const [category, setCategory] = useState(task.category ?? '')`; set it in `startEditing`; pass `category: category.trim() === '' ? null : category.trim()` in `onUpdate`.
- In the meta row (`mt-1 flex flex-wrap …`), after the priority badge, render when `task.category`:

```tsx
<span className="inline-flex items-center gap-1 rounded-full border border-border bg-muted/50 px-2 py-0.5 text-[0.6875rem] font-medium text-muted-foreground">
  <Tag aria-hidden="true" className="size-3" />
  {task.category}
</span>
```

- In the edit form, next to the priority/due row, add a labelled category input with a `useId()` `list` + `<datalist>` populated from a new prop `categories: string[]`.
- Add `categories: string[]` to `TaskItemProps`, and thread it through `TaskList` (`TaskListProps` gains `categories: string[]`, passed to each `TaskItem`).

- [ ] **Step 3: Wire the page**

In `TasksPage.tsx`: `const categoryOptions = useMemo(() => getTaskCategoryOptions(tasks), [tasks])`; pass `categories={categoryOptions.map((option) => option.label)}` to `QuickAddTask` and to `TaskList`.

- [ ] **Step 4: Typecheck and build**

Run: `npx tsc --noEmit` then `npm run build`
Expected: 0 errors; clean build.

- [ ] **Step 5: Handoff (no commit)**

---

### Task 4: Filter button that reveals search and all filter pills

**Files:**
- Modify: `src/features/tasks/task-filters.tsx`
- Modify: `src/features/tasks/TasksPage.tsx` (pass `categories`, already available from Task 3)

**Interfaces:**
- Consumes: `TaskFacetCounts`, `TaskCategoryOption`, `CATEGORY_ALL`, `CATEGORY_NONE`, `TaskFilters` type, `DEFAULT_TASK_FILTERS`, `useTaskFilters`, `useTaskFilterStore`.
- Produces: `TaskFilters` component props become `{ counts: TaskFacetCounts; categories: TaskCategoryOption[] }`.

- [ ] **Step 1: Rework the component shell**

In `task-filters.tsx`:
- Add local `const [open, setOpen] = useState(false)`.
- Compute `activeCount` = number of facets differing from `DEFAULT_TASK_FILTERS` (status, priority, due, category, plus 1 when `query.trim() !== ''`).
- Render a toolbar: a `Button` "Filter" with `aria-expanded={open}` and `aria-controls`, plus an inline count badge when `activeCount > 0`; and the existing "Reset filter" ghost button when `activeCount > 0`.
- Render the panel inside `<AnimatePresence>` guarded by `open`, using the same `height: 0 → auto` motion as `quick-add-task` with the reduced-motion `{ duration: 0 }` fallback. The panel contains the search `<label>` block (moved verbatim) followed by `<FilterGroup>`s: Status, Prioritas, Tenggat, and a new Kategori group.
- Replace the local `isDefault` computation with `activeCount === 0`.

- [ ] **Step 2: Add the Kategori group**

Render pills in order: `CATEGORY_ALL` (label "Semua", count `counts.category[CATEGORY_ALL] ?? 0`), each `categories` option (`label`, count `counts.category[option.key] ?? 0`), then `CATEGORY_NONE` (label "Tanpa kategori", count `counts.category[CATEGORY_NONE] ?? 0`). Reuse `FilterPill`; `active={filters.category === value}`; `onSelect={() => setCategory(value)}`.

- [ ] **Step 3: Wire the page**

In `TasksPage.tsx`, pass `categories={categoryOptions}` to `<TaskFilters />`.

- [ ] **Step 4: Manual verification (the app's own gate)**

Run: `npm run build`, then `npm run preview` and check at 375/768/1280/1536 px:
- Filter button toggles the panel; keyboard only (Tab to button, Enter, Tab through pills, `Escape`/button closes); focus ring always visible.
- Search narrows the list; a Kategori pill filters case-insensitively; "Tanpa kategori" shows only uncategorised tasks; the badge reflects active filters with the panel closed; "Reset filter" clears them.
- Reduced-motion (`prefers-reduced-motion: reduce`): panel appears without animation and without layout jump.
- No horizontal overflow at 375 px.
Then stop `npm run preview`.

- [ ] **Step 5: Handoff (no commit)**

---

### Task 5: Discord test-notification button (Phase-3 preview seam)

**Files:**
- Create: `src/features/settings/discord-ping.ts`
- Test: `src/features/settings/discord-ping.test.ts`
- Modify: `src/features/settings/OwnerDiscordSyncCard.tsx`

**Interfaces:**
- Produces: `export type DiscordPingResult = { requestId: string; preview: boolean }` and `export async function sendDiscordTestPing(): Promise<DiscordPingResult>`. Phase 4 replaces only the function body.

- [ ] **Step 1: Write the failing test**

`src/features/settings/discord-ping.test.ts`:

```ts
import { describe, expect, it } from 'vitest'
import { sendDiscordTestPing } from './discord-ping'

describe('sendDiscordTestPing', () => {
  it('resolves a preview result with a non-empty request id', async () => {
    const result = await sendDiscordTestPing()
    expect(result.preview).toBe(true)
    expect(result.requestId.length).toBeGreaterThan(0)
  })
})
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `npx vitest run src/features/settings/discord-ping.test.ts`
Expected: FAIL — module does not exist.

- [ ] **Step 3: Write the seam**

`discord-ping.ts`:

```ts
/**
 * Seam for the owner-only test notification. Phase 3 simulates the round-trip so
 * the button is reviewable; Phase 4 replaces the body with a write to
 * `users/{uid}/meta/outboundPing`, which taskja-bot watches and echoes to the channel.
 */
export type DiscordPingResult = { requestId: string; preview: boolean }

export async function sendDiscordTestPing(): Promise<DiscordPingResult> {
  const requestId = globalThis.crypto.randomUUID()
  await new Promise((resolve) => setTimeout(resolve, 600))
  return { requestId, preview: true }
}
```

- [ ] **Step 4: Run the test to verify it passes**

Run: `npx vitest run src/features/settings/discord-ping.test.ts`
Expected: PASS.

- [ ] **Step 5: Add the button to the card**

In `OwnerDiscordSyncCard.tsx` (inside the non-null branch, after the `<dl>`):
- Add `const [pending, setPending] = useState(false)`.
- Render a row: a `Badge variant="outline"` reading "Pratinjau" next to a `Button` "Kirim notifikasi tes" (`disabled={pending}`, label "Mengirim…" while pending).
- Handler: set pending, `await sendDiscordTestPing()`, then `notify({ title: 'Pratinjau notifikasi', description: 'Pengiriman asli ke channel Discord aktif setelah taskja-bot tersambung (Phase 4).', tone: 'neutral' })`; `finally` reset pending. Do **not** use `tone: 'success'` — the send is a preview.
- Update the card's closing note to mention the button is a preview until Phase 4.

- [ ] **Step 6: Typecheck and manually confirm**

Run: `npx tsc --noEmit`, then in `npm run preview` the Settings page shows the button, click shows the neutral preview toast, and the button disables while pending.

- [ ] **Step 7: Handoff (no commit)**

---

### Task 6: Update the docs and run the full gate

**Files:**
- Modify: `AGENTS.md` (§6 data-contract table)
- Modify: `PRD.md` (§6 data contracts + functional requirement for the Discord test button)
- Modify: `ROADMAP.md` (revision note, verification log, decisions)

- [ ] **Step 1: Update the contract tables**

In `AGENTS.md` §6 and `PRD.md` §6: add `category?: "string"|null (≤40)` to the `tasks` row, and add a row for `users/{ownerUid}/meta/outboundPing` = `{ requestId, requestedAt, origin: "web", ackedAt?: string|null }` with the note that the client may create/update it while `meta/discordSync` stays `allow write: if false`.

- [ ] **Step 2: Add the functional requirement**

In `PRD.md`, record the owner-only test-notification button: Phase 3 preview, Phase 4 real send via `meta/outboundPing`.

- [ ] **Step 3: Run the full gate**

Run, in order, and paste the real output:

```bash
npx tsc --noEmit
npm run lint
npx vitest run
npm run build
```

Expected: tsc 0 errors; lint 0 errors (only the 2 known `react-refresh` warnings); vitest all pass (13 files + new category/ping cases); build clean.

- [ ] **Step 4: Update `ROADMAP.md`**

Add a "Phase 3 revision" entry: items done (category, filter panel, Discord test button), the verification-log rows from Step 3, and decisions (category model A = free-text + suggestions, case-insensitive; Discord mechanism a = client writes a doc the bot watches; `meta/outboundPing` added to the contract).

- [ ] **Step 5: Stop for approval**

Report the revision summary and the pasted gate output. Await the user's review before Phase 4.
