# Plan: glass sidebar + money motion on the staff dashboards (2026-11-01)

User request: "can the left side of the dashboards be in glassmorphism and apply motion to some features in
the dashboard like increase in money or decrease". Keep everything else: neumorphic main area (porcelain
#F8F7FF cards, #E3E9E6 ground, raised/inset shadows), sentence case, Inter + Cinzel wordmark, 11px floor.
Scope: owner + manager dashboards only (`pages/OwnerDashboardPage.tsx`, `pages/ManagerDashboardPage.tsx`,
`components/dashboard/SidebarShell.tsx`, `components/{owner,manager,dashboard}/**`, `src/index.css`).
Login page untouched.

## A. Glass sidebar (index.css + SidebarShell)

Rules (apple-design `liquid-glass.md` / `materials.md`): glass only on the functional/navigation layer,
needs content behind it, must have a solid fallback for reduced transparency and no backdrop-filter support,
text keeps 4.5:1.

1. Ambient colour field behind the sidebar so the blur has something to show. In `index.css`, add
   `.ff-dash-ambient` — a `position: fixed; inset: 0; z-index: 0; pointer-events: none;` layer with
   `background: radial-gradient(520px 420px at 6% 12%, rgb(14 59 46 / 0.55), transparent 70%),
   radial-gradient(420px 380px at 14% 78%, rgb(0 87 255 / 0.28), transparent 70%),
   radial-gradient(360px 300px at 0% 50%, rgb(19 163 155 / 0.22), transparent 70%);`
   Static (no animation). Render it once as the first child of each dashboard page root (`aria-hidden`),
   and make sure the page's main content sits above it (`relative z-[1]` on the layout wrapper if needed).
2. `.ff-glass` class (in `@layer components`), applied together with the existing `ff-side`:
   ```css
   .ff-glass {
       background-color: rgb(14 59 46 / 0.80);
       -webkit-backdrop-filter: blur(24px) saturate(160%);
       backdrop-filter: blur(24px) saturate(160%);
       border: 1px solid rgb(255 255 255 / 0.14);
       box-shadow: inset 0 1px 0 rgb(255 255 255 / 0.14), 0 18px 40px rgb(14 59 46 / 0.22);
   }
   .ff-glass { --muted-foreground: #d3ded9; }   /* 4.92:1 worst case (white behind), 9:1 on solid emerald */
   @supports not ((backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px))) {
       .ff-glass { background-color: #0e3b2e; }
   }
   @media (prefers-reduced-transparency: reduce) {
       .ff-glass { background-color: #0e3b2e; -webkit-backdrop-filter: none; backdrop-filter: none; }
   }
   ```
   Note `.ff-side` currently sets `background-color: #0e3b2e` and `bg-background` is applied on the aside —
   the glass background must win (remove `bg-background` from the asides in SidebarShell and make sure
   `.ff-side.ff-glass` resolves to the translucent colour; keep `.ff-side` tokens otherwise).
   Also check every `text-muted-foreground` / `/40` / `/70` style text inside the sidebars still reads; the
   "Shaves & Cuts" ampersand uses `text-foreground/40` — raise to `/70`.
3. `SidebarShell.tsx`:
   - Desktop aside: floating glass panel — `sticky top-3 m-3 h-[calc(100vh-24px)] w-60 shrink-0 rounded-[24px]
     overflow-y-auto ff-side ff-glass` (keep `flex flex-col z-10 max-lg:hidden`). The main column keeps its
     current width logic (the aside is now 240 + 24px margin; make sure nothing overflows at 1024px).
   - Mobile drawer: `ff-side ff-glass` with `rounded-r-[24px]` (it already overlays content, so the blur shows
     the page behind it). Backdrop scrim unchanged.
   - Active nav item / hover states inside: keep, but make the active pill `bg-white/12` with a
     `inset 0 1px 0 rgb(255 255 255/0.10)` highlight so it reads on glass.
4. Motion: none on the glass itself (no animated blobs). The existing drawer slide stays.

## B. Money motion (new `components/dashboard/MoneyMotion.tsx`)

Rules (apple-design `motion.md`): brief, purposeful, never the only carrier of meaning, avoid on frequent
interactions, optional (reduced motion). Use `motion/react` (already installed; `MotionConfig
reducedMotion="user"` wraps the app) and `useReducedMotion()` for the number tween.

1. `AnimatedMoney({ value, format = formatMk, className })`
   - Renders the formatted number in a `<span className="tabular-nums">`.
   - On first mount: counts up from 0 to `value` over 0.7s, ease `[0.23, 1, 0.32, 1]` (only once per mount).
   - When `value` changes later: tweens from the previous value to the new one over 0.6s and plays a brief
     flash — a background tint behind the number (`rgb(36 123 80 / 0.14)` when up, `rgb(196 36 42 / 0.12)`
     when down) that fades out over 0.9s, plus a 4px nudge (up: from y=4 to 0; down: from y=-4 to 0).
   - Use `animate(from, to, { onUpdate })` writing into a ref's textContent (no re-render per frame).
   - Reduced motion: render the final value immediately, no flash/nudge.
   - Screen readers: the live text must be the final value — put `aria-hidden` on the animating span and an
     `sr-only` span with the final formatted value next to it.
   - `AnimatedCount` variant (same component with `format={(n) => String(Math.round(n))}`) for counts.
2. `Delta({ current, previous, compareLabel, format = formatMk })`
   - Up: `▲ MK12,000 (+15%) vs <compareLabel>` in `#247b50` (4.91:1 on porcelain); down: `▼ MK3,000 (−8%) …` in
     `#c4242a` (5.43:1); equal: `Same as <compareLabel>` muted; previous 0 and current > 0: `▲ MK12,000 vs …` with
     no percentage; both 0: render nothing. Arrow + sign + words, never colour alone.
   - Motion: fades/slides in once (opacity 0→1, y 4→0, 0.35s) when it first appears or when the direction
     changes; the arrow does one small 3px move in its direction (up or down) and settles. No looping.
   - `text-xs font-medium`, `tabular-nums`. `aria-label` with the full sentence ("Up MK12,000, 15 percent, vs last Sunday").
3. Where to use it (only where the comparison is real data):
   - **Owner overview** (`components/owner/OwnerOverview.tsx`): extend the payments fetch from 7 to 14 days
     (`days` stays the visible 7; add `prevDays` for the 7 before). 
     - KPI "Revenue today": `AnimatedMoney` + `Delta` vs the same weekday last week ("vs last Sunday"; label
       from the date, en-GB long weekday). Today's value from the existing summary; last week's from
       `weekPayments` for that date (Blantyre day, same helper the weekly chart uses).
     - Weekly revenue total (`weekTotal`): `AnimatedMoney` + `Delta` vs the previous 7 days ("vs previous 7 days").
     - Bookings today / walk-ins / no-shows KPI values: `AnimatedCount` (no delta).
   - **Owner forecast card** (`components/owner/OwnerForecast.tsx`): the projected 7-day total uses
     `AnimatedMoney`; add a `Delta` vs the last 7 days' actual revenue ("vs last 7 days actual") — pass
     `lastWeekTotal` down from OwnerOverview as an optional prop; omit the Delta when it's not provided.
   - **Manager overview** (`components/manager/ManagerOverview.tsx` + data in `ManagerDashboardPage.tsx`):
     "Revenue today": `AnimatedMoney` + `Delta` vs the same weekday last week, computed from the `payments`
     already loaded (check they include last week; if the fetch is limited, extend it minimally). This is
     where the live increase happens: after "Record payment" the KPI tweens up with the green flash.
     Services today / walk-ins / no-shows: `AnimatedCount`.
   - **Owner revenue page** (`components/owner/OwnerRevenue.tsx`): `AnimatedMoney` on the KPI values only
     (no Delta — no previous-period data from that endpoint).
   - Remove the hard-coded fake trend notes in `components/owner/owner-data.ts` ("↑ 22 this month",
     "↑ 2,100 this week") ONLY if they are rendered as if real; if they're part of a clearly mocked loyalty
     panel, leave them and report.
4. Do not animate table cells, lists or anything that re-renders on every keystroke.

## C. Verify
- `cd apps/web && npm run build` passes; `npm run lint` no new errors (baseline 5 errors / 1 warning).
- Text sizes ≥ 11px; sentence case kept.
- Process rule: if you start any server or long-running process, save its PID (`cmd & echo $! > pidfile`)
  and stop only that PID with `kill <pid>` after confirming with `ps -p <pid> -o command`. NEVER use `pkill`
  or `killall` or any name/pattern-based kill, not even for your own test processes. Dev servers already
  running (web :5173, API :4000) must not be restarted or killed.
- Do not commit; the reviewer screenshots and commits.
