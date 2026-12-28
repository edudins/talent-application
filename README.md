# Talent application form

A portfolio demo by [Edgars Dūdiņš](https://www.dudins.lv): the application form of
**Brightwake Talent**, a fictional company that scouts creators for online representation.

**Demo only. Nothing you type is sent or stored on a server. Use made-up data.**

Live: https://www.dudins.lv/talent-application/

Plain HTML, CSS and JavaScript: no framework, no build step, no third-party code.

The background is [Rusty Metal 04](https://polyhaven.com/a/rusty_metal_04) from Poly Haven, in the
public domain (CC0).

## Run it locally

```
python -m http.server 8000
```

Then open http://localhost:8000.

## Tests

Needs Node.js; no packages to install.

```
npm test
```

## Audit (2026-12-28)

- axe-core 4.14: no violations on any screen or error state, light and dark.
- Lighthouse 13: performance, accessibility and best practices 100. SEO is low on purpose: the
  page asks search engines not to index it.
- A whole application filled in with the keyboard only, in Microsoft Edge.
- No sideways scroll at 320px (400% zoom), also with wider text spacing.
- Hostile inputs are rejected or stay plain text; no requests are made while filling in the form.
- **Not done:** testing with a screen reader, on a real phone, and in Firefox or Safari.

## Limits

- Checks in the browser are not security. A real service must repeat every one on a server.
- GitHub Pages cannot send HTTP headers, so the Content-Security-Policy is in a `<meta>` tag
  and there is no real protection against clickjacking.
- GitHub logs the IP addresses of visitors.

## Progress

The steps are listed in [PLAN.md](PLAN.md). Done: 1 (page shell and design tokens),
2 (validation module and tests), 3 (markup and styling of all steps), 4 (step navigation, history,
progress and focus), 5 (inline errors and error summary), 6 (conditional fields and age gate),
7 (photo handling), 8 (review, simulated send, success screen and draft),
9 (privacy notice page and design polish), 10 (audit), 11 (card on the portfolio).
All steps are done.
