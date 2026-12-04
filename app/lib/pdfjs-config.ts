import * as pdfjsLib from 'pdfjs-dist';

// Configure PDF.js worker to use local worker from public folder
if (typeof window !== 'undefined') {
  pdfjsLib.GlobalWorkerOptions.workerSrc = '/pdf.worker.mjs';
}

export { pdfjsLib };
