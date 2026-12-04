import type { Metadata } from 'next';
import AppShell from '../components/AppShell';
import PDFConvertWorkspace from '../components/PDFConvertWorkspace';
import { PDFProvider } from '../context/PDFContext';

export const metadata: Metadata = {
  title: 'Convert PDF to Word | PaperMind',
  description: 'Convert a PDF into an editable Word document.',
};

export default function ConvertPage() {
  return (
    <AppShell>
      <PDFProvider>
        <PDFConvertWorkspace />
      </PDFProvider>
    </AppShell>
  );
}
