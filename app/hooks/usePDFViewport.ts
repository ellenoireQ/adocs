'use client';

import { useState, useEffect, useCallback } from 'react';
import type { PDFPageProxy } from 'pdfjs-dist';

export function usePDFViewport(
  page: PDFPageProxy | null,
  containerWidth: number,
  defaultScale: number = 1.0
) {
  const [calculatedScale, setCalculatedScale] = useState(defaultScale);

  useEffect(() => {
    if (!page || !containerWidth) {
      setCalculatedScale(defaultScale);
      return;
    }

    const viewport = page.getViewport({ scale: 1.0 });
    const pageWidth = viewport.width;
    
    // Calculate scale to fit width with some padding (90% of container)
    const fitWidthScale = (containerWidth * 0.9) / pageWidth;
    
    setCalculatedScale(fitWidthScale);
  }, [page, containerWidth, defaultScale]);

  return calculatedScale;
}
