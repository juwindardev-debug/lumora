# Lumora â€” Replica Quality Gates

Lumora is built with three quality gates borrowed from the **replica-skill**
toolkit (MIT â€” see `tools/REPLICA-SKILL-LICENSE.txt`). They are used manually
(not as editor slash-commands) as objective checks across milestones.

| Gate | Tool | When | What it enforces |
|---|---|---|---|
| **Contrast** | `tools/contrast.py` | after any palette/token change (every milestone) | WCAG 2.2 AA on every text/UI colour pair. **Hard gate â€” exit 1 on fail.** |
| **Parity** | `tools/parity.py` | after each milestone | % of PRD features implemented (weighted must/should/could). Tracker, optional `--fail-under`. |
| **Layout diff** | `tools/imgdiff.py` | M6 & M9 (landing), before/after refactors | Structural (edge-map) similarity between a reference screenshot and the current one. |

## Why these three
- **contrast** protects the *dark-luxury* identity: a new palette is exactly
  where AA breaks (Lumora's gold-on-dark must stay ~7:1+).
- **parity** keeps the build honest against the PRD: no "looks done" features
  missing. Here `original` = the PRD spec (source of truth) and `clone` = our
  implementation status.
- **imgdiff** catches silent layout regressions in the cinematic landing (where
  3D/motion makes pixel diffs noisy, so we compare *structure*, not colour).

## Usage

```powershell
# Run all gates (contrast hard gate + parity report)
powershell -NoProfile -File replica/run-gates.ps1

# Gate a milestone release: fail if PRD parity < 90%
powershell -NoProfile -File replica/run-gates.ps1 -FailUnder 90

# Ad-hoc layout comparison (M6/M9)
py replica/tools/imgdiff.py reference.png current.png --json --fail-under 90
```

## Tokens
Design tokens are authored in **OKLCH** in `docs/04-design-system.md`.
`design/oklch_to_hex.py` converts them to `design/tokens.json` (hex), which is
what `contrast.py` reads. Regenerate after any palette change:

```powershell
py replica/design/oklch_to_hex.py   # -> paste into design/tokens.json (UTF-8, no BOM)
```

## Feature matrix
`recon/features.csv` mirrors the PRD (FR-01..FR-20, NFR-01..05, AC-01..06).
Update the `clone` column (`no` -> `partial` -> `yes`) as features land.

