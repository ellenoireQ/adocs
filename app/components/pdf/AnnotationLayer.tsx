'use client';

import { useRef, useEffect, useState } from 'react';
import {
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  TextField,
  ToggleButton,
  ToggleButtonGroup,
} from '@mui/material';
import { Ellipse, FabricObject, Line, Polyline, Rect, StaticCanvas, Textbox } from 'fabric';
import { useAnnotations } from '../../context/AnnotationContext';
import { getBrushRender } from '../../lib/brush';
import { usePDFEditor } from '../../context/PDFEditorContext';
import {
  Annotation,
  AnnotationTool,
  Point,
  Rect as RectRegion,
  TextMarkupAnnotation,
  FreehandAnnotation,
  ShapeAnnotation,
  ArrowAnnotation,
  TextAnnotation,
  ANNOTATION_COLORS,
  TEXT_NOTE_STYLE_LABELS,
  TextNoteStyle,
  AnnotationColor,
  DEFAULT_ANNOTATION_SETTINGS,
} from '../../types/annotation.types';

interface AnnotationLayerProps {
  pageNumber: number;
  scale: number;
  rotation: number;
  pageWidth: number;
  pageHeight: number;
}

export default function AnnotationLayer({
  pageNumber,
  scale,
  rotation,
  pageWidth,
  pageHeight,
}: AnnotationLayerProps) {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fabricRef = useRef<StaticCanvas | null>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [currentPoints, setCurrentPoints] = useState<Point[]>([]);
  const [startPoint, setStartPoint] = useState<Point | null>(null);
  // Text note being created (not yet added) or an existing note being edited
  const [noteDraft, setNoteDraft] = useState<
    { kind: 'create'; annotation: TextAnnotation } | { kind: 'edit'; id: string } | null
  >(null);
  const [noteText, setNoteText] = useState('');
  const [noteStyle, setNoteStyle] = useState<TextNoteStyle>('sticky');

  const {
    currentTool,
    getAnnotationsByPage,
    addAnnotation,
    selectedAnnotationId,
    selectAnnotation,
    updateAnnotation,
  } = useAnnotations();
  const { pendingPlacement, setPendingPlacement, insertImage, insertSignature, textEditMode, imageMoveMode } = usePDFEditor();

  const annotations = getAnnotationsByPage(pageNumber);
  const noteColor =
    noteDraft?.kind === 'create'
      ? noteDraft.annotation.color
      : annotations.find((a) => a.id === noteDraft?.id)?.color ?? 'yellow';
  const noteFontSize = noteDraft?.kind === 'create' ? noteDraft.annotation.fontSize : 14;

  // Topmost annotation whose box contains the point (page points, top-left origin)
  const hitTest = (p: Point): Annotation | null => {
    const pad = 6;
    for (let i = annotations.length - 1; i >= 0; i--) {
      const b = boundsOf(annotations[i]);
      if (p.x >= b.x - pad && p.x <= b.x + b.width + pad && p.y >= b.y - pad && p.y <= b.y + b.height + pad) {
        return annotations[i];
      }
    }
    return null;
  };

  const canvasPoint = (e: React.MouseEvent<HTMLDivElement>): Point => {
    const rect = wrapperRef.current!.getBoundingClientRect();
    return screenToPDF(e.clientX - rect.left, e.clientY - rect.top);
  };

  // Convert screen coordinates to PDF coordinates
  const screenToPDF = (screenX: number, screenY: number): Point =>
    displayToPage(screenX / scale, screenY / scale, rotation, pageWidth, pageHeight);

  // Create the Fabric canvas once per mount; Fabric handles devicePixelRatio (crisp on HiDPI)
  useEffect(() => {
    const canvas = new StaticCanvas(canvasRef.current!, {
      width: pageWidth * scale,
      height: pageHeight * scale,
      renderOnAddRemove: false,
    });
    fabricRef.current = canvas;
    return () => {
      canvas.dispose();
      fabricRef.current = null;
    };
    // Dimensions and transform are synced in the render effect below
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Draw all annotations. Objects are in page points; the viewport transform applies rotation and zoom.
  useEffect(() => {
    const canvas = fabricRef.current;
    if (!canvas) return;

    canvas.setDimensions({ width: pageWidth * scale, height: pageHeight * scale });
    canvas.setViewportTransform(pageToDisplayTransform(rotation, pageWidth, pageHeight, scale));
    canvas.clear();

    annotations.forEach((annotation) => {
      createObjects(annotation, scale).forEach((obj) => canvas.add(obj));
    });

    // Outline the selected annotation
    const selected = annotations.find((a) => a.id === selectedAnnotationId);
    if (selected) {
      const b = boundsOf(selected);
      const pad = 3 / scale;
      canvas.add(
        new Rect({
          left: b.x - pad,
          top: b.y - pad,
          originX: 'left',
          originY: 'top',
          width: b.width + pad * 2,
          height: b.height + pad * 2,
          fill: 'transparent',
          stroke: '#1976d2',
          strokeWidth: 1 / scale,
          strokeDashArray: [4 / scale, 3 / scale],
          selectable: false,
          evented: false,
        })
      );
    }

    // Ghost preview of the drawing in progress: same renderer as the committed annotation
    if (isDrawing && currentTool.type) {
      const endPoint = currentPoints[currentPoints.length - 1];
      const draft =
        startPoint && endPoint
          ? buildDraftAnnotation(currentTool, pageNumber, startPoint, endPoint, currentPoints)
          : null;
      if (draft) {
        createObjects(draft, scale, 0.6).forEach((obj) => canvas.add(obj));
      }
    }

    canvas.requestRenderAll();
  }, [annotations, scale, rotation, pageWidth, pageHeight, isDrawing, currentPoints, currentTool, startPoint, selectedAnnotationId, pageNumber]);

  const closeNote = () => {
    setNoteDraft(null);
    setNoteText('');
    setNoteStyle('sticky');
  };

  const saveNote = () => {
    const content = noteText.trim();
    if (noteDraft && content) {
      if (noteDraft.kind === 'create') {
        addAnnotation({ ...noteDraft.annotation, content, style: noteStyle });
      } else {
        updateAnnotation(noteDraft.id, { content, style: noteStyle } as Partial<Annotation>);
      }
    }
    closeNote();
  };

  // Mouse event handlers
  const handleMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!wrapperRef.current) return;
    const pdfPoint = canvasPoint(e);

    // Click-to-place insert: the clicked point becomes the image's top-left corner
    if (pendingPlacement) {
      const { width, height } = pendingPlacement;
      const x = pdfPoint.x;
      const y = pageHeight - pdfPoint.y - height;
      if (pendingPlacement.kind === 'image') {
        insertImage({ pageNumber, imageData: pendingPlacement.bytes, imageType: pendingPlacement.imageType, x, y, width, height });
      } else {
        insertSignature({ pageNumber, signatureData: pendingPlacement.dataUrl ?? '', x, y, width, height });
      }
      setPendingPlacement(null);
      return;
    }

    // Select mode: pick the annotation under the cursor
    if (!currentTool.type) {
      selectAnnotation(hitTest(pdfPoint)?.id ?? null);
      return;
    }

    setIsDrawing(true);
    setStartPoint(pdfPoint);
    setCurrentPoints([pdfPoint]);
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!isDrawing || !currentTool.type) return;

    const rect = wrapperRef.current?.getBoundingClientRect();
    if (!rect) return;
    const pdfPoint = screenToPDF(e.clientX - rect.left, e.clientY - rect.top);

    if (currentTool.type === 'freehand') {
      setCurrentPoints((prev) => [...prev, pdfPoint]);
    } else {
      setCurrentPoints([pdfPoint]);
    }
  };

  const handleMouseUp = () => {
    if (!isDrawing || !currentTool.type || !startPoint) {
      setIsDrawing(false);
      return;
    }

    const endPoint = currentPoints[currentPoints.length - 1];
    if (!endPoint) {
      setIsDrawing(false);
      return;
    }

    // Create annotation based on tool type
    const now = Date.now();
    const baseAnnotation = {
      id: `ann-${now}`,
      pageNumber,
      color: currentTool.color,
      createdAt: now,
      updatedAt: now,
    };

    let newAnnotation: Annotation | null = null;
    if (currentTool.type !== 'text') {
      newAnnotation = buildDraftAnnotation(currentTool, pageNumber, startPoint, endPoint, currentPoints);
    }

    switch (currentTool.type) {
      case 'text': {
        setNoteText('');
        setNoteStyle('sticky');
        setNoteDraft({
          kind: 'create',
          annotation: {
            ...baseAnnotation,
            type: 'text',
            position: startPoint,
            content: '',
            fontSize: currentTool.fontSize,
            width: DEFAULT_ANNOTATION_SETTINGS.textAnnotationWidth,
            height: DEFAULT_ANNOTATION_SETTINGS.textAnnotationHeight,
          } as TextAnnotation,
        });
        break;
      }
    }

    if (newAnnotation) {
      addAnnotation(newAnnotation);
    }

    // Reset drawing state
    setIsDrawing(false);
    setStartPoint(null);
    setCurrentPoints([]);
  };

  return (
    <>
    <Box
      ref={wrapperRef}
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onMouseLeave={handleMouseUp}
      onDoubleClick={(e) => {
        const hit = hitTest(canvasPoint(e));
        if (hit && hit.type === 'text') {
          setNoteText(hit.content);
          setNoteStyle(hit.style ?? 'sticky');
          setNoteDraft({ kind: 'edit', id: hit.id });
        }
      }}
      sx={{
        position: 'absolute',
        top: 0,
        left: 0,
        width: pageWidth * scale,
        height: pageHeight * scale,
        pointerEvents: textEditMode || imageMoveMode ? 'none' : 'auto',
        cursor: currentTool.type || pendingPlacement ? 'crosshair' : 'default',
      }}
    >
      <canvas
        ref={canvasRef}
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
        }}
      />
    </Box>
    {/* Outside the Box so dialog clicks don't reach the drawing handlers */}
    <Dialog
        open={noteDraft !== null}
        onClose={closeNote}
        fullWidth
        maxWidth="xs"
      >
        <DialogTitle>{noteDraft?.kind === 'edit' ? 'Edit catatan' : 'Catatan baru'}</DialogTitle>
        <DialogContent>
          <TextField
            autoFocus
            fullWidth
            multiline
            minRows={3}
            margin="dense"
            label="Isi catatan"
            value={noteText}
            onChange={(e) => setNoteText(e.target.value)}
          />
          <ToggleButtonGroup
            exclusive
            fullWidth
            size="small"
            value={noteStyle}
            onChange={(_, value: TextNoteStyle | null) => value && setNoteStyle(value)}
            sx={{ mt: 1 }}
          >
            {(Object.keys(TEXT_NOTE_STYLE_LABELS) as TextNoteStyle[]).map((style) => (
              <ToggleButton key={style} value={style}>
                {TEXT_NOTE_STYLE_LABELS[style]}
              </ToggleButton>
            ))}
          </ToggleButtonGroup>
          <NotePreview
            style={noteStyle}
            color={noteColor}
            content={noteText}
            fontSize={noteFontSize}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={closeNote}>Batal</Button>
          <Button variant="contained" onClick={saveNote} disabled={!noteText.trim()}>
            Simpan
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
}

/**
 * Annotations are stored in unrotated page space (top-left origin).
 * `rotation` is the effective rotation of the displayed page, and
 * `dispW`/`dispH` are the displayed page size in PDF points.
 */
function displayToPage(x: number, y: number, rotation: number, dispW: number, dispH: number): Point {
  switch (rotation) {
    case 90:
      return { x: y, y: dispW - x };
    case 180:
      return { x: dispW - x, y: dispH - y };
    case 270:
      return { x: dispH - y, y: x };
    default:
      return { x, y };
  }
}

/** Viewport transform (in pixels) mapping unrotated page points to displayed pixels, including zoom. */
function pageToDisplayTransform(
  rotation: number,
  dispW: number,
  dispH: number,
  scale: number
): [number, number, number, number, number, number] {
  const w = dispW * scale;
  const h = dispH * scale;
  switch (rotation) {
    case 90:
      return [0, scale, -scale, 0, w, 0];
    case 180:
      return [-scale, 0, 0, -scale, w, h];
    case 270:
      return [0, -scale, scale, 0, 0, h];
    default:
      return [scale, 0, 0, scale, 0, 0];
  }
}

function normalizedRect(a: Point, b: Point): RectRegion {
  return {
    x: Math.min(a.x, b.x),
    y: Math.min(a.y, b.y),
    width: Math.abs(b.x - a.x),
    height: Math.abs(b.y - a.y),
  };
}

// Bounding box of any annotation, in page points (top-left origin)
function boundsOf(annotation: Annotation): RectRegion {
  let pts: Point[];
  switch (annotation.type) {
    case 'highlight':
    case 'underline':
    case 'strikethrough':
      pts = annotation.rects.flatMap((r) => [r, { x: r.x + r.width, y: r.y + r.height }]);
      break;
    case 'freehand':
      pts = annotation.points;
      break;
    case 'rectangle':
    case 'circle':
      pts = [annotation.rect, { x: annotation.rect.x + annotation.rect.width, y: annotation.rect.y + annotation.rect.height }];
      break;
    case 'arrow':
      pts = [annotation.start, annotation.end];
      break;
    case 'text':
      pts = [annotation.position, { x: annotation.position.x + (annotation.width ?? 200), y: annotation.position.y + (annotation.height ?? 100) }];
      break;
    default:
      pts = [];
  }
  const xs = pts.map((p) => p.x);
  const ys = pts.map((p) => p.y);
  const x = Math.min(...xs, 0);
  const y = Math.min(...ys, 0);
  return { x, y, width: Math.max(...xs, 0) - x, height: Math.max(...ys, 0) - y };
}

/** Fabric objects for one annotation, in page points. `ghost` lowers opacity for the live preview. */
function createObjects(annotation: Annotation, scale: number, ghost = 1): FabricObject[] {
  const color = ANNOTATION_COLORS[annotation.color];
  const lineWidth = 'lineWidth' in annotation ? annotation.lineWidth : 2;
  // Fabric defaults to a center origin; annotation coordinates are top-left corners
  const common = { selectable: false, evented: false, objectCaching: false, originX: 'left' as const, originY: 'top' as const };
  let objects: FabricObject[];

  switch (annotation.type) {
    case 'highlight':
      objects = annotation.rects.map(
        (r) => new Rect({ ...common, left: r.x, top: r.y, width: r.width, height: r.height, fill: color, stroke: null, opacity: 0.3 })
      );
      break;

    case 'underline':
      objects = annotation.rects.map(
        (r) =>
          new Line([r.x, r.y + r.height, r.x + r.width, r.y + r.height], {
            ...common,
            stroke: color,
            strokeWidth: lineWidth,
            strokeLineCap: 'round',
          })
      );
      break;

    case 'strikethrough':
      objects = annotation.rects.map(
        (r) =>
          new Line([r.x, r.y + r.height / 2, r.x + r.width, r.y + r.height / 2], {
            ...common,
            stroke: color,
            strokeWidth: lineWidth,
            strokeLineCap: 'round',
          })
      );
      break;

    case 'freehand':
      objects = freehandObjects(annotation, common);
      break;

    case 'rectangle': {
      const { rect } = annotation as ShapeAnnotation;
      objects = [
        new Rect({
          ...common,
          left: rect.x,
          top: rect.y,
          width: rect.width,
          height: rect.height,
          fill: annotation.filled ? color : 'transparent',
          stroke: color,
          strokeWidth: lineWidth,
          strokeLineJoin: 'round',
        }),
      ];
      break;
    }

    case 'circle': {
      const { rect } = annotation as ShapeAnnotation;
      objects = [
        new Ellipse({
          ...common,
          left: rect.x,
          top: rect.y,
          rx: rect.width / 2,
          ry: rect.height / 2,
          fill: annotation.filled ? color : 'transparent',
          stroke: color,
          strokeWidth: lineWidth,
        }),
      ];
      break;
    }

    case 'arrow': {
      const { start, end } = annotation as ArrowAnnotation;
      const angle = Math.atan2(end.y - start.y, end.x - start.x);
      // Arrowhead is 15 screen pixels, so divide by scale to stay constant on zoom
      const head = 15 / scale;
      const arrowAngle = Math.PI / 6;
      const style = { ...common, stroke: color, strokeWidth: lineWidth, strokeLineCap: 'round' as const };
      objects = [
        new Line([start.x, start.y, end.x, end.y], style),
        new Line(
          [
            end.x - head * Math.cos(angle - arrowAngle),
            end.y - head * Math.sin(angle - arrowAngle),
            end.x,
            end.y,
          ],
          style
        ),
        new Line(
          [
            end.x - head * Math.cos(angle + arrowAngle),
            end.y - head * Math.sin(angle + arrowAngle),
            end.x,
            end.y,
          ],
          style
        ),
      ];
      break;
    }

    case 'text': {
      const note = annotation as TextAnnotation;
      const padding = 8;
      const width = note.width || 200;
      const height = note.height || 100;
      const style = note.style ?? 'sticky';
      // White ink would be invisible on white paper, so fall back to black
      const ink = annotation.color === 'white' ? '#000000' : color;
      objects = [];
      if (style === 'sticky') {
        objects.push(
          new Rect({
            ...common,
            left: note.position.x,
            top: note.position.y,
            width,
            height,
            fill: color,
            opacity: 0.9,
            stroke: '#000000',
            strokeWidth: 1 / scale,
          })
        );
      } else if (style === 'outlined') {
        objects.push(
          new Rect({
            ...common,
            left: note.position.x,
            top: note.position.y,
            width,
            height,
            fill: 'transparent',
            stroke: ink,
            strokeWidth: 1.5 / scale,
          })
        );
      }
      objects.push(
        new Textbox(note.content, {
          ...common,
          left: note.position.x + padding,
          top: note.position.y + padding,
          width: width - padding * 2,
          fontSize: note.fontSize,
          lineHeight: 1.2,
          fontFamily: 'sans-serif',
          fill: style === 'sticky' ? '#000000' : ink,
        })
      );
      break;
    }

    default:
      objects = [];
  }

  if (ghost !== 1) {
    objects.forEach((o) => o.set('opacity', (o.opacity ?? 1) * ghost));
  }
  return objects;
}

/** One polyline per brush pass, so the stroke matches the PDF export. */
function freehandObjects(
  annotation: FreehandAnnotation,
  common: { selectable: boolean; evented: boolean; objectCaching: boolean }
): FabricObject[] {
  const { points } = annotation;
  if (points.length < 2) return [];
  const style = getBrushRender(annotation.brush ?? 'pen', annotation.lineWidth);
  const color = ANNOTATION_COLORS[annotation.color];
  return style.passes.map(
    (pass) =>
      new Polyline(
        points.map((p) => ({ x: p.x + pass.dx, y: p.y + pass.dy })),
        {
          ...common,
          fill: null,
          stroke: color,
          strokeWidth: style.width,
          strokeLineCap: 'round',
          strokeLineJoin: 'round',
          opacity: style.opacity,
        }
      )
  );
}

/** Builds the annotation for the current drag; used for both the preview and the committed result. */
function buildDraftAnnotation(
  tool: AnnotationTool,
  pageNumber: number,
  start: Point,
  end: Point,
  points: Point[]
): Annotation | null {
  const now = Date.now();
  const base = { id: `ann-${now}`, pageNumber, color: tool.color, createdAt: now, updatedAt: now };

  switch (tool.type) {
    case 'freehand':
      return points.length > 1
        ? ({ ...base, type: 'freehand', points, lineWidth: tool.lineWidth, brush: tool.brush } as FreehandAnnotation)
        : null;
    case 'rectangle':
    case 'circle':
      return {
        ...base,
        type: tool.type,
        rect: {
          x: Math.min(start.x, end.x),
          y: Math.min(start.y, end.y),
          width: Math.abs(end.x - start.x),
          height: Math.abs(end.y - start.y),
        },
        filled: false,
        lineWidth: tool.lineWidth,
      } as ShapeAnnotation;
    case 'arrow':
      return { ...base, type: 'arrow', start, end, lineWidth: tool.lineWidth } as ArrowAnnotation;
    case 'highlight':
    case 'underline':
    case 'strikethrough':
      return { ...base, type: tool.type, rects: [normalizedRect(start, end)] } as TextMarkupAnnotation;
    default:
      return null;
  }
}

/** Live preview of the chosen text note design inside the note dialog. */
function NotePreview({
  style,
  color,
  content,
  fontSize,
}: {
  style: TextNoteStyle;
  color: AnnotationColor;
  content: string;
  fontSize: number;
}) {
  const ink = color === 'white' ? '#000000' : ANNOTATION_COLORS[color];
  const looks = {
    sticky: { bgcolor: ANNOTATION_COLORS[color], border: '1px solid #000000', color: '#000000' },
    outlined: { bgcolor: 'transparent', border: `1.5px solid ${ink}`, color: ink },
    plain: { bgcolor: 'transparent', border: '1px dashed transparent', color: ink },
  }[style];
  return (
    <Box
      sx={{
        mt: 2,
        p: 1,
        minHeight: 64,
        borderRadius: 1,
        fontSize,
        lineHeight: 1.2,
        whiteSpace: 'pre-wrap',
        wordBreak: 'break-word',
        opacity: content ? 1 : 0.5,
        ...looks,
      }}
    >
      {content || 'Pratinjau catatan'}
    </Box>
  );
}
