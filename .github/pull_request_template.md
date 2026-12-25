## Summary
Describe what changed and which workflow or crate it affects.

## Clean-Room & Privacy Checklist
- [ ] Contains zero proprietary code, private APIs, or trademarked visual assets
- [ ] Contains zero personal data (emails, usernames, local paths, credentials)
- [ ] Confirmed no reference files (`assets/` / `Assests/`) are staged

## Verification
- [ ] `cargo fmt --check`
- [ ] `cargo test --workspace`
- [ ] `npm run typecheck`
- [ ] `npm test`
- [ ] `npm run build`
