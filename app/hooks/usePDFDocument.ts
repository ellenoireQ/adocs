'use client';

import { useState, useCallback } from 'react';
import { pdfjsLib } from '../lib/pdfjs-config';
import type { PDFDocument, PDFViewerState } from '../types/pdf.types';

export function usePDFDocument() {
  const [state, setState] = useState<PDFViewerState>({
    document: null,
    currentPage: 1,
    scale: 1.0,
    rotation: 0,
    isLoading: false,
    error: null,
  });

  const loadDocument = useCallback(async (file: File) => {
    setState(prev => ({ ...prev, isLoading: true, error: null }));

    try {
      const arrayBuffer = await file.arrayBuffer();
      const loadingTask = pdfjsLib.getDocument({ data: arrayBuffer });
      const pdfProxy = await loadingTask.promise;

      const pdfDocument: PDFDocument = {
        proxy: pdfProxy,
        numPages: pdfProxy.numPages,
        fileName: file.name,
        fileSize: file.size,
      };

      setState(prev => ({
        ...prev,
        document: pdfDocument,
        currentPage: 1,
        isLoading: false,
        error: null,
      }));

      return pdfDocument;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to load PDF';
      setState(prev => ({
        ...prev,
        isLoading: false,
        error: errorMessage,
      }));
      throw error;
    }
  }, []);

  const closeDocument = useCallback(() => {
    if (state.document?.proxy) {
      // PDF.js v4 uses cleanup() instead of destroy()
      // state.document.proxy.destroy();
    }
    setState({
      document: null,
      currentPage: 1,
      scale: 1.0,
      rotation: 0,
      isLoading: false,
      error: null,
    });
  }, [state.document]);

  const goToPage = useCallback((pageNumber: number) => {
    setState(prev => {
      if (!prev.document) return prev;
      const validPage = Math.max(1, Math.min(pageNumber, prev.document.numPages));
      return { ...prev, currentPage: validPage };
    });
  }, []);

  const nextPage = useCallback(() => {
    setState(prev => {
      if (!prev.document || prev.currentPage >= prev.document.numPages) return prev;
      return { ...prev, currentPage: prev.currentPage + 1 };
    });
  }, []);

  const previousPage = useCallback(() => {
    setState(prev => {
      if (!prev.document || prev.currentPage <= 1) return prev;
      return { ...prev, currentPage: prev.currentPage - 1 };
    });
  }, []);

  const setScale = useCallback((scale: number) => {
    setState(prev => ({ ...prev, scale: Math.max(0.1, Math.min(5.0, scale)) }));
  }, []);

  const zoomIn = useCallback(() => {
    setState(prev => ({ ...prev, scale: Math.min(5.0, prev.scale + 0.25) }));
  }, []);

  const zoomOut = useCallback(() => {
    setState(prev => ({ ...prev, scale: Math.max(0.1, prev.scale - 0.25) }));
  }, []);

  const rotate = useCallback((degrees: number) => {
    setState(prev => ({ ...prev, rotation: (prev.rotation + degrees) % 360 }));
  }, []);

  return {
    ...state,
    loadDocument,
    closeDocument,
    goToPage,
    nextPage,
    previousPage,
    setScale,
    zoomIn,
    zoomOut,
    rotate,
  };
}
