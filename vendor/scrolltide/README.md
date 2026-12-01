# Scrolltide setup

## Connect a local tool

Open this repository in the tool and sign in to Scrolltide with the account that owns the library.

- **Claude Code** reads the project connection from `.mcp.json`. Accept the project server when prompted, then use `/mcp` to authenticate Scrolltide.
- **Cursor** reads `.cursor/mcp.json`. Open MCP settings, select Scrolltide and connect.
- **Codex** users can register the HTTP server for their account with the commands below. Current Codex also supports trusted project configuration in `.codex/config.toml`. Scrolltide’s Codex tab shows an alternative using the `mcp-remote` bridge.

```powershell
codex mcp add scrolltide --url https://www.scrolltide.co/api/mcp
codex mcp login scrolltide
```

Approve the tool in the browser. Call `my_plan` from the tool to check the connection. Cloud sessions use their own Scrolltide connector instead.

## Download the project references

From the repository root, run:

```powershell
npm ci
npm run scrolltide:sync
```

The sync command has its own login. On the first run, approve **Scrolltide local sync** in the browser and let it return to the loopback callback. It saves the credentials under your home directory at `~/.scrolltide-sync/tokens.json`, with owner-only access.

The command prints account usage and fetches the missing files listed in [manifest.json](manifest.json). Each item gets a `<slug>.prompt.md` file here. Shader items also get a `<slug>.component.tsx` file. Run the command again to resume. To replace existing copies, run `npm run scrolltide:sync -- --force`.

The Yearly plan allows 40 distinct items per rolling 24 hours. Reopening an item is free. At the limit, sync lists the remaining slugs so you can resume when slots become available.

## Licence

Use these references for personal or client sites. Keep paid prompts and template source local. The licence forbids redistribution in whole, in part, or modified. Read the reference, then write the project’s own implementation. Only this README and the names-only manifest belong in Git.

[Scrolltide setup](https://www.scrolltide.co/mcp) · [Licence](https://www.scrolltide.co/terms)
