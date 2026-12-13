# Plan: soft rounded corners on the public site (2026-11-01)

User: "make the containers edges and buttons round" → chose **Public site**, **Soft** (cards ~20px, buttons ~14px).
Keep everything else about the public look: Anton condensed uppercase headings, flat colour blocks, the 2px ink
borders, colours, spacing, motion. Only corner radius changes (plus `overflow-hidden` where a rounded box
holds an image or a full-bleed colour band so the content is clipped to the curve).

## Scope (public only)
`components/{landing,services,gallery,locations,shop,checkout,booking,tryOn}/**`, `views/*.tsx`,
`pages/{LandingPage,ServicesPage,GalleryPage,LocationsPage,ShopPage,BookingPage,PrivacyPolicyPage}.tsx` and any
other public page file. NOT: `components/{dashboard,manager,owner,login}/**`, `pages/*Dashboard*`, `LoginPage`,
`ResetPasswordPage`, `ChangePasswordPage`, and NOT `src/index.css` (another agent is editing it — if a public
style there forces square corners, report it instead of editing).

## Radius scale (use exactly these)
| Element | Class |
|---|---|
| Buttons and button-styled links (Book now, Continue, Add to cart, filter chips that are buttons, nav CTA, modal close) | `rounded-[14px]` |
| Square icon buttons (e.g. 44×44 add-to-cart, cart icon, hamburger) | `rounded-[14px]` |
| Cards, panels, boxes, modals, drawers' inner panels, price-list boxes, location cards, product cards, booking option cards, review cards, rating box, upload drop zone, confirmation panels | `rounded-[20px]` |
| Inputs, selects, textareas, search field | `rounded-[14px]` |
| Small badges / tags / labels on images (e.g. "Open now", "Best seller", "Walk-in", price-list "Add-on") | `rounded-full` |
| Small squares: booking step numbers, avatar initials | `rounded-[10px]` |
| Images that sit directly in the page (not inside a card) | `rounded-[20px]` |
| Images inside a rounded card | inherit via the card's `overflow-hidden` (add it if missing) |

Rules:
- Replace `rounded-none` / `rounded-[0]` with the right class from the table. Also find public cards/buttons
  that have NO rounded class at all (e.g. `border-2 border-ff-ink` boxes, `bg-ff-teal` buttons) and add one.
- A segmented group of buttons that touch each other (shared borders) — round only the outer ends
  (`first:rounded-l-[14px] last:rounded-r-[14px]`) or give them a gap and round each; pick whichever keeps the layout.
- Full-width section bands (hero background, footer, colour bands spanning the page) stay square — they're
  page structure, not containers. The footer's inner link panels are containers → `rounded-[20px]`.
- Keep `rounded-full` where it already is (dots, radio circles, avatars).
- Focus rings must follow the new shape (Tailwind `outline` follows border-radius in modern browsers — fine).
- No other visual changes.

## Verify
- `cd apps/web && npm run build` passes; `npm run lint` no new errors (baseline 5 errors / 1 warning).
- `grep -rn "rounded-none" <public scope>` → nothing left (report any intentional exceptions).
- Process rule: never `pkill`/`killall`/name-based kills; if you start a process save its PID and kill only that
  PID; don't restart or kill the running web (:5173) / API (:4000) dev servers.
- Do not commit; the reviewer screenshots and commits.
