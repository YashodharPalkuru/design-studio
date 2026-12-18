# @studio/video-math

Maths animation on top of `@studio/video-core`: `Equation` / `Tex` (MathJax 4 glyphs, step morphs), `Axes` / `Plot` / `TrackerDot` (mathjs formulas; `xStep: 'pi'` puts ticks and labels on π, π/2...), `Camera`, `Morph`, `VectorPlane`, `WarpGrid` (grid lines bend under any map: matrix or formulas in x, y), `Brace`, `AngleMark`, `Dimension`, rate functions, `VAR_COLORS`. Published as `@<owner>/video-math` on GitHub Packages.

Separate from the core because MathJax and mathjs add about 84 MB to `node_modules`.

```bash
npm i @studio/video-core@npm:@<owner>/video-core @studio/video-math@npm:@<owner>/video-math
```
Wrap components in the core's `VideoProvider`.
