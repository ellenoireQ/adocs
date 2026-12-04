import AppShell from './components/AppShell';
import PDFWorkspace from './components/PDFWorkspace';
import { PDFProvider } from './context/PDFContext';
import { AnnotationProvider } from './context/AnnotationContext';
import { PDFEditorProvider } from './context/PDFEditorContext';

export default function Home() {
  return (
    <AppShell>
      <PDFProvider>
        <AnnotationProvider>
          <PDFEditorProvider>
            <PDFWorkspace />
          </PDFEditorProvider>
        </AnnotationProvider>
      </PDFProvider>
    </AppShell>
  );
}
