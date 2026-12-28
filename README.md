# Talent application form

A portfolio demo by [Edgars Dūdiņš](https://www.dudins.lv): the application form of
**Brightwake Talent**, a fictional company that scouts creators for online representation.

**Demo only. Nothing you type is sent or stored on a server. Use made-up data.**

Live: https://www.dudins.lv/talent-application/

Plain HTML, CSS and JavaScript: no framework, no build step, no third-party code.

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
9 (privacy notice page and design polish).
