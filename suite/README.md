# Suite additions

This fork is Espresso plus a few extra components with behaviour (JS) that the original keeps out.

**This repository is public.** Only general UI code belongs here: no keys, tokens, passwords,
server addresses, or app-specific logic (API calls, backend names). Those stay in the app.

## Rules that keep syncing free of conflicts

1. Never edit Espresso's own files. Add new ones here in `suite/`, wrapping Espresso's components.
2. List additions in `registry-suite.json` (not `registry.json`).
3. Build with `node suite/build.mjs` (not `package.json`'s script). Output goes to `public/r/suite/`.
4. A bug in an Espresso component is fixed in the original repo, then synced here.
5. Sync often: "Sync fork" on GitHub, or `git fetch upstream && git merge upstream/main`.

## Using them in an app

In the app's `components.json`:

```json
"registries": {
  "@espresso-suite": "https://raw.githubusercontent.com/devtimeless/espresso-base-ui/refs/heads/main/public/r/suite/{name}.json"
}
```

Then add what's wanted:

- `npx shadcn@latest add @espresso-suite/smooth-height`: a box whose height eases to fit its content.
- `npx shadcn@latest add @espresso-suite/morph-popups`: menus, submenus, popovers and the emoji
  picker grow from their button and close back into it. It lands in `lib/morph-popups.ts`; call
  `morphPopups()` once where the app starts. It finds Espresso's popups by their `data-slot` names, so
  if Espresso renames one, that popup simply opens with its own fade again.
