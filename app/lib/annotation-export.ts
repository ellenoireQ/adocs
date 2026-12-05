/**
 * Burns annotations into a pdf-lib page.
 *
 * Annotation geometry is stored in unrotated page points with a TOP-LEFT origin
 * (the same space the annotation layer draws in). PDF space is bottom-left, so
 * every point is flipped using the page height.
 */

import { PDFPage, PDFFont, rgb, LineCapStyle } from 'pdf-lib';
import {
  Annotation,
  AnnotationColor,
  ANNOTATION_COLORS,
  Rect,
  Point,
} from '../types/annotation.types';
import { getBrushRender } from './brush';

export function colorOf(name: AnnotationColor) {
  const hex = ANNOTATION_COLORS[name].slice(1);
  const n = parseInt(hex, 16);
  return rgb(((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255);
}

/** WinAnsi-safe text for standard PDF fonts. */
export function toWinAnsi(text: string) {
  return text.replace(/[^\x20-\x7E\xA0-\xFF\n]/g, '?');
}

export function dataUrlToBytes(dataUrl: string): Uint8Array {
  const base64 = dataUrl.split(',')[1] ?? '';
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

function wrapText(text: string, font: PDFFont, size: number, maxWidth: number): string[] {
  const lines: string[] = [];
  for (const paragraph of toWinAnsi(text).split('\n')) {
    let line = '';
    for (const word of paragraph.split(' ')) {
      const candidate = line ? `${line} ${word}` : word;
      if (font.widthOfTextAtSize(candidate, size) <= maxWidth || !line) {
        line = candidate;
      } else {
        lines.push(line);
        line = word;
      }
    }
    lines.push(line);
  }
  return lines;
}

function normalize(rect: Rect): Rect {
  return {
    x: rect.width < 0 ? rect.x + rect.width : rect.x,
    y: rect.height < 0 ? rect.y + rect.height : rect.y,
    width: Math.abs(rect.width),
    height: Math.abs(rect.height),
  };
}

/** Convert a top-left-origin rect to a PDF rect (bottom-left origin). */
function toPdfRect(rect: Rect, pageHeight: number): Rect {
  const r = normalize(rect);
  return { x: r.x, y: pageHeight - r.y - r.height, width: r.width, height: r.height };
}

function toPdfPoint(p: Point, pageHeight: number): Point {
  return { x: p.x, y: pageHeight - p.y };
}

export function drawAnnotationsOnPage(
  page: PDFPage,
  annotations: Annotation[],
  font: PDFFont,
  pageHeight: number,
) {
  for (const ann of annotations) {
    const color = colorOf(ann.color);
    switch (ann.type) {
      case 'highlight':
        for (const r of ann.rects.map((r) => toPdfRect(r, pageHeight))) {
          page.drawRectangle({ ...r, color, opacity: 0.35, borderWidth: 0 });
        }
        break;
      case 'underline':
        for (const r of ann.rects.map((r) => toPdfRect(r, pageHeight))) {
          page.drawLine({
            start: { x: r.x, y: r.y + 1 },
            end: { x: r.x + r.width, y: r.y + 1 },
            thickness: 1.5,
            color,
          });
        }
        break;
      case 'strikethrough':
        for (const r of ann.rects.map((r) => toPdfRect(r, pageHeight))) {
          const y = r.y + r.height / 2;
          page.drawLine({
            start: { x: r.x, y },
            end: { x: r.x + r.width, y },
            thickness: 1.5,
            color,
          });
        }
        break;
      case 'freehand': {
        if (ann.points.length < 2) break;
        const brush = getBrushRender(ann.brush ?? 'pen', ann.lineWidth);
        // One SVG path per pass: a single path avoids darker joints at partial opacity.
        for (const pass of brush.passes) {
          const d = ann.points
            .map((p, i) => {
              const q = toPdfPoint(p, pageHeight);
              // SVG y grows downward from the origin, so negate the PDF y.
              return `${i === 0 ? 'M' : 'L'} ${q.x + pass.dx} ${-(q.y + pass.dy)}`;
            })
            .join(' ');
          page.drawSvgPath(d, {
            x: 0,
            y: 0,
            borderColor: color,
            borderWidth: brush.width,
            borderOpacity: brush.opacity,
            borderLineCap: LineCapStyle.Round,
          });
        }
        break;
      }
      case 'rectangle': {
        const r = toPdfRect(ann.rect, pageHeight);
        page.drawRectangle({
          ...r,
          color: ann.filled ? color : undefined,
          borderColor: color,
          borderWidth: ann.lineWidth,
        });
        break;
      }
      case 'circle': {
        const r = toPdfRect(ann.rect, pageHeight);
        page.drawEllipse({
          x: r.x + r.width / 2,
          y: r.y + r.height / 2,
          xScale: r.width / 2,
          yScale: r.height / 2,
          color: ann.filled ? color : undefined,
          borderColor: color,
          borderWidth: ann.lineWidth,
        });
        break;
      }
      case 'arrow': {
        const start = toPdfPoint(ann.start, pageHeight);
        const end = toPdfPoint(ann.end, pageHeight);
        page.drawLine({ start, end, thickness: ann.lineWidth, color });
        const angle = Math.atan2(end.y - start.y, end.x - start.x);
        const head = 10;
        for (const delta of [Math.PI - 0.45, Math.PI + 0.45]) {
          page.drawLine({
            start: end,
            end: {
              x: end.x + head * Math.cos(angle + delta),
              y: end.y + head * Math.sin(angle + delta),
            },
            thickness: ann.lineWidth,
            color,
          });
        }
        break;
      }
      case 'text': {
        const size = ann.fontSize;
        const pad = 6;
        const width = ann.width ?? 200;
        const height = ann.height ?? 100;
        const x = ann.position.x;
        const y = pageHeight - ann.position.y - height; // bottom of the note box
        const style = ann.style ?? 'sticky';
        // Same look as the canvas: white ink falls back to black
        const ink = ann.color === 'white' ? rgb(0, 0, 0) : color;
        if (style === 'sticky') {
          page.drawRectangle({
            x,
            y,
            width,
            height,
            color,
            opacity: 0.9,
            borderColor: rgb(0, 0, 0),
            borderWidth: 1,
          });
        } else if (style === 'outlined') {
          page.drawRectangle({
            x,
            y,
            width,
            height,
            borderColor: ink,
            borderWidth: 1.5,
          });
        }
        const lines = wrapText(ann.content, font, size, width - pad * 2);
        lines.forEach((line, i) => {
          const lineY = y + height - pad - size * (i + 1);
          if (lineY < y) return;
          page.drawText(line, { x: x + pad, y: lineY, size, font, color: style === 'sticky' ? rgb(0, 0, 0) : ink });
        });
        break;
      }
    }
  }
}
