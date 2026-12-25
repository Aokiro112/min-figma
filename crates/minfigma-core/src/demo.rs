use minfigma_model::{
    AutoLayout, AutoLayoutMode, AxisSizing, Color, CornerRadii, Document, Interaction,
    InteractionAction, InteractionTrigger, LayoutAlign, Node, NodeKind, Page, Paint, Stroke,
    StrokeAlign, StrokeCap, StrokeJoin, TextAlign, TextStyle, TransitionType, VectorNetwork,
    VectorRegion, VectorSegment, VectorVertex, WindingRule, new_id,
};

/// Builds a rich, clean-room starter document demonstrating Design, Auto Layout,
/// Components/Instances, Variable Modes, Prototyping, Whiteboarding, and Slides.
pub fn starter_showcase() -> Document {
    let mut doc = Document::new("MIN-FIGMA Studio Starter");
    let page1_id = doc.active_page_id.clone();

    if let Some(p1) = doc.pages.get_mut(0) {
        p1.name = "UI Design & Prototype".to_string();

        // Screen 1: Mobile Hero Frame with Auto Layout
        let mut frame1 = Node::new(
            "frame_home".into(),
            "Home Screen",
            NodeKind::Frame,
            80.0,
            60.0,
            390.0,
            680.0,
        );
        frame1.corner_radii = CornerRadii::uniform(28.0);
        frame1.fills = vec![Paint::Solid {
            color: Color::from_hex("#161310").unwrap(),
            variable_id: Some("var_surface".into()),
            visible: true,
        }];
        frame1.strokes = vec![Stroke {
            paint: Paint::Solid {
                color: Color::from_hex("#3E332A").unwrap(),
                variable_id: None,
                visible: true,
            },
            weight: 1.5,
            align: StrokeAlign::Inside,
            cap: StrokeCap::Butt,
            join: StrokeJoin::Miter,
            dash_pattern: vec![],
            visible: true,
        }];
        frame1.auto_layout = AutoLayout {
            mode: AutoLayoutMode::Vertical,
            padding_top: 32.0,
            padding_right: 24.0,
            padding_bottom: 28.0,
            padding_left: 24.0,
            item_spacing: 20.0,
            counter_axis_spacing: 0.0,
            primary_align: LayoutAlign::Min,
            counter_align: LayoutAlign::Stretch,
            primary_sizing: AxisSizing::Fixed,
            counter_sizing: AxisSizing::Fixed,
            wrap: false,
            grid_columns: 2,
        };
        frame1.dev.ready_for_dev = true;
        frame1.dev.notes = "Primary landing frame using Theme Tokens variable bindings.".into();
        p1.insert_node(frame1, None);

        let mut badge = Node::new(
            "badge_pill".into(),
            "Edition Badge",
            NodeKind::Frame,
            0.0,
            0.0,
            160.0,
            32.0,
        );
        badge.corner_radii = CornerRadii::uniform(999.0);
        badge.fills = vec![Paint::Solid {
            color: Color::from_hex("#362023").unwrap(),
            variable_id: None,
            visible: true,
        }];
        badge.auto_layout = AutoLayout {
            mode: AutoLayoutMode::Horizontal,
            padding_top: 6.0,
            padding_right: 14.0,
            padding_bottom: 6.0,
            padding_left: 14.0,
            item_spacing: 8.0,
            primary_align: LayoutAlign::Center,
            counter_align: LayoutAlign::Center,
            primary_sizing: AxisSizing::Hug,
            counter_sizing: AxisSizing::Hug,
            ..Default::default()
        };
        p1.insert_node(badge, Some("frame_home"));

        let mut badge_txt = Node::new(
            "badge_txt".into(),
            "Badge Label",
            NodeKind::Text,
            0.0,
            0.0,
            132.0,
            18.0,
        );
        badge_txt.text = Some("OPEN SOURCE STUDIO".into());
        badge_txt.text_style = Some(TextStyle {
            font_family: "Inter".into(),
            font_size: 11.0,
            font_weight: 600,
            line_height: 16.0,
            letter_spacing: 1.1,
            text_align: TextAlign::Center,
        });
        badge_txt.fills = vec![Paint::Solid {
            color: Color::from_hex("#D99B52").unwrap(),
            variable_id: Some("var_accent".into()),
            visible: true,
        }];
        p1.insert_node(badge_txt, Some("badge_pill"));

        let mut title = Node::new(
            "hero_title".into(),
            "Headline",
            NodeKind::Text,
            0.0,
            0.0,
            342.0,
            88.0,
        );
        title.text = Some("Craft Precision Interfaces Locally.".into());
        title.text_style = Some(TextStyle {
            font_family: "Instrument Serif".into(),
            font_size: 36.0,
            font_weight: 400,
            line_height: 42.0,
            letter_spacing: -0.4,
            text_align: TextAlign::Left,
        });
        title.fills = vec![Paint::Solid {
            color: Color::from_hex("#F3EDE6").unwrap(),
            variable_id: Some("var_ink".into()),
            visible: true,
        }];
        p1.insert_node(title, Some("frame_home"));

        let mut body = Node::new(
            "hero_body".into(),
            "Subcopy",
            NodeKind::Text,
            0.0,
            0.0,
            342.0,
            66.0,
        );
        body.text = Some(
            "Rust-powered geometry, Taffy Auto Layout, native .minfigma files, and offline-first developer handoff."
                .into(),
        );
        body.text_style = Some(TextStyle {
            font_family: "Inter".into(),
            font_size: 14.0,
            font_weight: 400,
            line_height: 21.0,
            letter_spacing: 0.0,
            text_align: TextAlign::Left,
        });
        body.fills = vec![Paint::Solid {
            color: Color::from_hex("#B5AAA0").unwrap(),
            variable_id: None,
            visible: true,
        }];
        p1.insert_node(body, Some("frame_home"));

        // Vector emblem inside Home frame
        let mut vector_card = Node::new(
            "vector_preview".into(),
            "Vector Emblem",
            NodeKind::Vector,
            0.0,
            0.0,
            342.0,
            180.0,
        );
        vector_card.fills = vec![Paint::Solid {
            color: Color::from_hex("#392A16").unwrap(),
            variable_id: None,
            visible: true,
        }];
        vector_card.strokes = vec![Stroke {
            paint: Paint::Solid {
                color: Color::from_hex("#D99B52").unwrap(),
                variable_id: Some("var_accent".into()),
                visible: true,
            },
            weight: 2.0,
            align: StrokeAlign::Center,
            cap: StrokeCap::Round,
            join: StrokeJoin::Round,
            dash_pattern: vec![],
            visible: true,
        }];
        vector_card.vector_network = Some(VectorNetwork {
            vertices: vec![
                VectorVertex {
                    x: 40.0,
                    y: 140.0,
                    stroke_cap: StrokeCap::Round,
                },
                VectorVertex {
                    x: 171.0,
                    y: 26.0,
                    stroke_cap: StrokeCap::Round,
                },
                VectorVertex {
                    x: 302.0,
                    y: 140.0,
                    stroke_cap: StrokeCap::Round,
                },
                VectorVertex {
                    x: 171.0,
                    y: 98.0,
                    stroke_cap: StrokeCap::Round,
                },
            ],
            segments: vec![
                VectorSegment {
                    start: 0,
                    end: 1,
                    tangent_start: [20.0, -70.0],
                    tangent_end: [-40.0, 0.0],
                },
                VectorSegment {
                    start: 1,
                    end: 2,
                    tangent_start: [40.0, 0.0],
                    tangent_end: [-20.0, -70.0],
                },
                VectorSegment {
                    start: 2,
                    end: 3,
                    tangent_start: [-40.0, 10.0],
                    tangent_end: [40.0, 10.0],
                },
                VectorSegment {
                    start: 3,
                    end: 0,
                    tangent_start: [-40.0, 10.0],
                    tangent_end: [40.0, 10.0],
                },
            ],
            regions: vec![VectorRegion {
                loops: vec![vec![0, 1, 2, 3]],
                winding_rule: WindingRule::NonZero,
            }],
        });
        p1.insert_node(vector_card, Some("frame_home"));

        // Reusable Primary Button Component placed inside Home Frame (with Prototype Navigation!)
        let mut cta_comp = Node::new(
            "comp_cta".into(),
            "Primary CTA",
            NodeKind::Component,
            0.0,
            0.0,
            342.0,
            52.0,
        );
        cta_comp.corner_radii = CornerRadii::uniform(12.0);
        cta_comp.fills = vec![Paint::Solid {
            color: Color::from_hex("#D99B52").unwrap(),
            variable_id: Some("var_accent".into()),
            visible: true,
        }];
        cta_comp.auto_layout = AutoLayout {
            mode: AutoLayoutMode::Horizontal,
            primary_align: LayoutAlign::Center,
            counter_align: LayoutAlign::Center,
            primary_sizing: AxisSizing::Fixed,
            counter_sizing: AxisSizing::Fixed,
            ..Default::default()
        };
        cta_comp.interactions.push(Interaction {
            id: new_id("int"),
            trigger: InteractionTrigger::OnClick,
            action: InteractionAction::Navigate {
                target_frame_id: "frame_inspect".into(),
            },
            transition: TransitionType::SlideLeft,
            duration_ms: 260,
        });
        p1.insert_node(cta_comp, Some("frame_home"));

        let mut cta_label = Node::new(
            "cta_label".into(),
            "Button Label",
            NodeKind::Text,
            0.0,
            0.0,
            180.0,
            20.0,
        );
        cta_label.text = Some("Open Specs Screen ->".into());
        cta_label.text_style = Some(TextStyle {
            font_family: "Inter".into(),
            font_size: 14.0,
            font_weight: 600,
            line_height: 20.0,
            letter_spacing: 0.2,
            text_align: TextAlign::Center,
        });
        cta_label.fills = vec![Paint::Solid {
            color: Color::from_hex("#080705").unwrap(),
            variable_id: None,
            visible: true,
        }];
        p1.insert_node(cta_label, Some("comp_cta"));

        // Screen 2: Specs / Prototype Target Screen
        let mut frame2 = Node::new(
            "frame_inspect".into(),
            "Specs Screen",
            NodeKind::Frame,
            560.0,
            60.0,
            390.0,
            680.0,
        );
        frame2.corner_radii = CornerRadii::uniform(28.0);
        frame2.fills = vec![Paint::Solid {
            color: Color::from_hex("#161310").unwrap(),
            variable_id: Some("var_surface".into()),
            visible: true,
        }];
        frame2.strokes = vec![Stroke {
            paint: Paint::Solid {
                color: Color::from_hex("#3E332A").unwrap(),
                variable_id: None,
                visible: true,
            },
            weight: 1.5,
            align: StrokeAlign::Inside,
            cap: StrokeCap::Butt,
            join: StrokeJoin::Miter,
            dash_pattern: vec![],
            visible: true,
        }];
        frame2.auto_layout = AutoLayout {
            mode: AutoLayoutMode::Vertical,
            padding_top: 32.0,
            padding_right: 24.0,
            padding_bottom: 28.0,
            padding_left: 24.0,
            item_spacing: 16.0,
            primary_align: LayoutAlign::Min,
            counter_align: LayoutAlign::Stretch,
            ..Default::default()
        };
        p1.insert_node(frame2, None);

        let mut back_btn = Node::new(
            "btn_back".into(),
            "Back Action",
            NodeKind::Frame,
            0.0,
            0.0,
            110.0,
            36.0,
        );
        back_btn.corner_radii = CornerRadii::uniform(8.0);
        back_btn.fills = vec![Paint::Solid {
            color: Color::from_hex("#362023").unwrap(),
            variable_id: None,
            visible: true,
        }];
        back_btn.interactions.push(Interaction {
            id: new_id("int"),
            trigger: InteractionTrigger::OnClick,
            action: InteractionAction::Back,
            transition: TransitionType::SlideRight,
            duration_ms: 240,
        });
        back_btn.auto_layout = AutoLayout {
            mode: AutoLayoutMode::Horizontal,
            primary_align: LayoutAlign::Center,
            counter_align: LayoutAlign::Center,
            ..Default::default()
        };
        p1.insert_node(back_btn, Some("frame_inspect"));

        let mut back_txt = Node::new(
            "back_txt".into(),
            "Back Label",
            NodeKind::Text,
            0.0,
            0.0,
            80.0,
            18.0,
        );
        back_txt.text = Some("<- Back".into());
        back_txt.text_style = Some(TextStyle {
            font_family: "Inter".into(),
            font_size: 13.0,
            font_weight: 600,
            line_height: 18.0,
            letter_spacing: 0.0,
            text_align: TextAlign::Center,
        });
        p1.insert_node(back_txt, Some("btn_back"));

        let mut spec_title = Node::new(
            "spec_title".into(),
            "Screen Title",
            NodeKind::Text,
            0.0,
            0.0,
            342.0,
            40.0,
        );
        spec_title.text = Some("Tokenized Architecture".into());
        spec_title.text_style = Some(TextStyle {
            font_family: "Instrument Serif".into(),
            font_size: 30.0,
            font_weight: 400,
            line_height: 36.0,
            letter_spacing: 0.0,
            text_align: TextAlign::Left,
        });
        spec_title.fills = vec![Paint::Solid {
            color: Color::from_hex("#F3EDE6").unwrap(),
            variable_id: Some("var_ink".into()),
            visible: true,
        }];
        p1.insert_node(spec_title, Some("frame_inspect"));

        // Sticky note & connector beside the frames (FigJam-style annotation)
        let mut sticky = Node::new(
            "sticky_note_1".into(),
            "Review Note",
            NodeKind::StickyNote,
            1020.0,
            120.0,
            220.0,
            160.0,
        );
        sticky.text = Some(
            "Prototype tip:\nClick 'Play' in the top bar and click 'Open Specs Screen ->' to test transitions."
                .into(),
        );
        p1.insert_node(sticky, None);

        let mut conn = Node::new(
            "conn_1".into(),
            "Flow Connector",
            NodeKind::Connector,
            0.0,
            0.0,
            10.0,
            10.0,
        );
        conn.connector_start_id = Some("frame_inspect".into());
        conn.connector_end_id = Some("sticky_note_1".into());
        p1.insert_node(conn, None);
    }

    // Page 2: Presentation Deck (Slides mode demo)
    let mut slides_page = Page::new("page_slides", "Presentation Deck");
    let mut slide1 = Node::new(
        "slide_1".into(),
        "Slide 01 — Vision",
        NodeKind::Slide,
        80.0,
        80.0,
        960.0,
        540.0,
    );
    slide1.fills = vec![Paint::Solid {
        color: Color::from_hex("#080705").unwrap(),
        variable_id: None,
        visible: true,
    }];
    slide1.presenter_notes =
        Some("Introduce MIN-FIGMA's clean-room Rust + Electron architecture.".into());
    slides_page.insert_node(slide1, None);

    let mut s1_title = Node::new(
        "s1_title".into(),
        "Deck Headline",
        NodeKind::Text,
        72.0,
        180.0,
        780.0,
        72.0,
    );
    s1_title.text = Some("MIN-FIGMA: Local-First Design Engineering".into());
    s1_title.text_style = Some(TextStyle {
        font_family: "Instrument Serif".into(),
        font_size: 46.0,
        font_weight: 400,
        line_height: 54.0,
        letter_spacing: -0.5,
        text_align: TextAlign::Left,
    });
    slides_page.insert_node(s1_title, Some("slide_1"));

    doc.pages.push(slides_page);
    doc.active_page_id = page1_id;
    doc
}
