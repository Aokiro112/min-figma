use serde::{Deserialize, Serialize};
use std::collections::BTreeMap;
use uuid::Uuid;

pub const SCHEMA_VERSION: u32 = 1;

pub type NodeId = String;

pub fn new_id(prefix: &str) -> String {
    let raw = Uuid::new_v4().simple().to_string();
    format!("{prefix}_{}", &raw[..12])
}

#[derive(Debug, Clone, Copy, PartialEq, Serialize, Deserialize)]
pub struct Color {
    pub r: f64,
    pub g: f64,
    pub b: f64,
    #[serde(default = "default_one")]
    pub a: f64,
}

fn default_one() -> f64 {
    1.0
}

fn default_true() -> bool {
    true
}

impl Default for Color {
    fn default() -> Self {
        Self {
            r: 0.463,
            g: 0.408,
            b: 0.949,
            a: 1.0,
        }
    }
}

impl Color {
    pub const fn rgba(r: f64, g: f64, b: f64, a: f64) -> Self {
        Self { r, g, b, a }
    }

    pub fn from_hex(hex: &str) -> Option<Self> {
        let s = hex.trim().trim_start_matches('#');
        match s.len() {
            6 => {
                let r = u8::from_str_radix(&s[0..2], 16).ok()? as f64 / 255.0;
                let g = u8::from_str_radix(&s[2..4], 16).ok()? as f64 / 255.0;
                let b = u8::from_str_radix(&s[4..6], 16).ok()? as f64 / 255.0;
                Some(Self { r, g, b, a: 1.0 })
            }
            8 => {
                let r = u8::from_str_radix(&s[0..2], 16).ok()? as f64 / 255.0;
                let g = u8::from_str_radix(&s[2..4], 16).ok()? as f64 / 255.0;
                let b = u8::from_str_radix(&s[4..6], 16).ok()? as f64 / 255.0;
                let a = u8::from_str_radix(&s[6..8], 16).ok()? as f64 / 255.0;
                Some(Self { r, g, b, a })
            }
            _ => None,
        }
    }

    pub fn to_hex(&self) -> String {
        let r = (self.r.clamp(0.0, 1.0) * 255.0).round() as u8;
        let g = (self.g.clamp(0.0, 1.0) * 255.0).round() as u8;
        let b = (self.b.clamp(0.0, 1.0) * 255.0).round() as u8;
        format!("#{:02X}{:02X}{:02X}", r, g, b)
    }

    pub fn to_css_rgba(&self) -> String {
        let r = (self.r.clamp(0.0, 1.0) * 255.0).round() as u8;
        let g = (self.g.clamp(0.0, 1.0) * 255.0).round() as u8;
        let b = (self.b.clamp(0.0, 1.0) * 255.0).round() as u8;
        if (self.a - 1.0).abs() < 1e-4 {
            format!("rgb({r}, {g}, {b})")
        } else {
            format!("rgba({r}, {g}, {b}, {:.3})", self.a.clamp(0.0, 1.0))
        }
    }
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct GradientStop {
    pub offset: f64,
    pub color: Color,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(tag = "type", rename_all = "SCREAMING_SNAKE_CASE")]
pub enum Paint {
    Solid {
        color: Color,
        #[serde(default)]
        variable_id: Option<String>,
        #[serde(default = "default_true")]
        visible: bool,
    },
    LinearGradient {
        stops: Vec<GradientStop>,
        start: [f64; 2],
        end: [f64; 2],
        #[serde(default = "default_true")]
        visible: bool,
    },
    RadialGradient {
        stops: Vec<GradientStop>,
        center: [f64; 2],
        radius: f64,
        #[serde(default = "default_true")]
        visible: bool,
    },
    Image {
        asset_id: String,
        #[serde(default = "default_true")]
        visible: bool,
    },
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, Default)]
#[serde(rename_all = "SCREAMING_SNAKE_CASE")]
pub enum StrokeAlign {
    #[default]
    Center,
    Inside,
    Outside,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, Default)]
#[serde(rename_all = "SCREAMING_SNAKE_CASE")]
pub enum StrokeCap {
    #[default]
    Butt,
    Round,
    Square,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, Default)]
#[serde(rename_all = "SCREAMING_SNAKE_CASE")]
pub enum StrokeJoin {
    #[default]
    Miter,
    Round,
    Bevel,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct Stroke {
    pub paint: Paint,
    pub weight: f64,
    #[serde(default)]
    pub align: StrokeAlign,
    #[serde(default)]
    pub cap: StrokeCap,
    #[serde(default)]
    pub join: StrokeJoin,
    #[serde(default)]
    pub dash_pattern: Vec<f64>,
    #[serde(default = "default_true")]
    pub visible: bool,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(tag = "type", rename_all = "SCREAMING_SNAKE_CASE")]
pub enum Effect {
    DropShadow {
        color: Color,
        offset_x: f64,
        offset_y: f64,
        blur: f64,
        #[serde(default)]
        spread: f64,
        #[serde(default = "default_true")]
        visible: bool,
    },
    InnerShadow {
        color: Color,
        offset_x: f64,
        offset_y: f64,
        blur: f64,
        #[serde(default)]
        spread: f64,
        #[serde(default = "default_true")]
        visible: bool,
    },
    LayerBlur {
        radius: f64,
        #[serde(default = "default_true")]
        visible: bool,
    },
}

#[derive(Debug, Clone, Copy, PartialEq, Serialize, Deserialize, Default)]
pub struct CornerRadii {
    pub top_left: f64,
    pub top_right: f64,
    pub bottom_right: f64,
    pub bottom_left: f64,
}

impl CornerRadii {
    pub const fn uniform(r: f64) -> Self {
        Self {
            top_left: r,
            top_right: r,
            bottom_right: r,
            bottom_left: r,
        }
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, Default)]
#[serde(rename_all = "SCREAMING_SNAKE_CASE")]
pub enum ConstraintAxis {
    #[default]
    Min,
    Center,
    Max,
    Stretch,
    Scale,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, Default)]
pub struct Constraints {
    pub horizontal: ConstraintAxis,
    pub vertical: ConstraintAxis,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, Default)]
#[serde(rename_all = "SCREAMING_SNAKE_CASE")]
pub enum AutoLayoutMode {
    #[default]
    None,
    Horizontal,
    Vertical,
    Grid,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, Default)]
#[serde(rename_all = "SCREAMING_SNAKE_CASE")]
pub enum LayoutAlign {
    #[default]
    Min,
    Center,
    Max,
    SpaceBetween,
    Stretch,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, Default)]
#[serde(rename_all = "SCREAMING_SNAKE_CASE")]
pub enum AxisSizing {
    #[default]
    Fixed,
    Hug,
    Fill,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, Default)]
#[serde(rename_all = "SCREAMING_SNAKE_CASE")]
pub enum LayoutPositioning {
    #[default]
    Auto,
    Absolute,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize, Default)]
pub struct AutoLayout {
    pub mode: AutoLayoutMode,
    #[serde(default)]
    pub padding_top: f64,
    #[serde(default)]
    pub padding_right: f64,
    #[serde(default)]
    pub padding_bottom: f64,
    #[serde(default)]
    pub padding_left: f64,
    #[serde(default)]
    pub item_spacing: f64,
    #[serde(default)]
    pub counter_axis_spacing: f64,
    #[serde(default)]
    pub primary_align: LayoutAlign,
    #[serde(default)]
    pub counter_align: LayoutAlign,
    #[serde(default)]
    pub primary_sizing: AxisSizing,
    #[serde(default)]
    pub counter_sizing: AxisSizing,
    #[serde(default)]
    pub wrap: bool,
    #[serde(default)]
    pub grid_columns: u32,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize, Default)]
pub struct ChildLayoutProps {
    #[serde(default)]
    pub sizing_horizontal: AxisSizing,
    #[serde(default)]
    pub sizing_vertical: AxisSizing,
    #[serde(default)]
    pub positioning: LayoutPositioning,
    #[serde(default)]
    pub min_width: Option<f64>,
    #[serde(default)]
    pub max_width: Option<f64>,
    #[serde(default)]
    pub min_height: Option<f64>,
    #[serde(default)]
    pub max_height: Option<f64>,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct VectorVertex {
    pub x: f64,
    pub y: f64,
    #[serde(default)]
    pub stroke_cap: StrokeCap,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct VectorSegment {
    pub start: usize,
    pub end: usize,
    #[serde(default)]
    pub tangent_start: [f64; 2],
    #[serde(default)]
    pub tangent_end: [f64; 2],
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, Default)]
#[serde(rename_all = "SCREAMING_SNAKE_CASE")]
pub enum WindingRule {
    #[default]
    NonZero,
    EvenOdd,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct VectorRegion {
    pub loops: Vec<Vec<usize>>,
    #[serde(default)]
    pub winding_rule: WindingRule,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize, Default)]
pub struct VectorNetwork {
    pub vertices: Vec<VectorVertex>,
    pub segments: Vec<VectorSegment>,
    #[serde(default)]
    pub regions: Vec<VectorRegion>,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, Default)]
#[serde(rename_all = "SCREAMING_SNAKE_CASE")]
pub enum TextAlign {
    #[default]
    Left,
    Center,
    Right,
    Justify,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct TextStyle {
    pub font_family: String,
    pub font_size: f64,
    pub font_weight: u16,
    pub line_height: f64,
    #[serde(default)]
    pub letter_spacing: f64,
    #[serde(default)]
    pub text_align: TextAlign,
}

impl Default for TextStyle {
    fn default() -> Self {
        Self {
            font_family: "Inter".to_string(),
            font_size: 16.0,
            font_weight: 500,
            line_height: 24.0,
            letter_spacing: 0.0,
            text_align: TextAlign::Left,
        }
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, Default)]
#[serde(rename_all = "SCREAMING_SNAKE_CASE")]
pub enum InteractionTrigger {
    #[default]
    OnClick,
    OnHover,
    OnDrag,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, Default)]
#[serde(rename_all = "SCREAMING_SNAKE_CASE")]
pub enum TransitionType {
    #[default]
    Instant,
    Dissolve,
    SlideLeft,
    SlideRight,
    SmartAnimate,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(tag = "type", rename_all = "SCREAMING_SNAKE_CASE")]
pub enum InteractionAction {
    Navigate {
        target_frame_id: NodeId,
    },
    OpenOverlay {
        target_frame_id: NodeId,
        #[serde(default = "default_backdrop")]
        backdrop_opacity: f64,
    },
    CloseOverlay,
    Back,
    SetVariable {
        variable_id: String,
        value: VariableValue,
    },
}

fn default_backdrop() -> f64 {
    0.45
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct Interaction {
    pub id: String,
    pub trigger: InteractionTrigger,
    pub action: InteractionAction,
    #[serde(default)]
    pub transition: TransitionType,
    #[serde(default = "default_duration")]
    pub duration_ms: u32,
}

fn default_duration() -> u32 {
    240
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize, Default)]
pub struct DevResourceLink {
    pub label: String,
    pub url: String,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize, Default)]
pub struct DevAnnotation {
    #[serde(default)]
    pub ready_for_dev: bool,
    #[serde(default)]
    pub notes: String,
    #[serde(default)]
    pub links: Vec<DevResourceLink>,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, Default)]
#[serde(rename_all = "SCREAMING_SNAKE_CASE")]
pub enum BlendMode {
    #[default]
    Normal,
    Multiply,
    Screen,
    Overlay,
    Darken,
    Lighten,
    ColorDodge,
    ColorBurn,
    HardLight,
    SoftLight,
    Difference,
    Exclusion,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, Default)]
#[serde(rename_all = "SCREAMING_SNAKE_CASE")]
pub enum TextAutoResize {
    #[default]
    Fixed,
    AutoWidth,
    AutoHeight,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, Default)]
#[serde(rename_all = "SCREAMING_SNAKE_CASE")]
pub enum TextDecoration {
    #[default]
    None,
    Underline,
    Strikethrough,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, Default)]
#[serde(rename_all = "SCREAMING_SNAKE_CASE")]
pub enum ImageScaleMode {
    #[default]
    Fill,
    Fit,
    Crop,
    Tile,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize, Default)]
pub struct AppliedStyles {
    #[serde(default)]
    pub fill_style_id: Option<String>,
    #[serde(default)]
    pub text_style_id: Option<String>,
    #[serde(default)]
    pub effect_style_id: Option<String>,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct PrototypeSettings {
    #[serde(default = "default_proto_device")]
    pub device: String,
    #[serde(default = "default_proto_orientation")]
    pub orientation: String,
    #[serde(default = "default_proto_bg")]
    pub background: Color,
    #[serde(default)]
    pub starting_frame_id: Option<NodeId>,
}

fn default_proto_device() -> String {
    "NONE".to_string()
}

fn default_proto_orientation() -> String {
    "PORTRAIT".to_string()
}

fn default_proto_bg() -> Color {
    Color::rgba(0.118, 0.118, 0.118, 1.0)
}

impl Default for PrototypeSettings {
    fn default() -> Self {
        Self {
            device: default_proto_device(),
            orientation: default_proto_orientation(),
            background: default_proto_bg(),
            starting_frame_id: None,
        }
    }
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct DocumentVersion {
    pub id: String,
    pub label: String,
    pub created_at: String,
    pub snapshot_json: String,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "SCREAMING_SNAKE_CASE")]
pub enum NodeKind {
    Frame,
    Section,
    Group,
    Slice,
    Rectangle,
    Ellipse,
    Line,
    Arrow,
    Polygon,
    Star,
    Vector,
    Text,
    Image,
    StickyNote,
    Connector,
    Slide,
    Component,
    ComponentSet,
    Instance,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct Node {
    pub id: NodeId,
    pub name: String,
    pub kind: NodeKind,
    #[serde(default)]
    pub parent_id: Option<NodeId>,
    #[serde(default)]
    pub children: Vec<NodeId>,
    pub x: f64,
    pub y: f64,
    pub width: f64,
    pub height: f64,
    #[serde(default)]
    pub rotation_deg: f64,
    #[serde(default)]
    pub flip_x: bool,
    #[serde(default)]
    pub flip_y: bool,
    #[serde(default)]
    pub aspect_ratio_locked: bool,
    #[serde(default = "default_true")]
    pub visible: bool,
    #[serde(default)]
    pub locked: bool,
    #[serde(default = "default_one")]
    pub opacity: f64,
    #[serde(default)]
    pub blend_mode: BlendMode,
    #[serde(default)]
    pub clip_content: bool,
    #[serde(default)]
    pub fills: Vec<Paint>,
    #[serde(default)]
    pub strokes: Vec<Stroke>,
    #[serde(default)]
    pub effects: Vec<Effect>,
    #[serde(default)]
    pub corner_radii: CornerRadii,
    #[serde(default)]
    pub constraints: Constraints,
    #[serde(default)]
    pub auto_layout: AutoLayout,
    #[serde(default)]
    pub child_layout: ChildLayoutProps,
    #[serde(default)]
    pub text: Option<String>,
    #[serde(default)]
    pub text_style: Option<TextStyle>,
    #[serde(default)]
    pub text_auto_resize: TextAutoResize,
    #[serde(default)]
    pub text_decoration: TextDecoration,
    #[serde(default)]
    pub image_scale_mode: ImageScaleMode,
    #[serde(default)]
    pub vector_network: Option<VectorNetwork>,
    #[serde(default = "default_polygon_sides")]
    pub polygon_sides: u32,
    #[serde(default = "default_star_inner")]
    pub star_inner_ratio: f64,
    #[serde(default)]
    pub component_id: Option<NodeId>,
    #[serde(default)]
    pub variant_properties: BTreeMap<String, String>,
    #[serde(default)]
    pub bound_variables: BTreeMap<String, String>,
    #[serde(default)]
    pub applied_styles: AppliedStyles,
    #[serde(default)]
    pub interactions: Vec<Interaction>,
    #[serde(default)]
    pub dev: DevAnnotation,
    #[serde(default)]
    pub connector_start_id: Option<NodeId>,
    #[serde(default)]
    pub connector_end_id: Option<NodeId>,
    #[serde(default)]
    pub presenter_notes: Option<String>,
}

fn default_polygon_sides() -> u32 {
    3
}

fn default_star_inner() -> f64 {
    0.45
}

impl Node {
    pub fn new(
        id: NodeId,
        name: impl Into<String>,
        kind: NodeKind,
        x: f64,
        y: f64,
        w: f64,
        h: f64,
    ) -> Self {
        let default_fill = match kind {
            NodeKind::Frame | NodeKind::Component | NodeKind::Slide => {
                vec![Paint::Solid {
                    color: Color::from_hex("#292A35").unwrap(),
                    variable_id: None,
                    visible: true,
                }]
            }
            NodeKind::Section => vec![Paint::Solid {
                color: Color::rgba(0.161, 0.165, 0.208, 0.45),
                variable_id: None,
                visible: true,
            }],
            NodeKind::StickyNote => vec![Paint::Solid {
                color: Color::from_hex("#F5D87A").unwrap(),
                variable_id: None,
                visible: true,
            }],
            NodeKind::Text => vec![Paint::Solid {
                color: Color::from_hex("#F4F4F7").unwrap(),
                variable_id: None,
                visible: true,
            }],
            NodeKind::Line
            | NodeKind::Arrow
            | NodeKind::Connector
            | NodeKind::Group
            | NodeKind::Slice
            | NodeKind::ComponentSet => {
                vec![]
            }
            _ => vec![Paint::Solid {
                color: Color::from_hex("#7668F2").unwrap(),
                variable_id: None,
                visible: true,
            }],
        };

        let default_strokes = match kind {
            NodeKind::Line | NodeKind::Arrow | NodeKind::Connector => vec![Stroke {
                paint: Paint::Solid {
                    color: Color::from_hex("#C2C3CE").unwrap(),
                    variable_id: None,
                    visible: true,
                },
                weight: 2.0,
                align: StrokeAlign::Center,
                cap: StrokeCap::Round,
                join: StrokeJoin::Round,
                dash_pattern: vec![],
                visible: true,
            }],
            NodeKind::Section => vec![Stroke {
                paint: Paint::Solid {
                    color: Color::from_hex("#555766").unwrap(),
                    variable_id: None,
                    visible: true,
                },
                weight: 1.2,
                align: StrokeAlign::Inside,
                cap: StrokeCap::Butt,
                join: StrokeJoin::Miter,
                dash_pattern: vec![6.0, 4.0],
                visible: true,
            }],
            NodeKind::ComponentSet => vec![Stroke {
                paint: Paint::Solid {
                    color: Color::from_hex("#8B80FF").unwrap(),
                    variable_id: None,
                    visible: true,
                },
                weight: 1.5,
                align: StrokeAlign::Inside,
                cap: StrokeCap::Butt,
                join: StrokeJoin::Miter,
                dash_pattern: vec![6.0, 4.0],
                visible: true,
            }],
            NodeKind::Slice => vec![Stroke {
                paint: Paint::Solid {
                    color: Color::from_hex("#35B881").unwrap(),
                    variable_id: None,
                    visible: true,
                },
                weight: 1.2,
                align: StrokeAlign::Inside,
                cap: StrokeCap::Butt,
                join: StrokeJoin::Miter,
                dash_pattern: vec![4.0, 4.0],
                visible: true,
            }],
            _ => vec![],
        };

        Self {
            id,
            name: name.into(),
            kind,
            parent_id: None,
            children: vec![],
            x,
            y,
            width: w,
            height: h,
            rotation_deg: 0.0,
            flip_x: false,
            flip_y: false,
            aspect_ratio_locked: false,
            visible: true,
            locked: false,
            opacity: 1.0,
            blend_mode: BlendMode::Normal,
            clip_content: matches!(
                kind,
                NodeKind::Frame | NodeKind::Component | NodeKind::Instance | NodeKind::Slide
            ),
            fills: default_fill,
            strokes: default_strokes,
            effects: vec![],
            corner_radii: if kind == NodeKind::StickyNote {
                CornerRadii::uniform(12.0)
            } else {
                CornerRadii::default()
            },
            constraints: Constraints::default(),
            auto_layout: AutoLayout::default(),
            child_layout: ChildLayoutProps::default(),
            text: match kind {
                NodeKind::Text => Some("Heading".to_string()),
                NodeKind::StickyNote => Some("Sticky note".to_string()),
                _ => None,
            },
            text_style: match kind {
                NodeKind::Text => Some(TextStyle::default()),
                NodeKind::StickyNote => Some(TextStyle {
                    font_family: "Inter".to_string(),
                    font_size: 14.0,
                    font_weight: 500,
                    line_height: 20.0,
                    letter_spacing: 0.0,
                    text_align: TextAlign::Left,
                }),
                _ => None,
            },
            text_auto_resize: TextAutoResize::Fixed,
            text_decoration: TextDecoration::None,
            image_scale_mode: ImageScaleMode::Fill,
            vector_network: None,
            polygon_sides: 3,
            star_inner_ratio: 0.45,
            component_id: None,
            variant_properties: BTreeMap::new(),
            bound_variables: BTreeMap::new(),
            applied_styles: AppliedStyles::default(),
            interactions: vec![],
            dev: DevAnnotation::default(),
            connector_start_id: None,
            connector_end_id: None,
            presenter_notes: None,
        }
    }
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(tag = "type", content = "value", rename_all = "SCREAMING_SNAKE_CASE")]
pub enum VariableValue {
    Color(Color),
    Number(f64),
    String(String),
    Boolean(bool),
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct Variable {
    pub id: String,
    pub name: String,
    pub values_by_mode: BTreeMap<String, VariableValue>,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct VariableMode {
    pub id: String,
    pub name: String,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct VariableCollection {
    pub id: String,
    pub name: String,
    pub modes: Vec<VariableMode>,
    pub active_mode_id: String,
    pub variables: Vec<Variable>,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(tag = "type", rename_all = "SCREAMING_SNAKE_CASE")]
pub enum SharedStyleKind {
    Color { paint: Paint },
    Text { style: TextStyle },
    Effect { effects: Vec<Effect> },
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct SharedStyle {
    pub id: String,
    pub name: String,
    pub kind: SharedStyleKind,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct AssetEntry {
    pub id: String,
    pub mime_type: String,
    pub data_base64: String,
    pub width: u32,
    pub height: u32,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct CommentMessage {
    pub id: String,
    pub author: String,
    pub text: String,
    pub created_at: String,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct CommentThread {
    pub id: String,
    pub x: f64,
    pub y: f64,
    #[serde(default)]
    pub node_id: Option<NodeId>,
    #[serde(default)]
    pub resolved: bool,
    pub messages: Vec<CommentMessage>,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct Page {
    pub id: String,
    pub name: String,
    pub background: Color,
    pub nodes: BTreeMap<NodeId, Node>,
    pub root_ids: Vec<NodeId>,
    #[serde(default)]
    pub comments: Vec<CommentThread>,
    #[serde(default)]
    pub prototype_settings: PrototypeSettings,
}

impl Page {
    pub fn new(id: impl Into<String>, name: impl Into<String>) -> Self {
        Self {
            id: id.into(),
            name: name.into(),
            background: Color::from_hex("#1E1E1E").unwrap(),
            nodes: BTreeMap::new(),
            root_ids: vec![],
            comments: vec![],
            prototype_settings: PrototypeSettings::default(),
        }
    }

    pub fn insert_node(&mut self, mut node: Node, parent_id: Option<&str>) -> NodeId {
        let id = node.id.clone();
        if let Some(pid) = parent_id {
            if let Some(parent) = self.nodes.get_mut(pid) {
                node.parent_id = Some(pid.to_string());
                if !parent.children.contains(&id) {
                    parent.children.push(id.clone());
                }
            } else {
                node.parent_id = None;
                self.root_ids.push(id.clone());
            }
        } else {
            node.parent_id = None;
            if !self.root_ids.contains(&id) {
                self.root_ids.push(id.clone());
            }
        }
        self.nodes.insert(id.clone(), node);
        id
    }
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize, Default)]
pub struct DocumentMetadata {
    #[serde(default)]
    pub description: String,
    #[serde(default)]
    pub app_version: String,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct Document {
    pub schema_version: u32,
    pub id: String,
    pub name: String,
    pub active_page_id: String,
    pub pages: Vec<Page>,
    #[serde(default)]
    pub collections: Vec<VariableCollection>,
    #[serde(default)]
    pub styles: Vec<SharedStyle>,
    #[serde(default)]
    pub assets: BTreeMap<String, AssetEntry>,
    #[serde(default)]
    pub versions: Vec<DocumentVersion>,
    #[serde(default)]
    pub metadata: DocumentMetadata,
}

impl Document {
    pub fn new(name: impl Into<String>) -> Self {
        let page_id = new_id("page");
        let page = Page::new(page_id.clone(), "Page 1");
        Self {
            schema_version: SCHEMA_VERSION,
            id: new_id("doc"),
            name: name.into(),
            active_page_id: page_id,
            pages: vec![page],
            collections: vec![],
            styles: vec![],
            assets: BTreeMap::new(),
            versions: vec![],
            metadata: DocumentMetadata {
                description: "Created with MIN-FIGMA".to_string(),
                app_version: "0.1.0".to_string(),
            },
        }
    }

    pub fn active_page(&self) -> Option<&Page> {
        self.pages.iter().find(|p| p.id == self.active_page_id)
    }

    pub fn active_page_mut(&mut self) -> Option<&mut Page> {
        let id = self.active_page_id.clone();
        self.pages.iter_mut().find(|p| p.id == id)
    }

    pub fn resolve_variable_value(&self, var_id: &str) -> Option<&VariableValue> {
        for col in &self.collections {
            for var in &col.variables {
                if var.id == var_id {
                    return var.values_by_mode.get(&col.active_mode_id);
                }
            }
        }
        None
    }

    pub fn resolve_color_variable(&self, var_id: &str) -> Option<Color> {
        match self.resolve_variable_value(var_id) {
            Some(VariableValue::Color(c)) => Some(*c),
            _ => None,
        }
    }

    pub fn resolve_number_variable(&self, var_id: &str) -> Option<f64> {
        match self.resolve_variable_value(var_id) {
            Some(VariableValue::Number(n)) => Some(*n),
            _ => None,
        }
    }

    pub fn resolve_string_variable(&self, var_id: &str) -> Option<&str> {
        match self.resolve_variable_value(var_id) {
            Some(VariableValue::String(s)) => Some(s.as_str()),
            _ => None,
        }
    }
}

pub fn default_starter_collections() -> Vec<VariableCollection> {
    let mut surface_vals = BTreeMap::new();
    surface_vals.insert(
        "mode_dark".to_string(),
        VariableValue::Color(Color::from_hex("#292A35").unwrap()),
    );
    surface_vals.insert(
        "mode_light".to_string(),
        VariableValue::Color(Color::from_hex("#FFFFFF").unwrap()),
    );

    let mut accent_vals = BTreeMap::new();
    accent_vals.insert(
        "mode_dark".to_string(),
        VariableValue::Color(Color::from_hex("#7668F2").unwrap()),
    );
    accent_vals.insert(
        "mode_light".to_string(),
        VariableValue::Color(Color::from_hex("#6658E8").unwrap()),
    );

    let mut ink_vals = BTreeMap::new();
    ink_vals.insert(
        "mode_dark".to_string(),
        VariableValue::Color(Color::from_hex("#F4F4F7").unwrap()),
    );
    ink_vals.insert(
        "mode_light".to_string(),
        VariableValue::Color(Color::from_hex("#20212B").unwrap()),
    );

    vec![VariableCollection {
        id: "col_theme".to_string(),
        name: "Theme Tokens".to_string(),
        modes: vec![
            VariableMode {
                id: "mode_dark".to_string(),
                name: "Dark Graphite".to_string(),
            },
            VariableMode {
                id: "mode_light".to_string(),
                name: "Light Studio".to_string(),
            },
        ],
        active_mode_id: "mode_dark".to_string(),
        variables: vec![
            Variable {
                id: "var_surface".to_string(),
                name: "surface/panel".to_string(),
                values_by_mode: surface_vals,
            },
            Variable {
                id: "var_accent".to_string(),
                name: "brand/accent".to_string(),
                values_by_mode: accent_vals,
            },
            Variable {
                id: "var_ink".to_string(),
                name: "text/primary".to_string(),
                values_by_mode: ink_vals,
            },
        ],
    }]
}

pub fn default_starter_styles() -> Vec<SharedStyle> {
    vec![
        SharedStyle {
            id: "style_violet".to_string(),
            name: "Accent / Violet".to_string(),
            kind: SharedStyleKind::Color {
                paint: Paint::Solid {
                    color: Color::from_hex("#7668F2").unwrap(),
                    variable_id: None,
                    visible: true,
                },
            },
        },
        SharedStyle {
            id: "style_graphite".to_string(),
            name: "Surface / Graphite".to_string(),
            kind: SharedStyleKind::Color {
                paint: Paint::Solid {
                    color: Color::from_hex("#292A35").unwrap(),
                    variable_id: None,
                    visible: true,
                },
            },
        },
    ]
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub enum DocumentError {
    InvalidJson(String),
    UnsupportedSchemaVersion(u32),
    IntegrityError(String),
}

impl std::fmt::Display for DocumentError {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        match self {
            Self::InvalidJson(e) => write!(f, "Invalid JSON: {e}"),
            Self::UnsupportedSchemaVersion(v) => write!(f, "Unsupported schema version: {v}"),
            Self::IntegrityError(e) => write!(f, "Document integrity error: {e}"),
        }
    }
}

impl std::error::Error for DocumentError {}

pub fn migrate_and_parse_document(raw_json: &str) -> Result<Document, DocumentError> {
    let mut val: serde_json::Value =
        serde_json::from_str(raw_json).map_err(|e| DocumentError::InvalidJson(e.to_string()))?;

    let version = val
        .get("schema_version")
        .and_then(|v| v.as_u64())
        .unwrap_or(0) as u32;

    if version > SCHEMA_VERSION {
        return Err(DocumentError::UnsupportedSchemaVersion(version));
    }

    if version == 0 {
        if let Some(obj) = val.as_object_mut() {
            obj.insert(
                "schema_version".to_string(),
                serde_json::json!(SCHEMA_VERSION),
            );
        }
    }

    let doc: Document =
        serde_json::from_value(val).map_err(|e| DocumentError::InvalidJson(e.to_string()))?;
    validate_document(&doc)?;
    Ok(doc)
}

pub fn validate_document(doc: &Document) -> Result<(), DocumentError> {
    if doc.pages.is_empty() {
        return Err(DocumentError::IntegrityError(
            "Document must have at least one page".into(),
        ));
    }
    if !doc.pages.iter().any(|p| p.id == doc.active_page_id) {
        return Err(DocumentError::IntegrityError(format!(
            "active_page_id '{}' does not match any page",
            doc.active_page_id
        )));
    }
    for page in &doc.pages {
        for rid in &page.root_ids {
            if !page.nodes.contains_key(rid) {
                return Err(DocumentError::IntegrityError(format!(
                    "root_id '{}' missing from page '{}' nodes",
                    rid, page.id
                )));
            }
        }
        for (nid, node) in &page.nodes {
            if nid != &node.id {
                return Err(DocumentError::IntegrityError(format!(
                    "Node key '{}' mismatches node.id '{}'",
                    nid, node.id
                )));
            }
            for cid in &node.children {
                if !page.nodes.contains_key(cid) {
                    return Err(DocumentError::IntegrityError(format!(
                        "Child '{}' referenced by '{}' does not exist",
                        cid, nid
                    )));
                }
            }
        }
    }
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn color_roundtrip_hex() {
        let c = Color::from_hex("#362023").unwrap();
        assert_eq!(c.to_hex(), "#362023");
    }

    #[test]
    fn document_migration_v0_to_v1() {
        let doc = Document::new("Sample");
        let mut val = serde_json::to_value(&doc).unwrap();
        val["schema_version"] = serde_json::json!(0);
        let parsed = migrate_and_parse_document(&serde_json::to_string(&val).unwrap()).unwrap();
        assert_eq!(parsed.schema_version, SCHEMA_VERSION);
        assert_eq!(parsed.name, "Sample");
    }

    #[test]
    fn rejects_future_schema_version() {
        let doc = Document::new("Future");
        let mut val = serde_json::to_value(&doc).unwrap();
        val["schema_version"] = serde_json::json!(999);
        let err = migrate_and_parse_document(&serde_json::to_string(&val).unwrap()).unwrap_err();
        assert!(matches!(err, DocumentError::UnsupportedSchemaVersion(999)));
    }

    #[test]
    fn variable_mode_resolution_switches_theme() {
        let mut doc = Document::new("Themed");
        doc.collections = default_starter_collections();
        let dark = doc.resolve_color_variable("var_accent").unwrap();
        assert_eq!(dark.to_hex(), "#7668F2");
        doc.collections[0].active_mode_id = "mode_light".to_string();
        let light = doc.resolve_color_variable("var_accent").unwrap();
        assert_eq!(light.to_hex(), "#6658E8");
    }
}
