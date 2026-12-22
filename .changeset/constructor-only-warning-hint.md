---
"react-pixi-fiber": patch
---

The warning about a change to a constructor-only prop also tells what to do when the value did not change: keep it in a constant or `useMemo`. An inline array or object, for example `pipes={[pipe]}` on `<View3D>`, is a new value each time the parent renders. Before, the warning named only a new `key`, which creates the object again.
