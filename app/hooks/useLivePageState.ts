/**
 * Hook to get the live page state considering editor modifications
 * This makes deleted pages, rotations, and reordering appear immediately in the viewer
 */

import { useMemo } from 'react';
import { usePDF } from '../context/PDFContext';
import { usePDFEditor } from '../context/PDFEditorContext';

export function useLivePageState() {
  const { document, currentPage } = usePDF();
  const { editState } = usePDFEditor();

  // Get the ordered list of pages (considering reordering)
  const orderedPages = useMemo(() => {
    if (!document) return [];
    
    // Use reordered pages if available, otherwise use original order
    return editState.reorderedPages.length > 0
      ? editState.reorderedPages
      : Array.from({ length: document.numPages }, (_, i) => i + 1);
  }, [document, editState.reorderedPages]);

  // Get list of active (non-deleted) pages in display order
  const activePages = useMemo(() => {
    return orderedPages.filter(page => !editState.deletedPages.has(page));
  }, [orderedPages, editState.deletedPages]);

  // Map currentPage (viewer index 1-based) to actual PDF page number
  const visiblePageNumber = useMemo(() => {
    if (!document) return 1;
    
    // currentPage is the display position (1-based index in activePages)
    // We need to get the actual page number at that position
    const displayIndex = currentPage - 1; // Convert to 0-based
    
    if (displayIndex >= 0 && displayIndex < activePages.length) {
      return activePages[displayIndex]; // This is the actual PDF page number
    }
    
    // Fallback to first active page
    return activePages[0] || 1;
  }, [currentPage, activePages, document]);

  // Get the actual page rotation (base rotation + edit rotation)
  const pageRotation = useMemo(() => {
    return editState.rotatedPages.get(visiblePageNumber) || 0;
  }, [editState.rotatedPages, visiblePageNumber]);

  // Get total active page count
  const totalActivePages = activePages.length;

  // Check if we're trying to view beyond available pages
  const isCurrentPageDeleted = currentPage > totalActivePages;

  return {
    activePages,
    visiblePageNumber, // The actual PDF page number to display
    pageRotation,
    totalActivePages,
    isCurrentPageDeleted,
  };
}
