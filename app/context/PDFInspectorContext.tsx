'use client';

import React, { createContext, useContext, useState, useCallback, useMemo, useRef } from 'react';
import type { 
  InspectorState, 
  PDFMetadata, 
  PageDimensions, 
  FontInfo, 
  ImageInfo, 
  TextItem, 
  DocumentStatistics 
} from '@/app/types/inspector.types';
import type { PDFInspectionResponse } from '@/app/types/pdf-api.types';
import { inspectPDFWithAPI } from '@/app/lib/pdf-api';

interface PDFInspectorContextValue extends InspectorState {
  apiInspection: PDFInspectionResponse | null;
  apiInspectionStatus: 'idle' | 'loading' | 'ready' | 'error';
  apiInspectionError: string | null;
  // Actions
  inspectDocument: (file: File) => Promise<void>;
  extractMetadata: (pdfProxy: any, fileName: string, fileSize: number) => Promise<void>;
  extractPageDimensions: (pdfProxy: any, pageNumber: number) => Promise<void>;
  extractAllPageDimensions: (pdfProxy: any) => Promise<void>;
  extractFonts: (pdfProxy: any) => Promise<void>;
  extractImages: (pdfProxy: any, pageNumber?: number) => Promise<void>;
  extractText: (pdfProxy: any, pageNumber: number) => Promise<void>;
  calculateStatistics: (pdfProxy: any) => Promise<void>;
  
  // Reset
  reset: () => void;
}

const PDFInspectorContext = createContext<PDFInspectorContextValue | undefined>(undefined);

const initialState: InspectorState = {
  metadata: null,
  currentPageDimensions: null,
  allPageDimensions: [],
  fonts: [],
  images: [],
  textItems: [],
  statistics: null,
  isLoading: false,
  error: null,
};

export function PDFInspectorProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<InspectorState>(initialState);
  const inspectionRequestId = useRef(0);
  const [apiInspection, setApiInspection] = useState<PDFInspectionResponse | null>(null);
  const [apiInspectionStatus, setApiInspectionStatus] = useState<
    'idle' | 'loading' | 'ready' | 'error'
  >('idle');
  const [apiInspectionError, setApiInspectionError] = useState<string | null>(null);
  const apiInspectionStatusRef = useRef(apiInspectionStatus);

  const inspectDocument = useCallback(async (file: File) => {
    const requestId = ++inspectionRequestId.current;
    setApiInspection(null);
    apiInspectionStatusRef.current = 'loading';
    setApiInspectionStatus('loading');
    setApiInspectionError(null);

    try {
      const report = await inspectPDFWithAPI(file);
      if (requestId !== inspectionRequestId.current) return;
      const pages: PageDimensions[] = report.pages.map(page => ({
        pageNumber: page.page_number,
        width: page.width,
        height: page.height,
        orientation: page.orientation,
        rotation: page.rotation,
        mediaBox: { x: 0, y: 0, width: page.width, height: page.height },
      }));
      const totalWidth = pages.reduce((sum, page) => sum + page.width, 0);
      const totalHeight = pages.reduce((sum, page) => sum + page.height, 0);
      const stats = report.statistics;

      setState(prev => ({
        ...prev,
        error: null,
        isLoading: false,
        metadata: {
          fileName: report.file_name,
          fileSize: report.file_size,
          pdfVersion: report.pdf_version || 'Unknown',
          pageCount: report.page_count,
          title: report.metadata.title || undefined,
          author: report.metadata.author || undefined,
          subject: report.metadata.subject || undefined,
          keywords: report.metadata.keywords || undefined,
          creator: report.metadata.creator || undefined,
          producer: report.metadata.producer || undefined,
          creationDate: report.metadata.creation_date || undefined,
          modificationDate: report.metadata.modification_date || undefined,
          isEncrypted: false,
          isLinearized: false,
          hasAcroForm: false,
          hasXFA: false,
        },
        currentPageDimensions: pages[0] || null,
        allPageDimensions: pages,
        statistics: {
          totalPages: report.page_count,
          totalWidth,
          totalHeight,
          averagePageSize: {
            width: report.page_count ? totalWidth / report.page_count : 0,
            height: report.page_count ? totalHeight / report.page_count : 0,
          },
          totalCharacters: stats.total_characters,
          totalWords: stats.total_words,
          totalLines: stats.total_lines,
          averageWordsPerPage: report.page_count
            ? stats.total_words / report.page_count
            : 0,
          uniqueFonts: prev.fonts.length,
          embeddedFonts: prev.fonts.filter(font => font.isEmbedded).length,
          totalImages: stats.total_images,
          totalImageSize: 0,
          totalAnnotations: stats.total_annotations,
          totalLinks: stats.total_links,
          totalFormFields: 0,
        },
      }));
      setApiInspection(report);
      apiInspectionStatusRef.current = 'ready';
      setApiInspectionStatus('ready');
    } catch (error) {
      if (requestId !== inspectionRequestId.current) return;
      const message = error instanceof Error ? error.message : 'PDF API request failed.';
      setApiInspectionError(message);
      apiInspectionStatusRef.current = 'error';
      setApiInspectionStatus('error');
    }
  }, []);

  // Extract metadata
  const extractMetadata = useCallback(async (pdfProxy: any, fileName: string, fileSize: number) => {
    setState(prev => ({ ...prev, isLoading: true, error: null }));
    
    try {
      const metadata = await pdfProxy.getMetadata();
      const info = metadata?.info || {};
      
      const pdfMetadata: PDFMetadata = {
        fileName,
        fileSize,
        pdfVersion: pdfProxy.pdfInfo?.version || 'Unknown',
        pageCount: pdfProxy.numPages,
        
        // Document info
        title: info.Title,
        author: info.Author,
        subject: info.Subject,
        keywords: info.Keywords,
        creator: info.Creator,
        producer: info.Producer,
        creationDate: info.CreationDate,
        modificationDate: info.ModDate,
        
        // PDF features
        isEncrypted: info.IsEncrypted || false,
        isLinearized: info.IsLinearized || false,
        hasAcroForm: info.IsAcroFormPresent || false,
        hasXFA: info.IsXFAPresent || false,
      };
      
      setState(prev => apiInspectionStatusRef.current === 'ready'
        ? { ...prev, isLoading: false }
        : { ...prev, metadata: pdfMetadata, isLoading: false });
    } catch (error) {
      console.error('Error extracting metadata:', error);
      setState(prev => apiInspectionStatusRef.current === 'ready'
        ? { ...prev, isLoading: false }
        : { ...prev, error: 'Failed to extract metadata', isLoading: false });
    }
  }, []);

  // Extract page dimensions
  const extractPageDimensions = useCallback(async (pdfProxy: any, pageNumber: number) => {
    try {
      const page = await pdfProxy.getPage(pageNumber);
      const viewport = page.getViewport({ scale: 1 });
      
      const width = viewport.width;
      const height = viewport.height;
      const rotation = viewport.rotation;
      
      const dimensions: PageDimensions = {
        pageNumber,
        width,
        height,
        orientation: width > height ? 'landscape' : width < height ? 'portrait' : 'square',
        rotation,
        mediaBox: {
          x: 0,
          y: 0,
          width,
          height,
        },
      };
      
      setState(prev => apiInspectionStatusRef.current === 'ready'
        ? prev
        : { ...prev, currentPageDimensions: dimensions });
    } catch (error) {
      console.error('Error extracting page dimensions:', error);
      setState(prev => apiInspectionStatusRef.current === 'ready'
        ? prev
        : { ...prev, error: 'Failed to extract page dimensions' });
    }
  }, []);

  // Extract all page dimensions
  const extractAllPageDimensions = useCallback(async (pdfProxy: any) => {
    setState(prev => ({ ...prev, isLoading: true, error: null }));
    
    try {
      const dimensions: PageDimensions[] = [];
      
      for (let i = 1; i <= pdfProxy.numPages; i++) {
        const page = await pdfProxy.getPage(i);
        const viewport = page.getViewport({ scale: 1 });
        
        const width = viewport.width;
        const height = viewport.height;
        
        dimensions.push({
          pageNumber: i,
          width,
          height,
          orientation: width > height ? 'landscape' : width < height ? 'portrait' : 'square',
          rotation: viewport.rotation,
          mediaBox: {
            x: 0,
            y: 0,
            width,
            height,
          },
        });
      }
      
      setState(prev => apiInspectionStatusRef.current === 'ready'
        ? { ...prev, isLoading: false }
        : { ...prev, allPageDimensions: dimensions, isLoading: false });
    } catch (error) {
      console.error('Error extracting all page dimensions:', error);
      setState(prev => apiInspectionStatusRef.current === 'ready'
        ? { ...prev, isLoading: false }
        : { ...prev, error: 'Failed to extract page dimensions', isLoading: false });
    }
  }, []);

  // Extract fonts
  const extractFonts = useCallback(async (pdfProxy: any) => {
    setState(prev => ({ ...prev, isLoading: true, error: null }));
    
    try {
      const fontsMap = new Map<string, FontInfo>();
      
      for (let i = 1; i <= pdfProxy.numPages; i++) {
        const page = await pdfProxy.getPage(i);
        const operatorList = await page.getOperatorList();
        
        // Get fonts from operator list
        const fonts = operatorList.fnArray
          .map((fn: number, idx: number) => {
            if (fn === 15) { // OPS.setFont
              const args = operatorList.argsArray[idx];
              return args[0]; // font name
            }
            return null;
          })
          .filter(Boolean);
        
        // Track which pages use each font
        for (const fontName of fonts) {
          if (fontsMap.has(fontName)) {
            const font = fontsMap.get(fontName)!;
            if (!font.usedOnPages.includes(i)) {
              font.usedOnPages.push(i);
            }
          } else {
            // Create new font entry
            fontsMap.set(fontName, {
              name: fontName,
              type: 'Unknown', // PDF.js doesn't easily expose font type
              isEmbedded: false,
              isSubset: fontName.includes('+'), // Subset fonts typically have + in name
              usedOnPages: [i],
            });
          }
        }
      }
      
      const fonts = Array.from(fontsMap.values());
      
      setState(prev => ({ 
        ...prev, 
        fonts, 
        isLoading: false 
      }));
    } catch (error) {
      console.error('Error extracting fonts:', error);
      setState(prev => ({ 
        ...prev, 
        error: 'Failed to extract fonts', 
        isLoading: false 
      }));
    }
  }, []);

  // Extract images
  const extractImages = useCallback(async (pdfProxy: any, pageNumber?: number) => {
    setState(prev => ({ ...prev, isLoading: true, error: null }));
    
    try {
      const images: ImageInfo[] = [];
      const startPage = pageNumber || 1;
      const endPage = pageNumber || pdfProxy.numPages;
      
      for (let i = startPage; i <= endPage; i++) {
        const page = await pdfProxy.getPage(i);
        const operatorList = await page.getOperatorList();
        
        // Find image operations
        operatorList.fnArray.forEach((fn: number, idx: number) => {
          if (fn === 85) { // OPS.paintImageXObject
            const args = operatorList.argsArray[idx];
            const imageName = args[0];
            
            images.push({
              id: `${i}-${imageName}`,
              pageNumber: i,
              width: 0, // Would need deeper PDF.js access
              height: 0,
              colorSpace: 'Unknown',
              bitsPerComponent: 8,
              estimatedSize: 0,
              position: { x: 0, y: 0 },
            });
          }
        });
      }
      
      setState(prev => ({ 
        ...prev, 
        images, 
        isLoading: false 
      }));
    } catch (error) {
      console.error('Error extracting images:', error);
      setState(prev => ({ 
        ...prev, 
        error: 'Failed to extract images', 
        isLoading: false 
      }));
    }
  }, []);

  // Extract text with coordinates
  const extractText = useCallback(async (pdfProxy: any, pageNumber: number) => {
    setState(prev => ({ ...prev, isLoading: true, error: null }));
    
    try {
      const page = await pdfProxy.getPage(pageNumber);
      const textContent = await page.getTextContent();
      
      const textItems: TextItem[] = textContent.items.map((item: any) => ({
        text: item.str,
        pageNumber,
        x: item.transform[4],
        y: item.transform[5],
        width: item.width,
        height: item.height,
        fontName: item.fontName,
        fontSize: Math.abs(item.transform[0]),
        transform: item.transform,
        direction: item.dir || 'ltr',
      }));
      
      setState(prev => ({ 
        ...prev, 
        textItems, 
        isLoading: false 
      }));
    } catch (error) {
      console.error('Error extracting text:', error);
      setState(prev => ({ 
        ...prev, 
        error: 'Failed to extract text', 
        isLoading: false 
      }));
    }
  }, []);

  // Calculate statistics
  const calculateStatistics = useCallback(async (pdfProxy: any) => {
    setState(prev => ({ ...prev, isLoading: true, error: null }));
    
    try {
      let totalCharacters = 0;
      let totalWords = 0;
      let totalLines = 0;
      const dimensions: PageDimensions[] = [];
      
      for (let i = 1; i <= pdfProxy.numPages; i++) {
        const page = await pdfProxy.getPage(i);
        
        // Get dimensions
        const viewport = page.getViewport({ scale: 1 });
        dimensions.push({
          pageNumber: i,
          width: viewport.width,
          height: viewport.height,
          orientation: viewport.width > viewport.height ? 'landscape' : 'portrait',
          rotation: viewport.rotation,
          mediaBox: { x: 0, y: 0, width: viewport.width, height: viewport.height },
        });
        
        // Get text
        const textContent = await page.getTextContent();
        const pageText = textContent.items.map((item: any) => item.str).join(' ');
        
        totalCharacters += pageText.length;
        totalWords += pageText.split(/\s+/).filter(w => w.length > 0).length;
        totalLines += textContent.items.length;
      }
      
      const totalWidth = dimensions.reduce((sum, d) => sum + d.width, 0);
      const totalHeight = dimensions.reduce((sum, d) => sum + d.height, 0);
      
      const statistics: DocumentStatistics = {
        totalPages: pdfProxy.numPages,
        totalWidth,
        totalHeight,
        averagePageSize: {
          width: totalWidth / pdfProxy.numPages,
          height: totalHeight / pdfProxy.numPages,
        },
        totalCharacters,
        totalWords,
        totalLines,
        averageWordsPerPage: totalWords / pdfProxy.numPages,
        uniqueFonts: 0,
        embeddedFonts: 0,
        totalImages: 0,
        totalImageSize: 0,
        totalAnnotations: 0,
        totalLinks: 0,
        totalFormFields: 0,
      };
      
      setState(prev => apiInspectionStatusRef.current === 'ready'
        ? { ...prev, isLoading: false }
        : {
            ...prev,
            statistics,
            allPageDimensions: dimensions,
            isLoading: false,
          });
    } catch (error) {
      console.error('Error calculating statistics:', error);
      setState(prev => apiInspectionStatusRef.current === 'ready'
        ? { ...prev, isLoading: false }
        : { ...prev, error: 'Failed to calculate statistics', isLoading: false });
    }
  }, []);

  // Reset
  const reset = useCallback(() => {
    inspectionRequestId.current += 1;
    apiInspectionStatusRef.current = 'idle';
    setState(initialState);
    setApiInspection(null);
    setApiInspectionStatus('idle');
    setApiInspectionError(null);
  }, []);

  const value = useMemo(
    () => ({
      ...state,
      apiInspection,
      apiInspectionStatus,
      apiInspectionError,
      inspectDocument,
      extractMetadata,
      extractPageDimensions,
      extractAllPageDimensions,
      extractFonts,
      extractImages,
      extractText,
      calculateStatistics,
      reset,
    }),
    [
      state,
      apiInspection,
      apiInspectionStatus,
      apiInspectionError,
      inspectDocument,
      extractMetadata,
      extractPageDimensions,
      extractAllPageDimensions,
      extractFonts,
      extractImages,
      extractText,
      calculateStatistics,
      reset,
    ]
  );

  return (
    <PDFInspectorContext.Provider value={value}>
      {children}
    </PDFInspectorContext.Provider>
  );
}

export function usePDFInspector() {
  const context = useContext(PDFInspectorContext);
  if (context === undefined) {
    throw new Error('usePDFInspector must be used within PDFInspectorProvider');
  }
  return context;
}
