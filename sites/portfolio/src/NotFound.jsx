import { Container, Stack, Text, Button } from '@studio/monodot-react';
import { Shell, useHref } from './Shell.jsx';

export default function NotFound() {
  const href = useHref();
  return (
    <Shell>
      <section className="pf-section" aria-labelledby="nf-h">
        <Container>
          <Stack gap={4} className="pf-section-head">
            <Text variant="label" tone="secondary">404</Text>
            <Text variant="headline-m" as="h1" id="nf-h">This page doesn’t exist.</Text>
            <Text tone="secondary">The link may be old, or the address has a typo.</Text>
            <div><Button variant="primary" href={href('')} external={false} icon="arrow-right">Go to the home page</Button></div>
          </Stack>
        </Container>
      </section>
    </Shell>
  );
}
