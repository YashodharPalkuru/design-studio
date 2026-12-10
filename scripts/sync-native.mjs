// Copies generated tokens and the icon subset into the native component packages so each package is self-contained.
import { copyFileSync, mkdirSync } from 'node:fs';
mkdirSync('packages/react-native/tokens', { recursive: true });
for (const m of ['dark', 'light']) copyFileSync(`dist/monodot/react-native/tokens.${m}.js`, `packages/react-native/tokens/tokens.${m}.js`);
copyFileSync('packages/react/src/icons.js', 'packages/react-native/src/icons.js');
console.log('native packages synced');
