'use client';

import React, { createContext, useContext, useState, useCallback, useMemo, useEffect } from 'react';
import {
  Annotation,
  AnnotationType,
  AnnotationColor,
  AnnotationTool,
  BrushStyle,
  DEFAULT_ANNOTATION_SETTINGS,
} from '../types/annotation.types';

interface AnnotationContextType {
  // Annotations data
  annotations: Annotation[];

  // History
  canUndo: boolean;
  canRedo: boolean;
  undo: () => void;
  redo: () => void;
  
  // Current tool
  currentTool: AnnotationTool;
  
  // Selected annotation
  selectedAnnotationId: string | null;
  
  // Tool actions
  setAnnotationType: (type: AnnotationType | null) => void;
  setFreehandBrush: (brush: BrushStyle) => void;
  setAnnotationColor: (color: AnnotationColor) => void;
  setLineWidth: (width: number) => void;
  setFontSize: (size: number) => void;
  
  // Annotation CRUD
  addAnnotation: (annotation: Annotation) => void;
  updateAnnotation: (id: string, updates: Partial<Annotation>) => void;
  deleteAnnotation: (id: string) => void;
  selectAnnotation: (id: string | null) => void;
  
  // Batch operations
  getAnnotationsByPage: (pageNumber: number) => Annotation[];
  clearAnnotations: () => void;
  loadAnnotations: (annotations: Annotation[]) => void;
  
  // Persistence
  exportAnnotations: () => string;
  importAnnotations: (json: string) => void;
}

const MAX_HISTORY = 100;

const AnnotationContext = createContext<AnnotationContextType | undefined>(undefined);

export function AnnotationProvider({ children }: { children: React.ReactNode }) {
  const [history, setHistory] = useState<{ past: Annotation[][]; present: Annotation[]; future: Annotation[][] }>({
    past: [],
    present: [],
    future: [],
  });
  const annotations = history.present;
  const [selectedAnnotationId, setSelectedAnnotationId] = useState<string | null>(null);
  const commitAnnotations = useCallback((updater: (prev: Annotation[]) => Annotation[]) => {
    setHistory((h) => {
      const next = updater(h.present);
      if (next === h.present) return h;
      return { past: [...h.past, h.present].slice(-MAX_HISTORY), present: next, future: [] };
    });
  }, []);
  const undo = useCallback(() => {
    setHistory((h) => {
      if (h.past.length === 0) return h;
      const prev = h.past[h.past.length - 1];
      return { past: h.past.slice(0, -1), present: prev, future: [h.present, ...h.future] };
    });
    setSelectedAnnotationId(null);
  }, []);
  const redo = useCallback(() => {
    setHistory((h) => {
      if (h.future.length === 0) return h;
      const [next, ...rest] = h.future;
      return { past: [...h.past, h.present], present: next, future: rest };
    });
    setSelectedAnnotationId(null);
  }, []);
  const canUndo = history.past.length > 0;
  const canRedo = history.future.length > 0;

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)) return;
      if (!(e.ctrlKey || e.metaKey)) return;
      const key = e.key.toLowerCase();
      if (key === 'z' && !e.shiftKey) {
        e.preventDefault();
        undo();
      } else if ((key === 'z' && e.shiftKey) || key === 'y') {
        e.preventDefault();
        redo();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [undo, redo]);
  const [currentTool, setCurrentTool] = useState<AnnotationTool>({
    type: null,
    color: DEFAULT_ANNOTATION_SETTINGS.color,
    lineWidth: DEFAULT_ANNOTATION_SETTINGS.lineWidth,
    fontSize: DEFAULT_ANNOTATION_SETTINGS.fontSize,
    brush: 'pen',
  });

  // Tool actions
  const setAnnotationType = useCallback((type: AnnotationType | null) => {
    setCurrentTool((prev) => ({ ...prev, type }));
  }, []);

  const setFreehandBrush = useCallback((brush: BrushStyle) => {
    setCurrentTool((prev) => ({ ...prev, type: 'freehand', brush }));
  }, []);

  const setAnnotationColor = useCallback((color: AnnotationColor) => {
    setCurrentTool((prev) => ({ ...prev, color }));
  }, []);

  const setLineWidth = useCallback((width: number) => {
    setCurrentTool((prev) => ({ ...prev, lineWidth: width }));
  }, []);

  const setFontSize = useCallback((size: number) => {
    setCurrentTool((prev) => ({ ...prev, fontSize: size }));
  }, []);

  // Annotation CRUD
  const addAnnotation = useCallback((annotation: Annotation) => {
    commitAnnotations((prev) => [...prev, annotation]);
  }, [commitAnnotations]);

  const updateAnnotation = useCallback((id: string, updates: Partial<Annotation>) => {
    commitAnnotations((prev) =>
      prev.map((ann) =>
        ann.id === id
          ? ({ ...ann, ...updates, updatedAt: Date.now() } as Annotation)
          : ann
      )
    );
  }, [commitAnnotations]);

  const deleteAnnotation = useCallback((id: string) => {
    commitAnnotations((prev) => prev.filter((ann) => ann.id !== id));
    if (selectedAnnotationId === id) {
      setSelectedAnnotationId(null);
    }
  }, [selectedAnnotationId, commitAnnotations]);

  const selectAnnotation = useCallback((id: string | null) => {
    setSelectedAnnotationId(id);
  }, []);

  // Batch operations
  const getAnnotationsByPage = useCallback(
    (pageNumber: number) => {
      return annotations.filter((ann) => ann.pageNumber === pageNumber);
    },
    [annotations]
  );

  const clearAnnotations = useCallback(() => {
    setHistory({ past: [], present: [], future: [] });
    setSelectedAnnotationId(null);
  }, []);

  const loadAnnotations = useCallback((newAnnotations: Annotation[]) => {
    setHistory({ past: [], present: newAnnotations, future: [] });
    setSelectedAnnotationId(null);
  }, []);

  // Persistence
  const exportAnnotations = useCallback(() => {
    return JSON.stringify(annotations, null, 2);
  }, [annotations]);

  const importAnnotations = useCallback((json: string) => {
    try {
      const imported = JSON.parse(json) as Annotation[];
      loadAnnotations(imported);
    } catch (error) {
      console.error('Failed to import annotations:', error);
      throw new Error('Invalid annotation data');
    }
  }, [loadAnnotations]);

  const value = useMemo(
    () => ({
      annotations,
      canUndo,
      canRedo,
      undo,
      redo,
      currentTool,
      selectedAnnotationId,
      setAnnotationType,
      setFreehandBrush,
      setAnnotationColor,
      setLineWidth,
      setFontSize,
      addAnnotation,
      updateAnnotation,
      deleteAnnotation,
      selectAnnotation,
      getAnnotationsByPage,
      clearAnnotations,
      loadAnnotations,
      exportAnnotations,
      importAnnotations,
    }),
    [
      annotations,
      canUndo,
      canRedo,
      undo,
      redo,
      currentTool,
      selectedAnnotationId,
      setAnnotationType,
      setFreehandBrush,
      setAnnotationColor,
      setLineWidth,
      setFontSize,
      addAnnotation,
      updateAnnotation,
      deleteAnnotation,
      selectAnnotation,
      getAnnotationsByPage,
      clearAnnotations,
      loadAnnotations,
      exportAnnotations,
      importAnnotations,
    ]
  );

  return (
    <AnnotationContext.Provider value={value}>
      {children}
    </AnnotationContext.Provider>
  );
}

export function useAnnotations() {
  const context = useContext(AnnotationContext);
  if (!context) {
    throw new Error('useAnnotations must be used within AnnotationProvider');
  }
  return context;
}
