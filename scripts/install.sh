#!/usr/bin/env bash
set -euo pipefail

# MIN-FIGMA One-Command User-Space Installer (Linux)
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

LOCAL_ARCHIVE=""
if [[ "${1:-}" == "--from-local" ]]; then
  LOCAL_ARCHIVE="${2:-}"
  if [[ -z "${LOCAL_ARCHIVE}" || ! -f "${LOCAL_ARCHIVE}" ]]; then
    echo "Error: Provide a valid archive path after --from-local." >&2
    exit 1
  fi
fi

OS="$(uname -s)"
ARCH="$(uname -m)"

if [[ "${OS}" != "Linux" ]]; then
  echo "Error: Unsupported OS '${OS}'. Prebuilt single-command installs currently support Linux." >&2
  echo "On macOS, build from source: git clone https://github.com/Aokiro112/min-figma.git && cd min-figma && npm install && npm run build:all" >&2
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

if [[ -n "${LOCAL_ARCHIVE}" ]]; then
  ARCHIVE_FILE="$(cd "$(dirname "${LOCAL_ARCHIVE}")" && pwd)/$(basename "${LOCAL_ARCHIVE}")"
  if [[ -f "${ARCHIVE_FILE}.sha256" ]]; then
    echo "Verifying local SHA-256 checksum..."
    cp "${ARCHIVE_FILE}" "${TMP_DIR}/$(basename "${ARCHIVE_FILE}")"
    cp "${ARCHIVE_FILE}.sha256" "${TMP_DIR}/$(basename "${ARCHIVE_FILE}").sha256"
    (cd "${TMP_DIR}" && sha256sum -c "$(basename "${ARCHIVE_FILE}").sha256")
  fi
else
  echo "Downloading ${ARCHIVE_NAME} and SHA-256 checksum..."
  if ! curl -fsSL "${REPO_BASE}/${ARCHIVE_NAME}" -o "${TMP_DIR}/${ARCHIVE_NAME}"; then
    echo "Error: Failed to download release archive from ${REPO_BASE}/${ARCHIVE_NAME}." >&2
    exit 1
  fi

  if ! curl -fsSL "${REPO_BASE}/${CHECKSUM_NAME}" -o "${TMP_DIR}/${CHECKSUM_NAME}"; then
    echo "Error: Missing checksum file ${CHECKSUM_NAME}. Refusing to install unverified archive." >&2
    exit 1
  fi

  echo "Verifying SHA-256 checksum..."
  (cd "${TMP_DIR}" && sha256sum -c "${CHECKSUM_NAME}")
  ARCHIVE_FILE="${TMP_DIR}/${ARCHIVE_NAME}"
fi

rm -rf "${INSTALL_DIR}"
mkdir -p "${INSTALL_DIR}" "${BIN_DIR}"
tar -xzf "${ARCHIVE_FILE}" -C "${INSTALL_DIR}"

if [[ ! -f "${INSTALL_DIR}/min-figma" ]]; then
  echo "Error: Extracted archive did not contain 'min-figma' executable." >&2
  exit 1
fi

chmod +x "${INSTALL_DIR}/min-figma"
if [[ -f "${INSTALL_DIR}/desktop/runtime/electron" ]]; then
  chmod +x "${INSTALL_DIR}/desktop/runtime/electron"
fi
ln -sf "${INSTALL_DIR}/min-figma" "${LAUNCHER}"

# Ensure ~/.local/bin is in PATH for future shells
add_path_if_missing() {
  local rc_file="$1"
  if [[ -f "${rc_file}" ]] && ! grep -q 'MIN-FIGMA PATH' "${rc_file}" && ! grep -q '\.local/bin' "${rc_file}"; then
    {
      echo ""
      echo "# MIN-FIGMA PATH"
      echo 'export PATH="$HOME/.local/bin:$PATH"'
    } >> "${rc_file}"
  fi
}

case ":${PATH}:" in
  *":${BIN_DIR}:"*)
    PATH_READY=1
    ;;
  *)
    PATH_READY=0
    add_path_if_missing "${HOME}/.bashrc"
    add_path_if_missing "${HOME}/.zshrc"
    add_path_if_missing "${HOME}/.profile"
    ;;
esac

echo ""
echo "Installed MIN-FIGMA (${TARGET_ARCH}) -> ${LAUNCHER}"
"${LAUNCHER}" --version || true
if [[ "${PATH_READY}" -eq 1 ]]; then
  echo "Run: min-figma"
else
  echo "Added ${BIN_DIR} to your shell config. Run once in this terminal:"
  echo "  export PATH=\"\$HOME/.local/bin:\$PATH\" && min-figma"
fi
echo "To uninstall: curl -fsSL https://min-figma.mayanktharwani9.workers.dev/install.sh | bash -s -- --uninstall"
