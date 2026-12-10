# Changesets

One file per change, added in the same PR as the change. `npm run release:version` turns them into version bumps and a CHANGELOG entry, then deletes them.

```sh
npm run changeset -- react minor "Added: Sparkline gets a max prop"
npm run changeset -- react,rn patch "Fixed: Toggle announces its state"
```

Format (same as [Changesets](https://github.com/changesets/changesets), so the real tool can take over later):

```md
---
"@studio/monodot-react": minor
---

Added: Sparkline gets a `max` prop.
```

Rules: [docs/releasing.md](../docs/releasing.md).
