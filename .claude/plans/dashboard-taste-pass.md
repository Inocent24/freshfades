# Dashboard + login taste pass (2026-11-01)

Follows `dashboard-login-overhaul.md`. The user asked (2026-11-01) to drop the heavy soft-UI shadows, go
sentence case, two typefaces, a visible page h1 at every width, and to make the dashboards easier to use.
**Keep the owner's colours**: ground `#E3E9E6`, Porcelain `#F8F7FF` surfaces, Signal Blue `#0057FF` accent,
Emerald Ink `#0E3B2E` sidebar/brand panel. Only the shadow language changes (raised → flat + 1px border).

Scope: staff side only — `pages/LoginPage.tsx`, `pages/ResetPasswordPage.tsx`, `pages/ChangePasswordPage.tsx`,
`pages/OwnerDashboardPage.tsx`, `pages/ManagerDashboardPage.tsx`, `components/{login,dashboard,owner,manager}/**`,
and the `.ff-dash` / `.neu-*` block in `src/index.css`. Do NOT touch public pages or the landing page. Keep the
demo-credentials block on login (restyle only). Keep every behaviour, API call, route and prop contract.
Paths are relative to `apps/web/src/`.

Rules source: design-taste-frontend `references/app-screens.md` (floor 11px, sentence case, tracking 0,
flat surfaces separated by 1px borders, one grotesk + one brand face).

## A. Flat surfaces (index.css only — keep the class names so components need no change)

- `.ff-dash` tokens: keep `--background: #e3e9e6`. Set `--card: #f8f7ff`, `--popover: #f8f7ff`. Keep the rest.
- `.neu-raised`, `.neu-raised-sm` → `background-color: var(--card); border: 1px solid var(--border); box-shadow: none;`
- `.neu-inset` → `background-color: #edf1ef; box-shadow: none;` (a quiet well on porcelain)
- `.neu-btn` → `background: var(--card); color: var(--foreground); border: 1px solid var(--input); box-shadow: none;`
  hover (inside `@media (hover:hover)`) `background: #edf1ef`; `:active` `background: #e3e9e6; transform: none`.
- `.neu-btn-primary` → `background: var(--primary); color: var(--primary-foreground); box-shadow: none;`
  hover `filter: brightness(1.07)`; active `filter: brightness(0.95)`, no transform. Keep the focus-visible outline.
- Inputs/selects/textareas in `.ff-dash` → `background-color: #ffffff; border: 1px solid var(--input); box-shadow: none;`
  keep the focus-visible rule.
- `.ff-dash [data-slot="button"]` → no box-shadow, no active inset/scale.
- Keep a reduced-motion block (simplified).
- Add `.ff-dash :is(h1,h2,h3,h4,h5,h6) { font-family: var(--font-sans); }` — dashboard/login headings currently
  fall back to Georgia via the global `h1..h6 { @apply font-serif }` (leave that global rule for public pages).
- Real overlays may float: the Modal panel in `components/dashboard/primitives.tsx` (and the notification
  popover) add `shadow-[0_8px_24px_rgb(14_59_46/0.12)]` to their className.
- Inside the `.ff-side` sidebar, `neu-*` on dark emerald: make sure buttons there (Close shift, branch picker rows)
  stay readable — give `.ff-side .neu-btn` `background: rgb(248 247 255 / 0.08); border-color: rgb(248 247 255 / 0.14);`
  and `.ff-side .neu-inset` `background: rgb(248 247 255 / 0.08)`.

## B. Two typefaces only

- Wordmark "FRESHFADES" stays `font-display` (Cinzel) — brand face, wordmark only.
- The "Shaves & Cuts" tagline in `components/owner/OwnerSidebar.tsx`, `components/manager/ManagerSidebar.tsx`,
  `components/login/BrandPanel.tsx` uses `font-serif italic` → `font-sans italic`; drop its tracking.
- After this no `font-serif` remains in scope.

## C. Sentence case, no letter-spacing on small text

In every in-scope file:
- Remove `uppercase` and positive tracking (`tracking-[Npx]`, `tracking-wide|wider|widest`). Keep negative tracking
  on big numbers/titles. Exception: the Cinzel wordmark keeps `tracking-[1px]`.
- Rewrite hard-coded ALL-CAPS *rendered* strings to sentence case. Examples: "REVENUE TODAY" → "Revenue today",
  "ACTIVE BRANCH" → "Active branch", "YOUR BRANCH" → "Your branch", "SHIFT" → "Shift", "TODAY'S TARGET" →
  "Today's target", "AUTO-GENERATED" → "Auto-generated", "USERNAME" → "Username", "PASSWORD" → "Password",
  "EMAIL" → "Email", "DEMO CREDENTIALS" → "Demo credentials", "SIGN IN →" → "Sign in", "SIGNING IN…" →
  "Signing in…", "SEND RESET LINK" → "Send reset link", "VIEW SITE ↗" → "View site ↗",
  "+ END-OF-DAY REPORT" → "End-of-day report", "CLOSE SHIFT" → "Close shift", "+ ADD TO QUEUE" → "Add to queue",
  badges "OWNER"/"MANAGER"/"OPEN"/"OFF" → "Owner"/"Manager"/"Open"/"Off"; table headers; chart day labels
  "MON" → "Mon"; "NAME (OPTIONAL)" → "Name (optional)".
- ONLY rendered text. Never change keys, enum values, API payloads, comparisons (`=== "OWNER"`), localStorage
  values, or `VIEW_TITLES` keys. If uppercase text comes from data, format at render time.
- Sizes: group/section labels 12px (`text-xs`), field labels 13px, badges 11px, body 13–14px.
- `components/login/Field.tsx`: make the label a real `<label>` (wrap: `<label className="block"><span className="mb-[7px] block text-[13px] font-medium text-muted-foreground">{label}</span><input …/></label>`).
  Do the same for the dashboard form labels you touch only if trivial (optional).

## D. Page titles at every width

- `pages/OwnerDashboardPage.tsx` (~line 203) and `pages/ManagerDashboardPage.tsx` (~line 391): h1 17px →
  `text-[22px] max-sm:text-[20px] font-semibold tracking-[-0.01em]`.
- Phone header in both: today the title and date get squeezed beside menu button + bell + primary button (title
  clipped at the top, date wraps to 4 lines). Below `sm`: row 1 = menu button, h1 (`truncate`), bell; row 2 =
  date line (`truncate`, one line) and the primary action as a compact button (`py-2 text-[13px]`). Desktop unchanged.
- Login: in `components/login/LoginForm.tsx` the "Sign in" heading (and "Forgot password" in forgot mode) becomes
  the page `<h1>` (24px). `components/login/BrandPanel.tsx` "Management Portal" `<h1>` → `<p>` with the same
  visual classes. `ResetPasswordPage.tsx` / `ChangePasswordPage.tsx`: exactly one visible `<h1>` at all widths.

## E. Overview screens easier to use

Files: `components/dashboard/QuickActions.tsx`, `components/owner/OwnerOverview.tsx`, `components/manager/ManagerOverview.tsx`.

1. **Quick actions → compact toolbar.** `QuickActions` renders `mb-6 flex gap-2 overflow-x-auto lg:flex-wrap`
   (one row that scrolls sideways on phones). Each action: `neu-btn inline-flex h-9 shrink-0 items-center gap-2
   whitespace-nowrap rounded-lg px-3 text-[13px] font-medium cursor-pointer`; icon at 16px
   (`[&_svg]:h-4 [&_svg]:w-4 text-muted-foreground`), no tinted icon box. Same actions, same handlers.
2. **KPIs → one divided strip, no emoji.** Both overviews: replace the four separate KPI cards with one `Card`
   holding `grid grid-cols-4 max-md:grid-cols-2`, cells divided by 1px `border-border` lines (desktop: left border
   on cells 2–4; phone 2×2: left border on the right column, top border on the second row). Cell `p-5`: label
   `text-xs text-muted-foreground`, value `text-[24px] font-semibold tabular-nums tracking-[-0.02em]`, note
   `text-xs` keeping its existing colour logic. Delete the `icon`/`iconClass` fields and the emoji/icon squares.
   Manager's "Today's target" block stays as it is (just restyled by A/C).
3. **Weekly revenue empty state** (owner): when the 7-day total is 0, show one line inside the card
   ("No payments recorded in the last 7 days.") with the card at natural height instead of an empty plot.
4. **Owner "All Branches" select**: it floats alone above Top Services/Top Products. Put it in a row with a
   left heading `<h2 className="text-[15px] font-semibold text-foreground">Top sellers</h2>` and the select on the
   right, so it reads as the filter for the two cards below. Option text "All branches".
5. **Segmented controls** (Today / This week / This month; This month / Last 30 days / Last 90 days; Last 7 days):
   wherever they sit in a card header (TopSellers, RevenueBreakdown, weekly revenue, etc.), make the header
   `flex flex-wrap items-start justify-between gap-3` so on phones the control drops under the title instead of
   crushing the title or overflowing. Sentence case options.
6. "Forecast service offline…" banner: a quiet line — `rounded-xl bg-[#edf1ef] px-4 py-3 text-[13px]
   text-muted-foreground`, no border/shadow.

## F. Sidebars

`components/owner/OwnerSidebar.tsx`, `components/manager/ManagerSidebar.tsx`:
- Owner header: the "OWNER" badge is clipped by the 240px sidebar edge. Put the role pill under the wordmark the way
  the manager sidebar does ("Owner", 11px).
- Group headings: sentence case, `text-xs font-medium text-muted-foreground`, no tracking.
- Where a group heading only repeats its single item's name (heading "Overview" over item "Overview"/"Today's
  Overview", heading "Appointments" over item "Appointments"), remove that heading; the item stays in place.
  Do not reorder or remove nav items.

## G. Verify (executor), then reviewer re-checks + screenshots + commits

- `cd apps/web && npm run build` passes.
- `npm run lint`: no new errors (baseline 5 errors / 1 warning).
- `grep -rnE "uppercase|tracking-(wide|wider|widest)|tracking-\[[0-9]"` over the in-scope files → only the wordmark.
- `grep -rnE "text-\[(8|9|10)px\]|font-serif"` over the in-scope files → nothing.
- Do not commit.
