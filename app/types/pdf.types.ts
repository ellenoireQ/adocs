import type { PDFDocumentProxy, PDFPageProxy } from 'pdfjs-dist';

export interface PDFDocument {
  proxy: PDFDocumentProxy;
  numPages: number;
  fileName: string;
  fileSize: number;
  file?: File; // Original file for export
}

export interface PDFPageInfo {
  pageNumber: number;
  width: number;
  height: number;
  rotation: number;
}

export interface PDFViewerState {
  document: PDFDocument | null;
  currentPage: number;
  scale: number;
  rotation: number;
  isLoading: boolean;
  error: string | null;
}

export type ZoomLevel = 'page-fit' | 'page-width' | 'auto' | number;

export interface PDFRenderTask {
  promise: Promise<void>;
  cancel: () => void;
}

// Outline/Bookmarks types
export interface PDFOutlineNode {
  title: string;
  bold?: boolean;
  italic?: boolean;
  color?: Uint8ClampedArray;
  dest: string | unknown[] | null;
  url?: string | null;
  items: PDFOutlineNode[];
}
