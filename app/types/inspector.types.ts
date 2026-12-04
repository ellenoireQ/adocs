/**
 * PDF Inspector Types
 * Definitions for document inspection, metadata, and analysis
 */

// Document Metadata
export interface PDFMetadata {
  // File information
  fileName: string;
  fileSize: number;
  
  // PDF properties
  pdfVersion: string;
  pageCount: number;
  
  // Document info dictionary
  title?: string;
  author?: string;
  subject?: string;
  keywords?: string;
  creator?: string;
  producer?: string;
  creationDate?: Date | string;
  modificationDate?: Date | string;
  
  // PDF features
  isEncrypted: boolean;
  isLinearized: boolean;
  hasAcroForm: boolean;
  hasXFA: boolean;
}

// Page Dimensions and Boxes
export interface PageDimensions {
  pageNumber: number;
  
  // Page size
  width: number;
  height: number;
  orientation: 'portrait' | 'landscape' | 'square';
  rotation: number;
  
  // PDF boxes (coordinates in points)
  mediaBox: BoundingBox;
  cropBox?: BoundingBox;
  bleedBox?: BoundingBox;
  trimBox?: BoundingBox;
  artBox?: BoundingBox;
}

export interface BoundingBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

// Font Information
export interface FontInfo {
  name: string;
  type: string; // e.g., "Type1", "TrueType", "CIDFontType2"
  subtype?: string;
  encoding?: string;
  isEmbedded: boolean;
  isSubset: boolean;
  usedOnPages: number[];
}

// Image Information
export interface ImageInfo {
  id: string;
  pageNumber: number;
  width: number;
  height: number;
  colorSpace: string;
  bitsPerComponent: number;
  filter?: string;
  format?: string; // e.g., "JPEG", "PNG", "JBIG2"
  estimatedSize: number; // in bytes
  position: {
    x: number;
    y: number;
  };
}

// Text Content with Coordinates
export interface TextItem {
  text: string;
  pageNumber: number;
  
  // Position
  x: number;
  y: number;
  width: number;
  height: number;
  
  // Font properties
  fontName: string;
  fontSize: number;
  
  // Transform matrix [a, b, c, d, e, f]
  transform: number[];
  
  // Direction
  direction: 'ltr' | 'rtl' | 'ttb';
}

// Document Statistics
export interface DocumentStatistics {
  // Page statistics
  totalPages: number;
  totalWidth: number;
  totalHeight: number;
  averagePageSize: {
    width: number;
    height: number;
  };
  
  // Text statistics
  totalCharacters: number;
  totalWords: number;
  totalLines: number;
  averageWordsPerPage: number;
  
  // Font statistics
  uniqueFonts: number;
  embeddedFonts: number;
  
  // Image statistics
  totalImages: number;
  totalImageSize: number; // in bytes
  
  // Object counts
  totalAnnotations: number;
  totalLinks: number;
  totalFormFields: number;
}

// Inspector State
export interface InspectorState {
  metadata: PDFMetadata | null;
  currentPageDimensions: PageDimensions | null;
  allPageDimensions: PageDimensions[];
  fonts: FontInfo[];
  images: ImageInfo[];
  textItems: TextItem[];
  statistics: DocumentStatistics | null;
  
  isLoading: boolean;
  error: string | null;
}

// Inspector Actions
export type InspectorView = 
  | 'metadata'
  | 'dimensions'
  | 'fonts'
  | 'images'
  | 'text'
  | 'statistics';

export interface InspectorFilter {
  pageNumber?: number;
  searchText?: string;
}
