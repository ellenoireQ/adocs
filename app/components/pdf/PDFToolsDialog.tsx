'use client';

import { Dialog, DialogContent, DialogTitle } from '@mui/material';

import ToolWorkspace from '../tools/ToolWorkspace';
import { getToolBySlug } from '../../lib/tool-catalog';

interface PDFToolsDialogProps {
  /** Tool to open, or null when closed. */
  slug: string | null;
  onClose: () => void;
  /** The PDF currently open in the editor, pre-filled into tools that take a PDF. */
  file: File | null;
}

export default function PDFToolsDialog({ slug, onClose, file }: PDFToolsDialogProps) {
  const selected = slug ? getToolBySlug(slug) : undefined;

  return (
    <Dialog open={Boolean(selected)} onClose={onClose} maxWidth="md" fullWidth>
      {selected && (
        <>
          <DialogTitle sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
            <selected.icon size={24} strokeWidth={1.75} aria-hidden="true" />
            {selected.title}
          </DialogTitle>
          <DialogContent>
            <ToolWorkspace key={selected.slug} slug={selected.slug} embedded initialFile={file} />
          </DialogContent>
        </>
      )}
    </Dialog>
  );
}
