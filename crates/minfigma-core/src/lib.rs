pub mod demo;
pub mod mcp;

use minfigma_geom::{
    AlignOp, BooleanOp, Bounds, DistributeOp, SnapGuide, boolean_nodes, compute_snap_guides,
    compute_world_transforms, find_drop_container, hit_test_marquee, hit_test_point_ex,
    node_to_bezpath, node_world_bounds,
};
use minfigma_layout::{apply_constraints_on_parent_resize, run_auto_layout_for_page};
use minfigma_model::{
    AppliedStyles, AssetEntry, AutoLayout, AutoLayoutMode, BlendMode, ChildLayoutProps, Color,
    CommentMessage, CommentThread, Constraints, CornerRadii, DevAnnotation, Document,
    DocumentError, DocumentVersion, Effect, ImageScaleMode, Interaction, Node, NodeId, NodeKind,
    Page, Paint, PrototypeSettings, SharedStyle, SharedStyleKind, Stroke, TextAutoResize,
    TextDecoration, TextStyle, Variable, VariableCollection, VariableMode, VariableValue,
    VectorNetwork, migrate_and_parse_document, new_id, validate_document,
};
use minfigma_render::{RenderScene, Viewport, compile_display_list};
use serde::{Deserialize, Serialize};
use std::collections::{BTreeMap, HashMap};
use std::fs;
use std::path::{Path, PathBuf};

const MAX_UNDO_HISTORY: usize = 150;

#[derive(Debug, Clone, Serialize, Deserialize, Default)]
pub struct NodePatch {
    pub name: Option<String>,
    pub x: Option<f64>,
    pub y: Option<f64>,
    pub width: Option<f64>,
    pub height: Option<f64>,
    pub rotation_deg: Option<f64>,
    pub flip_x: Option<bool>,
    pub flip_y: Option<bool>,
    pub aspect_ratio_locked: Option<bool>,
    pub visible: Option<bool>,
    pub locked: Option<bool>,
    pub opacity: Option<f64>,
    pub blend_mode: Option<BlendMode>,
    pub clip_content: Option<bool>,
    pub corner_radii: Option<CornerRadii>,
    pub fills: Option<Vec<Paint>>,
    pub strokes: Option<Vec<Stroke>>,
    pub effects: Option<Vec<Effect>>,
    pub constraints: Option<Constraints>,
    pub auto_layout: Option<AutoLayout>,
    pub child_layout: Option<ChildLayoutProps>,
    pub text: Option<String>,
    pub text_style: Option<TextStyle>,
    pub text_auto_resize: Option<TextAutoResize>,
    pub text_decoration: Option<TextDecoration>,
    pub image_scale_mode: Option<ImageScaleMode>,
    pub vector_network: Option<VectorNetwork>,
    pub polygon_sides: Option<u32>,
    pub star_inner_ratio: Option<f64>,
    pub variant_properties: Option<BTreeMap<String, String>>,
    pub bound_variables: Option<BTreeMap<String, String>>,
    pub applied_styles: Option<AppliedStyles>,
    pub interactions: Option<Vec<Interaction>>,
    pub dev: Option<DevAnnotation>,
    pub connector_start_id: Option<Option<NodeId>>,
    pub connector_end_id: Option<Option<NodeId>>,
    pub presenter_notes: Option<String>,
}

#[derive(Debug, Clone, Copy, Serialize, Deserialize)]
#[serde(rename_all = "SCREAMING_SNAKE_CASE")]
pub enum BooleanOpDto {
    Union,
    Subtract,
    Intersect,
    Exclude,
}

impl From<BooleanOpDto> for BooleanOp {
    fn from(v: BooleanOpDto) -> Self {
        match v {
            BooleanOpDto::Union => BooleanOp::Union,
            BooleanOpDto::Subtract => BooleanOp::Subtract,
            BooleanOpDto::Intersect => BooleanOp::Intersect,
            BooleanOpDto::Exclude => BooleanOp::Exclude,
        }
    }
}

#[derive(Debug, Clone, Copy, Serialize, Deserialize)]
#[serde(rename_all = "SCREAMING_SNAKE_CASE")]
pub enum AlignOpDto {
    Left,
    CenterH,
    Right,
    Top,
    CenterV,
    Bottom,
}

impl From<AlignOpDto> for AlignOp {
    fn from(v: AlignOpDto) -> Self {
        match v {
            AlignOpDto::Left => AlignOp::Left,
            AlignOpDto::CenterH => AlignOp::CenterH,
            AlignOpDto::Right => AlignOp::Right,
            AlignOpDto::Top => AlignOp::Top,
            AlignOpDto::CenterV => AlignOp::CenterV,
            AlignOpDto::Bottom => AlignOp::Bottom,
        }
    }
}

#[derive(Debug, Clone, Copy, Serialize, Deserialize)]
#[serde(rename_all = "SCREAMING_SNAKE_CASE")]
pub enum DistributeOpDto {
    Horizontal,
    Vertical,
}

impl From<DistributeOpDto> for DistributeOp {
    fn from(v: DistributeOpDto) -> Self {
        match v {
            DistributeOpDto::Horizontal => DistributeOp::Horizontal,
            DistributeOpDto::Vertical => DistributeOp::Vertical,
        }
    }
}

#[derive(Debug, Clone, Copy, Serialize, Deserialize)]
#[serde(rename_all = "SCREAMING_SNAKE_CASE")]
pub enum ReorderDirection {
    BringForward,
    SendBackward,
    BringToFront,
    SendToBack,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(tag = "type", rename_all = "SCREAMING_SNAKE_CASE")]
pub enum Command {
    CreateNode {
        node: Node,
        parent_id: Option<NodeId>,
    },
    UpdateNode {
        node_id: NodeId,
        patch: NodePatch,
        #[serde(default = "default_true")]
        record_history: bool,
    },
    BatchUpdateNodes {
        updates: Vec<(NodeId, NodePatch)>,
        #[serde(default = "default_true")]
        record_history: bool,
    },
    DeleteNodes {
        node_ids: Vec<NodeId>,
    },
    DuplicateNodes {
        node_ids: Vec<NodeId>,
    },
    ReparentNode {
        node_id: NodeId,
        new_parent_id: Option<NodeId>,
        index: Option<usize>,
    },
    ReparentKeepingWorld {
        node_id: NodeId,
        new_parent_id: Option<NodeId>,
        index: Option<usize>,
    },
    ReorderNode {
        node_id: NodeId,
        direction: ReorderDirection,
    },
    GroupNodes {
        node_ids: Vec<NodeId>,
        name: Option<String>,
    },
    UngroupNode {
        group_id: NodeId,
    },
    BooleanCombine {
        node_ids: Vec<NodeId>,
        op: BooleanOpDto,
    },
    AlignNodes {
        node_ids: Vec<NodeId>,
        align: AlignOpDto,
    },
    AlignToParent {
        node_id: NodeId,
        align: AlignOpDto,
    },
    DistributeNodes {
        node_ids: Vec<NodeId>,
        axis: DistributeOpDto,
    },
    FlipNodes {
        node_ids: Vec<NodeId>,
        horizontal: bool,
    },
    ScaleNodes {
        node_ids: Vec<NodeId>,
        scale: f64,
        anchor_x: f64,
        anchor_y: f64,
    },
    CreateComponent {
        node_id: NodeId,
    },
    CreateComponentSet {
        component_ids: Vec<NodeId>,
        name: Option<String>,
    },
    WrapInAutoLayout {
        node_ids: Vec<NodeId>,
    },
    InstantiateComponent {
        component_id: NodeId,
        x: f64,
        y: f64,
    },
    SwapInstance {
        instance_id: NodeId,
        component_id: NodeId,
    },
    DetachInstance {
        instance_id: NodeId,
    },
    ResetInstanceOverrides {
        instance_id: NodeId,
    },
    AddPage {
        name: String,
    },
    SetActivePage {
        page_id: String,
    },
    RenamePage {
        page_id: String,
        name: String,
    },
    DeletePage {
        page_id: String,
    },
    SetPageBackground {
        color: Color,
    },
    SetPagePrototypeSettings {
        settings: PrototypeSettings,
    },
    AddVariableCollection {
        name: String,
    },
    RenameVariableCollection {
        collection_id: String,
        name: String,
    },
    DeleteVariableCollection {
        collection_id: String,
    },
    AddVariableMode {
        collection_id: String,
        name: String,
    },
    RenameVariableMode {
        collection_id: String,
        mode_id: String,
        name: String,
    },
    DeleteVariableMode {
        collection_id: String,
        mode_id: String,
    },
    SetVariableMode {
        collection_id: String,
        mode_id: String,
    },
    AddVariable {
        collection_id: String,
        name: String,
        value: VariableValue,
    },
    RenameVariable {
        collection_id: String,
        variable_id: String,
        name: String,
    },
    SetVariableValue {
        collection_id: String,
        variable_id: String,
        mode_id: String,
        value: VariableValue,
    },
    DeleteVariable {
        collection_id: String,
        variable_id: String,
    },
    AddSharedStyle {
        name: String,
        kind: SharedStyleKind,
    },
    DeleteSharedStyle {
        style_id: String,
    },
    ApplySharedStyle {
        node_id: NodeId,
        style_id: String,
    },
    CreateVersionSnapshot {
        label: String,
        created_at: String,
    },
    RestoreVersionSnapshot {
        version_id: String,
    },
    DeleteVersionSnapshot {
        version_id: String,
    },
    AddAsset {
        entry: AssetEntry,
    },
    AddComment {
        x: f64,
        y: f64,
        node_id: Option<NodeId>,
        text: String,
    },
    ReplyComment {
        thread_id: String,
        text: String,
    },
    ResolveComment {
        thread_id: String,
        resolved: bool,
    },
    DeleteComment {
        thread_id: String,
    },
    RenameDocument {
        name: String,
    },
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct DocumentStats {
    pub total_nodes: usize,
    pub active_page_nodes: usize,
    pub page_count: usize,
    pub estimated_bytes: usize,
}

fn default_true() -> bool {
    true
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct CommandOutcome {
    pub revision: u64,
    pub created_ids: Vec<NodeId>,
    pub can_undo: bool,
    pub can_redo: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct DevInspection {
    pub node_id: String,
    pub name: String,
    pub kind: NodeKind,
    pub width: f64,
    pub height: f64,
    pub x: f64,
    pub y: f64,
    pub css: String,
    pub tokens: Vec<String>,
    pub ready_for_dev: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SnapResultDto {
    pub dx: f64,
    pub dy: f64,
    pub guides: Vec<SnapGuideDto>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SnapGuideDto {
    pub vertical: bool,
    pub position: f64,
    pub start: f64,
    pub end: f64,
}

impl From<SnapGuide> for SnapGuideDto {
    fn from(g: SnapGuide) -> Self {
        Self {
            vertical: g.vertical,
            position: g.position,
            start: g.start,
            end: g.end,
        }
    }
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum PluginPermission {
    ReadDocument,
    WriteDocument,
    ExportAssets,
    NetworkLocalhost,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct PluginManifest {
    pub id: String,
    pub name: String,
    pub version: String,
    pub entry: String,
    pub permissions: Vec<PluginPermission>,
}

pub fn validate_plugin_manifest(raw: &str) -> Result<PluginManifest, String> {
    let manifest: PluginManifest =
        serde_json::from_str(raw).map_err(|e| format!("Invalid plugin manifest JSON: {e}"))?;
    if manifest.id.trim().is_empty() || manifest.name.trim().is_empty() {
        return Err("Plugin manifest id and name must be non-empty".into());
    }
    if manifest.entry.contains("..") || manifest.entry.starts_with('/') {
        return Err("Plugin entry path must be relative inside plugin directory".into());
    }
    Ok(manifest)
}

pub struct Engine {
    pub document: Document,
    undo_stack: Vec<Document>,
    redo_stack: Vec<Document>,
    pub file_path: Option<PathBuf>,
    pub dirty: bool,
    pub revision: u64,
}

impl Engine {
    pub fn new(document: Document) -> Self {
        let mut doc = document;
        for page in &mut doc.pages {
            run_auto_layout_for_page(page);
        }
        Self {
            document: doc,
            undo_stack: Vec::new(),
            redo_stack: Vec::new(),
            file_path: None,
            dirty: false,
            revision: 1,
        }
    }

    pub fn new_starter() -> Self {
        Self::new(demo::starter_showcase())
    }

    pub fn new_blank(name: &str) -> Self {
        Self::new(Document::new(name))
    }

    pub fn open_file(path: &Path) -> Result<Self, DocumentError> {
        let raw =
            fs::read_to_string(path).map_err(|e| DocumentError::InvalidJson(e.to_string()))?;
        let doc = migrate_and_parse_document(&raw)?;
        let mut eng = Self::new(doc);
        eng.file_path = Some(path.to_path_buf());
        eng.dirty = false;
        Ok(eng)
    }

    pub fn save_file(&mut self, path: Option<&Path>) -> Result<PathBuf, String> {
        let target = path
            .map(PathBuf::from)
            .or_else(|| self.file_path.clone())
            .ok_or_else(|| "No save path specified".to_string())?;

        validate_document(&self.document).map_err(|e| e.to_string())?;
        let json = serde_json::to_string_pretty(&self.document).map_err(|e| e.to_string())?;

        if let Some(parent) = target.parent() {
            fs::create_dir_all(parent).map_err(|e| e.to_string())?;
        }
        let tmp = target.with_extension("minfigma.tmp");
        fs::write(&tmp, json.as_bytes()).map_err(|e| e.to_string())?;
        fs::rename(&tmp, &target).map_err(|e| e.to_string())?;

        self.file_path = Some(target.clone());
        self.dirty = false;
        Ok(target)
    }

    pub fn write_recovery_snapshot(&self, recovery_path: &Path) -> Result<(), String> {
        if let Some(parent) = recovery_path.parent() {
            fs::create_dir_all(parent).map_err(|e| e.to_string())?;
        }
        let json = serde_json::to_string(&self.document).map_err(|e| e.to_string())?;
        fs::write(recovery_path, json.as_bytes()).map_err(|e| e.to_string())?;
        Ok(())
    }

    fn push_undo_snapshot(&mut self) {
        if self.undo_stack.len() >= MAX_UNDO_HISTORY {
            self.undo_stack.remove(0);
        }
        self.undo_stack.push(self.document.clone());
        self.redo_stack.clear();
    }

    pub fn push_checkpoint(&mut self) {
        self.push_undo_snapshot();
    }

    pub fn undo(&mut self) -> Option<CommandOutcome> {
        let prev = self.undo_stack.pop()?;
        self.redo_stack.push(self.document.clone());
        self.document = prev;
        self.dirty = true;
        self.revision += 1;
        Some(self.outcome(vec![]))
    }

    pub fn redo(&mut self) -> Option<CommandOutcome> {
        let next = self.redo_stack.pop()?;
        self.undo_stack.push(self.document.clone());
        self.document = next;
        self.dirty = true;
        self.revision += 1;
        Some(self.outcome(vec![]))
    }

    fn outcome(&self, created_ids: Vec<NodeId>) -> CommandOutcome {
        CommandOutcome {
            revision: self.revision,
            created_ids,
            can_undo: !self.undo_stack.is_empty(),
            can_redo: !self.redo_stack.is_empty(),
        }
    }

    pub fn dispatch(&mut self, cmd: Command) -> Result<CommandOutcome, String> {
        let record = match &cmd {
            Command::UpdateNode { record_history, .. } => *record_history,
            Command::BatchUpdateNodes { record_history, .. } => *record_history,
            Command::SetActivePage { .. } => false,
            _ => true,
        };

        if record {
            self.push_undo_snapshot();
        }

        let mut created_ids = Vec::new();

        match cmd {
            Command::CreateNode {
                mut node,
                parent_id,
            } => {
                if node.id.is_empty() {
                    node.id = new_id("node");
                }
                let nid = node.id.clone();
                let page = self
                    .document
                    .active_page_mut()
                    .ok_or_else(|| "Active page missing".to_string())?;
                page.insert_node(node, parent_id.as_deref());
                run_auto_layout_for_page(page);
                created_ids.push(nid);
            }
            Command::UpdateNode { node_id, patch, .. } => {
                let page = self
                    .document
                    .active_page_mut()
                    .ok_or_else(|| "Active page missing".to_string())?;
                let (old_w, old_h, was_non_al) = {
                    let n = page
                        .nodes
                        .get(&node_id)
                        .ok_or_else(|| format!("Node '{node_id}' not found"))?;
                    (
                        n.width,
                        n.height,
                        n.auto_layout.mode == AutoLayoutMode::None,
                    )
                };

                {
                    let n = page.nodes.get_mut(&node_id).unwrap();
                    apply_patch(n, patch.clone());
                }

                let (new_w, new_h, is_component) = {
                    let n = page.nodes.get(&node_id).unwrap();
                    (n.width, n.height, n.kind == NodeKind::Component)
                };
                if was_non_al && ((new_w - old_w).abs() > 1e-6 || (new_h - old_h).abs() > 1e-6) {
                    apply_constraints_on_parent_resize(page, &node_id, old_w, old_h, new_w, new_h);
                }
                run_auto_layout_for_page(page);
                if is_component {
                    propagate_component_to_instances(&mut self.document, &node_id);
                }
            }
            Command::BatchUpdateNodes { updates, .. } => {
                let page = self
                    .document
                    .active_page_mut()
                    .ok_or_else(|| "Active page missing".to_string())?;
                for (node_id, patch) in updates {
                    if let Some(n) = page.nodes.get_mut(&node_id) {
                        let old_w = n.width;
                        let old_h = n.height;
                        let was_non_al = n.auto_layout.mode == AutoLayoutMode::None;
                        apply_patch(n, patch);
                        let new_w = n.width;
                        let new_h = n.height;
                        if was_non_al
                            && ((new_w - old_w).abs() > 1e-6 || (new_h - old_h).abs() > 1e-6)
                        {
                            apply_constraints_on_parent_resize(
                                page, &node_id, old_w, old_h, new_w, new_h,
                            );
                        }
                    }
                }
                run_auto_layout_for_page(page);
            }
            Command::DeleteNodes { node_ids } => {
                let page = self
                    .document
                    .active_page_mut()
                    .ok_or_else(|| "Active page missing".to_string())?;
                for nid in node_ids {
                    remove_node_recursive(page, &nid);
                }
                run_auto_layout_for_page(page);
            }
            Command::DuplicateNodes { node_ids } => {
                let page = self
                    .document
                    .active_page_mut()
                    .ok_or_else(|| "Active page missing".to_string())?;
                for nid in node_ids {
                    if let Some(new_root) = clone_subtree_in_page(page, &nid, 24.0, 24.0) {
                        created_ids.push(new_root);
                    }
                }
                run_auto_layout_for_page(page);
            }
            Command::ReparentNode {
                node_id,
                new_parent_id,
                index,
            } => {
                let page = self
                    .document
                    .active_page_mut()
                    .ok_or_else(|| "Active page missing".to_string())?;
                reparent_node_in_page(page, &node_id, new_parent_id.as_deref(), index)?;
                run_auto_layout_for_page(page);
            }
            Command::ReparentKeepingWorld {
                node_id,
                new_parent_id,
                index,
            } => {
                let page = self
                    .document
                    .active_page_mut()
                    .ok_or_else(|| "Active page missing".to_string())?;
                let transforms = compute_world_transforms(page);
                let old_world = transforms.get(&node_id).copied();
                reparent_node_in_page(page, &node_id, new_parent_id.as_deref(), index)?;
                if let Some(ow) = old_world {
                    let tr = ow.translation();
                    let (px, py) = if let Some(npid) = new_parent_id.as_deref() {
                        transforms
                            .get(npid)
                            .map(|pt| {
                                let ptr = pt.translation();
                                (ptr.x, ptr.y)
                            })
                            .unwrap_or((0.0, 0.0))
                    } else {
                        (0.0, 0.0)
                    };
                    if let Some(n) = page.nodes.get_mut(&node_id) {
                        n.x = ((tr.x - px) * 10.0).round() / 10.0;
                        n.y = ((tr.y - py) * 10.0).round() / 10.0;
                    }
                }
                run_auto_layout_for_page(page);
            }
            Command::ReorderNode { node_id, direction } => {
                let page = self
                    .document
                    .active_page_mut()
                    .ok_or_else(|| "Active page missing".to_string())?;
                reorder_node_in_page(page, &node_id, direction)?;
            }
            Command::GroupNodes { node_ids, name } => {
                if node_ids.is_empty() {
                    return Err("Select at least one node to group".into());
                }
                let page = self
                    .document
                    .active_page_mut()
                    .ok_or_else(|| "Active page missing".to_string())?;
                let transforms = compute_world_transforms(page);
                let mut union_b: Option<Bounds> = None;
                for nid in &node_ids {
                    if let (Some(n), Some(t)) = (page.nodes.get(nid), transforms.get(nid)) {
                        let b = node_world_bounds(n, *t);
                        union_b = Some(match union_b {
                            Some(prev) => prev.union(&b),
                            None => b,
                        });
                    }
                }
                let b = union_b.ok_or_else(|| "No valid nodes to group".to_string())?;
                let gid = new_id("group");
                let group = Node::new(
                    gid.clone(),
                    name.unwrap_or_else(|| "Group".to_string()),
                    NodeKind::Group,
                    b.x,
                    b.y,
                    b.width.max(1.0),
                    b.height.max(1.0),
                );
                page.insert_node(group, None);
                for nid in &node_ids {
                    let _ = reparent_node_in_page(page, nid, Some(&gid), None);
                    if let Some(child) = page.nodes.get_mut(nid) {
                        if let Some(t) = transforms.get(nid) {
                            let tr = t.translation();
                            child.x = tr.x - b.x;
                            child.y = tr.y - b.y;
                        }
                    }
                }
                created_ids.push(gid);
            }
            Command::UngroupNode { group_id } => {
                let page = self
                    .document
                    .active_page_mut()
                    .ok_or_else(|| "Active page missing".to_string())?;
                let group = page
                    .nodes
                    .get(&group_id)
                    .cloned()
                    .ok_or_else(|| "Group not found".to_string())?;
                for cid in &group.children {
                    if let Some(child) = page.nodes.get_mut(cid) {
                        child.x += group.x;
                        child.y += group.y;
                    }
                    let _ = reparent_node_in_page(page, cid, group.parent_id.as_deref(), None);
                }
                remove_node_recursive(page, &group_id);
            }
            Command::BooleanCombine { node_ids, op } => {
                if node_ids.len() < 2 {
                    return Err("Boolean operation requires at least 2 selected layers".into());
                }
                let page = self
                    .document
                    .active_page_mut()
                    .ok_or_else(|| "Active page missing".to_string())?;
                let transforms = compute_world_transforms(page);
                let a = page
                    .nodes
                    .get(&node_ids[0])
                    .cloned()
                    .ok_or_else(|| "First node missing".to_string())?;
                let b = page
                    .nodes
                    .get(&node_ids[1])
                    .cloned()
                    .ok_or_else(|| "Second node missing".to_string())?;
                let wa = transforms[&a.id];
                let wb = transforms[&b.id];
                let (bounds, net) = boolean_nodes(&a, wa, &b, wb, op.into())
                    .ok_or_else(|| "Boolean operation produced empty geometry".to_string())?;

                let vid = new_id("vec");
                let mut vec_node = Node::new(
                    vid.clone(),
                    format!("{:?} Result", op),
                    NodeKind::Vector,
                    bounds.x,
                    bounds.y,
                    bounds.width,
                    bounds.height,
                );
                vec_node.fills = a.fills.clone();
                vec_node.strokes = a.strokes.clone();
                vec_node.vector_network = Some(net);
                let parent = a.parent_id.clone();
                page.insert_node(vec_node, parent.as_deref());
                remove_node_recursive(page, &a.id);
                remove_node_recursive(page, &b.id);
                created_ids.push(vid);
            }
            Command::AlignNodes { node_ids, align } => {
                if node_ids.len() < 2 {
                    return Ok(self.outcome(vec![]));
                }
                let page = self
                    .document
                    .active_page_mut()
                    .ok_or_else(|| "Active page missing".to_string())?;
                align_nodes_in_page(page, &node_ids, align.into());
            }
            Command::AlignToParent { node_id, align } => {
                let page = self
                    .document
                    .active_page_mut()
                    .ok_or_else(|| "Active page missing".to_string())?;
                if let Some(node) = page.nodes.get(&node_id).cloned() {
                    if let Some(pid) = node.parent_id.as_deref() {
                        if let Some(parent) = page.nodes.get(pid).cloned() {
                            if let Some(n) = page.nodes.get_mut(&node_id) {
                                match AlignOp::from(align) {
                                    AlignOp::Left => n.x = 0.0,
                                    AlignOp::CenterH => n.x = (parent.width - n.width) * 0.5,
                                    AlignOp::Right => n.x = parent.width - n.width,
                                    AlignOp::Top => n.y = 0.0,
                                    AlignOp::CenterV => n.y = (parent.height - n.height) * 0.5,
                                    AlignOp::Bottom => n.y = parent.height - n.height,
                                }
                            }
                        }
                    }
                }
            }
            Command::DistributeNodes { node_ids, axis } => {
                if node_ids.len() < 3 {
                    return Ok(self.outcome(vec![]));
                }
                let page = self
                    .document
                    .active_page_mut()
                    .ok_or_else(|| "Active page missing".to_string())?;
                distribute_nodes_in_page(page, &node_ids, axis.into());
            }
            Command::FlipNodes {
                node_ids,
                horizontal,
            } => {
                let page = self
                    .document
                    .active_page_mut()
                    .ok_or_else(|| "Active page missing".to_string())?;
                for nid in node_ids {
                    if let Some(n) = page.nodes.get_mut(&nid) {
                        if horizontal {
                            n.flip_x = !n.flip_x;
                        } else {
                            n.flip_y = !n.flip_y;
                        }
                    }
                }
            }
            Command::ScaleNodes {
                node_ids,
                scale,
                anchor_x,
                anchor_y,
            } => {
                let s = scale.clamp(0.05, 50.0);
                let page = self
                    .document
                    .active_page_mut()
                    .ok_or_else(|| "Active page missing".to_string())?;
                let mut stack = node_ids;
                let mut visited = Vec::new();
                while let Some(nid) = stack.pop() {
                    if visited.contains(&nid) {
                        continue;
                    }
                    visited.push(nid.clone());
                    if let Some(n) = page.nodes.get_mut(&nid) {
                        if n.parent_id.is_none() {
                            n.x = anchor_x + (n.x - anchor_x) * s;
                            n.y = anchor_y + (n.y - anchor_y) * s;
                        } else {
                            n.x *= s;
                            n.y *= s;
                        }
                        n.width = (n.width * s).max(1.0);
                        n.height = (n.height * s).max(1.0);
                        n.corner_radii = CornerRadii {
                            top_left: n.corner_radii.top_left * s,
                            top_right: n.corner_radii.top_right * s,
                            bottom_right: n.corner_radii.bottom_right * s,
                            bottom_left: n.corner_radii.bottom_left * s,
                        };
                        for st in &mut n.strokes {
                            st.weight = (st.weight * s).max(0.25);
                        }
                        if let Some(ts) = &mut n.text_style {
                            ts.font_size = (ts.font_size * s).max(4.0);
                            ts.line_height = (ts.line_height * s).max(4.0);
                        }
                        stack.extend(n.children.clone());
                    }
                }
                run_auto_layout_for_page(page);
            }
            Command::CreateComponent { node_id } => {
                let page = self
                    .document
                    .active_page_mut()
                    .ok_or_else(|| "Active page missing".to_string())?;
                let n = page
                    .nodes
                    .get_mut(&node_id)
                    .ok_or_else(|| "Node not found".to_string())?;
                n.kind = NodeKind::Component;
                created_ids.push(n.id.clone());
            }
            Command::CreateComponentSet {
                component_ids,
                name,
            } => {
                if component_ids.len() < 2 {
                    return Err("Select at least 2 components to combine as variants".into());
                }
                let page = self
                    .document
                    .active_page_mut()
                    .ok_or_else(|| "Active page missing".to_string())?;
                let transforms = compute_world_transforms(page);
                let mut union_b: Option<Bounds> = None;
                for cid in &component_ids {
                    if let (Some(n), Some(t)) = (page.nodes.get(cid), transforms.get(cid)) {
                        let b = node_world_bounds(n, *t);
                        union_b = Some(match union_b {
                            Some(prev) => prev.union(&b),
                            None => b,
                        });
                    }
                }
                let b = union_b.ok_or_else(|| "No valid components selected".to_string())?;
                let set_id = new_id("cset");
                let set_node = Node::new(
                    set_id.clone(),
                    name.unwrap_or_else(|| "Component Set".to_string()),
                    NodeKind::ComponentSet,
                    b.x - 16.0,
                    b.y - 16.0,
                    b.width + 32.0,
                    b.height + 32.0,
                );
                page.insert_node(set_node, None);
                for (idx, cid) in component_ids.iter().enumerate() {
                    if let Some(c) = page.nodes.get_mut(cid) {
                        c.kind = NodeKind::Component;
                        if c.variant_properties.is_empty() {
                            c.variant_properties
                                .insert("Variant".to_string(), format!("Option {}", idx + 1));
                        }
                    }
                    let _ = reparent_node_in_page(page, cid, Some(&set_id), None);
                    if let (Some(c), Some(t)) = (page.nodes.get_mut(cid), transforms.get(cid)) {
                        let tr = t.translation();
                        c.x = tr.x - (b.x - 16.0);
                        c.y = tr.y - (b.y - 16.0);
                    }
                }
                created_ids.push(set_id);
            }
            Command::WrapInAutoLayout { node_ids } => {
                if node_ids.is_empty() {
                    return Err("Select at least one layer to add Auto Layout".into());
                }
                let page = self
                    .document
                    .active_page_mut()
                    .ok_or_else(|| "Active page missing".to_string())?;
                if node_ids.len() == 1 {
                    let mut converted = false;
                    if let Some(n) = page.nodes.get_mut(&node_ids[0]) {
                        if matches!(
                            n.kind,
                            NodeKind::Frame | NodeKind::Component | NodeKind::Instance
                        ) && n.auto_layout.mode == AutoLayoutMode::None
                        {
                            n.auto_layout.mode = AutoLayoutMode::Vertical;
                            if n.auto_layout.item_spacing == 0.0 {
                                n.auto_layout.item_spacing = 12.0;
                            }
                            converted = true;
                        }
                    }
                    if converted {
                        run_auto_layout_for_page(page);
                        created_ids.push(node_ids[0].clone());
                        self.dirty = true;
                        self.revision += 1;
                        return Ok(self.outcome(created_ids));
                    }
                }
                let transforms = compute_world_transforms(page);
                let mut union_b: Option<Bounds> = None;
                let mut xs = Vec::new();
                let mut ys = Vec::new();
                for nid in &node_ids {
                    if let (Some(n), Some(t)) = (page.nodes.get(nid), transforms.get(nid)) {
                        let b = node_world_bounds(n, *t);
                        xs.push(b.x);
                        ys.push(b.y);
                        union_b = Some(match union_b {
                            Some(prev) => prev.union(&b),
                            None => b,
                        });
                    }
                }
                let b = union_b.ok_or_else(|| "No valid layers to wrap".to_string())?;
                let span_x = xs.iter().copied().fold(f64::NEG_INFINITY, f64::max)
                    - xs.iter().copied().fold(f64::INFINITY, f64::min);
                let span_y = ys.iter().copied().fold(f64::NEG_INFINITY, f64::max)
                    - ys.iter().copied().fold(f64::INFINITY, f64::min);
                let mode = if span_x >= span_y && node_ids.len() > 1 {
                    AutoLayoutMode::Horizontal
                } else {
                    AutoLayoutMode::Vertical
                };

                let first_parent = page.nodes.get(&node_ids[0]).and_then(|n| n.parent_id.clone());
                let (px, py) = if let Some(pid) = first_parent.as_deref() {
                    transforms
                        .get(pid)
                        .map(|t| {
                            let tr = t.translation();
                            (tr.x, tr.y)
                        })
                        .unwrap_or((0.0, 0.0))
                } else {
                    (0.0, 0.0)
                };

                let fid = new_id("frame");
                let mut frame = Node::new(
                    fid.clone(),
                    "Frame",
                    NodeKind::Frame,
                    b.x - px,
                    b.y - py,
                    b.width.max(40.0),
                    b.height.max(40.0),
                );
                frame.fills = vec![];
                frame.auto_layout = AutoLayout {
                    mode,
                    padding_top: 12.0,
                    padding_right: 12.0,
                    padding_bottom: 12.0,
                    padding_left: 12.0,
                    item_spacing: 12.0,
                    primary_sizing: minfigma_model::AxisSizing::Hug,
                    counter_sizing: minfigma_model::AxisSizing::Hug,
                    ..Default::default()
                };
                page.insert_node(frame, first_parent.as_deref());
                for nid in &node_ids {
                    let _ = reparent_node_in_page(page, nid, Some(&fid), None);
                }
                run_auto_layout_for_page(page);
                created_ids.push(fid);
            }
            Command::InstantiateComponent { component_id, x, y } => {
                let page = self
                    .document
                    .active_page_mut()
                    .ok_or_else(|| "Active page missing".to_string())?;
                let comp = page
                    .nodes
                    .get(&component_id)
                    .cloned()
                    .ok_or_else(|| "Component not found".to_string())?;
                let inst_id =
                    clone_subtree_with_target(page, &component_id, x - comp.x, y - comp.y)
                        .ok_or_else(|| "Failed to instantiate component".to_string())?;
                if let Some(inst) = page.nodes.get_mut(&inst_id) {
                    inst.kind = NodeKind::Instance;
                    inst.component_id = Some(component_id);
                    inst.name = format!("{} Instance", comp.name);
                }
                created_ids.push(inst_id);
            }
            Command::SwapInstance {
                instance_id,
                component_id,
            } => {
                let page = self
                    .document
                    .active_page_mut()
                    .ok_or_else(|| "Active page missing".to_string())?;
                let comp = page
                    .nodes
                    .get(&component_id)
                    .cloned()
                    .ok_or_else(|| "Component not found".to_string())?;
                let inst = page
                    .nodes
                    .get_mut(&instance_id)
                    .ok_or_else(|| "Instance not found".to_string())?;
                inst.component_id = Some(component_id);
                inst.fills = comp.fills;
                inst.strokes = comp.strokes;
                inst.corner_radii = comp.corner_radii;
                inst.effects = comp.effects;
                inst.variant_properties = comp.variant_properties;
                inst.name = format!("{} Instance", comp.name);
            }
            Command::DetachInstance { instance_id } => {
                let page = self
                    .document
                    .active_page_mut()
                    .ok_or_else(|| "Active page missing".to_string())?;
                let inst = page
                    .nodes
                    .get_mut(&instance_id)
                    .ok_or_else(|| "Instance not found".to_string())?;
                inst.kind = NodeKind::Frame;
                inst.component_id = None;
            }
            Command::ResetInstanceOverrides { instance_id } => {
                let page = self
                    .document
                    .active_page_mut()
                    .ok_or_else(|| "Active page missing".to_string())?;
                let comp_id = page
                    .nodes
                    .get(&instance_id)
                    .and_then(|n| n.component_id.clone())
                    .ok_or_else(|| "Instance has no main component".to_string())?;
                let comp = page
                    .nodes
                    .get(&comp_id)
                    .cloned()
                    .ok_or_else(|| "Main component missing".to_string())?;
                if let Some(inst) = page.nodes.get_mut(&instance_id) {
                    inst.width = comp.width;
                    inst.height = comp.height;
                    inst.fills = comp.fills;
                    inst.strokes = comp.strokes;
                    inst.corner_radii = comp.corner_radii;
                    inst.effects = comp.effects;
                    inst.opacity = comp.opacity;
                    inst.text = comp.text;
                    inst.text_style = comp.text_style;
                    inst.auto_layout = comp.auto_layout;
                }
            }
            Command::AddPage { name } => {
                let pid = new_id("page");
                let page = Page::new(pid.clone(), name);
                self.document.pages.push(page);
                self.document.active_page_id = pid;
            }
            Command::SetActivePage { page_id } => {
                if !self.document.pages.iter().any(|p| p.id == page_id) {
                    return Err(format!("Page '{page_id}' not found"));
                }
                self.document.active_page_id = page_id;
            }
            Command::RenamePage { page_id, name } => {
                let p = self
                    .document
                    .pages
                    .iter_mut()
                    .find(|p| p.id == page_id)
                    .ok_or_else(|| "Page not found".to_string())?;
                p.name = name;
            }
            Command::DeletePage { page_id } => {
                if self.document.pages.len() <= 1 {
                    return Err("Cannot delete the last page in a document".into());
                }
                self.document.pages.retain(|p| p.id != page_id);
                if self.document.active_page_id == page_id {
                    self.document.active_page_id = self.document.pages[0].id.clone();
                }
            }
            Command::SetPageBackground { color } => {
                let page = self
                    .document
                    .active_page_mut()
                    .ok_or_else(|| "Active page missing".to_string())?;
                page.background = color;
            }
            Command::SetPagePrototypeSettings { settings } => {
                let page = self
                    .document
                    .active_page_mut()
                    .ok_or_else(|| "Active page missing".to_string())?;
                page.prototype_settings = settings;
            }
            Command::AddVariableCollection { name } => {
                let cid = new_id("col");
                let mid = new_id("mode");
                self.document.collections.push(VariableCollection {
                    id: cid.clone(),
                    name,
                    modes: vec![VariableMode {
                        id: mid.clone(),
                        name: "Mode 1".to_string(),
                    }],
                    active_mode_id: mid,
                    variables: vec![],
                });
                created_ids.push(cid);
            }
            Command::RenameVariableCollection {
                collection_id,
                name,
            } => {
                let col = self
                    .document
                    .collections
                    .iter_mut()
                    .find(|c| c.id == collection_id)
                    .ok_or_else(|| "Collection not found".to_string())?;
                col.name = name;
            }
            Command::DeleteVariableCollection { collection_id } => {
                self.document.collections.retain(|c| c.id != collection_id);
            }
            Command::AddVariableMode {
                collection_id,
                name,
            } => {
                let col = self
                    .document
                    .collections
                    .iter_mut()
                    .find(|c| c.id == collection_id)
                    .ok_or_else(|| "Collection not found".to_string())?;
                let mid = new_id("mode");
                let fallback_mode = col.active_mode_id.clone();
                for v in &mut col.variables {
                    if let Some(val) = v.values_by_mode.get(&fallback_mode).cloned() {
                        v.values_by_mode.insert(mid.clone(), val);
                    }
                }
                col.modes.push(VariableMode {
                    id: mid.clone(),
                    name,
                });
                created_ids.push(mid);
            }
            Command::RenameVariableMode {
                collection_id,
                mode_id,
                name,
            } => {
                let col = self
                    .document
                    .collections
                    .iter_mut()
                    .find(|c| c.id == collection_id)
                    .ok_or_else(|| "Collection not found".to_string())?;
                let m = col
                    .modes
                    .iter_mut()
                    .find(|m| m.id == mode_id)
                    .ok_or_else(|| "Mode not found".to_string())?;
                m.name = name;
            }
            Command::DeleteVariableMode {
                collection_id,
                mode_id,
            } => {
                let col = self
                    .document
                    .collections
                    .iter_mut()
                    .find(|c| c.id == collection_id)
                    .ok_or_else(|| "Collection not found".to_string())?;
                if col.modes.len() <= 1 {
                    return Err("Collection must retain at least one mode".into());
                }
                col.modes.retain(|m| m.id != mode_id);
                for v in &mut col.variables {
                    v.values_by_mode.remove(&mode_id);
                }
                if col.active_mode_id == mode_id {
                    col.active_mode_id = col.modes[0].id.clone();
                }
            }
            Command::SetVariableMode {
                collection_id,
                mode_id,
            } => {
                let col = self
                    .document
                    .collections
                    .iter_mut()
                    .find(|c| c.id == collection_id)
                    .ok_or_else(|| "Collection not found".to_string())?;
                if !col.modes.iter().any(|m| m.id == mode_id) {
                    return Err("Mode not found in collection".into());
                }
                col.active_mode_id = mode_id;
            }
            Command::AddVariable {
                collection_id,
                name,
                value,
            } => {
                let col = self
                    .document
                    .collections
                    .iter_mut()
                    .find(|c| c.id == collection_id)
                    .ok_or_else(|| "Collection not found".to_string())?;
                let mut map = BTreeMap::new();
                for m in &col.modes {
                    map.insert(m.id.clone(), value.clone());
                }
                let vid = new_id("var");
                col.variables.push(Variable {
                    id: vid.clone(),
                    name,
                    values_by_mode: map,
                });
                created_ids.push(vid);
            }
            Command::RenameVariable {
                collection_id,
                variable_id,
                name,
            } => {
                let col = self
                    .document
                    .collections
                    .iter_mut()
                    .find(|c| c.id == collection_id)
                    .ok_or_else(|| "Collection not found".to_string())?;
                let var = col
                    .variables
                    .iter_mut()
                    .find(|v| v.id == variable_id)
                    .ok_or_else(|| "Variable not found".to_string())?;
                var.name = name;
            }
            Command::SetVariableValue {
                collection_id,
                variable_id,
                mode_id,
                value,
            } => {
                let col = self
                    .document
                    .collections
                    .iter_mut()
                    .find(|c| c.id == collection_id)
                    .ok_or_else(|| "Collection not found".to_string())?;
                let var = col
                    .variables
                    .iter_mut()
                    .find(|v| v.id == variable_id)
                    .ok_or_else(|| "Variable not found".to_string())?;
                var.values_by_mode.insert(mode_id, value);
            }
            Command::DeleteVariable {
                collection_id,
                variable_id,
            } => {
                let col = self
                    .document
                    .collections
                    .iter_mut()
                    .find(|c| c.id == collection_id)
                    .ok_or_else(|| "Collection not found".to_string())?;
                col.variables.retain(|v| v.id != variable_id);
            }
            Command::AddSharedStyle { name, kind } => {
                let sid = new_id("style");
                self.document.styles.push(SharedStyle {
                    id: sid.clone(),
                    name,
                    kind,
                });
                created_ids.push(sid);
            }
            Command::DeleteSharedStyle { style_id } => {
                self.document.styles.retain(|s| s.id != style_id);
            }
            Command::ApplySharedStyle { node_id, style_id } => {
                let style = self
                    .document
                    .styles
                    .iter()
                    .find(|s| s.id == style_id)
                    .cloned()
                    .ok_or_else(|| "Shared style not found".to_string())?;
                let page = self
                    .document
                    .active_page_mut()
                    .ok_or_else(|| "Active page missing".to_string())?;
                let node = page
                    .nodes
                    .get_mut(&node_id)
                    .ok_or_else(|| "Node not found".to_string())?;
                match style.kind {
                    SharedStyleKind::Color { paint } => {
                        node.fills = vec![paint];
                        node.applied_styles.fill_style_id = Some(style_id);
                    }
                    SharedStyleKind::Text { style: ts } => {
                        node.text_style = Some(ts);
                        node.applied_styles.text_style_id = Some(style_id);
                    }
                    SharedStyleKind::Effect { effects } => {
                        node.effects = effects;
                        node.applied_styles.effect_style_id = Some(style_id);
                    }
                }
            }
            Command::CreateVersionSnapshot { label, created_at } => {
                let mut snap_doc = self.document.clone();
                snap_doc.versions.clear();
                let snapshot_json = serde_json::to_string(&snap_doc).map_err(|e| e.to_string())?;
                let vid = new_id("ver");
                self.document.versions.insert(
                    0,
                    DocumentVersion {
                        id: vid.clone(),
                        label,
                        created_at,
                        snapshot_json,
                    },
                );
                if self.document.versions.len() > 30 {
                    self.document.versions.truncate(30);
                }
                created_ids.push(vid);
            }
            Command::RestoreVersionSnapshot { version_id } => {
                let ver = self
                    .document
                    .versions
                    .iter()
                    .find(|v| v.id == version_id)
                    .cloned()
                    .ok_or_else(|| "Version snapshot not found".to_string())?;
                let mut restored =
                    migrate_and_parse_document(&ver.snapshot_json).map_err(|e| e.to_string())?;
                restored.versions = self.document.versions.clone();
                for page in &mut restored.pages {
                    run_auto_layout_for_page(page);
                }
                self.document = restored;
            }
            Command::DeleteVersionSnapshot { version_id } => {
                self.document.versions.retain(|v| v.id != version_id);
            }
            Command::AddAsset { entry } => {
                let id = entry.id.clone();
                self.document.assets.insert(id.clone(), entry);
                created_ids.push(id);
            }
            Command::AddComment {
                x,
                y,
                node_id,
                text,
            } => {
                let page = self
                    .document
                    .active_page_mut()
                    .ok_or_else(|| "Active page missing".to_string())?;
                let tid = new_id("cmt");
                page.comments.push(CommentThread {
                    id: tid.clone(),
                    x,
                    y,
                    node_id,
                    resolved: false,
                    messages: vec![CommentMessage {
                        id: new_id("msg"),
                        author: "Local User".to_string(),
                        text,
                        created_at: "local".to_string(),
                    }],
                });
                created_ids.push(tid);
            }
            Command::ReplyComment { thread_id, text } => {
                let page = self
                    .document
                    .active_page_mut()
                    .ok_or_else(|| "Active page missing".to_string())?;
                let thread = page
                    .comments
                    .iter_mut()
                    .find(|c| c.id == thread_id)
                    .ok_or_else(|| "Comment thread not found".to_string())?;
                thread.messages.push(CommentMessage {
                    id: new_id("msg"),
                    author: "Local User".to_string(),
                    text,
                    created_at: "local".to_string(),
                });
            }
            Command::ResolveComment {
                thread_id,
                resolved,
            } => {
                let page = self
                    .document
                    .active_page_mut()
                    .ok_or_else(|| "Active page missing".to_string())?;
                let thread = page
                    .comments
                    .iter_mut()
                    .find(|c| c.id == thread_id)
                    .ok_or_else(|| "Comment thread not found".to_string())?;
                thread.resolved = resolved;
            }
            Command::DeleteComment { thread_id } => {
                let page = self
                    .document
                    .active_page_mut()
                    .ok_or_else(|| "Active page missing".to_string())?;
                page.comments.retain(|c| c.id != thread_id);
            }
            Command::RenameDocument { name } => {
                self.document.name = name;
            }
        }

        if record {
            self.dirty = true;
        }
        self.revision += 1;
        Ok(self.outcome(created_ids))
    }

    pub fn render_scene(&self, viewport: Viewport) -> RenderScene {
        let page = self
            .document
            .active_page()
            .expect("Document always has active page");
        compile_display_list(&self.document, page, viewport)
    }

    pub fn hit_test(&self, wx: f64, wy: f64) -> Option<NodeId> {
        let page = self.document.active_page()?;
        hit_test_point_ex(page, wx, wy, false, None, false)
    }

    pub fn hit_test_ex(
        &self,
        wx: f64,
        wy: f64,
        deep_select: bool,
        scope_id: Option<&str>,
    ) -> Option<NodeId> {
        let page = self.document.active_page()?;
        hit_test_point_ex(page, wx, wy, deep_select, scope_id, false)
    }

    pub fn find_drop_container(
        &self,
        wx: f64,
        wy: f64,
        exclude_ids: &[NodeId],
    ) -> Option<NodeId> {
        let page = self.document.active_page()?;
        find_drop_container(page, wx, wy, exclude_ids)
    }

    pub fn serialize_nodes_bundle(&self, node_ids: &[NodeId]) -> Result<String, String> {
        let page = self
            .document
            .active_page()
            .ok_or_else(|| "Active page missing".to_string())?;
        let transforms = compute_world_transforms(page);
        let mut bundles: Vec<Vec<Node>> = Vec::new();
        for root_id in node_ids {
            if let Some(root) = page.nodes.get(root_id) {
                let mut list = Vec::new();
                collect_subtree_nodes(page, root_id, &mut list);
                if let (Some(first), Some(t)) = (list.first_mut(), transforms.get(&root.id)) {
                    let tr = t.translation();
                    first.x = tr.x;
                    first.y = tr.y;
                    first.parent_id = None;
                }
                bundles.push(list);
            }
        }
        serde_json::to_string(&bundles).map_err(|e| e.to_string())
    }

    pub fn paste_nodes_bundle(
        &mut self,
        bundle_json: &str,
        offset_x: f64,
        offset_y: f64,
    ) -> Result<CommandOutcome, String> {
        let bundles: Vec<Vec<Node>> =
            serde_json::from_str(bundle_json).map_err(|e| e.to_string())?;
        self.push_undo_snapshot();
        let mut created_ids = Vec::new();
        let page = self
            .document
            .active_page_mut()
            .ok_or_else(|| "Active page missing".to_string())?;

        for group in bundles {
            if group.is_empty() {
                continue;
            }
            let mut id_map: HashMap<String, String> = HashMap::new();
            for n in &group {
                id_map.insert(n.id.clone(), new_id("node"));
            }
            let root_old_id = group[0].id.clone();
            for (idx, mut node) in group.into_iter().enumerate() {
                let new_nid = id_map[&node.id].clone();
                let new_pid = if idx == 0 {
                    None
                } else {
                    node.parent_id.as_ref().and_then(|p| id_map.get(p).cloned())
                };
                if idx == 0 {
                    node.x += offset_x;
                    node.y += offset_y;
                }
                node.id = new_nid.clone();
                node.children = vec![];
                page.insert_node(node, new_pid.as_deref());
                if idx == 0 {
                    created_ids.push(new_nid);
                }
            }
            let _ = root_old_id;
        }
        run_auto_layout_for_page(page);
        self.dirty = true;
        self.revision += 1;
        Ok(self.outcome(created_ids))
    }

    pub fn document_stats(&self) -> DocumentStats {
        let total_nodes: usize = self.document.pages.iter().map(|p| p.nodes.len()).sum();
        let active_page_nodes = self
            .document
            .active_page()
            .map(|p| p.nodes.len())
            .unwrap_or(0);
        let estimated_bytes = serde_json::to_vec(&self.document)
            .map(|v| v.len())
            .unwrap_or(0);
        DocumentStats {
            total_nodes,
            active_page_nodes,
            page_count: self.document.pages.len(),
            estimated_bytes,
        }
    }

    pub fn export_node_svg(&self, node_id: &str) -> Option<String> {
        let page = self.document.active_page()?;
        let node = page.nodes.get(node_id)?;
        let transforms = compute_world_transforms(page);
        let t = transforms.get(node_id).copied()?;
        let b = node_world_bounds(node, t);
        let w = b.width.max(1.0);
        let h = b.height.max(1.0);
        let mut out = format!(
            "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"{:.1} {:.1} {:.1} {:.1}\" width=\"{:.0}\" height=\"{:.0}\">\n",
            b.x, b.y, w, h, w, h
        );
        append_svg_node(&self.document, page, node_id, &transforms, &mut out, 1);
        out.push_str("</svg>\n");
        Some(out)
    }

    pub fn render_node_scene(&self, node_id: &str) -> Option<RenderScene> {
        let page = self.document.active_page()?;
        let node = page.nodes.get(node_id)?;
        let transforms = compute_world_transforms(page);
        let t = transforms.get(node_id).copied()?;
        let b = node_world_bounds(node, t);
        let mut isolated = Page::new(page.id.clone(), page.name.clone());
        isolated.background = Color::rgba(0.0, 0.0, 0.0, 0.0);
        fn copy_for_render(src: &Page, nid: &str, parent_id: Option<&str>, dst: &mut Page) {
            if let Some(n) = src.nodes.get(nid) {
                let mut cloned = n.clone();
                cloned.children = vec![];
                dst.insert_node(cloned, parent_id);
                for cid in &n.children {
                    copy_for_render(src, cid, Some(nid), dst);
                }
            }
        }
        copy_for_render(page, node_id, None, &mut isolated);
        let tr = t.translation();
        if let Some(root) = isolated.nodes.get_mut(node_id) {
            root.x = tr.x;
            root.y = tr.y;
            root.parent_id = None;
        }
        Some(compile_display_list(
            &self.document,
            &isolated,
            Viewport {
                x: b.x,
                y: b.y,
                width: b.width.max(1.0),
                height: b.height.max(1.0),
                zoom: 1.0,
            },
        ))
    }

    pub fn hit_test_box(&self, x: f64, y: f64, width: f64, height: f64) -> Vec<NodeId> {
        let Some(page) = self.document.active_page() else {
            return vec![];
        };
        hit_test_marquee(page, Bounds::from_xywh(x, y, width, height))
    }

    pub fn compute_snap(
        &self,
        moving_node_id: &str,
        proposed_x: f64,
        proposed_y: f64,
    ) -> SnapResultDto {
        let Some(page) = self.document.active_page() else {
            return SnapResultDto {
                dx: 0.0,
                dy: 0.0,
                guides: vec![],
            };
        };
        let Some(moving) = page.nodes.get(moving_node_id) else {
            return SnapResultDto {
                dx: 0.0,
                dy: 0.0,
                guides: vec![],
            };
        };
        let transforms = compute_world_transforms(page);
        let (parent_wx, parent_wy) = moving
            .parent_id
            .as_deref()
            .and_then(|pid| transforms.get(pid))
            .map(|t| {
                let tr = t.translation();
                (tr.x, tr.y)
            })
            .unwrap_or((0.0, 0.0));
        let moving_bounds = Bounds::from_xywh(
            parent_wx + proposed_x,
            parent_wy + proposed_y,
            moving.width,
            moving.height,
        );
        let mut candidates = Vec::new();
        for (id, node) in &page.nodes {
            if id == moving_node_id || !node.visible {
                continue;
            }
            if node.parent_id == moving.parent_id {
                if let Some(t) = transforms.get(id) {
                    candidates.push(node_world_bounds(node, *t));
                }
            }
        }
        let (dx, dy, guides) = compute_snap_guides(moving_bounds, &candidates, 6.0);
        SnapResultDto {
            dx,
            dy,
            guides: guides.into_iter().map(Into::into).collect(),
        }
    }

    pub fn inspect_node(&self, node_id: &str) -> Option<DevInspection> {
        let page = self.document.active_page()?;
        let node = page.nodes.get(node_id)?;
        let mut lines = Vec::new();
        let mut tokens = Vec::new();

        lines.push(format!("/* {} ({:?}) */", node.name, node.kind));
        lines.push(format!("width: {:.0}px;", node.width));
        lines.push(format!("height: {:.0}px;", node.height));
        if node.rotation_deg.abs() > 1e-3 {
            lines.push(format!("transform: rotate({:.1}deg);", node.rotation_deg));
        }
        if (node.opacity - 1.0).abs() > 1e-3 {
            lines.push(format!("opacity: {:.2};", node.opacity));
        }
        if node.corner_radii.top_left > 0.0
            || node.corner_radii.top_right > 0.0
            || node.corner_radii.bottom_right > 0.0
            || node.corner_radii.bottom_left > 0.0
        {
            lines.push(format!(
                "border-radius: {:.0}px {:.0}px {:.0}px {:.0}px;",
                node.corner_radii.top_left,
                node.corner_radii.top_right,
                node.corner_radii.bottom_right,
                node.corner_radii.bottom_left
            ));
        }

        for fill in &node.fills {
            match fill {
                Paint::Solid {
                    color,
                    variable_id,
                    visible: true,
                } => {
                    let resolved = variable_id
                        .as_deref()
                        .and_then(|vid| {
                            tokens.push(vid.to_string());
                            self.document.resolve_color_variable(vid)
                        })
                        .unwrap_or(*color);
                    let prop = if node.kind == NodeKind::Text {
                        "color"
                    } else {
                        "background"
                    };
                    lines.push(format!("{prop}: {};", resolved.to_hex()));
                }
                Paint::LinearGradient {
                    stops,
                    visible: true,
                    ..
                } => {
                    let s: Vec<String> = stops
                        .iter()
                        .map(|st| format!("{} {:.0}%", st.color.to_css_rgba(), st.offset * 100.0))
                        .collect();
                    lines.push(format!(
                        "background: linear-gradient(135deg, {});",
                        s.join(", ")
                    ));
                }
                _ => {}
            }
        }

        for stroke in &node.strokes {
            if !stroke.visible {
                continue;
            }
            if let Paint::Solid { color, .. } = &stroke.paint {
                lines.push(format!(
                    "border: {:.1}px solid {};",
                    stroke.weight,
                    color.to_hex()
                ));
            }
        }

        if let Some(ts) = &node.text_style {
            lines.push(format!("font-family: '{}', sans-serif;", ts.font_family));
            lines.push(format!("font-size: {:.0}px;", ts.font_size));
            lines.push(format!("font-weight: {};", ts.font_weight));
            lines.push(format!("line-height: {:.0}px;", ts.line_height));
            if ts.letter_spacing.abs() > 1e-3 {
                lines.push(format!("letter-spacing: {:.1}px;", ts.letter_spacing));
            }
            lines.push(format!(
                "text-align: {};",
                format!("{:?}", ts.text_align).to_lowercase()
            ));
        }

        if node.clip_content {
            lines.push("overflow: hidden;".into());
        }

        let mut shadows = Vec::new();
        for eff in &node.effects {
            match eff {
                Effect::DropShadow {
                    color,
                    offset_x,
                    offset_y,
                    blur,
                    spread,
                    visible: true,
                } => shadows.push(format!(
                    "{:.0}px {:.0}px {:.0}px {:.0}px {}",
                    offset_x,
                    offset_y,
                    blur,
                    spread,
                    color.to_css_rgba()
                )),
                Effect::InnerShadow {
                    color,
                    offset_x,
                    offset_y,
                    blur,
                    spread,
                    visible: true,
                } => shadows.push(format!(
                    "inset {:.0}px {:.0}px {:.0}px {:.0}px {}",
                    offset_x,
                    offset_y,
                    blur,
                    spread,
                    color.to_css_rgba()
                )),
                Effect::LayerBlur {
                    radius,
                    visible: true,
                } => lines.push(format!("filter: blur({:.0}px);", radius)),
                _ => {}
            }
        }
        if !shadows.is_empty() {
            lines.push(format!("box-shadow: {};", shadows.join(", ")));
        }

        if node.auto_layout.mode != AutoLayoutMode::None {
            lines.push("display: flex;".into());
            lines.push(format!(
                "flex-direction: {};",
                if node.auto_layout.mode == AutoLayoutMode::Horizontal {
                    "row"
                } else {
                    "column"
                }
            ));
            lines.push(format!("gap: {:.0}px;", node.auto_layout.item_spacing));
            lines.push(format!(
                "padding: {:.0}px {:.0}px {:.0}px {:.0}px;",
                node.auto_layout.padding_top,
                node.auto_layout.padding_right,
                node.auto_layout.padding_bottom,
                node.auto_layout.padding_left
            ));
        }

        Some(DevInspection {
            node_id: node.id.clone(),
            name: node.name.clone(),
            kind: node.kind,
            width: node.width,
            height: node.height,
            x: node.x,
            y: node.y,
            css: lines.join("\n"),
            tokens,
            ready_for_dev: node.dev.ready_for_dev,
        })
    }

    pub fn export_svg(&self, page_id: Option<&str>) -> String {
        let page = page_id
            .and_then(|id| self.document.pages.iter().find(|p| p.id == id))
            .or_else(|| self.document.active_page())
            .expect("Active page exists");

        let transforms = compute_world_transforms(page);
        let mut min_x = 0.0_f64;
        let mut min_y = 0.0_f64;
        let mut max_x = 1280.0_f64;
        let mut max_y = 800.0_f64;
        let mut has_bounds = false;

        for (id, node) in &page.nodes {
            if !node.visible {
                continue;
            }
            if let Some(t) = transforms.get(id) {
                let b = node_world_bounds(node, *t);
                if !has_bounds {
                    min_x = b.x;
                    min_y = b.y;
                    max_x = b.right();
                    max_y = b.bottom();
                    has_bounds = true;
                } else {
                    min_x = min_x.min(b.x);
                    min_y = min_y.min(b.y);
                    max_x = max_x.max(b.right());
                    max_y = max_y.max(b.bottom());
                }
            }
        }

        let vb_w = (max_x - min_x).max(100.0);
        let vb_h = (max_y - min_y).max(100.0);
        let mut out = format!(
            "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"{:.1} {:.1} {:.1} {:.1}\" width=\"{:.0}\" height=\"{:.0}\">\n",
            min_x, min_y, vb_w, vb_h, vb_w, vb_h
        );
        out.push_str(&format!(
            "  <rect x=\"{:.1}\" y=\"{:.1}\" width=\"{:.1}\" height=\"{:.1}\" fill=\"{}\" />\n",
            min_x,
            min_y,
            vb_w,
            vb_h,
            page.background.to_hex()
        ));

        for rid in &page.root_ids {
            append_svg_node(&self.document, page, rid, &transforms, &mut out, 1);
        }

        out.push_str("</svg>\n");
        out
    }

    pub fn export_tokens_json(&self) -> String {
        let mut root = serde_json::Map::new();
        for col in &self.document.collections {
            let mut col_obj = serde_json::Map::new();
            for var in &col.variables {
                if let Some(val) = var.values_by_mode.get(&col.active_mode_id) {
                    let entry = match val {
                        VariableValue::Color(c) => serde_json::json!({
                            "$type": "color",
                            "$value": c.to_hex()
                        }),
                        VariableValue::Number(n) => serde_json::json!({
                            "$type": "number",
                            "$value": n
                        }),
                        VariableValue::String(s) => serde_json::json!({
                            "$type": "string",
                            "$value": s
                        }),
                        VariableValue::Boolean(b) => serde_json::json!({
                            "$type": "boolean",
                            "$value": b
                        }),
                    };
                    col_obj.insert(var.name.clone(), entry);
                }
            }
            root.insert(col.name.clone(), serde_json::Value::Object(col_obj));
        }
        serde_json::to_string_pretty(&serde_json::Value::Object(root))
            .unwrap_or_else(|_| "{}".into())
    }
}

fn append_svg_node(
    doc: &Document,
    page: &Page,
    node_id: &str,
    transforms: &HashMap<NodeId, kurbo::Affine>,
    out: &mut String,
    depth: usize,
) {
    let Some(node) = page.nodes.get(node_id) else {
        return;
    };
    if !node.visible {
        return;
    }

    let world = transforms
        .get(node_id)
        .copied()
        .unwrap_or(kurbo::Affine::IDENTITY);
    let tr = world.translation();
    let indent = "  ".repeat(depth);

    let fill_attr = node
        .fills
        .iter()
        .find_map(|p| match p {
            Paint::Solid {
                color,
                variable_id,
                visible: true,
            } => Some(
                variable_id
                    .as_deref()
                    .and_then(|vid| doc.resolve_color_variable(vid))
                    .unwrap_or(*color)
                    .to_hex(),
            ),
            _ => None,
        })
        .unwrap_or_else(|| "none".to_string());

    let stroke_attr = node
        .strokes
        .iter()
        .find(|s| s.visible)
        .and_then(|s| match &s.paint {
            Paint::Solid { color, .. } => Some((color.to_hex(), s.weight)),
            _ => None,
        });

    let stroke_str = match stroke_attr {
        Some((col, w)) => format!("stroke=\"{}\" stroke-width=\"{:.1}\"", col, w),
        None => "stroke=\"none\"".to_string(),
    };

    if node.kind == NodeKind::Text {
        let ts = node.text_style.clone().unwrap_or_default();
        let content = escape_xml(node.text.as_deref().unwrap_or(""));
        out.push_str(&format!(
            "{indent}<text x=\"{:.1}\" y=\"{:.1}\" fill=\"{fill_attr}\" font-family=\"{}\" font-size=\"{:.1}\" font-weight=\"{}\" opacity=\"{:.2}\">{content}</text>\n",
            tr.x,
            tr.y + ts.font_size,
            escape_xml(&ts.font_family),
            ts.font_size,
            ts.font_weight,
            node.opacity
        ));
    } else if node.kind != NodeKind::Group {
        let path = node_to_bezpath(node);
        let d = path.to_svg();
        if !d.is_empty() {
            out.push_str(&format!(
                "{indent}<path d=\"{d}\" transform=\"translate({:.1} {:.1}) rotate({:.1} {:.1} {:.1})\" fill=\"{fill_attr}\" {stroke_str} opacity=\"{:.2}\" />\n",
                tr.x,
                tr.y,
                node.rotation_deg,
                node.width * 0.5,
                node.height * 0.5,
                node.opacity
            ));
        }
    }

    for cid in &node.children {
        append_svg_node(doc, page, cid, transforms, out, depth + 1);
    }
}

fn escape_xml(s: &str) -> String {
    s.replace('&', "&amp;")
        .replace('<', "&lt;")
        .replace('>', "&gt;")
        .replace('"', "&quot;")
}

fn apply_patch(node: &mut Node, patch: NodePatch) {
    if let Some(v) = patch.name {
        node.name = v;
    }
    if let Some(v) = patch.x {
        node.x = v;
    }
    if let Some(v) = patch.y {
        node.y = v;
    }
    if let Some(v) = patch.width {
        node.width = v.max(1.0);
    }
    if let Some(v) = patch.height {
        node.height = v.max(1.0);
    }
    if let Some(v) = patch.rotation_deg {
        node.rotation_deg = v;
    }
    if let Some(v) = patch.flip_x {
        node.flip_x = v;
    }
    if let Some(v) = patch.flip_y {
        node.flip_y = v;
    }
    if let Some(v) = patch.aspect_ratio_locked {
        node.aspect_ratio_locked = v;
    }
    if let Some(v) = patch.visible {
        node.visible = v;
    }
    if let Some(v) = patch.locked {
        node.locked = v;
    }
    if let Some(v) = patch.opacity {
        node.opacity = v.clamp(0.0, 1.0);
    }
    if let Some(v) = patch.blend_mode {
        node.blend_mode = v;
    }
    if let Some(v) = patch.clip_content {
        node.clip_content = v;
    }
    if let Some(v) = patch.corner_radii {
        node.corner_radii = v;
    }
    if let Some(v) = patch.fills {
        node.fills = v;
    }
    if let Some(v) = patch.strokes {
        node.strokes = v;
    }
    if let Some(v) = patch.effects {
        node.effects = v;
    }
    if let Some(v) = patch.constraints {
        node.constraints = v;
    }
    if let Some(v) = patch.auto_layout {
        node.auto_layout = v;
    }
    if let Some(v) = patch.child_layout {
        node.child_layout = v;
    }
    if let Some(v) = patch.text {
        node.text = Some(v);
    }
    if let Some(v) = patch.text_style {
        node.text_style = Some(v);
    }
    if let Some(v) = patch.text_auto_resize {
        node.text_auto_resize = v;
    }
    if let Some(v) = patch.text_decoration {
        node.text_decoration = v;
    }
    if let Some(v) = patch.image_scale_mode {
        node.image_scale_mode = v;
    }
    if let Some(v) = patch.vector_network {
        node.vector_network = Some(v);
    }
    if let Some(v) = patch.polygon_sides {
        node.polygon_sides = v.max(3);
    }
    if let Some(v) = patch.star_inner_ratio {
        node.star_inner_ratio = v.clamp(0.1, 0.95);
    }
    if let Some(v) = patch.variant_properties {
        node.variant_properties = v;
    }
    if let Some(v) = patch.bound_variables {
        node.bound_variables = v;
    }
    if let Some(v) = patch.applied_styles {
        node.applied_styles = v;
    }
    if let Some(v) = patch.interactions {
        node.interactions = v;
    }
    if let Some(v) = patch.dev {
        node.dev = v;
    }
    if let Some(v) = patch.connector_start_id {
        node.connector_start_id = v;
    }
    if let Some(v) = patch.connector_end_id {
        node.connector_end_id = v;
    }
    if let Some(v) = patch.presenter_notes {
        node.presenter_notes = Some(v);
    }
}

fn collect_subtree_nodes(page: &Page, root_id: &str, out: &mut Vec<Node>) {
    let Some(node) = page.nodes.get(root_id) else {
        return;
    };
    out.push(node.clone());
    for cid in &node.children {
        collect_subtree_nodes(page, cid, out);
    }
}

fn propagate_component_to_instances(doc: &mut Document, component_id: &str) {
    let mut comp_opt: Option<Node> = None;
    for p in &doc.pages {
        if let Some(c) = p.nodes.get(component_id) {
            comp_opt = Some(c.clone());
            break;
        }
    }
    let Some(comp) = comp_opt else {
        return;
    };
    for p in &mut doc.pages {
        let inst_ids: Vec<NodeId> = p
            .nodes
            .values()
            .filter(|n| n.kind == NodeKind::Instance && n.component_id.as_deref() == Some(component_id))
            .map(|n| n.id.clone())
            .collect();
        if inst_ids.is_empty() {
            continue;
        }
        for iid in inst_ids {
            if let Some(inst) = p.nodes.get_mut(&iid) {
                inst.fills = comp.fills.clone();
                inst.strokes = comp.strokes.clone();
                inst.effects = comp.effects.clone();
                inst.corner_radii = comp.corner_radii;
                inst.opacity = comp.opacity;
                inst.blend_mode = comp.blend_mode;
                inst.clip_content = comp.clip_content;
                inst.auto_layout = comp.auto_layout.clone();
                inst.text_style = comp.text_style.clone();
            }
        }
        run_auto_layout_for_page(p);
    }
}

fn remove_node_recursive(page: &mut Page, node_id: &str) {
    let Some(node) = page.nodes.remove(node_id) else {
        return;
    };
    if let Some(pid) = &node.parent_id {
        if let Some(parent) = page.nodes.get_mut(pid) {
            parent.children.retain(|id| id != node_id);
        }
    } else {
        page.root_ids.retain(|id| id != node_id);
    }
    for cid in node.children {
        remove_node_recursive(page, &cid);
    }
}

fn clone_subtree_in_page(page: &mut Page, root_id: &str, dx: f64, dy: f64) -> Option<NodeId> {
    let parent_id = page.nodes.get(root_id)?.parent_id.clone();
    clone_subtree_into(page, root_id, parent_id.as_deref(), dx, dy)
}

fn clone_subtree_with_target(page: &mut Page, root_id: &str, dx: f64, dy: f64) -> Option<NodeId> {
    clone_subtree_into(page, root_id, None, dx, dy)
}

fn clone_subtree_into(
    page: &mut Page,
    source_id: &str,
    target_parent: Option<&str>,
    dx: f64,
    dy: f64,
) -> Option<NodeId> {
    let src = page.nodes.get(source_id)?.clone();
    let new_node_id = new_id("node");
    let mut copy = src.clone();
    copy.id = new_node_id.clone();
    copy.children = vec![];
    copy.x += dx;
    copy.y += dy;
    page.insert_node(copy, target_parent);

    for cid in src.children {
        clone_subtree_into(page, &cid, Some(&new_node_id), 0.0, 0.0);
    }
    Some(new_node_id)
}

fn reparent_node_in_page(
    page: &mut Page,
    node_id: &str,
    new_parent_id: Option<&str>,
    index: Option<usize>,
) -> Result<(), String> {
    if Some(node_id) == new_parent_id {
        return Err("Cannot parent node to itself".into());
    }
    if let Some(npid) = new_parent_id {
        let mut cur = Some(npid);
        while let Some(id) = cur {
            if id == node_id {
                return Err("Cannot parent a node into its own descendant".into());
            }
            cur = page.nodes.get(id).and_then(|n| n.parent_id.as_deref());
        }
    }
    let old_parent = page
        .nodes
        .get(node_id)
        .ok_or_else(|| format!("Node '{node_id}' not found"))?
        .parent_id
        .clone();

    if let Some(opid) = old_parent {
        if let Some(op) = page.nodes.get_mut(&opid) {
            op.children.retain(|id| id != node_id);
        }
    } else {
        page.root_ids.retain(|id| id != node_id);
    }

    if let Some(npid) = new_parent_id {
        let np = page
            .nodes
            .get_mut(npid)
            .ok_or_else(|| format!("Parent '{npid}' not found"))?;
        let idx = index.unwrap_or(np.children.len()).min(np.children.len());
        np.children.insert(idx, node_id.to_string());
    } else {
        let idx = index
            .unwrap_or(page.root_ids.len())
            .min(page.root_ids.len());
        page.root_ids.insert(idx, node_id.to_string());
    }

    if let Some(n) = page.nodes.get_mut(node_id) {
        n.parent_id = new_parent_id.map(str::to_string);
    }
    Ok(())
}

fn reorder_node_in_page(
    page: &mut Page,
    node_id: &str,
    direction: ReorderDirection,
) -> Result<(), String> {
    let parent_id = page
        .nodes
        .get(node_id)
        .ok_or_else(|| format!("Node '{node_id}' not found"))?
        .parent_id
        .clone();

    let list = if let Some(pid) = parent_id {
        &mut page
            .nodes
            .get_mut(&pid)
            .ok_or_else(|| "Parent missing".to_string())?
            .children
    } else {
        &mut page.root_ids
    };

    let Some(pos) = list.iter().position(|id| id == node_id) else {
        return Err("Node not found in parent list".into());
    };
    let len = list.len();
    match direction {
        ReorderDirection::BringForward => {
            if pos + 1 < len {
                list.swap(pos, pos + 1);
            }
        }
        ReorderDirection::SendBackward => {
            if pos > 0 {
                list.swap(pos, pos - 1);
            }
        }
        ReorderDirection::BringToFront => {
            let id = list.remove(pos);
            list.push(id);
        }
        ReorderDirection::SendToBack => {
            let id = list.remove(pos);
            list.insert(0, id);
        }
    }
    Ok(())
}

fn align_nodes_in_page(page: &mut Page, node_ids: &[NodeId], align: AlignOp) {
    let nodes: Vec<Node> = node_ids
        .iter()
        .filter_map(|id| page.nodes.get(id).cloned())
        .collect();
    if nodes.len() < 2 {
        return;
    }

    let min_x = nodes.iter().map(|n| n.x).fold(f64::INFINITY, f64::min);
    let max_r = nodes
        .iter()
        .map(|n| n.x + n.width)
        .fold(f64::NEG_INFINITY, f64::max);
    let min_y = nodes.iter().map(|n| n.y).fold(f64::INFINITY, f64::min);
    let max_b = nodes
        .iter()
        .map(|n| n.y + n.height)
        .fold(f64::NEG_INFINITY, f64::max);
    let mid_x = (min_x + max_r) * 0.5;
    let mid_y = (min_y + max_b) * 0.5;

    for id in node_ids {
        if let Some(n) = page.nodes.get_mut(id) {
            match align {
                AlignOp::Left => n.x = min_x,
                AlignOp::CenterH => n.x = mid_x - n.width * 0.5,
                AlignOp::Right => n.x = max_r - n.width,
                AlignOp::Top => n.y = min_y,
                AlignOp::CenterV => n.y = mid_y - n.height * 0.5,
                AlignOp::Bottom => n.y = max_b - n.height,
            }
        }
    }
}

fn distribute_nodes_in_page(page: &mut Page, node_ids: &[NodeId], axis: DistributeOp) {
    let mut items: Vec<Node> = node_ids
        .iter()
        .filter_map(|id| page.nodes.get(id).cloned())
        .collect();
    if items.len() < 3 {
        return;
    }

    match axis {
        DistributeOp::Horizontal => {
            items.sort_by(|a, b| a.x.partial_cmp(&b.x).unwrap());
            let first_x = items.first().unwrap().x;
            let last_r = items.last().map(|n| n.x + n.width).unwrap();
            let total_w: f64 = items.iter().map(|n| n.width).sum();
            let gap = ((last_r - first_x) - total_w) / ((items.len() - 1) as f64);
            let mut cursor = first_x;
            for item in items {
                if let Some(n) = page.nodes.get_mut(&item.id) {
                    n.x = cursor;
                }
                cursor += item.width + gap;
            }
        }
        DistributeOp::Vertical => {
            items.sort_by(|a, b| a.y.partial_cmp(&b.y).unwrap());
            let first_y = items.first().unwrap().y;
            let last_b = items.last().map(|n| n.y + n.height).unwrap();
            let total_h: f64 = items.iter().map(|n| n.height).sum();
            let gap = ((last_b - first_y) - total_h) / ((items.len() - 1) as f64);
            let mut cursor = first_y;
            for item in items {
                if let Some(n) = page.nodes.get_mut(&item.id) {
                    n.y = cursor;
                }
                cursor += item.height + gap;
            }
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn undo_redo_and_save_roundtrip() {
        let mut eng = Engine::new_blank("Test Doc");
        let rect = Node::new(
            "r1".into(),
            "Box",
            NodeKind::Rectangle,
            10.0,
            20.0,
            120.0,
            60.0,
        );
        let out = eng
            .dispatch(Command::CreateNode {
                node: rect,
                parent_id: None,
            })
            .unwrap();
        assert!(out.can_undo);
        assert_eq!(eng.document.active_page().unwrap().nodes.len(), 1);

        let undone = eng.undo().unwrap();
        assert!(!undone.can_undo);
        assert!(undone.can_redo);
        assert_eq!(eng.document.active_page().unwrap().nodes.len(), 0);

        let redone = eng.redo().unwrap();
        assert!(redone.can_undo);
        assert_eq!(eng.document.active_page().unwrap().nodes.len(), 1);

        let tmp_dir = std::env::temp_dir().join(format!("minfigma_test_{}", new_id("t")));
        let path = tmp_dir.join("sample.minfigma");
        eng.save_file(Some(&path)).unwrap();
        let reopened = Engine::open_file(&path).unwrap();
        assert_eq!(reopened.document.name, "Test Doc");
        assert_eq!(reopened.document.active_page().unwrap().nodes.len(), 1);
        let _ = fs::remove_dir_all(tmp_dir);
    }

    #[test]
    fn starter_showcase_exports_svg_and_tokens_and_inspects_css() {
        let eng = Engine::new_starter();
        let svg = eng.export_svg(None);
        assert!(svg.starts_with("<svg "));
        assert!(svg.contains("</svg>"));

        let tokens = eng.export_tokens_json();
        assert!(tokens.contains("Theme Tokens"));
        assert!(tokens.contains("#7668F2"));

        let first_id = eng.document.active_page().unwrap().root_ids[0].clone();
        let css = eng.inspect_node(&first_id).unwrap();
        assert!(css.css.contains("width:"));
    }

    #[test]
    fn plugin_manifest_rejects_path_traversal() {
        let bad = r#"{"id":"x","name":"Bad","version":"1.0.0","entry":"../evil.js","permissions":["read_document"]}"#;
        assert!(validate_plugin_manifest(bad).is_err());

        let good = r#"{"id":"tokens-sync","name":"Tokens Sync","version":"0.1.0","entry":"index.js","permissions":["read_document"]}"#;
        assert!(validate_plugin_manifest(good).is_ok());
    }

    #[test]
    fn blank_document_starts_clean_without_demo_data() {
        let eng = Engine::new_blank("Clean Slate");
        assert_eq!(eng.document.name, "Clean Slate");
        assert_eq!(eng.document.pages.len(), 1);
        assert_eq!(eng.document.pages[0].nodes.len(), 0);
        assert!(eng.document.collections.is_empty());
        assert!(eng.document.styles.is_empty());
        assert!(eng.document.versions.is_empty());
    }

    #[test]
    fn batch_update_reparent_and_subtree_copy_paste_work() {
        let mut eng = Engine::new_blank("Ops");
        let frame = Node::new("f1".into(), "Frame", NodeKind::Frame, 100.0, 50.0, 300.0, 300.0);
        let r1 = Node::new("r1".into(), "Rect1", NodeKind::Rectangle, 120.0, 70.0, 60.0, 40.0);
        let r2 = Node::new("r2".into(), "Rect2", NodeKind::Rectangle, 200.0, 90.0, 60.0, 40.0);
        eng.dispatch(Command::CreateNode { node: frame, parent_id: None }).unwrap();
        eng.dispatch(Command::CreateNode { node: r1, parent_id: None }).unwrap();
        eng.dispatch(Command::CreateNode { node: r2, parent_id: None }).unwrap();

        // Reparent r1 into f1 preserving world coords -> local (20, 20)
        eng.dispatch(Command::ReparentKeepingWorld {
            node_id: "r1".into(),
            new_parent_id: Some("f1".into()),
            index: None,
        }).unwrap();
        let page = eng.document.active_page().unwrap();
        assert_eq!(page.nodes["r1"].parent_id.as_deref(), Some("f1"));
        assert!((page.nodes["r1"].x - 20.0).abs() < 1e-6);
        assert!((page.nodes["r1"].y - 20.0).abs() < 1e-6);

        // Copy & paste f1 bundle -> preserves child r1!
        let bundle = eng.serialize_nodes_bundle(&["f1".into()]).unwrap();
        let pasted = eng.paste_nodes_bundle(&bundle, 40.0, 40.0).unwrap();
        assert_eq!(pasted.created_ids.len(), 1);
        let pasted_frame = &eng.document.active_page().unwrap().nodes[&pasted.created_ids[0]];
        assert_eq!(pasted_frame.children.len(), 1);
    }

    #[test]
    fn components_variants_versions_and_scale_work() {
        let mut eng = Engine::new_blank("Systems");
        let mut c1 = Node::new("c1".into(), "Btn/Primary", NodeKind::Frame, 0.0, 0.0, 120.0, 40.0);
        c1.corner_radii = CornerRadii::uniform(8.0);
        eng.dispatch(Command::CreateNode { node: c1, parent_id: None }).unwrap();
        eng.dispatch(Command::CreateComponent { node_id: "c1".into() }).unwrap();
        let inst_out = eng.dispatch(Command::InstantiateComponent {
            component_id: "c1".into(),
            x: 200.0,
            y: 0.0,
        }).unwrap();
        let inst_id = inst_out.created_ids[0].clone();

        // Override instance width, then reset
        eng.dispatch(Command::UpdateNode {
            node_id: inst_id.clone(),
            patch: NodePatch { width: Some(180.0), ..Default::default() },
            record_history: true,
        }).unwrap();
        assert_eq!(eng.document.active_page().unwrap().nodes[&inst_id].width, 180.0);
        eng.dispatch(Command::ResetInstanceOverrides { instance_id: inst_id.clone() }).unwrap();
        assert_eq!(eng.document.active_page().unwrap().nodes[&inst_id].width, 120.0);

        // Detach instance
        eng.dispatch(Command::DetachInstance { instance_id: inst_id.clone() }).unwrap();
        assert_eq!(eng.document.active_page().unwrap().nodes[&inst_id].kind, NodeKind::Frame);
        assert!(eng.document.active_page().unwrap().nodes[&inst_id].component_id.is_none());

        // Version snapshot & restore
        let snap = eng.dispatch(Command::CreateVersionSnapshot {
            label: "v1 checkpoint".into(),
            created_at: "2026-12-26T00:00:00Z".into(),
        }).unwrap();
        let ver_id = snap.created_ids[0].clone();
        eng.dispatch(Command::DeleteNodes { node_ids: vec![inst_id.clone()] }).unwrap();
        assert!(eng.document.active_page().unwrap().nodes.get(&inst_id).is_none());
        eng.dispatch(Command::RestoreVersionSnapshot { version_id: ver_id }).unwrap();
        assert!(eng.document.active_page().unwrap().nodes.get(&inst_id).is_some());

        // Scale node
        eng.dispatch(Command::ScaleNodes {
            node_ids: vec!["c1".into()],
            scale: 2.0,
            anchor_x: 0.0,
            anchor_y: 0.0,
        }).unwrap();
        assert_eq!(eng.document.active_page().unwrap().nodes["c1"].width, 240.0);
        assert_eq!(eng.document.active_page().unwrap().nodes["c1"].corner_radii.top_left, 16.0);
    }

    #[test]
    fn wrap_auto_layout_component_propagation_and_child_snap_work() {
        let mut eng = Engine::new_blank("Layout & Comp");
        let r1 = Node::new("r1".into(), "A", NodeKind::Rectangle, 100.0, 100.0, 80.0, 40.0);
        let r2 = Node::new("r2".into(), "B", NodeKind::Rectangle, 200.0, 100.0, 80.0, 40.0);
        eng.dispatch(Command::CreateNode { node: r1, parent_id: None }).unwrap();
        eng.dispatch(Command::CreateNode { node: r2, parent_id: None }).unwrap();

        // Shift+A wraps r1 & r2 into Horizontal Auto Layout frame
        let al = eng.dispatch(Command::WrapInAutoLayout {
            node_ids: vec!["r1".into(), "r2".into()],
        }).unwrap();
        let frame_id = al.created_ids[0].clone();
        let frame = &eng.document.active_page().unwrap().nodes[&frame_id];
        assert_eq!(frame.auto_layout.mode, AutoLayoutMode::Horizontal);
        assert_eq!(frame.children.len(), 2);

        // Snap test inside parent frame: child r2 proposed near r1's x (12.0) snaps to 12.0
        let snap = eng.compute_snap("r2", 14.0, 12.0);
        assert!((snap.dx - (-2.0)).abs() < 1e-6);

        // Component propagation to instance
        eng.dispatch(Command::CreateComponent { node_id: frame_id.clone() }).unwrap();
        let inst_out = eng.dispatch(Command::InstantiateComponent {
            component_id: frame_id.clone(),
            x: 400.0,
            y: 100.0,
        }).unwrap();
        let inst_id = inst_out.created_ids[0].clone();
        eng.dispatch(Command::UpdateNode {
            node_id: frame_id.clone(),
            patch: NodePatch {
                corner_radii: Some(CornerRadii::uniform(18.0)),
                ..Default::default()
            },
            record_history: true,
        }).unwrap();
        assert_eq!(
            eng.document.active_page().unwrap().nodes[&inst_id].corner_radii.top_left,
            18.0
        );
        assert!(eng.render_node_scene(&inst_id).is_some());
    }
}
