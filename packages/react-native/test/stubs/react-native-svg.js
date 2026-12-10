import * as React from 'react';
const host = (n) => (p) => React.createElement(n, p, p.children);
export default host('Svg'); export const Path = host('Path'), Circle = host('Circle'), Rect = host('Rect'), Line = host('Line'), Polyline = host('Polyline'), Polygon = host('Polygon'), Ellipse = host('Ellipse');
export const Text = host('SvgText'), G = host('G');
