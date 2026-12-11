import { StrictMode } from 'react';
import { renderToString } from 'react-dom/server';
import Root from './Root.jsx';

export function render(props) {
  return renderToString(<StrictMode><Root {...props} /></StrictMode>);
}
