'use client';

import { useState } from 'react';
import {
  Button,
  Dialog,
  DialogContent,
  DialogTitle,
  Paper,
  Stack,
  Typography,
  ButtonBase,
} from '@mui/material';
import { ArrowLeft } from 'lucide-react';

import ToolWorkspace from '../tools/ToolWorkspace';
import { TOOLS, getToolBySlug } from '../../lib/tool-catalog';

const ICON_SIZE = 18;
const ICON_STROKE = 1.75;

interface PDFToolsDialogProps {
  open: boolean;
  onClose: () => void;
  /** The PDF currently open in the editor, pre-filled into tools that take a PDF. */
  file: File | null;
}

export default function PDFToolsDialog({ open, onClose, file }: PDFToolsDialogProps) {
  const [slug, setSlug] = useState<string | null>(null);
  const selected = slug ? getToolBySlug(slug) : undefined;

  const handleClose = () => {
    setSlug(null);
    onClose();
  };

  return (
    <Dialog open={open} onClose={handleClose} maxWidth="md" fullWidth>
      <DialogTitle>
        {selected ? (
          <Button
            onClick={() => setSlug(null)}
            startIcon={<ArrowLeft size={ICON_SIZE} strokeWidth={ICON_STROKE} />}
            sx={{ alignSelf: 'flex-start' }}
          >
            All tools
          </Button>
        ) : (
          'PDF tools'
        )}
      </DialogTitle>
      <DialogContent>
        {selected ? (
          <ToolWorkspace key={selected.slug} slug={selected.slug} embedded initialFile={file} />
        ) : (
          <Stack
            direction={{ xs: 'column', sm: 'row' }}
            useFlexGap
            sx={{ flexWrap: 'wrap', gap: 2, pt: 1 }}
          >
            {TOOLS.map((tool) => {
              const Icon = tool.icon;
              return (
                <Paper
                  key={tool.slug}
                  variant="outlined"
                  sx={{ flex: '1 1 260px', borderRadius: 1.5, overflow: 'hidden' }}
                >
                  <ButtonBase
                    onClick={() => setSlug(tool.slug)}
                    sx={{ display: 'block', width: '100%', p: 2, textAlign: 'left' }}
                  >
                    <Stack spacing={1}>
                      <Icon size={ICON_SIZE} strokeWidth={ICON_STROKE} aria-hidden="true" />
                      <Typography sx={{ fontWeight: 600 }}>{tool.title}</Typography>
                      <Typography variant="body2" color="text.secondary">
                        {tool.description}
                      </Typography>
                    </Stack>
                  </ButtonBase>
                </Paper>
              );
            })}
          </Stack>
        )}
      </DialogContent>
    </Dialog>
  );
}
