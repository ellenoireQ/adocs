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
} from '@mui/material';
import { useAnnotations } from '../../context/AnnotationContext';
import { getBrushRender } from '../../lib/brush';
import { usePDFEditor } from '../../context/PDFEditorContext';
import {
  Annotation,
  BrushStyle,
  Point,
  Rect,
  TextMarkupAnnotation,
  FreehandAnnotation,
  ShapeAnnotation,
  ArrowAnnotation,
  TextAnnotation,
  ANNOTATION_COLORS,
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
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [currentPoints, setCurrentPoints] = useState<Point[]>([]);
  const [startPoint, setStartPoint] = useState<Point | null>(null);
  // Text note being created (not yet added) or an existing note being edited
  const [noteDraft, setNoteDraft] = useState<
    { kind: 'create'; annotation: TextAnnotation } | { kind: 'edit'; id: string } | null
  >(null);
  const [noteText, setNoteText] = useState('');

  const {
    currentTool,
    getAnnotationsByPage,
    addAnnotation,
    selectedAnnotationId,
    selectAnnotation,
    updateAnnotation,
  } = useAnnotations();
  const { pendingPlacement, setPendingPlacement, insertImage, insertSignature } = usePDFEditor();

  const annotations = getAnnotationsByPage(pageNumber);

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

  const canvasPoint = (e: React.MouseEvent<HTMLCanvasElement>): Point => {
    const rect = canvasRef.current!.getBoundingClientRect();
    return screenToPDF(e.clientX - rect.left, e.clientY - rect.top);
  };

  // Convert screen coordinates to PDF coordinates
  const screenToPDF = (screenX: number, screenY: number): Point =>
    displayToPage(screenX / scale, screenY / scale, rotation, pageWidth, pageHeight);

  // Draw all annotations
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Clear canvas, then map unrotated page space onto the displayed page
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(...pageToDisplayTransform(rotation, pageWidth, pageHeight, scale));

    // Draw each annotation
    annotations.forEach((annotation) => {
      drawAnnotation(ctx, annotation, scale);
    });

    // Outline the selected annotation
    const selected = annotations.find((a) => a.id === selectedAnnotationId);
    if (selected) {
      const b = boundsOf(selected);
      ctx.save();
      ctx.setLineDash([4, 3]);
      ctx.strokeStyle = '#1976d2';
      ctx.lineWidth = 1;
      ctx.strokeRect(b.x * scale - 3, b.y * scale - 3, b.width * scale + 6, b.height * scale + 6);
      ctx.restore();
    }

    // Draw current drawing in progress
    if (isDrawing && currentTool.type) {
      ctx.strokeStyle = ANNOTATION_COLORS[currentTool.color];
      ctx.lineWidth = currentTool.lineWidth;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      if (currentTool.type === 'freehand' && currentPoints.length > 1) {
        strokeFreehand(ctx, currentPoints, scale, currentTool.lineWidth, currentTool.brush, ANNOTATION_COLORS[currentTool.color]);
      } else if (startPoint && currentPoints.length > 0) {
        const endPoint = currentPoints[currentPoints.length - 1];
        drawPreview(ctx, currentTool.type, startPoint, endPoint, scale, currentTool);
      }
    }
  }, [annotations, scale, rotation, pageWidth, pageHeight, isDrawing, currentPoints, currentTool, startPoint, selectedAnnotationId]);

  const closeNote = () => {
    setNoteDraft(null);
    setNoteText("");
  };

  const saveNote = () => {
    const content = noteText.trim();
    if (noteDraft && content) {
      if (noteDraft.kind === "create") {
        addAnnotation({ ...noteDraft.annotation, content });
      } else {
        updateAnnotation(noteDraft.id, { content } as Partial<Annotation>);
      }
    }
    closeNote();
  };

  // Mouse event handlers
  const handleMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!canvasRef.current) return;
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

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!isDrawing || !currentTool.type) return;

    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const pdfPoint = screenToPDF(x, y);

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

    switch (currentTool.type) {
      case 'freehand':
        if (currentPoints.length > 1) {
          newAnnotation = {
            ...baseAnnotation,
            type: 'freehand',
            points: currentPoints,
            lineWidth: currentTool.lineWidth,
            brush: currentTool.brush,
          } as FreehandAnnotation;
        }
        break;

      case 'rectangle':
      case 'circle':
        {
          const rect: Rect = {
            x: Math.min(startPoint.x, endPoint.x),
            y: Math.min(startPoint.y, endPoint.y),
            width: Math.abs(endPoint.x - startPoint.x),
            height: Math.abs(endPoint.y - startPoint.y),
          };
          newAnnotation = {
            ...baseAnnotation,
            type: currentTool.type,
            rect,
            filled: false,
            lineWidth: currentTool.lineWidth,
          } as ShapeAnnotation;
        }
        break;

      case 'arrow':
        newAnnotation = {
          ...baseAnnotation,
          type: 'arrow',
          start: startPoint,
          end: endPoint,
          lineWidth: currentTool.lineWidth,
        } as ArrowAnnotation;
        break;

      case 'highlight':
      case 'underline':
      case 'strikethrough':
        newAnnotation = {
          ...baseAnnotation,
          type: currentTool.type,
          rects: [normalizedRect(startPoint, endPoint)],
        } as TextMarkupAnnotation;
        break;

      case 'text': {
        setNoteText('');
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
    <Box
      sx={{
        position: 'absolute',
        top: 0,
        left: 0,
        width: pageWidth * scale,
        height: pageHeight * scale,
        pointerEvents: 'auto',
        cursor: currentTool.type || pendingPlacement ? 'crosshair' : 'default',
      }}
    >
      <canvas
        ref={canvasRef}
        width={pageWidth * scale}
        height={pageHeight * scale}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
        onDoubleClick={(e) => {
          const hit = hitTest(canvasPoint(e));
          if (hit && hit.type === 'text') {
            setNoteText(hit.content);
            setNoteDraft({ kind: 'edit', id: hit.id });
          }
        }}
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
        }}
      />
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
        </DialogContent>
        <DialogActions>
          <Button onClick={closeNote}>Batal</Button>
          <Button variant="contained" onClick={saveNote} disabled={!noteText.trim()}>
            Simpan
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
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

/** Canvas transform (in pixels) mapping unrotated page pixels to displayed pixels. */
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
      return [0, 1, -1, 0, w, 0];
    case 180:
      return [-1, 0, 0, -1, w, h];
    case 270:
      return [0, -1, 1, 0, 0, h];
    default:
      return [1, 0, 0, 1, 0, 0];
  }
}

function normalizedRect(a: Point, b: Point): Rect {
  return {
    x: Math.min(a.x, b.x),
    y: Math.min(a.y, b.y),
    width: Math.abs(b.x - a.x),
    height: Math.abs(b.y - a.y),
  };
}

// Bounding box of any annotation, in page points (top-left origin)
function boundsOf(annotation: Annotation): Rect {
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

// Helper function to draw an annotation
function drawAnnotation(
  ctx: CanvasRenderingContext2D,
  annotation: Annotation,
  scale: number
) {
  ctx.strokeStyle = ANNOTATION_COLORS[annotation.color];
  ctx.fillStyle = ANNOTATION_COLORS[annotation.color];
  ctx.lineWidth = 'lineWidth' in annotation ? annotation.lineWidth : 2;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  switch (annotation.type) {
    case 'highlight':
    case 'underline':
    case 'strikethrough':
      drawTextMarkup(ctx, annotation as TextMarkupAnnotation, scale);
      break;

    case 'freehand':
      drawFreehand(ctx, annotation as FreehandAnnotation, scale);
      break;

    case 'rectangle':
      drawRectangle(ctx, annotation as ShapeAnnotation, scale);
      break;

    case 'circle':
      drawCircle(ctx, annotation as ShapeAnnotation, scale);
      break;

    case 'arrow':
      drawArrow(ctx, annotation as ArrowAnnotation, scale);
      break;

    case 'text':
      drawTextNote(ctx, annotation as TextAnnotation, scale);
      break;
  }
}

function drawTextMarkup(
  ctx: CanvasRenderingContext2D,
  annotation: TextMarkupAnnotation,
  scale: number
) {
  ctx.globalAlpha = annotation.type === 'highlight' ? 0.3 : 1;

  annotation.rects.forEach((rect) => {
    const x = rect.x * scale;
    const y = rect.y * scale;
    const w = rect.width * scale;
    const h = rect.height * scale;

    if (annotation.type === 'highlight') {
      ctx.fillRect(x, y, w, h);
    } else if (annotation.type === 'underline') {
      ctx.beginPath();
      ctx.moveTo(x, y + h);
      ctx.lineTo(x + w, y + h);
      ctx.stroke();
    } else if (annotation.type === 'strikethrough') {
      ctx.beginPath();
      ctx.moveTo(x, y + h / 2);
      ctx.lineTo(x + w, y + h / 2);
      ctx.stroke();
    }
  });

  ctx.globalAlpha = 1;
}

function drawFreehand(
  ctx: CanvasRenderingContext2D,
  annotation: FreehandAnnotation,
  scale: number
) {
  if (annotation.points.length < 2) return;
  strokeFreehand(
    ctx,
    annotation.points,
    scale,
    annotation.lineWidth,
    annotation.brush ?? 'pen',
    ANNOTATION_COLORS[annotation.color]
  );
}

/** Strokes a freehand path using the brush style; shared with the live preview. */
function strokeFreehand(
  ctx: CanvasRenderingContext2D,
  points: Point[],
  scale: number,
  lineWidth: number,
  brush: BrushStyle,
  color: string
) {
  const style = getBrushRender(brush, lineWidth);
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = style.width * scale;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.globalAlpha = style.opacity;
  for (const pass of style.passes) {
    ctx.beginPath();
    ctx.moveTo((points[0].x + pass.dx) * scale, (points[0].y + pass.dy) * scale);
    points.forEach((point) => {
      ctx.lineTo((point.x + pass.dx) * scale, (point.y + pass.dy) * scale);
    });
    ctx.stroke();
  }
  ctx.restore();
}

function drawRectangle(
  ctx: CanvasRenderingContext2D,
  annotation: ShapeAnnotation,
  scale: number
) {
  const x = annotation.rect.x * scale;
  const y = annotation.rect.y * scale;
  const w = annotation.rect.width * scale;
  const h = annotation.rect.height * scale;

  if (annotation.filled) {
    ctx.fillRect(x, y, w, h);
  } else {
    ctx.strokeRect(x, y, w, h);
  }
}

function drawCircle(
  ctx: CanvasRenderingContext2D,
  annotation: ShapeAnnotation,
  scale: number
) {
  const x = annotation.rect.x * scale + (annotation.rect.width * scale) / 2;
  const y = annotation.rect.y * scale + (annotation.rect.height * scale) / 2;
  const radiusX = (annotation.rect.width * scale) / 2;
  const radiusY = (annotation.rect.height * scale) / 2;

  ctx.beginPath();
  ctx.ellipse(x, y, radiusX, radiusY, 0, 0, 2 * Math.PI);

  if (annotation.filled) {
    ctx.fill();
  } else {
    ctx.stroke();
  }
}

function drawArrow(
  ctx: CanvasRenderingContext2D,
  annotation: ArrowAnnotation,
  scale: number
) {
  const startX = annotation.start.x * scale;
  const startY = annotation.start.y * scale;
  const endX = annotation.end.x * scale;
  const endY = annotation.end.y * scale;

  // Draw line
  ctx.beginPath();
  ctx.moveTo(startX, startY);
  ctx.lineTo(endX, endY);
  ctx.stroke();

  // Draw arrowhead
  const angle = Math.atan2(endY - startY, endX - startX);
  const arrowLength = 15;
  const arrowAngle = Math.PI / 6;

  ctx.beginPath();
  ctx.moveTo(endX, endY);
  ctx.lineTo(
    endX - arrowLength * Math.cos(angle - arrowAngle),
    endY - arrowLength * Math.sin(angle - arrowAngle)
  );
  ctx.moveTo(endX, endY);
  ctx.lineTo(
    endX - arrowLength * Math.cos(angle + arrowAngle),
    endY - arrowLength * Math.sin(angle + arrowAngle)
  );
  ctx.stroke();
}

function drawTextNote(
  ctx: CanvasRenderingContext2D,
  annotation: TextAnnotation,
  scale: number
) {
  const x = annotation.position.x * scale;
  const y = annotation.position.y * scale;
  const w = (annotation.width || 200) * scale;
  const h = (annotation.height || 100) * scale;

  // Draw background
  ctx.fillStyle = ANNOTATION_COLORS[annotation.color];
  ctx.globalAlpha = 0.9;
  ctx.fillRect(x, y, w, h);
  ctx.globalAlpha = 1;

  // Draw border
  ctx.strokeStyle = '#000000';
  ctx.lineWidth = 1;
  ctx.strokeRect(x, y, w, h);

  // Draw text
  ctx.fillStyle = '#000000';
  ctx.font = `${annotation.fontSize * scale}px sans-serif`;
  ctx.textBaseline = 'top';
  
  const padding = 8 * scale;
  const lines = annotation.content.split('\n');
  lines.forEach((line, index) => {
    ctx.fillText(
      line,
      x + padding,
      y + padding + index * annotation.fontSize * scale * 1.2,
      w - padding * 2
    );
  });
}

// Helper function to draw preview while drawing
function drawPreview(
  ctx: CanvasRenderingContext2D,
  type: string,
  start: Point,
  end: Point,
  scale: number,
  tool: any
) {
  const startX = start.x * scale;
  const startY = start.y * scale;
  const endX = end.x * scale;
  const endY = end.y * scale;

  switch (type) {
    case 'rectangle':
      ctx.strokeRect(startX, startY, endX - startX, endY - startY);
      break;

    case 'circle':
      {
        const radiusX = Math.abs(endX - startX) / 2;
        const radiusY = Math.abs(endY - startY) / 2;
        const centerX = startX + (endX - startX) / 2;
        const centerY = startY + (endY - startY) / 2;
        ctx.beginPath();
        ctx.ellipse(centerX, centerY, radiusX, radiusY, 0, 0, 2 * Math.PI);
        ctx.stroke();
      }
      break;

    case 'arrow':
      ctx.beginPath();
      ctx.moveTo(startX, startY);
      ctx.lineTo(endX, endY);
      ctx.stroke();
      break;
  }
}
