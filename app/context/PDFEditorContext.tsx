'use client';

import React, { createContext, useContext, useState, useCallback, useMemo } from 'react';
import { PDFDocument, degrees, rgb } from 'pdf-lib';
import {
  PageOperation,
  PageInfo,
  ImageInsert,
  SignatureInsert,
  PageReorder,
  PDFEditState,
  ROTATION_INCREMENT,
} from '../types/editor.types';

interface PDFEditorContextType {
  // Edit state
  editState: PDFEditState;
  hasUnsavedChanges: boolean;

  // Page operations
  deletePage: (pageNumber: number) => void;
  undoDeletePage: (pageNumber: number) => void;
  rotatePage: (pageNumber: number, rotation: number) => void;
  reorderPages: (reorder: PageReorder, totalPages: number) => void;

  // Insert operations
  insertImage: (insert: ImageInsert) => void;
  insertSignature: (insert: SignatureInsert) => void;

  // Export
  exportPDF: (originalPdfBytes: Uint8Array) => Promise<Uint8Array>;

  // Reset
  clearEdits: () => void;
}

const PDFEditorContext = createContext<PDFEditorContextType | undefined>(undefined);

export function PDFEditorProvider({ children }: { children: React.ReactNode }) {
  const [editState, setEditState] = useState<PDFEditState>({
    operations: [],
    deletedPages: new Set(),
    rotatedPages: new Map(),
    reorderedPages: [],
    insertedImages: [],
    insertedSignatures: [],
  });

  const hasUnsavedChanges = useMemo(() => {
    return (
      editState.operations.length > 0 ||
      editState.deletedPages.size > 0 ||
      editState.rotatedPages.size > 0 ||
      editState.insertedImages.length > 0 ||
      editState.insertedSignatures.length > 0
    );
  }, [editState]);

  // Delete page
  const deletePage = useCallback((pageNumber: number) => {
    setEditState((prev) => {
      const newDeleted = new Set(prev.deletedPages);
      newDeleted.add(pageNumber);
      return {
        ...prev,
        deletedPages: newDeleted,
        operations: [
          ...prev.operations,
          { type: 'delete', pageNumber },
        ],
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

  // Rotate page
  const rotatePage = useCallback((pageNumber: number, rotation: number) => {
    setEditState((prev) => {
      const newRotated = new Map(prev.rotatedPages);
      const currentRotation = newRotated.get(pageNumber) || 0;
      const newRotation = (currentRotation + rotation) % 360;
      
      if (newRotation === 0) {
        newRotated.delete(pageNumber);
      } else {
        newRotated.set(pageNumber, newRotation);
      }

      return {
        ...prev,
        rotatedPages: newRotated,
        operations: [
          ...prev.operations,
          { type: 'rotate', pageNumber, data: { rotation } },
        ],
      };
    });
  }, []);

  // Reorder pages
  const reorderPages = useCallback((reorder: PageReorder, totalPages: number) => {
    setEditState((prev) => {
      // Initialize with original order if not set
      let currentOrder = prev.reorderedPages.length > 0 
        ? [...prev.reorderedPages] 
        : Array.from({ length: totalPages }, (_, i) => i + 1);

      // Move page from fromIndex to toIndex
      const [movedPage] = currentOrder.splice(reorder.fromIndex, 1);
      currentOrder.splice(reorder.toIndex, 0, movedPage);

      return {
        ...prev,
        reorderedPages: currentOrder,
        operations: [
          ...prev.operations,
          { type: 'move', pageNumber: reorder.fromIndex, data: reorder },
        ],
      };
    });
  }, []);

  // Insert image
  const insertImage = useCallback((insert: ImageInsert) => {
    setEditState((prev) => ({
      ...prev,
      insertedImages: [...prev.insertedImages, insert],
      operations: [
        ...prev.operations,
        { type: 'insert-image', pageNumber: insert.pageNumber, data: insert },
      ],
    }));
  }, []);

  // Insert signature
  const insertSignature = useCallback((insert: SignatureInsert) => {
    setEditState((prev) => ({
      ...prev,
      insertedSignatures: [...prev.insertedSignatures, insert],
      operations: [
        ...prev.operations,
        { type: 'insert-signature', pageNumber: insert.pageNumber, data: insert },
      ],
    }));
  }, []);

  // Export PDF with all modifications
  const exportPDF = useCallback(
    async (originalPdfBytes: Uint8Array): Promise<Uint8Array> => {
      const pdfDoc = await PDFDocument.load(originalPdfBytes);
      const pages = pdfDoc.getPages();

      // Apply rotations
      editState.rotatedPages.forEach((rotation, pageNumber) => {
        const pageIndex = pageNumber - 1;
        if (pageIndex >= 0 && pageIndex < pages.length) {
          const page = pages[pageIndex];
          page.setRotation(degrees(rotation));
        }
      });

      // Apply page deletions (in reverse to maintain indices)
      const deletedArray = Array.from(editState.deletedPages).sort((a, b) => b - a);
      deletedArray.forEach((pageNumber) => {
        const pageIndex = pageNumber - 1;
        if (pageIndex >= 0 && pageIndex < pages.length) {
          pdfDoc.removePage(pageIndex);
        }
      });

      // Insert images
      for (const imgInsert of editState.insertedImages) {
        const pageIndex = imgInsert.pageNumber - 1;
        if (pageIndex >= 0 && pageIndex < pdfDoc.getPageCount()) {
          const page = pdfDoc.getPage(pageIndex);
          
          let image;
          if (imgInsert.imageType === 'png') {
            image = await pdfDoc.embedPng(imgInsert.imageData);
          } else {
            image = await pdfDoc.embedJpg(imgInsert.imageData);
          }

          page.drawImage(image, {
            x: imgInsert.x,
            y: imgInsert.y,
            width: imgInsert.width,
            height: imgInsert.height,
          });
        }
      }

      // Insert signatures (as images)
      for (const sigInsert of editState.insertedSignatures) {
        const pageIndex = sigInsert.pageNumber - 1;
        if (pageIndex >= 0 && pageIndex < pdfDoc.getPageCount()) {
          const page = pdfDoc.getPage(pageIndex);
          
          // Convert base64 to Uint8Array
          const base64Data = sigInsert.signatureData.split(',')[1];
          const binaryString = atob(base64Data);
          const bytes = new Uint8Array(binaryString.length);
          for (let i = 0; i < binaryString.length; i++) {
            bytes[i] = binaryString.charCodeAt(i);
          }

          const image = await pdfDoc.embedPng(bytes);
          page.drawImage(image, {
            x: sigInsert.x,
            y: sigInsert.y,
            width: sigInsert.width,
            height: sigInsert.height,
          });
        }
      }

      // Save and return
      const pdfBytes = await pdfDoc.save();
      return pdfBytes;
    },
    [editState]
  );

  // Clear all edits
  const clearEdits = useCallback(() => {
    setEditState({
      operations: [],
      deletedPages: new Set(),
      rotatedPages: new Map(),
      reorderedPages: [],
      insertedImages: [],
      insertedSignatures: [],
    });
  }, []);

  const value = useMemo(
    () => ({
      editState,
      hasUnsavedChanges,
      deletePage,
      undoDeletePage,
      rotatePage,
      reorderPages,
      insertImage,
      insertSignature,
      exportPDF,
      clearEdits,
    }),
    [
      editState,
      hasUnsavedChanges,
      deletePage,
      undoDeletePage,
      rotatePage,
      reorderPages,
      insertImage,
      insertSignature,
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
