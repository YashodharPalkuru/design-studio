// Copies generated tokens and the icon subset into the native component packages so each package is self-contained.
import { copyFileSync, mkdirSync } from 'node:fs';
const cp = (from, dir, to) => { mkdirSync(dir, { recursive: true }); copyFileSync(from, `${dir}/${to}`); };
for (const m of ['dark', 'light']) {
  const M = m[0].toUpperCase() + m.slice(1);
  cp(`dist/monodot/react-native/tokens.${m}.js`, 'packages/react-native/tokens', `tokens.${m}.js`);
  cp(`dist/monodot/flutter/monodot_${m}.dart`, 'packages/flutter/monodot/lib/src/tokens', `monodot_${m}.dart`);
  cp(`dist/monodot/ios/Monodot${M}.swift`, 'packages/swiftui/Sources/Monodot/Tokens', `Monodot${M}.swift`);
  cp(`dist/monodot/android/Monodot${M}.kt`, 'packages/compose/monodot/src/main/kotlin/studio/monodot/tokens', `Monodot${M}.kt`);
}
copyFileSync('packages/react/src/icons.js', 'packages/react-native/src/icons.js');
copyFileSync('packages/react/src/chart-geom.js', 'packages/react-native/src/chart-geom.js');
for (const f of ['mask.js', 'date-core.js']) copyFileSync(`packages/react/src/${f}`, `packages/react-native/src/${f}`);
console.log('native packages synced');
