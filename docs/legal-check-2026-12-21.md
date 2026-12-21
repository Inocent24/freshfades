# Pre-launch legal check, 2026-12-21 (FreshFades)

Draft only. A lawyer must check the policies before launch.

## What the app does (from the code)
- Booking asks for name and phone only. No customer accounts, no customer email. Product orders are not taken (shop is view only).
- Staff/manager/owner accounts: username, email, hashed password. JWT kept in browser local storage.
- In-house analytics: stores a random per-browser ID, page views, booking steps, errors, plus IP address and browser type. First-party, shared with nobody.
- Gallery and product photos are uploaded by signed-in staff (multer), stored in the Neon database.
- Email (apps/api/src/lib/mailer.ts, sent through Brevo): password reset, account invite, "password was set". All go to staff only and are transactional. No marketing email, so no unsubscribe needed.
- No cookies are set. Browser storage keys: ff_token, ff_user, ff_role, ff_branch, ff_must_change, ff_analytics_id, ff_restock_flags, notification last-seen.
- Hosting: Cloudflare Pages, Render, Neon. Data may sit outside Malawi.

## Cookie banner
Not needed: no cookies, no third-party trackers, no ads. Explained in the Privacy Policy ("Cookies and browser storage"). Re-check with a lawyer because the visitor ID is non-essential first-party storage; an opt-out is a possible later addition.

## Third parties loaded or called
- Fonts: already self-hosted (src/assets/fonts, OFL licences). No Google Fonts.
- No CDN scripts, embeds, maps, pixels or analytics tags.
- Outbound links only: facebook.com/FreshFadesMw, instagram.com/freshfadesmw (user clicks).
- Server side: Brevo API (email).

## Changes made
- Privacy page rewritten to match the app (data, hosts, emails, cookies, children, rights, Malawi law). Removed "aligned with GDPR" and "ISO 27001" claims (cannot be backed up) and the false "JWT/bcrypt" jargon.
- Terms updated: scope, payments at branch, photos and takedown contact line, liability, law. Fixed the "no third parties" claim.
- Booking "Your details" step now says that confirming means agreeing to Terms and Privacy (links open in a new tab so the booking is not lost).
- Visible "Draft, to be checked by a lawyer" line on both pages. Blanks: [CONTACT EMAIL], [PHONE], [BUSINESS ADDRESS], [DATE].
- AI try-on, camera and face data: no mention found in the code or policy; nothing to remove.

## Children
Not aimed at under-13s. Only name/phone are held. Parents may book for children.

## Reviews and claims
No testimonials, ratings or "trusted by" claims found in the web source. About page says "Founded with a passion..." and "serving Malawi since day one": vague, not checkable; owner to confirm or soften.

## Image rights (unclear)
Source and licence not recorded for: src/assets/hero/*.webp (9 photos), src/assets/location/location-1..3.jpg, barber-on-the-go*.jpg, freshfades-logo.png. Owner must confirm these are own photos or licensed. Gallery photos of customers need the customer's OK.

## Accessibility
Skip link exists in Navbar; booking inputs have labels; focus outlines present. Not run: Lighthouse, screen-reader test, full contrast measure.

## Not applicable (US laws)
CAN-SPAM, COPPA, California auto-renewal, DMCA agent: not applicable to a Malawi business. Subscriptions/auto-renewal: none.

## For a lawyer
Data Protection Act 2024 (MACRA registration and duties), storing data on servers abroad, whether the visitor ID needs consent, retention periods, wording of customer photo consent, Consumer Protection Act on cancellation/pricing terms.
