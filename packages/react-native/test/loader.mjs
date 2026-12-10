// Resolve react-native and react-native-svg to test stubs.
const stubs = { 'react-native': new URL('./stubs/react-native.js', import.meta.url).href, 'react-native-svg': new URL('./stubs/react-native-svg.js', import.meta.url).href };
export async function resolve(specifier, context, next) { return stubs[specifier] ? { url: stubs[specifier], shortCircuit: true } : next(specifier, context); }
