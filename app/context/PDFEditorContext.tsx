'use client';

import React, { createContext, useContext, useState, useCallback, useMemo, useEffect } from 'react';
import { PDFDocument, StandardFonts, degrees } from 'pdf-lib';
import {
  ImageInsert,
  SignatureInsert,
  PageReorder,
  PDFEditState,
} from '../types/editor.types';
import type { Annotation } from '../types/annotation.types';
import { drawAnnotationsOnPage, dataUrlToBytes } from '../lib/annotation-export';
import { usePDF } from './PDFContext';
import { useAnnotations } from './AnnotationContext';

/** A click-to-place insert waiting for the user to pick a spot on a page. */
export interface PendingPlacement {
  kind: 'image' | 'signature';
  bytes: Uint8Array;
  dataUrl?: string; // required for signatures
  imageType: 'png' | 'jpg';
  width: number;
  height: number;
}

const EMPTY_EDIT_STATE: PDFEditState = {
  operations: [],
  deletedPages: new Set(),
  rotatedPages: new Map(),
  reorderedPages: [],
  insertedImages: [],
  insertedSignatures: [],
  blankPages: [],
};

interface PDFEditorContextType {
  // Edit state
  editState: PDFEditState;
  hasUnsavedChanges: boolean;
  pendingPlacement: PendingPlacement | null;
  setPendingPlacement: (placement: PendingPlacement | null) => void;
  textEditMode: boolean;
  setTextEditMode: (enabled: boolean) => void;
  imageMoveMode: boolean;
  setImageMoveMode: (enabled: boolean) => void;

  // Page operations
  deletePage: (pageNumber: number) => void;
  undoDeletePage: (pageNumber: number) => void;
  rotatePage: (pageNumber: number, rotation: number) => void;
  reorderPages: (reorder: PageReorder, totalPages: number) => void;

  // Insert operations
  insertImage: (insert: ImageInsert) => void;
  insertSignature: (insert: SignatureInsert) => void;
  insertBlankPage: (afterPageId: number, size: { width: number; height: number }, totalPages: number) => void;

  // Export (burns annotations into the PDF)
  exportPDF: (originalPdfBytes: Uint8Array, annotations?: Annotation[]) => Promise<Uint8Array>;

  // Reset
  clearEdits: () => void;
}

const PDFEditorContext = createContext<PDFEditorContextType | undefined>(undefined);

export function PDFEditorProvider({ children }: { children: React.ReactNode }) {
  const { document } = usePDF();
  const { clearAnnotations } = useAnnotations();
  const [editState, setEditState] = useState<PDFEditState>(EMPTY_EDIT_STATE);
  const [pendingPlacement, setPendingPlacement] = useState<PendingPlacement | null>(null);
  const [textEditMode, setTextEditMode] = useState(false);
  const [imageMoveMode, setImageMoveMode] = useState(false);

  // Edits belong to one document; reset when a new file is loaded.
  // Adjusting state during render (not in an effect) avoids a cascading render.
  const [trackedDocument, setTrackedDocument] = useState(document);
  if (document !== trackedDocument) {
    setTrackedDocument(document);
    setEditState(EMPTY_EDIT_STATE);
    setPendingPlacement(null);
  }
  useEffect(() => {
    clearAnnotations();
  }, [document, clearAnnotations]);

  const hasUnsavedChanges = useMemo(() => {
    const reordered = editState.reorderedPages.some((p, i) => p !== i + 1);
    return (
      editState.operations.length > 0 ||
      editState.deletedPages.size > 0 ||
      editState.rotatedPages.size > 0 ||
      reordered ||
      editState.insertedImages.length > 0 ||
      editState.insertedSignatures.length > 0 ||
      editState.blankPages.length > 0
    );
  }, [editState]);

  // Delete page
  const deletePage = useCallback((pageNumber: number) => {
    setEditState((prev) => {
      if (pageNumber < 0) {
        // Blank pages are removed outright (they have no original to restore)
        return {
          ...prev,
          blankPages: prev.blankPages.filter((b) => b.id !== pageNumber),
          reorderedPages: prev.reorderedPages.filter((p) => p !== pageNumber),
          operations: [...prev.operations, { type: 'delete', pageNumber }],
        };
      }
      const newDeleted = new Set(prev.deletedPages);
      newDeleted.add(pageNumber);
      return {
        ...prev,
        deletedPages: newDeleted,
        operations: [...prev.operations, { type: 'delete', pageNumber }],
      };
    });
  }, []);

  // Undo delete page
  const undoDeletePage = useCallback((pageNumber: number) => {
    setEditState((prev) => {
      const newDeleted = new Set(prev.deletedPages);
      newDeleted.delete(pageNumber);
      return {
        ...prev,
        deletedPages: newDeleted,
        operations: prev.operations.filter(
          (op) => !(op.type === 'delete' && op.pageNumber === pageNumber)
        ),
      };
    });
  }, []);

  // Rotate page (editor rotation is additive to the page's own /Rotate)
  const rotatePage = useCallback((pageNumber: number, rotation: number) => {
    setEditState((prev) => {
      const newRotated = new Map(prev.rotatedPages);
      const currentRotation = newRotated.get(pageNumber) || 0;
      const newRotation = (((currentRotation + rotation) % 360) + 360) % 360;

      if (newRotation === 0) {
        newRotated.delete(pageNumber);
      } else {
        newRotated.set(pageNumber, newRotation);
      }

      return {
        ...prev,
        rotatedPages: newRotated,
        operations: [...prev.operations, { type: 'rotate', pageNumber, data: { rotation } }],
      };
    });
  }, []);

  // Reorder pages (indices are positions in the full order, deleted pages included)
  const reorderPages = useCallback((reorder: PageReorder, totalPages: number) => {
    setEditState((prev) => {
      const currentOrder = prev.reorderedPages.length > 0
        ? [...prev.reorderedPages]
        : Array.from({ length: totalPages }, (_, i) => i + 1);

      const [movedPage] = currentOrder.splice(reorder.fromIndex, 1);
      currentOrder.splice(reorder.toIndex, 0, movedPage);

      return {
        ...prev,
        reorderedPages: currentOrder,
        operations: [...prev.operations, { type: 'move', pageNumber: reorder.fromIndex, data: reorder }],
      };
    });
  }, []);

  // Insert image (pageNumber is the ORIGINAL PDF page number)
  const insertImage = useCallback((insert: ImageInsert) => {
    setEditState((prev) => ({
      ...prev,
      insertedImages: [...prev.insertedImages, insert],
      operations: [...prev.operations, { type: 'insert-image', pageNumber: insert.pageNumber, data: insert }],
    }));
  }, []);

  // Insert signature (pageNumber is the ORIGINAL PDF page number)
  const insertSignature = useCallback((insert: SignatureInsert) => {
    setEditState((prev) => ({
      ...prev,
      insertedSignatures: [...prev.insertedSignatures, insert],
      operations: [...prev.operations, { type: 'insert-signature', pageNumber: insert.pageNumber, data: insert }],
    }));
  }, []);

  // Insert a blank page right after the given page id (original or blank).
  // Materialises the page order first so the position is well defined.
  const insertBlankPage = useCallback(
    (afterPageId: number, size: { width: number; height: number }, totalPages: number) => {
      setEditState((prev) => {
        const order = prev.reorderedPages.length > 0
          ? [...prev.reorderedPages]
          : Array.from({ length: totalPages }, (_, i) => i + 1);
        const nextId = Math.min(0, ...prev.blankPages.map((b) => b.id)) - 1;
        const afterIndex = order.indexOf(afterPageId);
        order.splice(afterIndex + 1, 0, nextId);
        return {
          ...prev,
          reorderedPages: order,
          blankPages: [...prev.blankPages, { id: nextId, width: size.width, height: size.height }],
          operations: [...prev.operations, { type: 'insert-blank', pageNumber: nextId }],
        };
      });
    },
    []
  );

  // Export: draw annotations/inserts on original pages, set rotation, then
  // build the final document in the edited page order (deletions removed).
  const exportPDF = useCallback(
    async (originalPdfBytes: Uint8Array, annotations: Annotation[] = []): Promise<Uint8Array> => {
      const srcDoc = await PDFDocument.load(originalPdfBytes);
      const font = await srcDoc.embedFont(StandardFonts.Helvetica);
      const srcPages = srcDoc.getPages();

      for (let i = 0; i < srcPages.length; i++) {
        const pageNumber = i + 1;
        const page = srcPages[i];

        // copyPages does not resolve inherited attributes, so set them explicitly.
        const box = page.getMediaBox();
        page.setMediaBox(box.x, box.y, box.width, box.height);
        const delta = editState.rotatedPages.get(pageNumber) || 0;
        const base = page.getRotation().angle;
        page.setRotation(degrees((((base + delta) % 360) + 360) % 360));

        drawAnnotationsOnPage(
          page,
          annotations.filter((a) => a.pageNumber === pageNumber),
          font,
          page.getMediaBox().height,
        );

        for (const img of editState.insertedImages) {
          if (img.pageNumber !== pageNumber) continue;
          const embedded = img.imageType === 'png'
            ? await srcDoc.embedPng(img.imageData)
            : await srcDoc.embedJpg(img.imageData);
          page.drawImage(embedded, { x: img.x, y: img.y, width: img.width, height: img.height });
        }

        for (const sig of editState.insertedSignatures) {
          if (sig.pageNumber !== pageNumber) continue;
          const embedded = await srcDoc.embedPng(dataUrlToBytes(sig.signatureData));
          page.drawImage(embedded, { x: sig.x, y: sig.y, width: sig.width, height: sig.height });
        }
      }

      const baseOrder = editState.reorderedPages.length > 0
        ? editState.reorderedPages
        : srcPages.map((_, i) => i + 1);
      const blankIds = new Map(editState.blankPages.map((b) => [b.id, b]));
      const finalOrder = baseOrder.filter((p) =>
        p < 0
          ? blankIds.has(p)
          : !editState.deletedPages.has(p) && p >= 1 && p <= srcPages.length,
      );

      const outDoc = await PDFDocument.create();
      for (const id of finalOrder) {
        if (id < 0) {
          const blank = blankIds.get(id)!;
          outDoc.addPage([blank.width, blank.height]);
          continue;
        }
        const [copied] = await outDoc.copyPages(srcDoc, [id - 1]);
        outDoc.addPage(copied);
      }

      return outDoc.save();
    },
    [editState]
  );

  // Clear all edits
  const clearEdits = useCallback(() => {
    setEditState(EMPTY_EDIT_STATE);
    setPendingPlacement(null);
  }, []);

  const value = useMemo(
    () => ({
      editState,
      hasUnsavedChanges,
      pendingPlacement,
      setPendingPlacement,
      textEditMode,
      setTextEditMode,
      imageMoveMode,
      setImageMoveMode,
      deletePage,
      undoDeletePage,
      rotatePage,
      reorderPages,
      insertImage,
      insertSignature,
      insertBlankPage,
      exportPDF,
      clearEdits,
    }),
    [
      editState,
      hasUnsavedChanges,
      pendingPlacement,
      textEditMode,
      imageMoveMode,
      deletePage,
      undoDeletePage,
      rotatePage,
      reorderPages,
      insertImage,
      insertSignature,
      insertBlankPage,
      exportPDF,
      clearEdits,
    ]
  );

  return (
    <PDFEditorContext.Provider value={value}>
      {children}
    </PDFEditorContext.Provider>
  );
}

export function usePDFEditor() {
  const context = useContext(PDFEditorContext);
  if (!context) {
    throw new Error('usePDFEditor must be used within PDFEditorProvider');
  }
  return context;
}
