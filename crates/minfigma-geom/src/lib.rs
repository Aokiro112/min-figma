use i_overlay::core::fill_rule::FillRule;
use i_overlay::core::overlay_rule::OverlayRule;
use i_overlay::float::single::SingleFloatOverlay;
use kurbo::{
    Affine, BezPath, CubicBez, ParamCurve, ParamCurveArclen, PathEl, Point, Rect, Shape, Vec2,
};
use minfigma_model::{
    Node, NodeId, NodeKind, Page, StrokeCap, VectorNetwork, VectorRegion, VectorSegment,
    VectorVertex, WindingRule,
};
use std::collections::HashMap;
use std::f64::consts::PI;

#[derive(Debug, Clone, Copy, PartialEq)]
pub struct Bounds {
    pub x: f64,
    pub y: f64,
    pub width: f64,
    pub height: f64,
}

impl Bounds {
    pub fn from_xywh(x: f64, y: f64, width: f64, height: f64) -> Self {
        Self {
            x,
            y,
            width,
            height,
        }
    }

    pub fn right(&self) -> f64 {
        self.x + self.width
    }

    pub fn bottom(&self) -> f64 {
        self.y + self.height
    }

    pub fn center_x(&self) -> f64 {
        self.x + self.width * 0.5
    }

    pub fn center_y(&self) -> f64 {
        self.y + self.height * 0.5
    }

    pub fn intersects(&self, other: &Self) -> bool {
        self.x <= other.right()
            && self.right() >= other.x
            && self.y <= other.bottom()
            && self.bottom() >= other.y
    }

    pub fn contains_point(&self, px: f64, py: f64) -> bool {
        px >= self.x && px <= self.right() && py >= self.y && py <= self.bottom()
    }

    pub fn union(&self, other: &Self) -> Self {
        let min_x = self.x.min(other.x);
        let min_y = self.y.min(other.y);
        let max_x = self.right().max(other.right());
        let max_y = self.bottom().max(other.bottom());
        Self::from_xywh(min_x, min_y, max_x - min_x, max_y - min_y)
    }
}

/// Computes local affine transform for a node (translate to (x, y), rotate around node center).
pub fn node_local_affine(node: &Node) -> Affine {
    let cx = node.width * 0.5;
    let cy = node.height * 0.5;
    let rad = node.rotation_deg.to_radians();
    Affine::translate(Vec2::new(node.x + cx, node.y + cy))
        * Affine::rotate(rad)
        * Affine::translate(Vec2::new(-cx, -cy))
}

/// Computes world-space affine transforms for every node on a page.
pub fn compute_world_transforms(page: &Page) -> HashMap<NodeId, Affine> {
    let mut out = HashMap::with_capacity(page.nodes.len());
    for root_id in &page.root_ids {
        visit_transform(page, root_id, Affine::IDENTITY, &mut out);
    }
    out
}

fn visit_transform(
    page: &Page,
    node_id: &str,
    parent_affine: Affine,
    out: &mut HashMap<NodeId, Affine>,
) {
    let Some(node) = page.nodes.get(node_id) else {
        return;
    };
    let world = parent_affine * node_local_affine(node);
    out.insert(node.id.clone(), world);
    for cid in &node.children {
        visit_transform(page, cid, world, out);
    }
}

/// Computes world-space axis-aligned bounding box for a node given its world affine.
pub fn node_world_bounds(node: &Node, world: Affine) -> Bounds {
    let corners = [
        world * Point::new(0.0, 0.0),
        world * Point::new(node.width, 0.0),
        world * Point::new(node.width, node.height),
        world * Point::new(0.0, node.height),
    ];
    let mut min_x = f64::INFINITY;
    let mut min_y = f64::INFINITY;
    let mut max_x = f64::NEG_INFINITY;
    let mut max_y = f64::NEG_INFINITY;
    for p in corners {
        min_x = min_x.min(p.x);
        min_y = min_y.min(p.y);
        max_x = max_x.max(p.x);
        max_y = max_y.max(p.y);
    }
    Bounds::from_xywh(
        min_x,
        min_y,
        (max_x - min_x).max(0.0),
        (max_y - min_y).max(0.0),
    )
}

/// Top-most hit test in world coordinates (ignores hidden/locked nodes unless `include_locked` is true).
pub fn hit_test_point(page: &Page, wx: f64, wy: f64, include_locked: bool) -> Option<NodeId> {
    hit_test_point_ex(page, wx, wy, true, None, include_locked)
}

/// Figma-accurate hit testing:
/// - When `deep_select` is false, clicking inside a Group or Instance selects the Group/Instance
///   unless `scope_id` is already inside it.
/// - Top-level container labels (Frame, Section, Component, Slide, Slice) are hit-testable above the box.
pub fn hit_test_point_ex(
    page: &Page,
    wx: f64,
    wy: f64,
    deep_select: bool,
    scope_id: Option<&str>,
    include_locked: bool,
) -> Option<NodeId> {
    let transforms = compute_world_transforms(page);

    for root_id in page.root_ids.iter().rev() {
        if let Some(found) = hit_test_subtree(
            page,
            root_id,
            wx,
            wy,
            deep_select,
            scope_id,
            include_locked,
            &transforms,
        ) {
            return Some(found);
        }
    }
    None
}

#[allow(clippy::too_many_arguments)]
fn hit_test_subtree(
    page: &Page,
    node_id: &str,
    wx: f64,
    wy: f64,
    deep_select: bool,
    scope_id: Option<&str>,
    include_locked: bool,
    transforms: &HashMap<NodeId, Affine>,
) -> Option<NodeId> {
    let node = page.nodes.get(node_id)?;
    if !node.visible {
        return None;
    }

    let world = transforms.get(node_id).copied().unwrap_or(Affine::IDENTITY);
    let local = world.inverse() * Point::new(wx, wy);

    // Hit test top-level Frame/Section/Component/Slide label above top-left corner
    let is_labeled_container = matches!(
        node.kind,
        NodeKind::Frame
            | NodeKind::Section
            | NodeKind::Slice
            | NodeKind::Component
            | NodeKind::ComponentSet
            | NodeKind::Instance
            | NodeKind::Slide
    ) && node.parent_id.is_none();

    if is_labeled_container
        && (!node.locked || include_locked)
        && local.x >= 0.0
        && local.x <= (node.name.len() as f64 * 7.5 + 16.0).max(60.0)
        && local.y >= -22.0
        && local.y <= 0.0
    {
        return Some(node.id.clone());
    }

    let inside_local = point_in_node_local(page, node, local.x, local.y, wx, wy, transforms);
    if node.clip_content && !inside_local {
        return None;
    }

    let is_atomic_group = matches!(node.kind, NodeKind::Group | NodeKind::Instance)
        && !deep_select
        && scope_id != Some(node.id.as_str())
        && !is_ancestor_of(page, &node.id, scope_id);

    for cid in node.children.iter().rev() {
        if let Some(found) = hit_test_subtree(
            page,
            cid,
            wx,
            wy,
            deep_select,
            scope_id,
            include_locked,
            transforms,
        ) {
            if is_atomic_group && (!node.locked || include_locked) {
                return Some(node.id.clone());
            }
            return Some(found);
        }
    }

    if (!node.locked || include_locked) && inside_local {
        return Some(node.id.clone());
    }
    None
}

fn is_ancestor_of(page: &Page, ancestor_id: &str, descendant_id: Option<&str>) -> bool {
    let mut cur = descendant_id;
    while let Some(id) = cur {
        if id == ancestor_id {
            return true;
        }
        cur = page.nodes.get(id).and_then(|n| n.parent_id.as_deref());
    }
    false
}

/// Finds the top-most container (Frame, Section, Component, Slide) containing world point (wx, wy),
/// excluding any nodes in `exclude_ids` or their descendants.
pub fn find_drop_container(
    page: &Page,
    wx: f64,
    wy: f64,
    exclude_ids: &[NodeId],
) -> Option<NodeId> {
    let transforms = compute_world_transforms(page);
    for root_id in page.root_ids.iter().rev() {
        if let Some(found) = find_container_in_subtree(page, root_id, wx, wy, exclude_ids, &transforms) {
            return Some(found);
        }
    }
    None
}

fn find_container_in_subtree(
    page: &Page,
    node_id: &str,
    wx: f64,
    wy: f64,
    exclude_ids: &[NodeId],
    transforms: &HashMap<NodeId, Affine>,
) -> Option<NodeId> {
    if exclude_ids.iter().any(|id| id == node_id) {
        return None;
    }
    let node = page.nodes.get(node_id)?;
    if !node.visible || node.locked {
        return None;
    }
    let is_container = matches!(
        node.kind,
        NodeKind::Frame
            | NodeKind::Section
            | NodeKind::Component
            | NodeKind::ComponentSet
            | NodeKind::Slide
    );
    if !is_container {
        return None;
    }
    let world = transforms.get(node_id).copied().unwrap_or(Affine::IDENTITY);
    let local = world.inverse() * Point::new(wx, wy);
    if local.x < 0.0 || local.x > node.width || local.y < 0.0 || local.y > node.height {
        return None;
    }
    for cid in node.children.iter().rev() {
        if let Some(deeper) = find_container_in_subtree(page, cid, wx, wy, exclude_ids, transforms) {
            return Some(deeper);
        }
    }
    Some(node.id.clone())
}

fn point_in_node_local(
    page: &Page,
    node: &Node,
    lx: f64,
    ly: f64,
    wx: f64,
    wy: f64,
    transforms: &HashMap<NodeId, Affine>,
) -> bool {
    match node.kind {
        NodeKind::Ellipse => {
            if node.width <= 0.0 || node.height <= 0.0 {
                return false;
            }
            let rx = node.width * 0.5;
            let ry = node.height * 0.5;
            let dx = (lx - rx) / rx;
            let dy = (ly - ry) / ry;
            dx * dx + dy * dy <= 1.0
        }
        NodeKind::Line | NodeKind::Arrow => {
            let tol = 6.0;
            let min_x = -tol;
            let max_x = node.width + tol;
            let min_y = -tol;
            let max_y = node.height + tol;
            if lx < min_x || lx > max_x || ly < min_y || ly > max_y {
                return false;
            }
            dist_to_segment(lx, ly, 0.0, 0.0, node.width, node.height) <= tol
        }
        NodeKind::Polygon => {
            let pts = regular_polygon_points(node.polygon_sides, node.width, node.height);
            point_in_polygon(lx, ly, &pts)
        }
        NodeKind::Star => {
            let pts = star_points(
                node.polygon_sides.max(5),
                node.star_inner_ratio,
                node.width,
                node.height,
            );
            point_in_polygon(lx, ly, &pts)
        }
        NodeKind::Connector => {
            let mut sx = node.x;
            let mut sy = node.y;
            let mut ex = node.x + node.width;
            let mut ey = node.y + node.height;
            if let Some(sid) = node.connector_start_id.as_deref() {
                if let (Some(sn), Some(st)) = (page.nodes.get(sid), transforms.get(sid)) {
                    let sb = node_world_bounds(sn, *st);
                    sx = sb.right();
                    sy = sb.center_y();
                }
            }
            if let Some(eid) = node.connector_end_id.as_deref() {
                if let (Some(en), Some(et)) = (page.nodes.get(eid), transforms.get(eid)) {
                    let eb = node_world_bounds(en, *et);
                    ex = eb.x;
                    ey = eb.center_y();
                }
            }
            dist_to_segment(wx, wy, sx, sy, ex, ey) <= 10.0
        }
        NodeKind::Vector => {
            if let Some(net) = &node.vector_network {
                for reg in &net.regions {
                    for lp in &reg.loops {
                        let pts: Vec<[f64; 2]> = lp
                            .iter()
                            .filter_map(|&idx| net.vertices.get(idx))
                            .map(|v| [v.x, v.y])
                            .collect();
                        if pts.len() >= 3 && point_in_polygon(lx, ly, &pts) {
                            return true;
                        }
                    }
                }
                for seg in &net.segments {
                    let pts = flatten_segment(net, seg, 1.0);
                    for w in pts.windows(2) {
                        if dist_to_segment(lx, ly, w[0][0], w[0][1], w[1][0], w[1][1]) <= 6.0 {
                            return true;
                        }
                    }
                }
                false
            } else {
                lx >= 0.0 && lx <= node.width && ly >= 0.0 && ly <= node.height
            }
        }
        _ => lx >= 0.0 && lx <= node.width && ly >= 0.0 && ly <= node.height,
    }
}

fn point_in_polygon(px: f64, py: f64, pts: &[[f64; 2]]) -> bool {
    if pts.len() < 3 {
        return false;
    }
    let mut inside = false;
    let mut j = pts.len() - 1;
    for i in 0..pts.len() {
        let xi = pts[i][0];
        let yi = pts[i][1];
        let xj = pts[j][0];
        let yj = pts[j][1];
        let intersect = ((yi > py) != (yj > py))
            && (px < (xj - xi) * (py - yi) / ((yj - yi).abs().max(1e-9) * (yj - yi).signum()) + xi);
        if intersect {
            inside = !inside;
        }
        j = i;
    }
    inside
}

fn dist_to_segment(px: f64, py: f64, ax: f64, ay: f64, bx: f64, by: f64) -> f64 {
    let dx = bx - ax;
    let dy = by - ay;
    let len_sq = dx * dx + dy * dy;
    if len_sq <= 1e-9 {
        return ((px - ax).powi(2) + (py - ay).powi(2)).sqrt();
    }
    let t = (((px - ax) * dx + (py - ay) * dy) / len_sq).clamp(0.0, 1.0);
    let proj_x = ax + t * dx;
    let proj_y = ay + t * dy;
    ((px - proj_x).powi(2) + (py - proj_y).powi(2)).sqrt()
}

/// Returns top-most unlocked visible nodes intersecting a marquee rectangle.
/// If a parent container and its children both intersect, and the marquee is smaller than
/// the parent container (i.e. dragging inside a frame), prefer selecting the children inside
/// rather than double-selecting both parent and child.
pub fn hit_test_marquee(page: &Page, marquee: Bounds) -> Vec<NodeId> {
    let transforms = compute_world_transforms(page);
    let mut hits = Vec::new();
    for (id, node) in &page.nodes {
        if !node.visible || node.locked {
            continue;
        }
        if let Some(world) = transforms.get(id) {
            let b = node_world_bounds(node, *world);
            if b.intersects(&marquee) {
                let marquee_inside_container = !node.children.is_empty()
                    && marquee.x >= b.x
                    && marquee.y >= b.y
                    && marquee.right() <= b.right()
                    && marquee.bottom() <= b.bottom();
                if !marquee_inside_container {
                    hits.push(id.clone());
                }
            }
        }
    }
    // Never return both an ancestor and its descendant in the same marquee selection
    let hit_set: std::collections::HashSet<String> = hits.iter().cloned().collect();
    hits.into_iter()
        .filter(|id| {
            let mut cur = page.nodes.get(id).and_then(|n| n.parent_id.as_deref());
            while let Some(pid) = cur {
                if hit_set.contains(pid) {
                    return false;
                }
                cur = page.nodes.get(pid).and_then(|n| n.parent_id.as_deref());
            }
            true
        })
        .collect()
}

/// Generates polygon vertices in local coordinates [0..w, 0..h].
pub fn regular_polygon_points(sides: u32, width: f64, height: f64) -> Vec<[f64; 2]> {
    let n = sides.max(3) as usize;
    let cx = width * 0.5;
    let cy = height * 0.5;
    let rx = width * 0.5;
    let ry = height * 0.5;
    (0..n)
        .map(|i| {
            let angle = -PI * 0.5 + (2.0 * PI * i as f64) / (n as f64);
            [cx + rx * angle.cos(), cy + ry * angle.sin()]
        })
        .collect()
}

/// Generates star vertices in local coordinates [0..w, 0..h].
pub fn star_points(points: u32, inner_ratio: f64, width: f64, height: f64) -> Vec<[f64; 2]> {
    let n = points.max(3) as usize;
    let total = n * 2;
    let cx = width * 0.5;
    let cy = height * 0.5;
    let rx = width * 0.5;
    let ry = height * 0.5;
    let ratio = inner_ratio.clamp(0.1, 0.95);
    (0..total)
        .map(|i| {
            let angle = -PI * 0.5 + (PI * i as f64) / (n as f64);
            let scale = if i % 2 == 0 { 1.0 } else { ratio };
            [cx + rx * scale * angle.cos(), cy + ry * scale * angle.sin()]
        })
        .collect()
}

/// Flattens a cubic Bezier segment from `VectorNetwork` into polyline points (including start & end).
pub fn flatten_segment(net: &VectorNetwork, seg: &VectorSegment, tolerance: f64) -> Vec<[f64; 2]> {
    let Some(v0) = net.vertices.get(seg.start) else {
        return vec![];
    };
    let Some(v1) = net.vertices.get(seg.end) else {
        return vec![];
    };

    let is_straight = seg.tangent_start[0].abs() < 1e-6
        && seg.tangent_start[1].abs() < 1e-6
        && seg.tangent_end[0].abs() < 1e-6
        && seg.tangent_end[1].abs() < 1e-6;
    if is_straight {
        return vec![[v0.x, v0.y], [v1.x, v1.y]];
    }

    let c0 = Point::new(v0.x + seg.tangent_start[0], v0.y + seg.tangent_start[1]);
    let c1 = Point::new(v1.x + seg.tangent_end[0], v1.y + seg.tangent_end[1]);
    let bez = CubicBez::new(Point::new(v0.x, v0.y), c0, c1, Point::new(v1.x, v1.y));

    let steps = ((bez.arclen(tolerance.max(0.1)) / 4.0).ceil() as usize).clamp(8, 64);
    (0..=steps)
        .map(|i| {
            let p = bez.eval(i as f64 / steps as f64);
            [p.x, p.y]
        })
        .collect()
}

/// Converts any closed node (Rectangle, Ellipse, Polygon, Star, Vector) to world-space flattened polygons.
pub fn node_to_world_polygons(node: &Node, world: Affine) -> Vec<Vec<[f64; 2]>> {
    let local_poly: Vec<[f64; 2]> = match node.kind {
        NodeKind::Ellipse => {
            let steps = 48;
            let rx = node.width * 0.5;
            let ry = node.height * 0.5;
            (0..steps)
                .map(|i| {
                    let a = 2.0 * PI * (i as f64) / (steps as f64);
                    [rx + rx * a.cos(), ry + ry * a.sin()]
                })
                .collect()
        }
        NodeKind::Polygon => regular_polygon_points(node.polygon_sides, node.width, node.height),
        NodeKind::Star => star_points(
            node.polygon_sides.max(5),
            node.star_inner_ratio,
            node.width,
            node.height,
        ),
        NodeKind::Vector => {
            if let Some(net) = &node.vector_network {
                if !net.regions.is_empty() {
                    return net
                        .regions
                        .iter()
                        .flat_map(|r| {
                            r.loops.iter().map(|lp| {
                                lp.iter()
                                    .filter_map(|&idx| net.vertices.get(idx))
                                    .map(|v| {
                                        let p = world * Point::new(v.x, v.y);
                                        [p.x, p.y]
                                    })
                                    .collect::<Vec<_>>()
                            })
                        })
                        .filter(|p| p.len() >= 3)
                        .collect();
                }
                net.vertices.iter().map(|v| [v.x, v.y]).collect()
            } else {
                vec![]
            }
        }
        _ => vec![
            [0.0, 0.0],
            [node.width, 0.0],
            [node.width, node.height],
            [0.0, node.height],
        ],
    };

    if local_poly.len() < 3 {
        return vec![];
    }

    vec![
        local_poly
            .into_iter()
            .map(|[x, y]| {
                let p = world * Point::new(x, y);
                [p.x, p.y]
            })
            .collect(),
    ]
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum BooleanOp {
    Union,
    Subtract,
    Intersect,
    Exclude,
}

/// Performs a 2D boolean operation on two nodes and returns `(world_bounds, local_vector_network)`.
pub fn boolean_nodes(
    a: &Node,
    world_a: Affine,
    b: &Node,
    world_b: Affine,
    op: BooleanOp,
) -> Option<(Bounds, VectorNetwork)> {
    let polys_a = node_to_world_polygons(a, world_a);
    let polys_b = node_to_world_polygons(b, world_b);
    if polys_a.is_empty() || polys_b.is_empty() {
        return None;
    }

    let rule = match op {
        BooleanOp::Union => OverlayRule::Union,
        BooleanOp::Subtract => OverlayRule::Difference,
        BooleanOp::Intersect => OverlayRule::Intersect,
        BooleanOp::Exclude => OverlayRule::Xor,
    };

    let shapes = polys_a.overlay(&polys_b, rule, FillRule::EvenOdd);
    if shapes.is_empty() {
        return None;
    }

    let mut min_x = f64::INFINITY;
    let mut min_y = f64::INFINITY;
    let mut max_x = f64::NEG_INFINITY;
    let mut max_y = f64::NEG_INFINITY;

    for shape in &shapes {
        for contour in shape {
            for [x, y] in contour {
                min_x = min_x.min(*x);
                min_y = min_y.min(*y);
                max_x = max_x.max(*x);
                max_y = max_y.max(*y);
            }
        }
    }

    if !min_x.is_finite() {
        return None;
    }

    let bounds = Bounds::from_xywh(
        min_x,
        min_y,
        (max_x - min_x).max(1.0),
        (max_y - min_y).max(1.0),
    );
    let mut vertices = Vec::new();
    let mut segments = Vec::new();
    let mut regions = Vec::new();

    for shape in shapes {
        let mut loops = Vec::new();
        for contour in shape {
            if contour.len() < 3 {
                continue;
            }
            let base = vertices.len();
            let mut loop_indices = Vec::with_capacity(contour.len());
            for (i, [wx, wy]) in contour.iter().enumerate() {
                vertices.push(VectorVertex {
                    x: wx - bounds.x,
                    y: wy - bounds.y,
                    stroke_cap: StrokeCap::Round,
                });
                let next = if i + 1 == contour.len() { 0 } else { i + 1 };
                segments.push(VectorSegment {
                    start: base + i,
                    end: base + next,
                    tangent_start: [0.0, 0.0],
                    tangent_end: [0.0, 0.0],
                });
                loop_indices.push(base + i);
            }
            loops.push(loop_indices);
        }
        if !loops.is_empty() {
            regions.push(VectorRegion {
                loops,
                winding_rule: WindingRule::EvenOdd,
            });
        }
    }

    Some((
        bounds,
        VectorNetwork {
            vertices,
            segments,
            regions,
        },
    ))
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum AlignOp {
    Left,
    CenterH,
    Right,
    Top,
    CenterV,
    Bottom,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum DistributeOp {
    Horizontal,
    Vertical,
}

#[derive(Debug, Clone, PartialEq)]
pub struct SnapGuide {
    pub vertical: bool,
    pub position: f64,
    pub start: f64,
    pub end: f64,
}

/// Computes smart alignment snap guides and adjusted `(x, y)` when dragging `moving_bounds`.
pub fn compute_snap_guides(
    moving_bounds: Bounds,
    candidates: &[Bounds],
    threshold: f64,
) -> (f64, f64, Vec<SnapGuide>) {
    let mut best_dx = None::<f64>;
    let mut best_dy = None::<f64>;
    let mut snap_x_line = None::<(f64, f64, f64)>;
    let mut snap_y_line = None::<(f64, f64, f64)>;

    let m_xs = [
        moving_bounds.x,
        moving_bounds.center_x(),
        moving_bounds.right(),
    ];
    let m_ys = [
        moving_bounds.y,
        moving_bounds.center_y(),
        moving_bounds.bottom(),
    ];

    for cand in candidates {
        let c_xs = [cand.x, cand.center_x(), cand.right()];
        let c_ys = [cand.y, cand.center_y(), cand.bottom()];

        for mx in m_xs {
            for cx in c_xs {
                let d = cx - mx;
                if d.abs() <= threshold && best_dx.map_or(true, |b| d.abs() < b.abs()) {
                    best_dx = Some(d);
                    snap_x_line = Some((
                        cx,
                        moving_bounds.y.min(cand.y),
                        moving_bounds.bottom().max(cand.bottom()),
                    ));
                }
            }
        }

        for my in m_ys {
            for cy in c_ys {
                let d = cy - my;
                if d.abs() <= threshold && best_dy.map_or(true, |b| d.abs() < b.abs()) {
                    best_dy = Some(d);
                    snap_y_line = Some((
                        cy,
                        moving_bounds.x.min(cand.x),
                        moving_bounds.right().max(cand.right()),
                    ));
                }
            }
        }
    }

    let mut guides = Vec::new();
    if let Some((pos, start, end)) = snap_x_line {
        guides.push(SnapGuide {
            vertical: true,
            position: pos,
            start,
            end,
        });
    }
    if let Some((pos, start, end)) = snap_y_line {
        guides.push(SnapGuide {
            vertical: false,
            position: pos,
            start,
            end,
        });
    }

    (best_dx.unwrap_or(0.0), best_dy.unwrap_or(0.0), guides)
}

/// Converts a node's geometry into a `kurbo::BezPath` in local coordinates, plus SVG path string.
pub fn node_to_bezpath(node: &Node) -> BezPath {
    let mut path = BezPath::new();
    match node.kind {
        NodeKind::Ellipse => {
            let e = kurbo::Ellipse::from_rect(Rect::new(0.0, 0.0, node.width, node.height));
            for el in e.path_elements(0.1) {
                path.push(el);
            }
        }
        NodeKind::Polygon => {
            let pts = regular_polygon_points(node.polygon_sides, node.width, node.height);
            push_closed_polygon(&mut path, &pts);
        }
        NodeKind::Star => {
            let pts = star_points(
                node.polygon_sides.max(5),
                node.star_inner_ratio,
                node.width,
                node.height,
            );
            push_closed_polygon(&mut path, &pts);
        }
        NodeKind::Line | NodeKind::Arrow => {
            path.move_to((0.0, 0.0));
            path.line_to((node.width, node.height));
        }
        NodeKind::Vector => {
            if let Some(net) = &node.vector_network {
                for seg in &net.segments {
                    if let (Some(v0), Some(v1)) =
                        (net.vertices.get(seg.start), net.vertices.get(seg.end))
                    {
                        path.push(PathEl::MoveTo(Point::new(v0.x, v0.y)));
                        let is_line =
                            seg.tangent_start == [0.0, 0.0] && seg.tangent_end == [0.0, 0.0];
                        if is_line {
                            path.line_to((v1.x, v1.y));
                        } else {
                            path.curve_to(
                                (v0.x + seg.tangent_start[0], v0.y + seg.tangent_start[1]),
                                (v1.x + seg.tangent_end[0], v1.y + seg.tangent_end[1]),
                                (v1.x, v1.y),
                            );
                        }
                    }
                }
            }
        }
        _ => {
            let rr = Rect::new(0.0, 0.0, node.width, node.height).to_rounded_rect(
                kurbo::RoundedRectRadii::new(
                    node.corner_radii.top_left,
                    node.corner_radii.top_right,
                    node.corner_radii.bottom_right,
                    node.corner_radii.bottom_left,
                ),
            );
            for el in rr.path_elements(0.1) {
                path.push(el);
            }
        }
    }
    path
}

fn push_closed_polygon(path: &mut BezPath, pts: &[[f64; 2]]) {
    if let Some((first, rest)) = pts.split_first() {
        path.move_to((first[0], first[1]));
        for p in rest {
            path.line_to((p[0], p[1]));
        }
        path.close_path();
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use minfigma_model::{Node, new_id};

    #[test]
    fn hit_test_respects_rotation_and_stacking() {
        let mut page = Page::new("p1", "Page 1");
        let r1 = Node::new(
            "r1".into(),
            "Back",
            NodeKind::Rectangle,
            0.0,
            0.0,
            100.0,
            100.0,
        );
        let r2 = Node::new(
            "r2".into(),
            "Front",
            NodeKind::Rectangle,
            20.0,
            20.0,
            60.0,
            60.0,
        );
        page.insert_node(r1, None);
        page.insert_node(r2, None);

        assert_eq!(
            hit_test_point(&page, 50.0, 50.0, false).as_deref(),
            Some("r2")
        );
        assert_eq!(
            hit_test_point(&page, 5.0, 5.0, false).as_deref(),
            Some("r1")
        );
        assert_eq!(hit_test_point(&page, 150.0, 150.0, false), None);
    }

    #[test]
    fn boolean_union_and_subtract_rectangles() {
        let a = Node::new(
            new_id("n"),
            "A",
            NodeKind::Rectangle,
            0.0,
            0.0,
            100.0,
            100.0,
        );
        let b = Node::new(
            new_id("n"),
            "B",
            NodeKind::Rectangle,
            50.0,
            0.0,
            100.0,
            100.0,
        );
        let (bounds, net) = boolean_nodes(
            &a,
            node_local_affine(&a),
            &b,
            node_local_affine(&b),
            BooleanOp::Union,
        )
        .unwrap();
        assert!((bounds.width - 150.0).abs() < 1e-4);
        assert!((bounds.height - 100.0).abs() < 1e-4);
        assert!(!net.regions.is_empty());

        let (sub_b, _) = boolean_nodes(
            &a,
            node_local_affine(&a),
            &b,
            node_local_affine(&b),
            BooleanOp::Subtract,
        )
        .unwrap();
        assert!((sub_b.width - 50.0).abs() < 1e-4);
    }

    #[test]
    fn snap_guides_detect_alignment() {
        let moving = Bounds::from_xywh(103.0, 20.0, 80.0, 40.0);
        let target = Bounds::from_xywh(100.0, 100.0, 80.0, 40.0);
        let (dx, dy, guides) = compute_snap_guides(moving, &[target], 6.0);
        assert!((dx - (-3.0)).abs() < 1e-6);
        assert!((dy - 0.0).abs() < 1e-6);
        assert_eq!(guides.len(), 1);
        assert!(guides[0].vertical);
    }

    #[test]
    fn hit_test_ex_respects_groups_deep_select_and_frame_labels() {
        let mut page = Page::new("p1", "Page 1");
        let frame = Node::new("f1".into(), "Card Frame", NodeKind::Frame, 100.0, 100.0, 200.0, 200.0);
        let group = Node::new("g1".into(), "Group", NodeKind::Group, 10.0, 10.0, 80.0, 80.0);
        let child = Node::new("c1".into(), "Inner", NodeKind::Rectangle, 5.0, 5.0, 40.0, 40.0);
        page.insert_node(frame, None);
        page.insert_node(group, Some("f1"));
        page.insert_node(child, Some("g1"));

        // Clicking inside group selects group first when deep_select is false
        assert_eq!(
            hit_test_point_ex(&page, 125.0, 125.0, false, None, false).as_deref(),
            Some("g1")
        );
        // Deep select (Ctrl+Click) selects inner rect
        assert_eq!(
            hit_test_point_ex(&page, 125.0, 125.0, true, None, false).as_deref(),
            Some("c1")
        );
        // Clicking Frame label above top-left selects frame
        assert_eq!(
            hit_test_point_ex(&page, 115.0, 90.0, false, None, false).as_deref(),
            Some("f1")
        );
    }
}
