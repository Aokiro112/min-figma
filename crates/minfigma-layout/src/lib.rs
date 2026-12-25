use minfigma_model::{
    AutoLayoutMode, AxisSizing, ConstraintAxis, LayoutAlign, LayoutPositioning, Node, NodeId, Page,
};
use std::collections::HashMap;
use taffy::prelude::*;

/// Runs Auto Layout across all frames/containers on a page using Taffy Flexbox & Grid.
pub fn run_auto_layout_for_page(page: &mut Page) {
    let roots = page.root_ids.clone();
    for rid in roots {
        layout_subtree(page, &rid);
    }
}

fn layout_subtree(page: &mut Page, node_id: &str) {
    let children = match page.nodes.get(node_id) {
        Some(n) => n.children.clone(),
        None => return,
    };

    for cid in &children {
        layout_subtree(page, cid);
    }

    let Some(parent) = page.nodes.get(node_id).cloned() else {
        return;
    };

    if parent.auto_layout.mode == AutoLayoutMode::None {
        return;
    }

    let flow_children: Vec<Node> = children
        .iter()
        .filter_map(|cid| page.nodes.get(cid))
        .filter(|c| c.visible && c.child_layout.positioning == LayoutPositioning::Auto)
        .cloned()
        .collect();

    let mut taffy: TaffyTree<()> = TaffyTree::new();
    let mut child_map: Vec<(NodeId, taffy::NodeId)> = Vec::with_capacity(flow_children.len());

    for child in &flow_children {
        let style = child_taffy_style(&parent, child);
        if let Ok(tid) = taffy.new_leaf(style) {
            child_map.push((child.id.clone(), tid));
        }
    }

    let parent_style = parent_taffy_style(&parent);
    let taffy_children: Vec<taffy::NodeId> = child_map.iter().map(|(_, tid)| *tid).collect();
    let Ok(root_tid) = taffy.new_with_children(parent_style, &taffy_children) else {
        return;
    };

    let avail_w = match parent.auto_layout.mode {
        AutoLayoutMode::Horizontal if parent.auto_layout.primary_sizing == AxisSizing::Hug => {
            AvailableSpace::MaxContent
        }
        AutoLayoutMode::Vertical | AutoLayoutMode::Grid
            if parent.auto_layout.counter_sizing == AxisSizing::Hug =>
        {
            AvailableSpace::MaxContent
        }
        _ => AvailableSpace::Definite(parent.width as f32),
    };

    let avail_h = match parent.auto_layout.mode {
        AutoLayoutMode::Vertical if parent.auto_layout.primary_sizing == AxisSizing::Hug => {
            AvailableSpace::MaxContent
        }
        AutoLayoutMode::Horizontal | AutoLayoutMode::Grid
            if parent.auto_layout.counter_sizing == AxisSizing::Hug =>
        {
            AvailableSpace::MaxContent
        }
        _ => AvailableSpace::Definite(parent.height as f32),
    };

    let _ = taffy.compute_layout(
        root_tid,
        Size {
            width: avail_w,
            height: avail_h,
        },
    );

    if let Ok(root_layout) = taffy.layout(root_tid) {
        if let Some(p_mut) = page.nodes.get_mut(node_id) {
            if p_mut.auto_layout.mode == AutoLayoutMode::Horizontal {
                if p_mut.auto_layout.primary_sizing == AxisSizing::Hug {
                    p_mut.width = (root_layout.size.width as f64).max(1.0);
                }
                if p_mut.auto_layout.counter_sizing == AxisSizing::Hug {
                    p_mut.height = (root_layout.size.height as f64).max(1.0);
                }
            } else {
                if p_mut.auto_layout.counter_sizing == AxisSizing::Hug {
                    p_mut.width = (root_layout.size.width as f64).max(1.0);
                }
                if p_mut.auto_layout.primary_sizing == AxisSizing::Hug {
                    p_mut.height = (root_layout.size.height as f64).max(1.0);
                }
            }
        }
    }

    let mut child_updates: HashMap<NodeId, (f64, f64, f64, f64)> = HashMap::new();
    for (cid, tid) in child_map {
        if let Ok(l) = taffy.layout(tid) {
            child_updates.insert(
                cid,
                (
                    l.location.x as f64,
                    l.location.y as f64,
                    (l.size.width as f64).max(1.0),
                    (l.size.height as f64).max(1.0),
                ),
            );
        }
    }

    for (cid, (x, y, w, h)) in child_updates {
        if let Some(c_mut) = page.nodes.get_mut(&cid) {
            c_mut.x = x;
            c_mut.y = y;
            c_mut.width = w;
            c_mut.height = h;
        }
    }
}

fn parent_taffy_style(parent: &Node) -> Style {
    let al = &parent.auto_layout;
    let is_grid = al.mode == AutoLayoutMode::Grid;
    let is_row = al.mode == AutoLayoutMode::Horizontal;

    let justify_content = match al.primary_align {
        LayoutAlign::Min => JustifyContent::FLEX_START,
        LayoutAlign::Center => JustifyContent::CENTER,
        LayoutAlign::Max => JustifyContent::FLEX_END,
        LayoutAlign::SpaceBetween => JustifyContent::SPACE_BETWEEN,
        LayoutAlign::Stretch => JustifyContent::STRETCH,
    };

    let align_items = match al.counter_align {
        LayoutAlign::Min | LayoutAlign::SpaceBetween => AlignItems::FLEX_START,
        LayoutAlign::Center => AlignItems::CENTER,
        LayoutAlign::Max => AlignItems::FLEX_END,
        LayoutAlign::Stretch => AlignItems::STRETCH,
    };

    let width = match (al.mode, al.primary_sizing, al.counter_sizing) {
        (AutoLayoutMode::Horizontal, AxisSizing::Hug, _) => Dimension::auto(),
        (AutoLayoutMode::Vertical | AutoLayoutMode::Grid, _, AxisSizing::Hug) => Dimension::auto(),
        _ => Dimension::length(parent.width as f32),
    };

    let height = match (al.mode, al.primary_sizing, al.counter_sizing) {
        (AutoLayoutMode::Vertical, AxisSizing::Hug, _) => Dimension::auto(),
        (AutoLayoutMode::Horizontal | AutoLayoutMode::Grid, _, AxisSizing::Hug) => {
            Dimension::auto()
        }
        _ => Dimension::length(parent.height as f32),
    };

    let mut style = Style {
        display: if is_grid {
            Display::Grid
        } else {
            Display::Flex
        },
        flex_direction: if is_row {
            FlexDirection::Row
        } else {
            FlexDirection::Column
        },
        flex_wrap: if al.wrap {
            FlexWrap::Wrap
        } else {
            FlexWrap::NoWrap
        },
        justify_content,
        align_items,
        padding: Rect {
            top: LengthPercentage::length(al.padding_top as f32),
            right: LengthPercentage::length(al.padding_right as f32),
            bottom: LengthPercentage::length(al.padding_bottom as f32),
            left: LengthPercentage::length(al.padding_left as f32),
        },
        gap: Size {
            width: LengthPercentage::length(if is_row || is_grid {
                al.item_spacing as f32
            } else {
                al.counter_axis_spacing as f32
            }),
            height: LengthPercentage::length(if is_row {
                al.counter_axis_spacing as f32
            } else {
                al.item_spacing as f32
            }),
        },
        size: Size { width, height },
        ..Default::default()
    };

    if is_grid {
        let cols = al.grid_columns.max(2) as u16;
        style.grid_template_columns = vec![fr(1.0); cols as usize];
    }

    style
}

fn child_taffy_style(parent: &Node, child: &Node) -> Style {
    let al = &parent.auto_layout;
    let is_row = al.mode == AutoLayoutMode::Horizontal;
    let fill_h = child.child_layout.sizing_horizontal == AxisSizing::Fill;
    let fill_v = child.child_layout.sizing_vertical == AxisSizing::Fill;

    let flex_grow = if (is_row && fill_h) || (!is_row && fill_v) {
        1.0
    } else {
        0.0
    };

    let align_self = if (is_row && fill_v) || (!is_row && fill_h) {
        Some(AlignSelf::STRETCH)
    } else {
        None
    };

    let width = if fill_h {
        if is_row {
            Dimension::auto()
        } else {
            Dimension::percent(1.0)
        }
    } else {
        Dimension::length(child.width as f32)
    };

    let height = if fill_v {
        if !is_row {
            Dimension::auto()
        } else {
            Dimension::percent(1.0)
        }
    } else {
        Dimension::length(child.height as f32)
    };

    Style {
        flex_grow,
        flex_shrink: if flex_grow > 0.0 { 1.0 } else { 0.0 },
        align_self,
        size: Size { width, height },
        min_size: Size {
            width: child
                .child_layout
                .min_width
                .map(|v| LengthPercentageAuto::length(v as f32))
                .unwrap_or(LengthPercentageAuto::AUTO),
            height: child
                .child_layout
                .min_height
                .map(|v| LengthPercentageAuto::length(v as f32))
                .unwrap_or(LengthPercentageAuto::AUTO),
        },
        max_size: Size {
            width: child
                .child_layout
                .max_width
                .map(|v| LengthPercentageAuto::length(v as f32))
                .unwrap_or(LengthPercentageAuto::AUTO),
            height: child
                .child_layout
                .max_height
                .map(|v| LengthPercentageAuto::length(v as f32))
                .unwrap_or(LengthPercentageAuto::AUTO),
        },
        ..Default::default()
    }
}

/// Applies responsive constraints to direct children when a non-Auto-Layout parent frame is resized.
pub fn apply_constraints_on_parent_resize(
    page: &mut Page,
    parent_id: &str,
    old_w: f64,
    old_h: f64,
    new_w: f64,
    new_h: f64,
) {
    let Some(parent) = page.nodes.get(parent_id).cloned() else {
        return;
    };
    if parent.auto_layout.mode != AutoLayoutMode::None {
        return;
    }

    let dw = new_w - old_w;
    let dh = new_h - old_h;

    for cid in &parent.children {
        if let Some(child) = page.nodes.get_mut(cid) {
            match child.constraints.horizontal {
                ConstraintAxis::Min => {}
                ConstraintAxis::Max => child.x += dw,
                ConstraintAxis::Center => child.x += dw * 0.5,
                ConstraintAxis::Stretch => child.width = (child.width + dw).max(1.0),
                ConstraintAxis::Scale if old_w > 0.0 => {
                    let s = new_w / old_w;
                    child.x *= s;
                    child.width = (child.width * s).max(1.0);
                }
                ConstraintAxis::Scale => {}
            }

            match child.constraints.vertical {
                ConstraintAxis::Min => {}
                ConstraintAxis::Max => child.y += dh,
                ConstraintAxis::Center => child.y += dh * 0.5,
                ConstraintAxis::Stretch => child.height = (child.height + dh).max(1.0),
                ConstraintAxis::Scale if old_h > 0.0 => {
                    let s = new_h / old_h;
                    child.y *= s;
                    child.height = (child.height * s).max(1.0);
                }
                ConstraintAxis::Scale => {}
            }
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use minfigma_model::{AutoLayout, Constraints, NodeKind};

    #[test]
    fn horizontal_auto_layout_hugs_and_spaces_children() {
        let mut page = Page::new("p1", "Page 1");
        let mut frame = Node::new("f1".into(), "Row", NodeKind::Frame, 0.0, 0.0, 400.0, 100.0);
        frame.auto_layout = AutoLayout {
            mode: AutoLayoutMode::Horizontal,
            padding_top: 12.0,
            padding_right: 16.0,
            padding_bottom: 12.0,
            padding_left: 16.0,
            item_spacing: 10.0,
            primary_sizing: AxisSizing::Hug,
            counter_sizing: AxisSizing::Hug,
            ..Default::default()
        };
        page.insert_node(frame, None);
        page.insert_node(
            Node::new("c1".into(), "A", NodeKind::Rectangle, 0.0, 0.0, 50.0, 30.0),
            Some("f1"),
        );
        page.insert_node(
            Node::new("c2".into(), "B", NodeKind::Rectangle, 0.0, 0.0, 70.0, 40.0),
            Some("f1"),
        );

        run_auto_layout_for_page(&mut page);

        let f = &page.nodes["f1"];
        assert!((f.width - (16.0 + 50.0 + 10.0 + 70.0 + 16.0)).abs() < 1e-2);
        assert!((f.height - (12.0 + 40.0 + 12.0)).abs() < 1e-2);
        assert!((page.nodes["c1"].x - 16.0).abs() < 1e-2);
        assert!((page.nodes["c2"].x - (16.0 + 50.0 + 10.0)).abs() < 1e-2);
    }

    #[test]
    fn fill_container_child_expands_inside_vertical_layout() {
        let mut page = Page::new("p1", "Page 1");
        let mut frame = Node::new("f1".into(), "Col", NodeKind::Frame, 0.0, 0.0, 300.0, 200.0);
        frame.auto_layout = AutoLayout {
            mode: AutoLayoutMode::Vertical,
            padding_left: 20.0,
            padding_right: 20.0,
            ..Default::default()
        };
        page.insert_node(frame, None);
        let mut child = Node::new(
            "c1".into(),
            "Banner",
            NodeKind::Rectangle,
            0.0,
            0.0,
            50.0,
            40.0,
        );
        child.child_layout.sizing_horizontal = AxisSizing::Fill;
        child.child_layout.sizing_vertical = AxisSizing::Fill;
        page.insert_node(child, Some("f1"));

        run_auto_layout_for_page(&mut page);

        let c = &page.nodes["c1"];
        assert!((c.width - 260.0).abs() < 1e-2);
        assert!((c.height - 200.0).abs() < 1e-2);
    }

    #[test]
    fn constraints_stretch_and_pin_max() {
        let mut page = Page::new("p1", "Page 1");
        page.insert_node(
            Node::new("f1".into(), "F", NodeKind::Frame, 0.0, 0.0, 200.0, 100.0),
            None,
        );
        let mut c = Node::new(
            "c1".into(),
            "Box",
            NodeKind::Rectangle,
            20.0,
            10.0,
            100.0,
            20.0,
        );
        c.constraints = Constraints {
            horizontal: ConstraintAxis::Stretch,
            vertical: ConstraintAxis::Max,
        };
        page.insert_node(c, Some("f1"));
        apply_constraints_on_parent_resize(&mut page, "f1", 200.0, 100.0, 300.0, 150.0);
        assert!((page.nodes["c1"].width - 200.0).abs() < 1e-6);
        assert!((page.nodes["c1"].y - 60.0).abs() < 1e-6);
    }
}
