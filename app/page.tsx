import AppShell from './components/AppShell';
import PDFWorkspace from './components/PDFWorkspace';
import { PDFProvider } from './context/PDFContext';
import { AnnotationProvider } from './context/AnnotationContext';

export default function Home() {
  return (
    <AppShell>
      <PDFProvider>
        <AnnotationProvider>
          <PDFWorkspace />
        </AnnotationProvider>
      </PDFProvider>
    </AppShell>
  );
}
