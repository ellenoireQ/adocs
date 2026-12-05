import { API_BASE_URL, readApiError } from './pdf-api';

export interface ToolOutput {
  blob: Blob;
  /** Filename chosen by the API (Content-Disposition), or a name derived from the type. */
  fileName: string;
}

const EXTENSIONS: Record<string, string> = {
  'application/pdf': 'pdf',
  'application/zip': 'zip',
  'text/plain': 'txt',
};

function fileNameFromHeader(header: string | null): string | null {
  const match = header?.match(/filename="([^"]+)"/i);
  return match ? match[1] : null;
}

export async function runPDFToolWithAPI(
  endpoint: string,
  files: File[],
  fields: Record<string, string>,
  fallbackStem: string,
): Promise<ToolOutput> {
  const formData = new FormData();
  const fileField = /\/(images-to-pdf|merge-split)$/.test(endpoint) ? 'files' : 'file';
  for (const file of files) formData.append(fileField, file);
  for (const [name, value] of Object.entries(fields)) formData.append(name, value);

  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${endpoint}`, { method: 'POST', body: formData });
  } catch {
    throw new Error('Cannot reach the PaperMind API. Make sure the API server is running.');
  }
  if (!response.ok) await readApiError(response, 'PDF tool failed');

  const blob = await response.blob();
  const mediaType = blob.type.split(';')[0].trim();
  const fileName =
    fileNameFromHeader(response.headers.get('content-disposition')) ??
    `${fallbackStem}.${EXTENSIONS[mediaType] ?? 'bin'}`;
  return { blob, fileName };
}
