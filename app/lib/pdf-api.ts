import type { PDFInspectionResponse } from '@/app/types/pdf-api.types';

export const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000'
).replace(/\/+$/, '');

export type PDFCompressionProfile = 'balanced' | 'strong';

function isPDFInspectionResponse(value: unknown): value is PDFInspectionResponse {
  if (!value || typeof value !== 'object') return false;
  const report = value as Partial<PDFInspectionResponse>;
  return (
    typeof report.file_name === 'string' &&
    typeof report.file_size === 'number' &&
    typeof report.page_count === 'number' &&
    typeof report.metadata === 'object' &&
    report.metadata !== null
  );
}

export async function inspectPDFWithAPI(file: File): Promise<PDFInspectionResponse> {
  const formData = new FormData();
  formData.append('file', file);

  const response = await fetch(`${API_BASE_URL}/api/v1/pdf/inspect`, {
    method: 'POST',
    body: formData,
  });
  const payload: unknown = await response.json().catch(() => null);

  if (!response.ok) {
    const detail =
      payload && typeof payload === 'object' && 'detail' in payload &&
      typeof payload.detail === 'string'
        ? payload.detail
        : `PDF API request failed (${response.status}).`;
    throw new Error(detail);
  }

  if (!isPDFInspectionResponse(payload)) {
    throw new Error('PDF API returned an invalid inspection response.');
  }

  return payload;
}

export async function convertPDFToWordWithAPI(file: File): Promise<Blob> {
  const formData = new FormData();
  formData.append('file', file);

  const response = await fetch(`${API_BASE_URL}/api/v1/pdf/convert-to-word`, {
    method: 'POST',
    body: formData,
  });

  if (!response.ok) {
    const payload: unknown = await response.json().catch(() => null);
    const detail =
      payload && typeof payload === 'object' && 'detail' in payload &&
      typeof payload.detail === 'string'
        ? payload.detail
        : `PDF conversion failed (${response.status}).`;
    throw new Error(detail);
  }

  return response.blob();
}

export async function compressPDFWithAPI(
  file: File,
  profile: PDFCompressionProfile,
): Promise<Blob> {
  const formData = new FormData();
  formData.append('file', file);
  formData.append('profile', profile);

  const response = await fetch(`${API_BASE_URL}/api/v1/pdf/compress`, {
    method: 'POST',
    body: formData,
  });

  if (!response.ok) {
    const payload: unknown = await response.json().catch(() => null);
    const detail =
      payload && typeof payload === 'object' && 'detail' in payload &&
      typeof payload.detail === 'string'
        ? payload.detail
        : `PDF compression failed (${response.status}).`;
    throw new Error(detail);
  }

  return response.blob();
}

export interface EditPDFTextResult {
  blob: Blob;
  fits: boolean;
}

export async function editPDFTextWithAPI(
  file: File,
  pageNumber: number,
  findText: string,
  newText: string,
): Promise<EditPDFTextResult> {
  const formData = new FormData();
  formData.append('file', file);
  formData.append('page_number', String(pageNumber));
  formData.append('find_text', findText);
  formData.append('new_text', newText);

  const response = await fetch(`${API_BASE_URL}/api/v1/pdf/edit-text`, {
    method: 'POST',
    body: formData,
  });

  if (!response.ok) {
    const payload: unknown = await response.json().catch(() => null);
    const detail =
      payload && typeof payload === 'object' && 'detail' in payload &&
      typeof payload.detail === 'string'
        ? payload.detail
        : `Text edit failed (${response.status}).`;
    throw new Error(detail);
  }

  return {
    blob: await response.blob(),
    fits: response.headers.get('X-Text-Fits') !== 'false',
  };
}

export interface PDFPlacedImage {
  index: number;
  x: number;
  y: number;
  width: number;
  height: number;
  pageWidth: number;
  pageHeight: number;
}

function formatValidationItem(item: unknown): string | null {
  if (!item || typeof item !== 'object') return null;
  const { loc, msg } = item as { loc?: unknown; msg?: unknown };
  if (typeof msg !== 'string') return null;
  const field = Array.isArray(loc) ? loc[loc.length - 1] : undefined;
  return typeof field === 'string' && field !== 'body' ? `${field}: ${msg}` : msg;
}

export async function readApiError(response: Response, fallback: string): Promise<never> {
  const payload: unknown = await response.json().catch(() => null);
  const detail =
    payload && typeof payload === 'object' && 'detail' in payload
      ? (payload as { detail: unknown }).detail
      : undefined;

  let message = `${fallback} (${response.status}).`;
  if (typeof detail === 'string') {
    message = detail;
  } else if (Array.isArray(detail)) {
    // FastAPI validation errors (422) arrive as a list of { loc, msg } items.
    const items = detail.map(formatValidationItem).filter((text): text is string => !!text);
    if (items.length > 0) message = items.join(' ');
  }
  throw new Error(message);
}

export async function listPDFImagesWithAPI(file: File, pageNumber: number): Promise<PDFPlacedImage[]> {
  const formData = new FormData();
  formData.append('file', file);
  formData.append('page_number', String(pageNumber));

  const response = await fetch(`${API_BASE_URL}/api/v1/pdf/images`, {
    method: 'POST',
    body: formData,
  });
  if (!response.ok) await readApiError(response, 'Image list failed');

  const payload = (await response.json()) as { images: PDFPlacedImage[] };
  return payload.images;
}

export async function movePDFImageWithAPI(
  file: File,
  pageNumber: number,
  imageIndex: number,
  dx: number,
  dy: number,
): Promise<Blob> {
  const formData = new FormData();
  formData.append('file', file);
  formData.append('page_number', String(pageNumber));
  formData.append('image_index', String(imageIndex));
  formData.append('dx', String(dx));
  formData.append('dy', String(dy));

  const response = await fetch(`${API_BASE_URL}/api/v1/pdf/move-image`, {
    method: 'POST',
    body: formData,
  });
  if (!response.ok) await readApiError(response, 'Image move failed');

  return response.blob();
}
