'use client';

import { useState, useCallback } from 'react';
import type { PDFDocumentProxy } from 'pdfjs-dist';

export interface SearchMatch {
  pageNumber: number;
  matchIndex: number;
  text: string;
}

export function usePDFSearch(documentProxy: PDFDocumentProxy | null) {
  const [searchQuery, setSearchQuery] = useState('');
  const [matches, setMatches] = useState<SearchMatch[]>([]);
  const [currentMatchIndex, setCurrentMatchIndex] = useState(-1);
  const [isSearching, setIsSearching] = useState(false);

  const search = useCallback(async (query: string) => {
    if (!documentProxy || !query.trim()) {
      setMatches([]);
      setCurrentMatchIndex(-1);
      setSearchQuery('');
      return;
    }

    setSearchQuery(query);
    setIsSearching(true);
    setMatches([]);
    setCurrentMatchIndex(-1);

    const foundMatches: SearchMatch[] = [];
    const normalizedQuery = query.toLowerCase();

    try {
      const numPages = documentProxy.numPages;

      for (let pageNum = 1; pageNum <= numPages; pageNum++) {
        const page = await documentProxy.getPage(pageNum);
        const textContent = await page.getTextContent();
        
        // Build full page text
        const pageText = textContent.items
          .map((item) => ('str' in item ? item.str : '') || '')
          .join(' ');
        
        const normalizedText = pageText.toLowerCase();
        
        // Find all occurrences
        let startIndex = 0;
        let matchIndex = 0;
        
        while (true) {
          const index = normalizedText.indexOf(normalizedQuery, startIndex);
          if (index === -1) break;
          
          // Extract context (some characters before and after)
          const contextStart = Math.max(0, index - 20);
          const contextEnd = Math.min(pageText.length, index + query.length + 20);
          const contextText = pageText.substring(contextStart, contextEnd);
          
          foundMatches.push({
            pageNumber: pageNum,
            matchIndex: matchIndex++,
            text: contextText.trim(),
          });
          
          startIndex = index + 1;
        }
        
        page.cleanup();
      }

      setMatches(foundMatches);
      if (foundMatches.length > 0) {
        setCurrentMatchIndex(0);
      }
    } catch (error) {
      console.error('Search failed:', error);
    } finally {
      setIsSearching(false);
    }
  }, [documentProxy]);

  const nextMatch = useCallback(() => {
    if (matches.length === 0) return null;
    const newIndex = (currentMatchIndex + 1) % matches.length;
    setCurrentMatchIndex(newIndex);
    return matches[newIndex];
  }, [matches, currentMatchIndex]);

  const previousMatch = useCallback(() => {
    if (matches.length === 0) return null;
    const newIndex = currentMatchIndex <= 0 ? matches.length - 1 : currentMatchIndex - 1;
    setCurrentMatchIndex(newIndex);
    return matches[newIndex];
  }, [matches, currentMatchIndex]);

  const clearSearch = useCallback(() => {
    setSearchQuery('');
    setMatches([]);
    setCurrentMatchIndex(-1);
  }, []);

  return {
    searchQuery,
    matches,
    currentMatchIndex,
    currentMatch: currentMatchIndex >= 0 ? matches[currentMatchIndex] : null,
    isSearching,
    search,
    nextMatch,
    previousMatch,
    clearSearch,
    hasMatches: matches.length > 0,
    matchCount: matches.length,
  };
}
