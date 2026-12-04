import AppShell from './components/AppShell';
import PDFWorkspace from './components/PDFWorkspace';
import { PDFProvider } from './context/PDFContext';
import { AnnotationProvider } from './context/AnnotationContext';
import { PDFEditorProvider } from './context/PDFEditorContext';
import { PDFInspectorProvider } from './context/PDFInspectorContext';

export default function Home() {
  return (
    <AppShell>
      <PDFProvider>
        <AnnotationProvider>
          <PDFEditorProvider>
            <PDFInspectorProvider>
              <PDFWorkspace />
            </PDFInspectorProvider>
          </PDFEditorProvider>
        </AnnotationProvider>
      </PDFProvider>
    </AppShell>
  );
}
