# monodot (Flutter)

13 components: MdText, MdButton, MdIconButton, MdCard, MdToggle, MdCheckbox, MdChip, MdBadge, MdDivider, MdAlert, MdProgress, MdListItem, MdInput. Built on `widgets` only (no Material dependency), same API ideas as the web library.

```dart
MonodotTheme(colors: MonodotColors.dark, child: WidgetsApp(...));
MdButton(label: 'Save', variant: MdButtonVariant.primary, onPressed: () {});
```
Colours and sizes are read from the generated token files in `lib/src/tokens/` (`npm run sync:native` at the repo root). Set `indic: true` on `MonodotTheme` for Indian-script locales.

Needs: Flutter ≥ 3.27, static font files under `fonts/` (SpaceGrotesk-SemiBold, SpaceGrotesk-Bold, Inter-Regular, Inter-Medium, SpaceMono-Regular).
Not built: Select, Combobox, DateField, Slider, Sheet, Dialog, Toast, Tooltip, Menu, Table, Tabs, Accordion, nav components, FileUpload, Icon set (pass any widget as `icon`).

**NOT COMPILED, NOT RUN.** No Dart or Flutter toolchain was available when this was written. `scripts/check-native.mjs` confirms every token name used exists in the generated files and that brackets balance; that is all. Expect compile fixes on first build.
