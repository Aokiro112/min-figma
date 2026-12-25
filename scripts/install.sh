#!/usr/bin/env bash
set -euo pipefail

# MIN-FIGMA Verified User-Space Installer (Linux)
# Installs without sudo into ~/.local/share/min-figma and ~/.local/bin/min-figma

REPO_BASE="${MIN_FIGMA_RELEASE_BASE:-https://github.com/Aokiro112/min-figma/releases/latest/download}"
INSTALL_DIR="${HOME}/.local/share/min-figma"
BIN_DIR="${HOME}/.local/bin"
LAUNCHER="${BIN_DIR}/min-figma"

if [[ "${1:-}" == "--uninstall" ]]; then
  echo "Removing MIN-FIGMA binaries and runtime from ${INSTALL_DIR} and ${LAUNCHER}..."
  rm -rf "${INSTALL_DIR}" "${LAUNCHER}"
  echo "Uninstalled MIN-FIGMA. User projects and documents were not touched."
  exit 0
fi

OS="$(uname -s)"
ARCH="$(uname -m)"

if [[ "${OS}" != "Linux" ]]; then
  echo "Error: Unsupported OS '${OS}'. This installer currently supports Linux." >&2
  exit 1
fi

case "${ARCH}" in
  x86_64|amd64) TARGET_ARCH="x86_64" ;;
  aarch64|arm64) TARGET_ARCH="aarch64" ;;
  *)
    echo "Error: Unsupported architecture '${ARCH}'." >&2
    exit 1
    ;;
esac

ARCHIVE_NAME="min-figma-linux-${TARGET_ARCH}.tar.gz"
CHECKSUM_NAME="${ARCHIVE_NAME}.sha256"

TMP_DIR="$(mktemp -d)"
trap 'rm -rf "${TMP_DIR}"' EXIT

echo "Downloading ${ARCHIVE_NAME} and checksum..."
if ! curl -fsSL "${REPO_BASE}/${ARCHIVE_NAME}" -o "${TMP_DIR}/${ARCHIVE_NAME}"; then
  echo "Error: Failed to download release archive from ${REPO_BASE}/${ARCHIVE_NAME}." >&2
  echo "If no prebuilt release is published yet, build locally with: cargo build --release -p minfigma-cli && npm run build:all" >&2
  exit 1
fi

if ! curl -fsSL "${REPO_BASE}/${CHECKSUM_NAME}" -o "${TMP_DIR}/${CHECKSUM_NAME}"; then
  echo "Error: Missing checksum file ${CHECKSUM_NAME}. Refusing to install unverified archive." >&2
  exit 1
fi

echo "Verifying SHA-256 checksum..."
(cd "${TMP_DIR}" && sha256sum -c "${CHECKSUM_NAME}")

mkdir -p "${INSTALL_DIR}" "${BIN_DIR}"
tar -xzf "${TMP_DIR}/${ARCHIVE_NAME}" -C "${INSTALL_DIR}"

if [[ ! -f "${INSTALL_DIR}/min-figma" ]]; then
  echo "Error: Extracted archive did not contain 'min-figma' executable." >&2
  exit 1
fi

chmod +x "${INSTALL_DIR}/min-figma"
ln -sf "${INSTALL_DIR}/min-figma" "${LAUNCHER}"

echo "Installed MIN-FIGMA to ${LAUNCHER}"
echo "Run: min-figma"
echo "To uninstall later: curl -fsSL ... | bash -s -- --uninstall"
