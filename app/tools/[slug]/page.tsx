import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import AppShell from '../../components/AppShell';
import ToolWorkspace from '../../components/tools/ToolWorkspace';
import { TOOLS, getToolBySlug } from '../../lib/tool-catalog';

interface ToolPageProps {
  params: Promise<{ slug: string }>;
}

// The slug decides between the tool and a 404, so this route must block until it is known.
export const instant = false;

export function generateStaticParams() {
  return TOOLS.map((tool) => ({ slug: tool.slug }));
}

export async function generateMetadata({ params }: ToolPageProps): Promise<Metadata> {
  const { slug } = await params;
  const tool = getToolBySlug(slug);
  if (!tool) return { title: 'Tool not found | PaperMind' };
  return {
    title: `${tool.title} | PaperMind`,
    description: tool.description,
  };
}

export default async function ToolPage({ params }: ToolPageProps) {
  const { slug } = await params;
  const tool = getToolBySlug(slug);
  if (!tool) notFound();

  return (
    <AppShell>
      <ToolWorkspace slug={tool.slug} />
    </AppShell>
  );
}
