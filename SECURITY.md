# Security & Privacy Policy

## Privacy-First Commitments

- **Offline by Default**: MIN-FIGMA operates locally without mandatory cloud accounts or network connections.
- **Zero Telemetry**: MIN-FIGMA collects no analytics, usage tracking, or crash telemetry.
- **Optional AI**: AI integrations are disabled by default (`MIN_FIGMA_AI_PROVIDER=none`). Design files are never transmitted externally unless explicitly triggered by a user-configured provider.

## Plugin & Execution Safety

- Third-party plugins declare explicit capabilities in `manifest.json`.
- Untrusted plugin code runs isolated from host filesystem, process spawning, and OS credentials.
- Electron renderer processes enforce `contextIsolation: true` and `nodeIntegration: false`, communicating exclusively through typed preload channels.

## Supply Chain & Installers

- Release installers verify SHA-256 checksums before unpacking or executing binaries.
- Never pipe unverified scripts without checksum verification.

## Reporting a Vulnerability

Please report security issues privately through GitHub Security Advisories on https://github.com/Aokiro112/min-figma/security/advisories rather than opening public issues.
