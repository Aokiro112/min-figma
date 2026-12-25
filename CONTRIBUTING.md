# Contributing to MIN-FIGMA

Thank you for your interest in MIN-FIGMA!

## Clean-Room Policy

MIN-FIGMA is a strict clean-room implementation. Contributors MUST NOT:
- Copy, decompile, or reference proprietary Figma source code, internal private APIs, or copyrighted brand assets.
- Submit third-party fonts, icons, or images without verified permissive open-source licenses (MIT, Apache-2.0, SIL OFL, CC0).

## Privacy & Security Hygiene

Never commit:
- Personal names, email addresses, phone numbers, or local filesystem paths.
- API keys, tokens, `.env` files, or credentials.

## Local Development

```bash
# Run Rust checks and tests
cargo fmt --check
cargo test --workspace

# Run frontend & Electron checks
npm test
npm run typecheck
```

## Commit Style

Use Conventional Commits:
- `feat(canvas): ...`
- `feat(layout): ...`
- `fix(render): ...`
- `docs: ...`
- `test(geom): ...`

## Submitting Changes

1. Fork https://github.com/Aokiro112/min-figma
2. Create a focused feature branch.
3. Add unit/integration tests for new behavior.
4. Ensure `cargo test --workspace` and `npm test` pass cleanly.
5. Open a Pull Request describing the change and verification steps.
