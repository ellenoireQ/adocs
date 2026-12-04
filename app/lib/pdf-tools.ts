import { PDFDocument } from 'pdf-lib';

const MAX_FILE_BYTES = 25 * 1024 * 1024;
const MAX_MERGE_FILES = 10;
const MAX_MERGE_BYTES = 100 * 1024 * 1024;
const MAX_PAGES = 1000;
const MAX_SPLIT_OUTPUTS = 20;

export interface SplitPDFOutput {
  range: string;
  bytes: Uint8Array;
}

export function getPDFFileError(file: File): string | null {
  if (!file.name.toLowerCase().endsWith('.pdf')) {
    return `${file.name} is not a PDF file.`;
  }
  if (file.size > MAX_FILE_BYTES) {
    return `${file.name} is larger than 25 MB.`;
  }
  return null;
}

export function parsePageRanges(input: string, pageCount: number): number[][] {
  if (!input.trim()) {
    throw new Error('Enter at least one page or page range.');
  }

  const ranges = input.split(',').map((range) => range.trim());
  if (ranges.length > MAX_SPLIT_OUTPUTS) {
    throw new Error(`Use no more than ${MAX_SPLIT_OUTPUTS} page ranges.`);
  }

  const selectedPages = new Set<number>();
  return ranges.map((range) => {
    const match = /^(\d+)(?:\s*-\s*(\d+))?$/.exec(range);
    if (!match) {
      throw new Error(`"${range}" is not a valid page or range.`);
    }

    const start = Number(match[1]);
    const end = match[2] ? Number(match[2]) : start;
    if (start < 1 || end < start || end > pageCount) {
      throw new Error(`Page range "${range}" must be between 1 and ${pageCount}.`);
    }

    const pages = Array.from({ length: end - start + 1 }, (_, index) => start + index);
    if (pages.some((page) => selectedPages.has(page))) {
      throw new Error(`Page range "${range}" overlaps a previous range.`);
    }
    pages.forEach((page) => selectedPages.add(page));
    return pages;
  });
}

export async function mergePDFs(files: readonly File[]): Promise<Uint8Array> {
  if (files.length < 2) {
    throw new Error('Choose at least two PDF files to merge.');
  }
  if (files.length > MAX_MERGE_FILES) {
    throw new Error(`Choose no more than ${MAX_MERGE_FILES} PDF files.`);
  }

  let totalBytes = 0;
  for (const file of files) {
    const error = getPDFFileError(file);
    if (error) throw new Error(error);
    totalBytes += file.size;
  }
  if (totalBytes > MAX_MERGE_BYTES) {
    throw new Error('The combined PDF files must be 100 MB or smaller.');
  }

  const mergedDocument = await PDFDocument.create();
  let totalPages = 0;

  for (const file of files) {
    const source = await PDFDocument.load(await file.arrayBuffer());
    totalPages += source.getPageCount();
    if (totalPages > MAX_PAGES) {
      throw new Error(`The merged PDF cannot exceed ${MAX_PAGES} pages.`);
    }

    const pages = await mergedDocument.copyPages(source, source.getPageIndices());
    pages.forEach((page) => mergedDocument.addPage(page));
  }

  return mergedDocument.save({ useObjectStreams: true });
}

export async function splitPDF(
  file: File,
  inputRanges: string,
): Promise<SplitPDFOutput[]> {
  const fileError = getPDFFileError(file);
  if (fileError) throw new Error(fileError);

  const source = await PDFDocument.load(await file.arrayBuffer());
  const pageCount = source.getPageCount();
  if (pageCount > MAX_PAGES) {
    throw new Error(`The PDF cannot exceed ${MAX_PAGES} pages.`);
  }

  const ranges = parsePageRanges(inputRanges, pageCount);
  const outputs: SplitPDFOutput[] = [];

  for (const pages of ranges) {
    const output = await PDFDocument.create();
    const copiedPages = await output.copyPages(
      source,
      pages.map((page) => page - 1),
    );
    copiedPages.forEach((page) => output.addPage(page));
    outputs.push({
      range: pages.length === 1 ? `${pages[0]}` : `${pages[0]}-${pages[pages.length - 1]}`,
      bytes: await output.save({ useObjectStreams: true }),
    });
  }

  return outputs;
}

export function createPDFBlob(bytes: Uint8Array): Blob {
  const buffer = new ArrayBuffer(bytes.byteLength);
  new Uint8Array(buffer).set(bytes);
  return new Blob([buffer], { type: 'application/pdf' });
}
