import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowBack } from '@mui/icons-material';
import { Box, Stack, Typography } from '@mui/material';
import { FileText } from 'lucide-react';
import PDFWorkspace from '../../components/PDFWorkspace';
import ThemeModeButton from '../../components/ThemeModeButton';

export const metadata: Metadata = {
  title: 'PDF editor | PaperMind',
  description: 'Read, annotate, and edit a PDF document.',
};

export default function EditorPage() {
  return (
    <Box sx={{ height: '100dvh', display: 'flex', flexDirection: 'column', bgcolor: 'background.default' }}>
      <Box
        component="header"
        sx={{ flexShrink: 0, borderBottom: 1, borderColor: 'divider', bgcolor: 'background.paper' }}
      >
        <Stack
          direction="row"
          spacing={1.5}
          sx={{ minHeight: 56, px: { xs: 1.5, sm: 2.5 }, alignItems: 'center' }}
        >
          <Link
            href="/workspace"
            style={{ display: 'inline-flex', alignItems: 'center', gap: 8, color: 'inherit', textDecoration: 'none' }}
          >
            <ArrowBack fontSize="small" aria-hidden="true" />
            <FileText size={17} strokeWidth={1.8} aria-hidden="true" />
            <Typography variant="body2" sx={{ fontWeight: 600 }}>
              Workspace
            </Typography>
          </Link>
          <Box sx={{ flexGrow: 1 }} />
          <Typography variant="body2" color="text.secondary" sx={{ display: { xs: 'none', sm: 'block' } }}>
            PDF editor
          </Typography>
          <ThemeModeButton />
        </Stack>
      </Box>
      <Box component="main" sx={{ flex: 1, minHeight: 0, display: 'flex', overflow: 'hidden' }}>
        <PDFWorkspace />
      </Box>
    </Box>
  );
}
