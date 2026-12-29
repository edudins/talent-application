# Map: talent-application

Served at www.dudins.lv/talent-application/. Part of the portfolio:
[site map](https://github.com/edudins/edudins.github.io/blob/master/MAP.md)
(on disk: `../portfolio/MAP.md`). Its card on the home page is edited there, not here.

Plain HTML, CSS and JavaScript modules, no build step. Tests: `npm test`.

```mermaid
graph LR
    H[index.html] --> CSS["css/tokens, base, form"]
    H --> A[js/app.js<br/>steps and sending]
    A --> E[errors.js<br/>inline errors]
    A --> R[review.js<br/>answer summary]
    A --> D[draft.js<br/>saved draft]
    A --> P[photo.js]
    A --> W["conditional.js, counter.js, typing.js"]
    A --> REF[reference.js]
    E --> RU[rules.js<br/>checks per step]
    E --> TX[texts.js<br/>error messages]
    R --> RU
    P --> V[validate.js<br/>pure checks]
    P --> TX
    RU --> V
    RU --> O[options.js<br/>choice lists]
```

| Change | File | Search for |
|---|---|---|
| Questions, labels, hints, page texts | [index.html](index.html) | `id="step-about"`, `step-platforms`, `step-content`, `step-review`, `done`, `too-young` |
| Error messages | [js/texts.js](js/texts.js) | `ERRORS` |
| What a field accepts | [js/validate.js](js/validate.js) | the field's function, e.g. `export function email` |
| Which fields a step checks | [js/rules.js](js/rules.js) | `RULES`, `LISTS`, `TICKS` |
| Countries, languages, niches and other choices | [js/options.js](js/options.js) | |
| Moving between steps, sending, starting over | [js/app.js](js/app.js) | `function show`, `function send` |
| Fields that appear on a condition | [js/conditional.js](js/conditional.js) | `watchConditions` |
| Error display and focus | [js/errors.js](js/errors.js) | `checkAndShow`, `summary` |
| Review step and copy of answers | [js/review.js](js/review.js) | `renderAnswers` |
| Photo checks and metadata removal | [js/photo.js](js/photo.js) | `redraw` |
| Colours and sizes | [css/tokens.css](css/tokens.css) | |
| Page look / form controls and steps | [css/base.css](css/base.css) / [css/form.css](css/form.css) | |
| Back button to the portfolio | [js/back.js](js/back.js), the link in [index.html](index.html) | `site-header__back` |
| Privacy notice | [privacy.html](privacy.html) | |
| Tests | [tests/](tests/), one `*.test.js` per subject | |
| Requirements and decisions | [PLAN.md](PLAN.md) | |
