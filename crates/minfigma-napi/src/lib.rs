use minfigma_core::{Command, Engine, validate_plugin_manifest};
use minfigma_render::Viewport;
use napi::bindgen_prelude::*;
use napi_derive::napi;
use serde_json::json;
use std::path::Path;
use std::sync::Mutex;

#[napi]
pub struct NativeStudio {
    engine: Mutex<Engine>,
}

#[napi]
impl NativeStudio {
    #[napi(constructor)]
    pub fn new() -> Self {
        Self {
            engine: Mutex::new(Engine::new_blank("Untitled")),
        }
    }

    #[napi]
    pub fn reset_blank(&self, name: String) -> Result<String> {
        let mut eng = self
            .engine
            .lock()
            .map_err(|e| Error::from_reason(e.to_string()))?;
        *eng = Engine::new_blank(&name);
        state_json(&eng)
    }

    #[napi]
    pub fn reset_starter(&self) -> Result<String> {
        let mut eng = self
            .engine
            .lock()
            .map_err(|e| Error::from_reason(e.to_string()))?;
        *eng = Engine::new_starter();
        state_json(&eng)
    }

    #[napi]
    pub fn open_file(&self, file_path: String) -> Result<String> {
        let opened = Engine::open_file(Path::new(&file_path))
            .map_err(|e| Error::from_reason(e.to_string()))?;
        let mut eng = self
            .engine
            .lock()
            .map_err(|e| Error::from_reason(e.to_string()))?;
        *eng = opened;
        state_json(&eng)
    }

    #[napi]
    pub fn save_file(&self, file_path: Option<String>) -> Result<String> {
        let mut eng = self
            .engine
            .lock()
            .map_err(|e| Error::from_reason(e.to_string()))?;
        let saved = eng
            .save_file(file_path.as_deref().map(Path::new))
            .map_err(Error::from_reason)?;
        Ok(json!({
            "savedPath": saved.to_string_lossy(),
            "dirty": eng.dirty,
        })
        .to_string())
    }

    #[napi]
    pub fn write_recovery(&self, recovery_path: String) -> Result<bool> {
        let eng = self
            .engine
            .lock()
            .map_err(|e| Error::from_reason(e.to_string()))?;
        eng.write_recovery_snapshot(Path::new(&recovery_path))
            .map_err(Error::from_reason)?;
        Ok(true)
    }

    #[napi]
    pub fn get_state_json(&self) -> Result<String> {
        let eng = self
            .engine
            .lock()
            .map_err(|e| Error::from_reason(e.to_string()))?;
        state_json(&eng)
    }

    #[napi]
    pub fn get_light_state_json(&self) -> Result<String> {
        let eng = self
            .engine
            .lock()
            .map_err(|e| Error::from_reason(e.to_string()))?;
        light_state_json(&eng)
    }

    #[napi]
    pub fn get_assets_json(&self) -> Result<String> {
        let eng = self
            .engine
            .lock()
            .map_err(|e| Error::from_reason(e.to_string()))?;
        serde_json::to_string(&eng.document.assets).map_err(|e| Error::from_reason(e.to_string()))
    }

    #[napi]
    pub fn dispatch_json(&self, command_json: String) -> Result<String> {
        let cmd: Command =
            serde_json::from_str(&command_json).map_err(|e| Error::from_reason(e.to_string()))?;
        let mut eng = self
            .engine
            .lock()
            .map_err(|e| Error::from_reason(e.to_string()))?;
        let outcome = eng.dispatch(cmd).map_err(Error::from_reason)?;
        serde_json::to_string(&outcome).map_err(|e| Error::from_reason(e.to_string()))
    }

    #[napi]
    pub fn push_checkpoint(&self) -> Result<bool> {
        let mut eng = self
            .engine
            .lock()
            .map_err(|e| Error::from_reason(e.to_string()))?;
        eng.push_checkpoint();
        Ok(true)
    }

    #[napi]
    pub fn undo(&self) -> Result<Option<String>> {
        let mut eng = self
            .engine
            .lock()
            .map_err(|e| Error::from_reason(e.to_string()))?;
        match eng.undo() {
            Some(out) => Ok(Some(
                serde_json::to_string(&out).map_err(|e| Error::from_reason(e.to_string()))?,
            )),
            None => Ok(None),
        }
    }

    #[napi]
    pub fn redo(&self) -> Result<Option<String>> {
        let mut eng = self
            .engine
            .lock()
            .map_err(|e| Error::from_reason(e.to_string()))?;
        match eng.redo() {
            Some(out) => Ok(Some(
                serde_json::to_string(&out).map_err(|e| Error::from_reason(e.to_string()))?,
            )),
            None => Ok(None),
        }
    }

    #[napi]
    pub fn render_scene_json(
        &self,
        x: f64,
        y: f64,
        width: f64,
        height: f64,
        zoom: f64,
    ) -> Result<String> {
        let eng = self
            .engine
            .lock()
            .map_err(|e| Error::from_reason(e.to_string()))?;
        let scene = eng.render_scene(Viewport {
            x,
            y,
            width,
            height,
            zoom,
        });
        serde_json::to_string(&scene).map_err(|e| Error::from_reason(e.to_string()))
    }

    #[napi]
    pub fn hit_test(&self, wx: f64, wy: f64) -> Result<Option<String>> {
        let eng = self
            .engine
            .lock()
            .map_err(|e| Error::from_reason(e.to_string()))?;
        Ok(eng.hit_test(wx, wy))
    }

    #[napi]
    pub fn hit_test_ex(
        &self,
        wx: f64,
        wy: f64,
        deep_select: bool,
        scope_id: Option<String>,
    ) -> Result<Option<String>> {
        let eng = self
            .engine
            .lock()
            .map_err(|e| Error::from_reason(e.to_string()))?;
        Ok(eng.hit_test_ex(wx, wy, deep_select, scope_id.as_deref()))
    }

    #[napi]
    pub fn find_drop_container(
        &self,
        wx: f64,
        wy: f64,
        exclude_ids: Vec<String>,
    ) -> Result<Option<String>> {
        let eng = self
            .engine
            .lock()
            .map_err(|e| Error::from_reason(e.to_string()))?;
        Ok(eng.find_drop_container(wx, wy, &exclude_ids))
    }

    #[napi]
    pub fn serialize_nodes_bundle(&self, node_ids: Vec<String>) -> Result<String> {
        let eng = self
            .engine
            .lock()
            .map_err(|e| Error::from_reason(e.to_string()))?;
        eng.serialize_nodes_bundle(&node_ids)
            .map_err(Error::from_reason)
    }

    #[napi]
    pub fn paste_nodes_bundle(
        &self,
        bundle_json: String,
        offset_x: f64,
        offset_y: f64,
    ) -> Result<String> {
        let mut eng = self
            .engine
            .lock()
            .map_err(|e| Error::from_reason(e.to_string()))?;
        let outcome = eng
            .paste_nodes_bundle(&bundle_json, offset_x, offset_y)
            .map_err(Error::from_reason)?;
        serde_json::to_string(&outcome).map_err(|e| Error::from_reason(e.to_string()))
    }

    #[napi]
    pub fn export_node_svg(&self, node_id: String) -> Result<Option<String>> {
        let eng = self
            .engine
            .lock()
            .map_err(|e| Error::from_reason(e.to_string()))?;
        Ok(eng.export_node_svg(&node_id))
    }

    #[napi]
    pub fn render_node_scene_json(&self, node_id: String) -> Result<Option<String>> {
        let eng = self
            .engine
            .lock()
            .map_err(|e| Error::from_reason(e.to_string()))?;
        match eng.render_node_scene(&node_id) {
            Some(scene) => Ok(Some(
                serde_json::to_string(&scene).map_err(|e| Error::from_reason(e.to_string()))?,
            )),
            None => Ok(None),
        }
    }

    #[napi]
    pub fn hit_test_box(&self, x: f64, y: f64, width: f64, height: f64) -> Result<Vec<String>> {
        let eng = self
            .engine
            .lock()
            .map_err(|e| Error::from_reason(e.to_string()))?;
        Ok(eng.hit_test_box(x, y, width, height))
    }

    #[napi]
    pub fn compute_snap_json(&self, node_id: String, x: f64, y: f64) -> Result<String> {
        let eng = self
            .engine
            .lock()
            .map_err(|e| Error::from_reason(e.to_string()))?;
        let snap = eng.compute_snap(&node_id, x, y);
        serde_json::to_string(&snap).map_err(|e| Error::from_reason(e.to_string()))
    }

    #[napi]
    pub fn inspect_node_json(&self, node_id: String) -> Result<Option<String>> {
        let eng = self
            .engine
            .lock()
            .map_err(|e| Error::from_reason(e.to_string()))?;
        match eng.inspect_node(&node_id) {
            Some(insp) => Ok(Some(
                serde_json::to_string(&insp).map_err(|e| Error::from_reason(e.to_string()))?,
            )),
            None => Ok(None),
        }
    }

    #[napi]
    pub fn export_svg(&self, page_id: Option<String>) -> Result<String> {
        let eng = self
            .engine
            .lock()
            .map_err(|e| Error::from_reason(e.to_string()))?;
        Ok(eng.export_svg(page_id.as_deref()))
    }

    #[napi]
    pub fn export_tokens_json(&self) -> Result<String> {
        let eng = self
            .engine
            .lock()
            .map_err(|e| Error::from_reason(e.to_string()))?;
        Ok(eng.export_tokens_json())
    }

    #[napi]
    pub fn validate_plugin_manifest_json(&self, raw: String) -> Result<String> {
        let manifest = validate_plugin_manifest(&raw).map_err(Error::from_reason)?;
        serde_json::to_string(&manifest).map_err(|e| Error::from_reason(e.to_string()))
    }
}

fn state_json(eng: &Engine) -> Result<String> {
    let stats = eng.document_stats();
    serde_json::to_string(&json!({
        "document": eng.document,
        "filePath": eng.file_path.as_ref().map(|p| p.to_string_lossy().to_string()),
        "dirty": eng.dirty,
        "revision": eng.revision,
        "stats": stats,
    }))
    .map_err(|e| Error::from_reason(e.to_string()))
}

fn light_state_json(eng: &Engine) -> Result<String> {
    let stats = eng.document_stats();
    let mut doc_val = serde_json::to_value(&eng.document).map_err(|e| Error::from_reason(e.to_string()))?;
    if let Some(obj) = doc_val.as_object_mut() {
        obj.remove("assets");
    }
    serde_json::to_string(&json!({
        "document": doc_val,
        "filePath": eng.file_path.as_ref().map(|p| p.to_string_lossy().to_string()),
        "dirty": eng.dirty,
        "revision": eng.revision,
        "stats": stats,
    }))
    .map_err(|e| Error::from_reason(e.to_string()))
}
