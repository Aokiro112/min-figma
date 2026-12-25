use clap::{Parser, Subcommand, ValueEnum};
use minfigma_core::{Engine, mcp};
use std::env;
use std::fs;
use std::path::{Path, PathBuf};
use std::process::{self, Command};

#[derive(Parser)]
#[command(
    name = "min-figma",
    version,
    about = "MIN-FIGMA — Open-source clean-room vector design, prototyping, and handoff studio"
)]
struct Cli {
    /// Open a .minfigma project file in the desktop studio
    #[arg(long, value_name = "FILE")]
    open: Option<PathBuf>,

    #[command(subcommand)]
    command: Option<SubCommand>,
}

#[derive(Subcommand)]
enum SubCommand {
    /// Validate a .minfigma document schema and node integrity
    Validate { file: PathBuf },
    /// Export a .minfigma document to SVG or Design Tokens JSON
    Export {
        file: PathBuf,
        #[arg(long, value_enum, default_value_t = ExportFormat::Svg)]
        format: ExportFormat,
        #[arg(long, short)]
        out: PathBuf,
    },
    /// Run the MIN-FIGMA MCP server over stdio
    Mcp { file: Option<PathBuf> },
}

#[derive(Clone, Copy, ValueEnum)]
enum ExportFormat {
    Svg,
    Tokens,
}

fn main() {
    let cli = Cli::parse();

    match cli.command {
        Some(SubCommand::Validate { file }) => match Engine::open_file(&file) {
            Ok(eng) => {
                println!(
                    "OK: '{}' (schema v{}, {} pages)",
                    eng.document.name,
                    eng.document.schema_version,
                    eng.document.pages.len()
                );
            }
            Err(e) => {
                eprintln!("Validation failed: {e}");
                process::exit(1);
            }
        },
        Some(SubCommand::Export { file, format, out }) => {
            let eng = match Engine::open_file(&file) {
                Ok(e) => e,
                Err(e) => {
                    eprintln!("Failed to open '{}': {e}", file.display());
                    process::exit(1);
                }
            };
            let content = match format {
                ExportFormat::Svg => eng.export_svg(None),
                ExportFormat::Tokens => eng.export_tokens_json(),
            };
            if let Err(e) = fs::write(&out, content.as_bytes()) {
                eprintln!("Failed to write '{}': {e}", out.display());
                process::exit(1);
            }
            println!("Exported -> {}", out.display());
        }
        Some(SubCommand::Mcp { file }) => {
            if let Err(e) = mcp::run_mcp_stdio(file.as_deref()) {
                eprintln!("MCP error: {e}");
                process::exit(1);
            }
        }
        None => {
            if let Err(e) = launch_desktop(cli.open.as_deref()) {
                eprintln!("Failed to launch MIN-FIGMA desktop: {e}");
                process::exit(1);
            }
        }
    }
}

fn launch_desktop(open_file: Option<&Path>) -> Result<(), String> {
    let desktop_dir = resolve_desktop_dir().ok_or_else(|| {
        "Desktop runtime not found. Set MIN_FIGMA_DESKTOP_DIR or install MIN-FIGMA via install.sh."
            .to_string()
    })?;

    let mut args: Vec<String> = Vec::new();
    let app_entry = desktop_dir.join("dist-electron").join("main.cjs");
    let local_electron = desktop_dir
        .join("node_modules")
        .join(".bin")
        .join("electron");
    let root_electron = desktop_dir
        .parent()
        .and_then(|p| p.parent())
        .map(|r| r.join("node_modules").join(".bin").join("electron"));
    let electron_bin = if local_electron.exists() {
        local_electron
    } else if let Some(re) = root_electron.filter(|p| p.exists()) {
        re
    } else {
        local_electron
    };

    let is_dev_electron = electron_bin.exists();
    let program: PathBuf = if is_dev_electron {
        args.push(desktop_dir.to_string_lossy().to_string());
        electron_bin
    } else {
        // Standalone packaged AppImage/binary beside launcher
        let packaged = desktop_dir.join("min-figma-desktop");
        if packaged.exists() {
            packaged
        } else {
            return Err(format!(
                "Electron binary missing at {} (and {} missing). Run `npm install && npm run build:desktop` first.",
                electron_bin.display(),
                packaged.display()
            ));
        }
    };

    if !app_entry.exists() && is_dev_electron {
        return Err(format!(
            "Desktop build missing at {}. Run `npm run build:desktop` first.",
            app_entry.display()
        ));
    }

    if let Some(file) = open_file {
        let abs = fs::canonicalize(file).unwrap_or_else(|_| file.to_path_buf());
        args.push(format!("--open={}", abs.display()));
    }

    let mut cmd = Command::new(&program);
    cmd.args(&args);
    let status = cmd
        .status()
        .map_err(|e| format!("Failed spawning {}: {e}", program.display()))?;

    if !status.success() {
        return Err(format!("Desktop exited with status: {status}"));
    }
    Ok(())
}

fn resolve_desktop_dir() -> Option<PathBuf> {
    if let Ok(custom) = env::var("MIN_FIGMA_DESKTOP_DIR") {
        let p = PathBuf::from(custom);
        if p.exists() {
            return Some(p);
        }
    }

    if let Ok(exe) = env::current_exe() {
        let resolved_exe = fs::canonicalize(&exe).unwrap_or(exe);
        if let Some(bin_dir) = resolved_exe.parent() {
            // Installed layout: ~/.local/share/min-figma/desktop
            if let Some(home) = env::var_os("HOME") {
                let installed = PathBuf::from(home)
                    .join(".local")
                    .join("share")
                    .join("min-figma")
                    .join("desktop");
                if installed.exists() {
                    return Some(installed);
                }
            }
            // Sibling desktop directory
            let sibling = bin_dir.join("desktop");
            if sibling.exists() {
                return Some(sibling);
            }
            // Dev workspace: target/{debug,release}/min-figma -> ../../apps/desktop
            for anc in resolved_exe.ancestors() {
                let candidate = anc.join("apps").join("desktop");
                if candidate.exists() {
                    return Some(candidate);
                }
            }
        }
    }

    if let Ok(cwd) = env::current_dir() {
        let candidate = cwd.join("apps").join("desktop");
        if candidate.exists() {
            return Some(candidate);
        }
    }
    None
}
