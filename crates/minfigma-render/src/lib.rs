use minfigma_geom::{
    Bounds, compute_world_transforms, flatten_segment, node_world_bounds, regular_polygon_points,
    star_points,
};
use minfigma_model::{
    BlendMode, Color, CornerRadii, Document, Effect, GradientStop, ImageScaleMode, Node, NodeId,
    NodeKind, Page, Paint, StrokeAlign, StrokeCap, StrokeJoin, TextAutoResize, TextDecoration,
    TextStyle,
};
use serde::{Deserialize, Serialize};
use std::collections::HashMap;

#[derive(Debug, Clone, Copy, Serialize, Deserialize)]
pub struct Viewport {
    pub x: f64,
    pub y: f64,
    pub width: f64,
    pub height: f64,
    pub zoom: f64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(tag = "kind", rename_all = "SCREAMING_SNAKE_CASE")]
pub enum ResolvedPaint {
    Solid {
        css: String,
    },
    LinearGradient {
        start: [f64; 2],
        end: [f64; 2],
        stops: Vec<(f64, String)>,
    },
    RadialGradient {
        center: [f64; 2],
        radius: f64,
        stops: Vec<(f64, String)>,
    },
    Image {
        asset_id: String,
    },
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ResolvedStroke {
    pub paint: ResolvedPaint,
    pub weight: f64,
    pub align: StrokeAlign,
    pub cap: StrokeCap,
    pub join: StrokeJoin,
    pub dash_pattern: Vec<f64>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ResolvedShadow {
    pub css: String,
    pub offset_x: f64,
    pub offset_y: f64,
    pub blur: f64,
    pub spread: f64,
    pub inner: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(tag = "shape", rename_all = "SCREAMING_SNAKE_CASE")]
pub enum RenderGeometry {
    Rect {
        radii: CornerRadii,
    },
    Ellipse,
    Line {
        arrow_end: bool,
    },
    Polygon {
        points: Vec<[f64; 2]>,
    },
    PolylineSet {
        polylines: Vec<Vec<[f64; 2]>>,
        closed_loops: Vec<Vec<[f64; 2]>>,
    },
    Connector {
        start: [f64; 2],
        end: [f64; 2],
    },
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(tag = "op", rename_all = "SCREAMING_SNAKE_CASE")]
pub enum RenderCommand {
    PushClip {
        node_id: NodeId,
        x: f64,
        y: f64,
        width: f64,
        height: f64,
        rotation_deg: f64,
        radii: CornerRadii,
    },
    PopClip,
    DrawNode {
        node_id: NodeId,
        name: String,
        node_kind: NodeKind,
        x: f64,
        y: f64,
        width: f64,
        height: f64,
        rotation_deg: f64,
        flip_x: bool,
        flip_y: bool,
        opacity: f64,
        blend_mode: BlendMode,
        blur_px: f64,
        fills: Vec<ResolvedPaint>,
        strokes: Vec<ResolvedStroke>,
        shadows: Vec<ResolvedShadow>,
        geometry: RenderGeometry,
        text: Option<String>,
        text_style: Option<TextStyle>,
        text_auto_resize: TextAutoResize,
        text_decoration: TextDecoration,
        image_scale_mode: ImageScaleMode,
        is_frame_label: bool,
        frame_label_color: String,
    },
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct RenderStats {
    pub total_nodes: usize,
    pub drawn_nodes: usize,
    pub culled_nodes: usize,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct RenderScene {
    pub page_id: String,
    pub background_css: String,
    pub commands: Vec<RenderCommand>,
    pub stats: RenderStats,
}

pub fn compile_display_list(doc: &Document, page: &Page, viewport: Viewport) -> RenderScene {
    let view_world = Bounds::from_xywh(
        viewport.x - 64.0 / viewport.zoom.max(0.05),
        viewport.y - 64.0 / viewport.zoom.max(0.05),
        (viewport.width + 128.0) / viewport.zoom.max(0.05),
        (viewport.height + 128.0) / viewport.zoom.max(0.05),
    );

    let transforms = compute_world_transforms(page);
    let mut commands = Vec::new();
    let mut stats = RenderStats {
        total_nodes: page.nodes.len(),
        drawn_nodes: 0,
        culled_nodes: 0,
    };

    for root_id in &page.root_ids {
        emit_subtree(
            doc,
            page,
            root_id,
            view_world,
            &transforms,
            &mut commands,
            &mut stats,
        );
    }

    RenderScene {
        page_id: page.id.clone(),
        background_css: page.background.to_css_rgba(),
        commands,
        stats,
    }
}

fn emit_subtree(
    doc: &Document,
    page: &Page,
    node_id: &str,
    view_world: Bounds,
    transforms: &HashMap<NodeId, kurbo::Affine>,
    commands: &mut Vec<RenderCommand>,
    stats: &mut RenderStats,
) {
    let Some(node) = page.nodes.get(node_id) else {
        return;
    };
    if !node.visible {
        stats.culled_nodes += 1;
        return;
    }

    let world = transforms
        .get(node_id)
        .copied()
        .unwrap_or(kurbo::Affine::IDENTITY);
    let world_bounds = node_world_bounds(node, world);

    // Connectors can span outside their own nominal w/h, so don't cull connectors aggressively.
    let in_view = node.kind == NodeKind::Connector || world_bounds.intersects(&view_world);
    if !in_view {
        stats.culled_nodes += 1;
        return;
    }

    let translation = world.translation();
    let world_x = translation.x;
    let world_y = translation.y;

    let mut blur_px = 0.0;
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
            } => shadows.push(ResolvedShadow {
                css: color.to_css_rgba(),
                offset_x: *offset_x,
                offset_y: *offset_y,
                blur: *blur,
                spread: *spread,
                inner: false,
            }),
            Effect::InnerShadow {
                color,
                offset_x,
                offset_y,
                blur,
                spread,
                visible: true,
            } => shadows.push(ResolvedShadow {
                css: color.to_css_rgba(),
                offset_x: *offset_x,
                offset_y: *offset_y,
                blur: *blur,
                spread: *spread,
                inner: true,
            }),
            Effect::LayerBlur {
                radius,
                visible: true,
            } => blur_px = (*radius).max(0.0),
            _ => {}
        }
    }

    let fills: Vec<ResolvedPaint> = node
        .fills
        .iter()
        .filter_map(|p| resolve_paint(doc, p))
        .collect();

    let strokes: Vec<ResolvedStroke> = node
        .strokes
        .iter()
        .filter(|s| s.visible)
        .filter_map(|s| {
            resolve_paint(doc, &s.paint).map(|paint| ResolvedStroke {
                paint,
                weight: s.weight,
                align: s.align,
                cap: s.cap,
                join: s.join,
                dash_pattern: s.dash_pattern.clone(),
            })
        })
        .collect();

    let mut effective_node = node.clone();
    if let Some(vid) = node.bound_variables.get("corner_radius") {
        if let Some(r) = doc.resolve_number_variable(vid) {
            effective_node.corner_radii = CornerRadii::uniform(r.max(0.0));
        }
    }
    let resolved_opacity = node
        .bound_variables
        .get("opacity")
        .and_then(|vid| doc.resolve_number_variable(vid))
        .map(|v| (v / 100.0).clamp(0.0, 1.0))
        .unwrap_or(node.opacity);
    let resolved_text = node
        .bound_variables
        .get("text")
        .and_then(|vid| doc.resolve_string_variable(vid))
        .map(|s| s.to_string())
        .or_else(|| node.text.clone());

    let geometry = build_render_geometry(page, &effective_node, transforms);

    let is_container = matches!(
        node.kind,
        NodeKind::Frame
            | NodeKind::Section
            | NodeKind::Slice
            | NodeKind::Component
            | NodeKind::ComponentSet
            | NodeKind::Instance
            | NodeKind::Slide
    );

    let frame_label_color = match node.kind {
        NodeKind::Component | NodeKind::ComponentSet | NodeKind::Instance => "#8B80FF".to_string(),
        NodeKind::Slide => "#E6A94A".to_string(),
        NodeKind::Slice => "#35B881".to_string(),
        NodeKind::Section => "#C2C3CE".to_string(),
        _ => "#9294A3".to_string(),
    };

    commands.push(RenderCommand::DrawNode {
        node_id: node.id.clone(),
        name: node.name.clone(),
        node_kind: node.kind,
        x: world_x,
        y: world_y,
        width: node.width,
        height: node.height,
        rotation_deg: node.rotation_deg,
        flip_x: node.flip_x,
        flip_y: node.flip_y,
        opacity: resolved_opacity,
        blend_mode: node.blend_mode,
        blur_px,
        fills,
        strokes,
        shadows,
        geometry,
        text: resolved_text,
        text_style: node.text_style.clone(),
        text_auto_resize: node.text_auto_resize,
        text_decoration: node.text_decoration,
        image_scale_mode: node.image_scale_mode,
        is_frame_label: is_container && node.parent_id.is_none(),
        frame_label_color,
    });
    stats.drawn_nodes += 1;

    let pushed_clip = node.clip_content && !node.children.is_empty();
    if pushed_clip {
        commands.push(RenderCommand::PushClip {
            node_id: node.id.clone(),
            x: world_x,
            y: world_y,
            width: node.width,
            height: node.height,
            rotation_deg: node.rotation_deg,
            radii: effective_node.corner_radii,
        });
    }

    for cid in &node.children {
        emit_subtree(doc, page, cid, view_world, transforms, commands, stats);
    }

    if pushed_clip {
        commands.push(RenderCommand::PopClip);
    }
}

fn build_render_geometry(
    page: &Page,
    node: &Node,
    transforms: &HashMap<NodeId, kurbo::Affine>,
) -> RenderGeometry {
    match node.kind {
        NodeKind::Ellipse => RenderGeometry::Ellipse,
        NodeKind::Line => RenderGeometry::Line { arrow_end: false },
        NodeKind::Arrow => RenderGeometry::Line { arrow_end: true },
        NodeKind::Polygon => RenderGeometry::Polygon {
            points: regular_polygon_points(node.polygon_sides, node.width, node.height),
        },
        NodeKind::Star => RenderGeometry::Polygon {
            points: star_points(
                node.polygon_sides.max(5),
                node.star_inner_ratio,
                node.width,
                node.height,
            ),
        },
        NodeKind::Vector => {
            let mut polylines = Vec::new();
            let mut closed_loops = Vec::new();
            if let Some(net) = &node.vector_network {
                for seg in &net.segments {
                    let pts = flatten_segment(net, seg, 0.25);
                    if pts.len() >= 2 {
                        polylines.push(pts);
                    }
                }
                for reg in &net.regions {
                    for lp in &reg.loops {
                        let mut pts: Vec<[f64; 2]> = Vec::new();
                        for window_idx in 0..lp.len() {
                            let a = lp[window_idx];
                            let b = lp[(window_idx + 1) % lp.len()];
                            if let Some(seg) =
                                net.segments.iter().find(|s| s.start == a && s.end == b)
                            {
                                let seg_pts = flatten_segment(net, seg, 0.25);
                                if !seg_pts.is_empty() {
                                    pts.extend_from_slice(
                                        &seg_pts[..seg_pts.len().saturating_sub(1)],
                                    );
                                }
                            } else if let Some(seg) =
                                net.segments.iter().find(|s| s.start == b && s.end == a)
                            {
                                let mut seg_pts = flatten_segment(net, seg, 0.25);
                                seg_pts.reverse();
                                if !seg_pts.is_empty() {
                                    pts.extend_from_slice(
                                        &seg_pts[..seg_pts.len().saturating_sub(1)],
                                    );
                                }
                            } else if let Some(v) = net.vertices.get(a) {
                                pts.push([v.x, v.y]);
                            }
                        }
                        if pts.len() >= 3 {
                            closed_loops.push(pts);
                        }
                    }
                }
            }
            RenderGeometry::PolylineSet {
                polylines,
                closed_loops,
            }
        }
        NodeKind::Connector => {
            let mut start = [node.x, node.y];
            let mut end = [node.x + node.width, node.y + node.height];
            let start_bounds = node
                .connector_start_id
                .as_deref()
                .and_then(|sid| Some((page.nodes.get(sid)?, transforms.get(sid)?)))
                .map(|(sn, st)| node_world_bounds(sn, *st));
            let end_bounds = node
                .connector_end_id
                .as_deref()
                .and_then(|eid| Some((page.nodes.get(eid)?, transforms.get(eid)?)))
                .map(|(en, et)| node_world_bounds(en, *et));

            match (start_bounds, end_bounds) {
                (Some(sb), Some(eb)) => {
                    if eb.x > sb.right() {
                        start = [sb.right(), sb.center_y()];
                        end = [eb.x, eb.center_y()];
                    } else if sb.x > eb.right() {
                        start = [sb.x, sb.center_y()];
                        end = [eb.right(), eb.center_y()];
                    } else {
                        start = [sb.center_x(), sb.center_y()];
                        end = [eb.center_x(), eb.center_y()];
                    }
                }
                (Some(sb), None) => start = [sb.right(), sb.center_y()],
                (None, Some(eb)) => end = [eb.x, eb.center_y()],
                (None, None) => {}
            }
            RenderGeometry::Connector { start, end }
        }
        _ => RenderGeometry::Rect {
            radii: node.corner_radii,
        },
    }
}

fn resolve_paint(doc: &Document, paint: &Paint) -> Option<ResolvedPaint> {
    match paint {
        Paint::Solid {
            color,
            variable_id,
            visible,
        } => {
            if !visible {
                return None;
            }
            let c: Color = variable_id
                .as_deref()
                .and_then(|vid| doc.resolve_color_variable(vid))
                .unwrap_or(*color);
            Some(ResolvedPaint::Solid {
                css: c.to_css_rgba(),
            })
        }
        Paint::LinearGradient {
            stops,
            start,
            end,
            visible,
        } => {
            if !visible {
                return None;
            }
            Some(ResolvedPaint::LinearGradient {
                start: *start,
                end: *end,
                stops: map_stops(stops),
            })
        }
        Paint::RadialGradient {
            stops,
            center,
            radius,
            visible,
        } => {
            if !visible {
                return None;
            }
            Some(ResolvedPaint::RadialGradient {
                center: *center,
                radius: *radius,
                stops: map_stops(stops),
            })
        }
        Paint::Image { asset_id, visible } => {
            if !visible {
                return None;
            }
            Some(ResolvedPaint::Image {
                asset_id: asset_id.clone(),
            })
        }
    }
}

fn map_stops(stops: &[GradientStop]) -> Vec<(f64, String)> {
    stops
        .iter()
        .map(|s| (s.offset.clamp(0.0, 1.0), s.color.to_css_rgba()))
        .collect()
}

#[cfg(test)]
mod tests {
    use super::*;
    use minfigma_model::{Color, Node, NodeKind};

    #[test]
    fn culls_offscreen_nodes_and_resolves_variables() {
        let mut doc = Document::new("Render Test");
        doc.collections = minfigma_model::default_starter_collections();
        let mut visible = Node::new(
            "v1".into(),
            "OnScreen",
            NodeKind::Rectangle,
            10.0,
            10.0,
            100.0,
            80.0,
        );
        visible.fills = vec![Paint::Solid {
            color: Color::default(),
            variable_id: Some("var_accent".to_string()),
            visible: true,
        }];
        let hidden = Node::new(
            "v2".into(),
            "OffScreen",
            NodeKind::Rectangle,
            5000.0,
            5000.0,
            100.0,
            80.0,
        );

        let page = doc.active_page_mut().unwrap();
        page.insert_node(visible, None);
        page.insert_node(hidden, None);

        let scene = compile_display_list(
            &doc,
            doc.active_page().unwrap(),
            Viewport {
                x: 0.0,
                y: 0.0,
                width: 800.0,
                height: 600.0,
                zoom: 1.0,
            },
        );
        assert_eq!(scene.stats.drawn_nodes, 1);
        assert_eq!(scene.stats.culled_nodes, 1);
        if let RenderCommand::DrawNode { fills, .. } = &scene.commands[0] {
            if let ResolvedPaint::Solid { css } = &fills[0] {
                assert_eq!(css, "rgb(118, 104, 242)");
            } else {
                panic!("Expected solid fill");
            }
        }
    }
}
