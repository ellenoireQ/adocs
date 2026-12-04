/**
 * PDF Editor types and interfaces
 */

export interface PageOperation {
  type: 'delete' | 'rotate' | 'move' | 'insert-image' | 'insert-signature';
  pageNumber: number;
  data?: any;
}

export interface PageInfo {
  pageNumber: number;
  width: number;
  height: number;
  rotation: number;
  deleted?: boolean;
}

export interface ImageInsert {
  pageNumber: number;
  imageData: Uint8Array;
  imageType: 'png' | 'jpg';
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface SignatureInsert {
  pageNumber: number;
  signatureData: string; // base64 encoded image
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface PageReorder {
  fromIndex: number;
  toIndex: number;
}

export interface PDFEditState {
  operations: PageOperation[];
  deletedPages: Set<number>;
  rotatedPages: Map<number, number>; // pageNumber -> cumulative rotation
  reorderedPages: number[]; // new page order
  insertedImages: ImageInsert[];
  insertedSignatures: SignatureInsert[];
}

export const ROTATION_INCREMENT = 90;
