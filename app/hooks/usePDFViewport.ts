'use client';

import type { PDFPageProxy } from 'pdfjs-dist';

export function usePDFViewport(
  page: PDFPageProxy | null,
  containerWidth: number,
  defaultScale: number = 1.0
) {
  if (!page || !containerWidth) {
    return defaultScale;
  }

  const viewport = page.getViewport({ scale: 1.0 });
  const pageWidth = viewport.width;

  // Calculate scale to fit width with some padding (90% of container)
  return (containerWidth * 0.9) / pageWidth;
}
