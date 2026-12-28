# Talent application form: development plan

## What it is
A portfolio demo: the application form of a **fictional** entertainment company that scouts
creators for online representation and influencer work. It replaces the `submission-form`
(CodePen survey) card on dudins.lv.

- Repo: `edudins/talent-application`, public, served at `www.dudins.lv/talent-application/`
- Company name: "Brightwake Talent" (fictional; a web search on 2026-12-28 found no agency of that name)
- Stack: plain HTML, CSS and JavaScript modules. No framework, no third-party scripts or fonts.
- **Demo only: nothing is sent or stored on a server.** The page says so and asks for made-up data.
- Adults only (18+). A younger applicant gets a kind stop screen; nothing is sent or stored, and a mistyped date can be corrected.
- English first, all texts in one file, so LV/DE/RU can be added later.

## Flow and fields
Everything is required unless marked "(optional)".

| Step | Fields |
|---|---|
| 1. About you | full legal name, stage name (optional), date of birth (3 boxes), country, city (optional), content languages, email, phone (optional) |
| 2. Platforms | YouTube, TikTok, Instagram, Twitch (at least one). Each reveals handle, followers, average views (Twitch: average viewers). Main platform if two or more |
| 3. Content | niche (+ second, optional), link to best recent content, short pitch with counter, goals, current representation (if yes: agency, end date), portfolio links (optional), photo (optional), how you heard (optional) |
| 4. Review and consent | grouped answers with "Change" links, privacy and accuracy checkboxes, separate optional talent-pool consent, "Send application" |
| Done | reference number, what would happen next, copy of the answers |

Never asked: ID numbers, address, gender, ethnicity, religion, health, family status, body measurements.

## Requirements

### Validation and sanitation
- One module of pure functions, covered by unit tests.
- Text: NFC, trim, collapse spaces; reject control, direction-override and zero-width characters
  (keeping the joiners some scripts need). Limits counted in characters, never cut silently.
- International names accepted (O'Brien, Dūdiņš, 李, محمد).
- Email format and length; phone to E.164; real calendar date and age.
- Handles: accept `@name`, `name` or a profile URL; per-platform rules.
- Links: `https` only, exact host match, no credentials, IP addresses or `javascript:`.
- Numbers: whole, non-negative, with an upper limit.
- Photo: JPG/PNG/WebP checked by extension, MIME type and file signature, max 5 MB, dimension
  limits, redrawn on a canvas so EXIF and GPS data are removed. Never leaves the browser.
- Output only through `textContent`. A hostile-input test list runs with the unit tests.

### UX and UI
- One column, visible labels, no placeholder labels, one-line hints.
- Check on blur and on "Continue", never while first typing; clear the error once fixed.
- Specific error text beside the field, plus a focused "There is a problem" summary.
- "Step 2 of 4" progress; browser Back works; answers are never lost between steps.
- Draft kept in `sessionStorage` (not `localStorage`, which other pages on dudins.lv could read),
  without consents or photo, with "Clear my answers".
- Correct `type`, `autocomplete` and `inputmode`; paste never blocked.
- Mobile first, inputs at least 16px, targets 44px, works at 320px wide.
- Own design system (spacing, type, colour tokens), light and dark, reduced motion respected.

### Accessibility (WCAG 2.2 AA)
Native controls, `fieldset`/`legend`, `aria-invalid` and `aria-describedby`, focus moved to the
step heading, status messages announced, keyboard-only use, contrast checked in both themes.

### Security and privacy
- Strict Content-Security-Policy in a `<meta>` tag: no connections, no form posting, no inline code.
- Sample privacy notice page, labelled as illustrative.
- README states the limits: browser validation is not security (a real service must repeat every
  check on a server); GitHub Pages cannot send headers, so there is no real clickjacking
  protection; GitHub logs visitor IP addresses.

## Steps (one commit each, stop and report after each)
1. Repo, README, this plan, page shell with CSP, design tokens, GitHub Pages on.
2. Validation module and unit tests.
3. Markup and styling of all steps.
4. Step navigation, history, progress, focus.
5. Inline errors and error summary.
6. Platform blocks and other conditional fields, age gate.
7. Photo handling.
8. Review, send (simulated), success screen, draft.
9. Privacy notice page and design polish.
10. Audit: axe-core and Lighthouse, keyboard, 320px and zoom, hostile inputs, fresh-eyes review.
11. Portfolio: new card, screenshot and texts in all four languages. Pushed only after your OK.

## Done means
- Unit tests pass; axe-core reports no violations on every step, including error states.
- Every step works by keyboard alone and at 320px.
- Every hostile input is rejected or shown as harmless text.
- No request leaves the page after it has loaded.
- Screen reader check (NVDA, VoiceOver on a phone): **manual, by you**; I cannot do it.

## Sources and confidence
Based on GOV.UK Design System, Nielsen Norman Group, Baymard, WCAG 2.2, OWASP cheat sheets,
the HTML spec and a few real agency application forms (a small sample).
Not checked against an official page: Instagram and Twitch username rules, parts of the GDPR
notice contents. Nothing here is legal advice.
