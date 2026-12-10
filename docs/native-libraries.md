# Native component libraries

All four read the same generated tokens (`dist/<brand>/<platform>/`). `npm run sync:native` copies them into each package, so every package stands alone.

| Library | Path | Components | Verified | Not verified |
|---|---|---|---|---|
| React Native | `packages/react-native` | 23 | `npm test`: structure, a11y props, tokens only, against a **stub** of `react-native` | Device, simulator, fonts, gestures |
| Flutter | `packages/flutter/monodot` | 13 (`Md*`) | Token names exist, brackets balance (`check:native`) | **Never compiled or run** |
| SwiftUI | `packages/swiftui` | 12 (`MD*`), iOS 16+ | Same static check | **Never compiled or run** |
| Jetpack Compose | `packages/compose` | 12 (`MD*`), foundation only | Same static check | **Never compiled or run**. Gradle plugin versions are assumptions |

## What the static check proves
Every `MonodotDark.x` or `MonodotLight.x` used in Swift, Kotlin and Dart exists in the generated file, and `() [] {}` balance. It does not prove types, imports, or API names. Expect compile fixes on first build (confidence the first build needs at least one fix: high, ~85%).

## Rules shared by all four
| Rule | Detail |
|---|---|
| Red budget | Red only for primary action, error, live, focus. Toggle-on is ink. |
| Buttons | Primary is a pill, others 8px radius. |
| Hit area | 44 minimum. |
| Fonts | Space Grotesk, Inter, Space Mono (OFL). Bundle them yourself, then map them. |
| Indian scripts | `indic` switch: no uppercase, no tracking, taller lines. |
| Motion | Respect the platform's reduce-motion setting. |

## Not covered natively
Select, Menu, Dialog, Sheet, Tabs, Slider, Table, Charts, Toast. Use platform sheets and dialogs, restyled with the tokens. Build these after the first real app proves the base set.

## Before relying on them
1. Compile each on its toolchain (Flutter 3.x, Xcode 15+, Android Studio with Compose BOM 2024.09).
2. Run on one real phone each. Check contrast on OLED black, 44 hit areas, TalkBack, VoiceOver, TalkBack with Hindi.
3. Then publish. Publishing is your call: nothing has been published.
