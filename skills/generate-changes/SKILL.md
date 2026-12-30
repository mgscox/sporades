---
name: generate-changes
description: Generate or update a root CHANGES.md from recent Git history and working tree changes. Use when the user asks to create release notes, update CHANGES.md or CHANGELOG.md, summarize changes since the last release, or run /create-changes.
---

# Generate Changes

## Workflow

1. Prefer the bundled script for deterministic repository changelog generation:

   ```bash
   node ./skills/generate-changes/scripts/generate-changes.mjs
   ```

2. Inspect the resulting `CHANGES.md` before finishing. Tighten wording manually when the generated grouping is too mechanical, especially for user-facing features and breaking changes.

3. Treat the most recent Git tag reachable from `HEAD` as the last release. If no release tag exists, use the latest release-like commit whose subject mentions release or publish. If neither exists, summarize all reachable commits and clearly say that no release baseline was found.

4. Include uncommitted tracked and untracked changes so release notes cover the current working tree.

5. Keep the newest generated section at the top of `CHANGES.md`. Replace only the top Unreleased section; preserve versioned release sections as history. The package flow sets `releaseVersion` to the target version before committing so later generation cannot overwrite published notes. Only a new release of the same, never published version replaces that version's section; its notes start from the release tag before it.

## Formatting

Use concise Markdown with these categories under the generated release section when populated:

- `### 🚀 Features`
- `### 🐛 Bug Fixes`
- `### 🔧 Improvements`
- `### ⚠️ Breaking Changes`
- `### 📝 Documentation`
- `### 🧪 Tests`
- `### 📦 Packaging`

Write entries as user-facing summaries, not raw commit dumps. Keep commit hashes as secondary context in parentheses.

## Package Flow

The repository `npm run package` command runs this skill's script before bumping the package version, committing release metadata, and publishing, so `CHANGES.md` reflects source changes since the previous release rather than the release commit itself. Before publishing, the package script fetches the configured upstream and refuses an untracked, ahead, behind, or diverged release branch. It atomically reserves the release commit and annotated `vX.Y.Z` tag on the remote before the irreversible npm publication. If Git synchronization or publication is interrupted, `npm run package -- --resume` repacks the exact release commit, verifies npm shasum and integrity when already published, and safely completes whichever side is absent. Recovery also accepts detached HEAD, but requires `--branch=<name>` and optionally `--remote=<name>` rather than guessing the original release branch from the remote default. The next `/generate-changes` run uses that tag as its release baseline.
