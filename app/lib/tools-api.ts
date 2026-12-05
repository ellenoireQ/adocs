import { API_BASE_URL, readApiError } from './pdf-api';

export async function runPDFToolWithAPI(
  endpoint: string,
  files: File[],
  fields: Record<string, string>,
): Promise<Blob> {
  const formData = new FormData();
  const fileField = endpoint.endsWith('/images-to-pdf') ? 'files' : 'file';
  for (const file of files) formData.append(fileField, file);
  for (const [name, value] of Object.entries(fields)) formData.append(name, value);

  const response = await fetch(`${API_BASE_URL}${endpoint}`, { method: 'POST', body: formData });
  if (!response.ok) await readApiError(response, 'PDF tool failed');
  return response.blob();
}
