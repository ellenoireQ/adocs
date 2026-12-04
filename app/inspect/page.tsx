import type { Metadata } from 'next';
import AppShell from '../components/AppShell';
import PDFWorkspace from '../components/PDFWorkspace';
import WorkspaceProviders from '../components/WorkspaceProviders';

export const metadata: Metadata = {
  title: 'Inspect a PDF | PaperMind',
  description: 'Inspect PDF metadata, pages, fonts, images, and text.',
};

export default function InspectPage() {
  return (
    <AppShell>
      <WorkspaceProviders>
        <PDFWorkspace initialTool="inspect" />
      </WorkspaceProviders>
    </AppShell>
  );
}
