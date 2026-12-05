'use client';

import Link from 'next/link';
import { Box, Button, Typography } from '@mui/material';
import { ArrowRight, FileQuestion } from 'lucide-react';
import { useI18n } from './lib/i18n/I18nProvider';

export default function NotFound() {
  const { t } = useI18n();

  return (
    <Box
      component="main"
      sx={{
        minHeight: '100svh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        bgcolor: 'background.default',
        px: 3,
      }}
    >
      <Box
        sx={{
          maxWidth: 420,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 2.5,
          textAlign: 'center',
        }}
      >
        <Box
          sx={{
            width: 72,
            height: 72,
            borderRadius: '50%',
            display: 'grid',
            placeItems: 'center',
            bgcolor: 'action.hover',
            color: 'primary.main',
          }}
        >
          <FileQuestion size={36} strokeWidth={1.75} aria-hidden />
        </Box>
        <Typography variant="overline" color="text.secondary" sx={{ letterSpacing: 1.2 }}>
          404
        </Typography>
        <Typography variant="h5" component="h1" sx={{ fontWeight: 700 }}>
          {t('notFound.title')}
        </Typography>
        <Typography variant="body1" color="text.secondary">
          {t('notFound.body')}
        </Typography>
        <Button
          component={Link}
          href="/workspace"
          variant="contained"
          size="large"
          endIcon={<ArrowRight size={18} strokeWidth={1.75} aria-hidden />}
        >
          {t('notFound.goWorkspace')}
        </Button>
      </Box>
    </Box>
  );
}
