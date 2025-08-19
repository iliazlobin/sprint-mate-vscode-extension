Tiny VS Code extension POC

Commands:
- Link Story ↔ Branch: parse branch or prompt for story id and persist to `.rally-helper.json`.
- Prepare Squash Commit: prefill commit message and copy to clipboard.
- Run Quality & Security Check: runs `make all` in workspace and reports when finished.

Build:

```bash
cd vscode-extension
npm ci
npm run build
```
