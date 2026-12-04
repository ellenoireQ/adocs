'use client';

import { useState, useCallback } from 'react';

export type PDFViewMode = 'single' | 'continuous';

export function usePDFViewMode(defaultMode: PDFViewMode = 'continuous') {
  const [viewMode, setViewMode] = useState<PDFViewMode>(defaultMode);

  const toggleViewMode = useCallback(() => {
    setViewMode((prev) => (prev === 'single' ? 'continuous' : 'single'));
  }, []);

  const setToSinglePage = useCallback(() => {
    setViewMode('single');
  }, []);

  const setToContinuous = useCallback(() => {
    setViewMode('continuous');
  }, []);

  return {
    viewMode,
    setViewMode,
    toggleViewMode,
    setToSinglePage,
    setToContinuous,
    isSinglePage: viewMode === 'single',
    isContinuous: viewMode === 'continuous',
  };
}
