/**
 * Annotation types and interfaces for PDF annotations
 * Coordinates are in PDF page coordinate system (not screen pixels)
 */

export type AnnotationType = 
  | 'highlight' 
  | 'underline' 
  | 'strikethrough' 
  | 'freehand' 
  | 'rectangle' 
  | 'circle' 
  | 'arrow' 
  | 'text';

export type AnnotationColor =
  | 'yellow'
  | 'green'
  | 'blue'
  | 'red'
  | 'purple'
  | 'orange'
  | 'black'
  | 'white';

/**
 * Brush used by the freehand tool
 */
export type BrushStyle = 'pencil' | 'pen' | 'crayon';

export interface Point {
  x: number;
  y: number;
}

export interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

/**
 * Base annotation interface
 */
export interface BaseAnnotation {
  id: string;
  type: AnnotationType;
  pageNumber: number;
  color: AnnotationColor;
  createdAt: number;
  updatedAt: number;
}

/**
 * Text markup annotations (highlight, underline, strikethrough)
 */
export interface TextMarkupAnnotation extends BaseAnnotation {
  type: 'highlight' | 'underline' | 'strikethrough';
  rects: Rect[]; // Multiple rectangles for text selection
  text?: string; // Optional selected text content
}

/**
 * Freehand drawing annotation
 */
export interface FreehandAnnotation extends BaseAnnotation {
  type: 'freehand';
  points: Point[];
  lineWidth: number;
  brush?: BrushStyle; // missing on older annotations: treated as pen
}

/**
 * Shape annotations (rectangle, circle)
 */
export interface ShapeAnnotation extends BaseAnnotation {
  type: 'rectangle' | 'circle';
  rect: Rect;
  filled: boolean;
  lineWidth: number;
}

/**
 * Arrow annotation
 */
export interface ArrowAnnotation extends BaseAnnotation {
  type: 'arrow';
  start: Point;
  end: Point;
  lineWidth: number;
}

/**
 * Text annotation (sticky note style)
 */
export type TextNoteStyle = 'sticky' | 'outlined' | 'plain';

export const TEXT_NOTE_STYLE_LABELS: Record<TextNoteStyle, string> = {
  sticky: 'Tempel',
  outlined: 'Garis',
  plain: 'Polos',
};

export interface TextAnnotation extends BaseAnnotation {
  type: 'text';
  position: Point;
  content: string;
  fontSize: number;
  style?: TextNoteStyle; // missing on older notes: treated as sticky
  width?: number;
  height?: number;
}

/**
 * Union type of all annotation types
 */
export type Annotation = 
  | TextMarkupAnnotation 
  | FreehandAnnotation 
  | ShapeAnnotation 
  | ArrowAnnotation 
  | TextAnnotation;

/**
 * Annotation tool state
 */
export interface AnnotationTool {
  type: AnnotationType | null;
  color: AnnotationColor;
  lineWidth: number;
  fontSize: number;
  brush: BrushStyle;
}

/**
 * Color palette for annotations
 */
export const ANNOTATION_COLORS: Record<AnnotationColor, string> = {
  yellow: '#FFEB3B',
  green: '#4CAF50',
  blue: '#2196F3',
  red: '#F44336',
  purple: '#9C27B0',
  orange: '#FF9800',
  black: '#000000',
  white: '#FFFFFF',
};

/**
 * Default annotation settings
 */
export const DEFAULT_ANNOTATION_SETTINGS = {
  color: 'yellow' as AnnotationColor,
  lineWidth: 2,
  fontSize: 14,
  highlightOpacity: 0.3,
  textAnnotationWidth: 200,
  textAnnotationHeight: 100,
};
