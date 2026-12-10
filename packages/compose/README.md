# Monodot for Jetpack Compose

**Status: written, not compiled.** No Android/Kotlin toolchain was available. Treat the first build as a review. Gradle plugin versions in `monodot/build.gradle.kts` are assumptions.

- Foundation-only (no Material 3 dependency): `MonodotTheme`, `MDText`, `MDButton` (Primary pill, others 8dp), `MDCard`, `MDBadge`, `MDDivider`, `MDToggle`, `MDCheckbox`, `MDInput`, `MDProgress`, `MDAlert`, `MDListItem`.
- Every colour, size and type value is read from `monodot/tokens/Monodot{Dark,Light}.kt`. Those two files are generated: run `npm run sync:native` from the repo root. Do not edit them.
- Fonts: bundle Space Grotesk, Inter and Space Mono (all OFL) in `res/font` and assign `MonodotFonts.display/text/label` at app start.
- Indian scripts: `MonodotTheme(indic = true)` drops uppercase and tracking.

```kotlin
MonodotTheme(MonodotMode.Dark) {
    MDCard { MDText("Balance", label = true); MDButton("Pay", onClick = {}, variant = MDButtonVariant.Primary) }
}
```
