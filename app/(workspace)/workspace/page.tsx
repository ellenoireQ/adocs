import type { Metadata } from 'next';
import WorkspaceDashboard from '../../components/WorkspaceDashboard';

export const metadata: Metadata = {
  title: 'Workspace | PaperMind',
  description: 'Open and work with PDF documents in PaperMind.',
};

export default function WorkspacePage() {
  return <WorkspaceDashboard />;
}
