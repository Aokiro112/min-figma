use crate::{Command, Engine};
use minfigma_model::{Node, NodeKind, new_id};
use serde_json::{Value, json};
use std::io::{self, BufRead, Write};
use std::path::Path;

/// Runs an MCP-compatible JSON-RPC 2.0 server over stdio for structured design-context access.
pub fn run_mcp_stdio(doc_path: Option<&Path>) -> Result<(), String> {
    let mut engine = match doc_path {
        Some(p) if p.exists() => Engine::open_file(p).map_err(|e| e.to_string())?,
        _ => Engine::new_blank("Untitled"),
    };

    let stdin = io::stdin();
    let mut stdout = io::stdout();

    for line in stdin.lock().lines() {
        let line = line.map_err(|e| e.to_string())?;
        let trimmed = line.trim();
        if trimmed.is_empty() {
            continue;
        }

        let req: Value = match serde_json::from_str(trimmed) {
            Ok(v) => v,
            Err(e) => {
                let err_resp = json!({
                    "jsonrpc": "2.0",
                    "id": Value::Null,
                    "error": { "code": -32700, "message": format!("Parse error: {e}") }
                });
                writeln!(stdout, "{err_resp}").map_err(|e| e.to_string())?;
                stdout.flush().map_err(|e| e.to_string())?;
                continue;
            }
        };

        let id = req.get("id").cloned().unwrap_or(Value::Null);
        let method = req.get("method").and_then(|m| m.as_str()).unwrap_or("");
        let params = req.get("params").cloned().unwrap_or_else(|| json!({}));

        if id.is_null() && method.starts_with("notifications/") {
            continue;
        }

        let resp = match method {
            "initialize" => json!({
                "jsonrpc": "2.0",
                "id": id,
                "result": {
                    "protocolVersion": "2024-11-05",
                    "capabilities": { "tools": {} },
                    "serverInfo": {
                        "name": "min-figma-mcp",
                        "version": env!("CARGO_PKG_VERSION")
                    }
                }
            }),
            "tools/list" => json!({
                "jsonrpc": "2.0",
                "id": id,
                "result": {
                    "tools": [
                        {
                            "name": "get_document_summary",
                            "description": "Returns pages, variable collections, and node counts of the MIN-FIGMA document.",
                            "inputSchema": { "type": "object", "properties": {} }
                        },
                        {
                            "name": "list_nodes",
                            "description": "Lists nodes on the active page with bounds and types.",
                            "inputSchema": { "type": "object", "properties": {} }
                        },
                        {
                            "name": "get_node_css",
                            "description": "Returns Dev Mode CSS inspection and token bindings for a node.",
                            "inputSchema": {
                                "type": "object",
                                "required": ["node_id"],
                                "properties": { "node_id": { "type": "string" } }
                            }
                        },
                        {
                            "name": "export_tokens",
                            "description": "Exports active design tokens JSON.",
                            "inputSchema": { "type": "object", "properties": {} }
                        },
                        {
                            "name": "create_frame",
                            "description": "Creates a new frame on the active page.",
                            "inputSchema": {
                                "type": "object",
                                "required": ["name", "x", "y", "width", "height"],
                                "properties": {
                                    "name": { "type": "string" },
                                    "x": { "type": "number" },
                                    "y": { "type": "number" },
                                    "width": { "type": "number" },
                                    "height": { "type": "number" }
                                }
                            }
                        }
                    ]
                }
            }),
            "tools/call" => {
                let name = params.get("name").and_then(|v| v.as_str()).unwrap_or("");
                let args = params
                    .get("arguments")
                    .cloned()
                    .unwrap_or_else(|| json!({}));
                let result_text = handle_tool_call(&mut engine, doc_path, name, &args);
                match result_text {
                    Ok(txt) => json!({
                        "jsonrpc": "2.0",
                        "id": id,
                        "result": { "content": [{ "type": "text", "text": txt }] }
                    }),
                    Err(e) => json!({
                        "jsonrpc": "2.0",
                        "id": id,
                        "result": { "isError": true, "content": [{ "type": "text", "text": e }] }
                    }),
                }
            }
            _ => json!({
                "jsonrpc": "2.0",
                "id": id,
                "error": { "code": -32601, "message": format!("Method not found: {method}") }
            }),
        };

        writeln!(stdout, "{resp}").map_err(|e| e.to_string())?;
        stdout.flush().map_err(|e| e.to_string())?;
    }
    Ok(())
}

fn handle_tool_call(
    engine: &mut Engine,
    doc_path: Option<&Path>,
    name: &str,
    args: &Value,
) -> Result<String, String> {
    match name {
        "get_document_summary" => {
            let summary = json!({
                "name": engine.document.name,
                "schema_version": engine.document.schema_version,
                "active_page_id": engine.document.active_page_id,
                "pages": engine.document.pages.iter().map(|p| json!({
                    "id": p.id,
                    "name": p.name,
                    "node_count": p.nodes.len()
                })).collect::<Vec<_>>(),
                "collections": engine.document.collections.iter().map(|c| json!({
                    "id": c.id,
                    "name": c.name,
                    "active_mode_id": c.active_mode_id,
                    "variable_count": c.variables.len()
                })).collect::<Vec<_>>()
            });
            Ok(serde_json::to_string_pretty(&summary).unwrap())
        }
        "list_nodes" => {
            let page = engine.document.active_page().ok_or("No active page")?;
            let list: Vec<Value> = page
                .nodes
                .values()
                .map(|n| {
                    json!({
                        "id": n.id,
                        "name": n.name,
                        "kind": n.kind,
                        "parent_id": n.parent_id,
                        "x": n.x,
                        "y": n.y,
                        "width": n.width,
                        "height": n.height
                    })
                })
                .collect();
            Ok(serde_json::to_string_pretty(&list).unwrap())
        }
        "get_node_css" => {
            let nid = args
                .get("node_id")
                .and_then(|v| v.as_str())
                .ok_or("Missing node_id")?;
            let insp = engine
                .inspect_node(nid)
                .ok_or_else(|| format!("Node '{nid}' not found"))?;
            Ok(serde_json::to_string_pretty(&insp).unwrap())
        }
        "export_tokens" => Ok(engine.export_tokens_json()),
        "create_frame" => {
            let frame_name = args
                .get("name")
                .and_then(|v| v.as_str())
                .unwrap_or("MCP Frame");
            let x = args.get("x").and_then(|v| v.as_f64()).unwrap_or(0.0);
            let y = args.get("y").and_then(|v| v.as_f64()).unwrap_or(0.0);
            let w = args.get("width").and_then(|v| v.as_f64()).unwrap_or(320.0);
            let h = args.get("height").and_then(|v| v.as_f64()).unwrap_or(240.0);
            let node = Node::new(new_id("frame"), frame_name, NodeKind::Frame, x, y, w, h);
            let out = engine.dispatch(Command::CreateNode {
                node,
                parent_id: None,
            })?;
            if let Some(p) = doc_path {
                let _ = engine.save_file(Some(p));
            }
            Ok(serde_json::to_string_pretty(&out).unwrap())
        }
        _ => Err(format!("Unknown tool: {name}")),
    }
}
