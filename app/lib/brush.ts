/**
 * Freehand brush styles shared by the canvas preview and the PDF export.
 * Offsets are in PDF points and are applied as extra passes so that the
 * crayon look stays deterministic (same output on screen and in the file).
 */

import type { BrushStyle } from '../types/annotation.types';

export interface BrushRender {
  width: number;
  opacity: number;
  passes: { dx: number; dy: number }[];
}

const CRAYON_PASSES = [
  { dx: 0, dy: 0 },
  { dx: 0.35, dy: 0.2 },
  { dx: -0.3, dy: 0.3 },
  { dx: 0.2, dy: -0.35 },
];

export function getBrushRender(brush: BrushStyle, lineWidth: number): BrushRender {
  switch (brush) {
    case 'pencil':
      // Thin graphite line, slightly transparent
      return { width: Math.max(0.8, lineWidth * 0.5), opacity: 0.75, passes: [{ dx: 0, dy: 0 }] };
    case 'crayon': {
      // Wide colored-pencil stroke built from offset passes
      const width = lineWidth * 2;
      return {
        width,
        opacity: 0.4,
        passes: CRAYON_PASSES.map((p) => ({ dx: p.dx * width * 0.3, dy: p.dy * width * 0.3 })),
      };
    }
    case 'pen':
    default:
      return { width: lineWidth, opacity: 1, passes: [{ dx: 0, dy: 0 }] };
  }
}

export const BRUSH_LABELS: Record<BrushStyle, string> = {
  pencil: 'Pencil',
  pen: 'Pen',
  crayon: 'Colored pencil',
};
