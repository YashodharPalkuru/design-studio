import { createContext, useContext, useEffect, useState } from 'react';
import { Container, Stack, Text, Divider, IconButton, SiteHeader, useTheme } from '@studio/monodot-react';
import { person } from './content.js';

// Where this page sits relative to the site root ('./', '../', '../../') and whether
// links end in index.html (artifact preview) or not (public host with clean URLs).
export const SiteCtx = createContext({ root: './', clean: false, page: 'home', feed: false });
export function useHref() {
  const { root, clean } = useContext(SiteCtx);
  return (path = '') => {
    const [p, hash] = path.split('#');
    let out = root + p;
    if (!clean && (p === '' || p.endsWith('/'))) out += 'index.html';
    return hash ? `${out}#${hash}` : out;
  };
}

const NAV = [
  { path: '#impact', label: 'Impact' },
  { path: '#teams', label: 'Teams' },
  { path: '#built', label: 'Built' },
  { path: 'blog/', label: 'Writing', page: 'blog' },
  { path: '#contact', label: 'Contact' },
];

function ThemeButton() {
  // Nothing saved: follow the OS (matches the pre-paint script in index.html).
  const { theme, setTheme } = useTheme({ fallback: 'system' });
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  if (!mounted) return <span className="pf-theme-slot" aria-hidden="true" />; // same markup on server and first client render
  return (
    <IconButton
      icon={theme === 'dark' ? 'sun' : 'moon'}
      label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
      variant="ghost"
      onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
    />
  );
}

export function Shell({ children }) {
  const href = useHref();
  const { page, feed } = useContext(SiteCtx);
  const onHome = page === 'home';
  return (
    <>
      <a href="#main" className="pf-skip">Skip to content</a>
      <SiteHeader
        label="Sections"
        brand={<a href={onHome ? '#top' : href('')} className="pf-mark" aria-label={`${person.initials}, ${person.name}, home`}><span aria-hidden="true">{person.initials}</span></a>}
        links={NAV.map((n) => ({
          label: n.label,
          href: n.path.startsWith('#') ? (onHome ? n.path : href(n.path)) : href(n.path),
          current: n.page && page.startsWith(n.page),
        }))}
        actions={<ThemeButton />}
      />
      <main id="main">{children}</main>
      <footer className="pf-footer">
        <Container>
          <Divider />
          <Stack direction="row" justify="space-between" wrap gap={3}>
            <Text variant="caption" tone="secondary">© 2026 {person.name}<span className="pf-sep" aria-hidden="true"> · </span><span className="pf-nowrap pf-built">Built with Monodot</span></Text>
            <Stack direction="row" gap={4} wrap>
              {feed && <a className="pf-foot-a" href={href('rss.xml')}>RSS</a>}
              <Text variant="caption" tone="secondary">{person.location}</Text>
            </Stack>
          </Stack>
        </Container>
      </footer>
    </>
  );
}
