import AppShell from './components/AppShell';
import PDFWorkspace from './components/PDFWorkspace';
import { PDFProvider } from './context/PDFContext';

export default function Home() {
  return (
    <AppShell>
      <PDFProvider>
        <PDFWorkspace />
      </PDFProvider>
    </AppShell>
  );
}
