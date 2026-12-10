# Monodot (SwiftUI, iOS 16+)

Swift package. Components: `MDButtonStyle`, `MDIconButton`, `MDCard`, `MDBadge`, `MDChip`, `MDDivider`, `MDToggleStyle`, `MDCheckboxStyle`, `MDAlert`, `MDProgress`, `MDListItem`, `MDInput`, and the `.mdText(_:)` type modifier.

```swift
ContentView().monodotTheme(.dark)               // root; indic: true for Indian-script locales
Text("Battery").mdText(.label, secondary: true)
Button("Save") { }.buttonStyle(MDButtonStyle(.primary))
Toggle("Wi-Fi", isOn: $on).toggleStyle(MDToggleStyle())
```
Colours and sizes are read from `Sources/Monodot/Tokens/` (generated: `npm run sync:native` at the repo root).
Fonts: register Space Grotesk (SemiBold, Bold), Inter, Space Mono in your app target (Info.plist `UIAppFonts`). The package uses the family names from the tokens.
Not built: Select/Combobox, DateField, Slider, Sheet, Dialog, Toast, Tooltip, Menu, Table, Tabs, Accordion, nav components, FileUpload, an icon set (use SF Symbols or your own `Image`).

**NOT COMPILED, NOT RUN.** No Swift toolchain was available when this was written (and the tokens use `UIKit`, so iOS only). `scripts/check-native.mjs` confirms every token name used exists and brackets balance; that is all. Expect compile fixes on first build.
