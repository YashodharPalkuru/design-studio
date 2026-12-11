// Minimal stand-in for react-native so components can be rendered with react-test-renderer in Node.
// It checks structure, accessibility props and token use. It does NOT check native layout or rendering.
import * as React from 'react';
const host = (name) => (props) => React.createElement(name, props, props.children);
export const View = host('View'), Text = host('Text'), TextInput = host('TextInput'), Pressable = ({ style, children, ...p }) => React.createElement('Pressable', { ...p, style: typeof style === 'function' ? style({ pressed: false }) : style }, children);
export const Modal = ({ visible, children, ...p }) => (visible ? React.createElement('Modal', p, children) : null);
class Value { constructor(v) { this.v = v; } interpolate(o) { return o.outputRange[0]; } }
export const Animated = { Value, View: host('Animated.View'), timing: () => ({ start() {} }), sequence: () => ({}), loop: () => ({ start() {}, stop() {} }) };
export const StyleSheet = { hairlineWidth: 1, flatten: (s) => Object.assign({}, ...[].concat(s).flat(9).filter(Boolean)) };
export const announced = [];
export const AccessibilityInfo = { isReduceMotionEnabled: () => Promise.resolve(false), addEventListener: () => ({ remove() {} }), announceForAccessibility: (s) => { announced.push(s); } };
export const ScrollView = host('ScrollView');
export const PanResponder = { create: (cfg) => ({ panHandlers: { onResponderGrant: (e) => cfg.onPanResponderGrant && cfg.onPanResponderGrant(e), onResponderMove: (e) => cfg.onPanResponderMove && cfg.onPanResponderMove(e) } }) };
export const Linking = { openURL: () => Promise.resolve() };
