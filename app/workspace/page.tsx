import type { Metadata } from 'next';
import AppShell from '../components/AppShell';
import PDFWorkspace from '../components/PDFWorkspace';
import WorkspaceProviders from '../components/WorkspaceProviders';

export const metadata: Metadata = {
  title: 'PDF workspace | PaperMind',
  description: 'Read, annotate, and edit a PDF document.',
};

export default function WorkspacePage() {
  return (
    <AppShell>
      <WorkspaceProviders>
        <PDFWorkspace />
      </WorkspaceProviders>
    </AppShell>
  );
}
