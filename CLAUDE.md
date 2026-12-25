# Project Rules

Run `bash scripts/check.sh` to verify changes. CI runs the exact same script on every PR.

## What you cannot see from the code

- This app is a pure-frontend PWA deployed to GitHub Pages under a repository subpath (`/<repo-name>/`), so keep Vite `base` relative (`VITE_BASE_PATH="./"`) and avoid root-absolute `/assets/...` paths that 404 in production.
- Never introduce a backend server, proxy server, or mandatory account login; browser-direct BYOK AI calls live strictly client-side and API keys in `localStorage` (`gcs_byok_api_config_v1`) must never be written to logs, static assets, or JSON backup exports.
- Keep `GlobalCopyStudioDB` IndexedDB schema migrations backwards-compatible so existing user collections, folders, custom glossary terms, and custom markets are never lost on upgrade.
- Do not modify `scripts/check.sh`, `.claude/hooks/`, `.claude/settings.json`, or `tests/acceptance/` to make a failing check pass; if a check appears wrong, stop and report why.
