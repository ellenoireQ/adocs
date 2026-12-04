'use client';

import React, { createContext, useContext, useState, useCallback, useMemo } from 'react';
import {
  Annotation,
  AnnotationType,
  AnnotationColor,
  AnnotationTool,
  DEFAULT_ANNOTATION_SETTINGS,
} from '../types/annotation.types';

interface AnnotationContextType {
  // Annotations data
  annotations: Annotation[];
  
  // Current tool
  currentTool: AnnotationTool;
  
  // Selected annotation
  selectedAnnotationId: string | null;
  
  // Tool actions
  setAnnotationType: (type: AnnotationType | null) => void;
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

const AnnotationContext = createContext<AnnotationContextType | undefined>(undefined);

export function AnnotationProvider({ children }: { children: React.ReactNode }) {
  const [annotations, setAnnotations] = useState<Annotation[]>([]);
  const [currentTool, setCurrentTool] = useState<AnnotationTool>({
    type: null,
    color: DEFAULT_ANNOTATION_SETTINGS.color,
    lineWidth: DEFAULT_ANNOTATION_SETTINGS.lineWidth,
    fontSize: DEFAULT_ANNOTATION_SETTINGS.fontSize,
  });
  const [selectedAnnotationId, setSelectedAnnotationId] = useState<string | null>(null);

  // Tool actions
  const setAnnotationType = useCallback((type: AnnotationType | null) => {
    setCurrentTool((prev) => ({ ...prev, type }));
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
    setAnnotations((prev) => [...prev, annotation]);
  }, []);

  const updateAnnotation = useCallback((id: string, updates: Partial<Annotation>) => {
    setAnnotations((prev) =>
      prev.map((ann) =>
        ann.id === id
          ? { ...ann, ...updates, updatedAt: Date.now() }
          : ann
      )
    );
  }, []);

  const deleteAnnotation = useCallback((id: string) => {
    setAnnotations((prev) => prev.filter((ann) => ann.id !== id));
    if (selectedAnnotationId === id) {
      setSelectedAnnotationId(null);
    }
  }, [selectedAnnotationId]);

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
    setAnnotations([]);
    setSelectedAnnotationId(null);
  }, []);

  const loadAnnotations = useCallback((newAnnotations: Annotation[]) => {
    setAnnotations(newAnnotations);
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
      currentTool,
      selectedAnnotationId,
      setAnnotationType,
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
      currentTool,
      selectedAnnotationId,
      setAnnotationType,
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
