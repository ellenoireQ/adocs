'use client';

import { useState, useEffect } from 'react';
import type { PDFDocumentProxy } from 'pdfjs-dist';
import type { PDFOutlineNode } from '../types/pdf.types';

export function usePDFOutline(documentProxy: PDFDocumentProxy | null) {
  const [outline, setOutline] = useState<PDFOutlineNode[] | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!documentProxy) {
      return;
    }

    let isCancelled = false;

    const fetchOutline = async () => {
      setIsLoading(true);
      setError(null);

      try {
        const pdfOutline = await documentProxy.getOutline();
        
        if (!isCancelled) {
          if (pdfOutline && pdfOutline.length > 0) {
            setOutline(pdfOutline as PDFOutlineNode[]);
          } else {
            setOutline(null);
          }
          setIsLoading(false);
        }
      } catch (err) {
        if (!isCancelled) {
          console.error('Failed to fetch PDF outline:', err);
          setError('Failed to load document outline');
          setOutline(null);
          setIsLoading(false);
        }
      }
    };

    fetchOutline();

    return () => {
      isCancelled = true;
    };
  }, [documentProxy]);

  /**
   * Navigate to a destination in the PDF
   * Returns the page number to navigate to, or null if unable to resolve
   */
  const getDestinationPage = async (dest: string | unknown[] | null): Promise<number | null> => {
    if (!documentProxy || !dest) return null;

    try {
      // If dest is a string, it's a named destination
      let destination: unknown = dest;
      if (typeof dest === 'string') {
        destination = await documentProxy.getDestination(dest);
      }

      if (!destination || !Array.isArray(destination)) {
        return null;
      }

      // The first element of the destination array is a page reference
      const pageRef = destination[0];
      
      if (!pageRef) return null;

      // Get page index from reference
      const pageIndex = await documentProxy.getPageIndex(pageRef);
      
      // Page numbers are 1-indexed
      return pageIndex + 1;
    } catch (err) {
      console.error('Failed to resolve destination:', err);
      return null;
    }
  };

  // Without a document there is no outline, loading, or error state.
  const currentOutline = documentProxy ? outline : null;

  return {
    outline: currentOutline,
    isLoading: documentProxy ? isLoading : false,
    error: documentProxy ? error : null,
    hasOutline: currentOutline !== null && currentOutline.length > 0,
    getDestinationPage,
  };
}
