'use client';

import { createContext, useContext, useState, useCallback, useMemo, ReactNode } from 'react';
import { pdfjsLib } from '../lib/pdfjs-config';
import type { PDFDocument, PDFViewerState } from '../types/pdf.types';

interface PDFContextValue extends PDFViewerState {
  loadDocument: (file: File) => Promise<PDFDocument>;
  closeDocument: () => void;
  goToPage: (pageNumber: number) => void;
  nextPage: () => void;
  previousPage: () => void;
  setScale: (scale: number) => void;
  zoomIn: () => void;
  zoomOut: () => void;
  rotate: (degrees: number) => void;
}

const PDFContext = createContext<PDFContextValue | null>(null);

export function PDFProvider({ children }: { children: ReactNode }) {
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
        file: file, // Store original file for export
      };

      setState(prev => ({
        ...prev,
        document: pdfDocument,
        currentPage: 1,
        isLoading: false,
        error: null,
      }));

      console.log('PDF loaded successfully:', {
        fileName: file.name,
        numPages: pdfProxy.numPages,
        fileSize: file.size,
      });

      return pdfDocument;
    } catch (error) {
      console.error('Failed to load PDF:', error);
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

  const value: PDFContextValue = useMemo(() => ({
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
  }), [state, loadDocument, closeDocument, goToPage, nextPage, previousPage, setScale, zoomIn, zoomOut, rotate]);

  return <PDFContext.Provider value={value}>{children}</PDFContext.Provider>;
}

export function usePDF() {
  const context = useContext(PDFContext);
  if (!context) {
    throw new Error('usePDF must be used within PDFProvider');
  }
  return context;
}
