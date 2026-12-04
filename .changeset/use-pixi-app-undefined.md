---
"react-pixi-fiber": patch
---

`usePixiApp` throws when the app context holds `undefined`, as it already does for `null`. Before, `<AppProvider app={undefined}>` from plain JavaScript got through: the hook returned `undefined`, and the caller failed later with an unrelated `TypeError`. For example, `usePixiTicker` failed when it read `ticker`.
