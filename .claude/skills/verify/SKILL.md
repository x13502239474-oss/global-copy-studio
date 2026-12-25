---
name: verify
description: Run and verify Global Copy Studio from a fresh state like a real user before opening a PR.
---

# Verify

Run these steps after any non-trivial change and include the actual command output in your final summary / PR description.

1. Run the deterministic check entrypoint:
   ```bash
   bash scripts/check.sh
   ```
2. Start the built PWA preview locally:
   ```bash
   npx vite preview --host 127.0.0.1 --port 4173
   ```
3. Verify the real rendered entry and offline/error paths:
   - Fetch `http://127.0.0.1:4173/` and confirm HTTP 200, `<title>Global Copy Studio · 全球化文案裂变工作台</title>`, `manifest.webmanifest`, and `sw.js`.
   - Test generating the default 4 markets × 5 platforms = 20 copies with empty API key (offline local rule engine) and test empty-input / invalid-JSON backup rejection.
4. Stop the preview server cleanly and report the exact commands run and observed output.
