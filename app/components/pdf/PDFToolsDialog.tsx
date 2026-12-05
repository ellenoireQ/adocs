'use client';

import { Box, Dialog, DialogContent, DialogTitle, IconButton } from '@mui/material';
import { X } from 'lucide-react';

import ToolWorkspace from '../tools/ToolWorkspace';
import { useI18n } from '../../lib/i18n/I18nProvider';
import { getToolBySlug } from '../../lib/tool-catalog';

interface PDFToolsDialogProps {
  /** Tool to open, or null when closed. */
  slug: string | null;
  onClose: () => void;
  /** The PDF currently open in the editor, pre-filled into tools that take a PDF. */
  file: File | null;
}

export default function PDFToolsDialog({ slug, onClose, file }: PDFToolsDialogProps) {
  const { t } = useI18n();
  const selected = slug ? getToolBySlug(slug) : undefined;

  return (
    <Dialog open={Boolean(selected)} onClose={onClose} maxWidth="md" fullWidth>
      {selected && (
        <>
          <DialogTitle
            sx={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 2,
              py: 1.5,
              pl: 3,
              pr: 1.5,
              borderBottom: 1,
              borderColor: 'divider',
            }}
          >
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, minWidth: 0 }}>
              <selected.icon size={24} strokeWidth={1.75} aria-hidden="true" />
              {selected.title}
            </Box>
            <IconButton onClick={onClose} aria-label={t('tools.close')}>
              <X size={20} strokeWidth={1.75} aria-hidden="true" />
            </IconButton>
          </DialogTitle>
          <DialogContent sx={{ px: 3, pb: 3, '.MuiDialogTitle-root + &': { pt: 3 } }}>
            <ToolWorkspace key={selected.slug} slug={selected.slug} embedded initialFile={file} />
          </DialogContent>
        </>
      )}
    </Dialog>
  );
}
