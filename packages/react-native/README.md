# @studio/monodot-react-native

Monodot for React Native (iOS + Android): 36 components with the same prop names as the web library.

```js
import { MonodotProvider, Button, Card, Toggle } from '@studio/monodot-react-native';
<MonodotProvider mode="dark" locale="en-IN"><Card label="Battery" value="72%" /><Button variant="primary">Save</Button></MonodotProvider>
```

Setup
1. `npm i react-native-svg`. Icons are the Lucide subset drawn at 1.5 stroke.
2. Load static font files under these names (RN does not handle variable fonts reliably): `SpaceGrotesk-SemiBold`, `Inter-Regular`, `Inter-Medium`, `SpaceMono-Regular`. Rename with the `fonts` prop.
3. `locale="hi-IN"` (any Indian-script language) turns off uppercase and letter spacing and raises line height, like the web `lang` rules.

Included: Text, Icon, Button, IconButton, Input, Toggle, Checkbox, RadioGroup, SegmentedControl, Card, List, ListItem, Badge, Chip, Avatar, Divider, Alert, Progress, Skeleton, EmptyState, Dialog, Tabs, Link, Timeline.
Forms, toasts and dates (0.3.0): `AmountInput` (₹), `PhoneInput` (+91), `ErrorSummary`, `ToastProvider` / `useToast` / `useSnackbar` (queue, announced with `announceForAccessibility`), `Calendar`, `DateRangePicker` (bottom sheet with presets), `SkeletonText`. Masks and dates are shared with web (`src/mask.js`, `src/date-core.js`, copied by `npm run sync:native`). DataTable, TreeView and CommandPalette are web only.

Charts (0.2.0): LineChart, AreaChart, BarChart (vertical), DonutChart, Sparkline. Same props as the web charts; geometry shared (`src/chart-geom.js`, copied by `npm run sync:native`). Each chart is one accessible image whose label states the values; there is no table view on native.
`Button`/`IconButton` take `href` (opens with `Linking`, announced as a link). `Text` has `headline-l`/`headline-m` (Inter Medium, phone sizes). Icons include `brand-linkedin`, `brand-github`, `brand-x`.
Not built yet: Select/Combobox, DateField, Slider, Sheet, Toast, Tooltip, Menu, Table, Accordion, Breadcrumb, Pagination, Popover, FileUpload, NavBar/Sidebar/TopBar/AppShell (use your navigation library's chrome), Textarea (use `Input` with `multiline`).

Tokens in `tokens/` are generated (`npm run build && npm run sync:native` at the repo root). Do not edit.

**Tested:** render, accessibility props, token use and state logic in Node, against a stub of `react-native` (`npm test`).
**Not tested:** a simulator, a device, native layout, font loading, VoiceOver/TalkBack, Animated on the native driver, `react-native-svg` rendering.
