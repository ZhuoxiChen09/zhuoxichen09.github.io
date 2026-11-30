# Scrolltide drop-off (local only)

This directory is **gitignored** except this README. Paid prompts and template source must not be published to GitHub.

## Before the first build

1. Log into [scrolltide.co/templates](https://www.scrolltide.co/templates).
2. Open each template, **copy the full prompt** from the site (it is clipboard text, not a `.txt` download).
3. Paste into the matching `*.prompt.txt` file in this folder (replace the whole file; delete the `UNFILLED` line).
4. Unzipped source already lives in the matching subfolders below.

## Layout (this repo)

**Primary (PRD):**

| Prompt paste target | Source folder |
|---------------------|---------------|
| `heliotrope.prompt.txt` | `heliotrope/` |
| `verge.prompt.txt` | `verge/` |
| `sable.prompt.txt` | `sable/` |

**Optional spares (local only; not the PRD default stack):**

| Prompt paste target | Source folder |
|---------------------|---------------|
| `either.prompt.txt` | `either/` |
| `valente.prompt.txt` | `valente/` |

**Later mechanisms** (empty slots; not part of the current build). Each file starts with `UNFILLED`. Paste the full prompt over the whole file before any agent uses it. These attach to one existing section. They are not second heroes.

| Prompt paste target | Source folder | Attaches to |
|---------------------|---------------|-------------|
| `cortex.prompt.txt` | `cortex/` | Signalor experience row, or `/work/signalor-diagnostics` |
| `helix.prompt.txt` | `helix/` | ImageJ and Allen method sections |
| `camera.prompt.txt` | `camera/` | One case Method section |
| `fabrica.prompt.txt` | `fabrica/` | Pin / isolate / section on `/work/th-intensity` only |

PRD fallbacks if Heliotrope is locked on your plan: **Cortex** + **Helix**, using the same two files above.

## Rules

- Paste prompts **untrimmed** (~12k characters each is normal).
- Prefer official **source** in the template folders over regenerating from the prompt when both exist.
- Do not commit Scrolltide marketing preview MP4s here.

More context: [`docs/PRD.md`](../../docs/PRD.md) §0 and §13. Other owner files: [`materials/`](../../materials/README.md).