'use client';

import type { ReactNode } from 'react';
import { AnnotationProvider } from '../context/AnnotationContext';
import { PDFEditorProvider } from '../context/PDFEditorContext';
import { PDFInspectorProvider } from '../context/PDFInspectorContext';
import { PDFProvider } from '../context/PDFContext';

export default function WorkspaceProviders({ children }: { children: ReactNode }) {
  return (
    <PDFProvider>
      <AnnotationProvider>
        <PDFEditorProvider>
          <PDFInspectorProvider>{children}</PDFInspectorProvider>
        </PDFEditorProvider>
      </AnnotationProvider>
    </PDFProvider>
  );
}
