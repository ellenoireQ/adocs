'use client';

import { useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Paper,
  Snackbar,
  Stack,
  Typography,
} from '@mui/material';

import { usePDF } from '../context/PDFContext';
import { useI18n } from '../lib/i18n/I18nProvider';
import PDFToWordButton from './pdf/PDFToWordButton';
import PDFUploader from './pdf/PDFUploader';
import { FileText as DescriptionOutlined } from 'lucide-react';

export default function PDFConvertWorkspace() {
  const { t } = useI18n();
  const { document, isLoading, loadDocument, closeDocument } = usePDF();
  const [loadError, setLoadError] = useState('');
  const [conversionComplete, setConversionComplete] = useState(false);

  const handleFileSelect = async (file: File) => {
    setLoadError('');
    setConversionComplete(false);
    try {
      await loadDocument(file);
    } catch (cause) {
      setLoadError(cause instanceof Error ? cause.message : t('convert.loadFailed'));
    }
  };

  if (!document) {
    return (
      <>
        <PDFUploader
          onFileSelect={handleFileSelect}
          isLoading={isLoading}
          heroTitle={t('convert.heroTitle')}
          heroIntro={t('convert.heroIntro')}
          title={t('convert.uploadTitle')}
          description={t('convert.uploadDescription')}
          helperText={t('convert.uploadHelper')}
          showFeatures={false}
        />
        <Snackbar
          open={Boolean(loadError)}
          autoHideDuration={6000}
          onClose={() => setLoadError('')}
          anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
        >
          <Alert onClose={() => setLoadError('')} severity="error" sx={{ width: '100%' }}>
            {loadError}
          </Alert>
        </Snackbar>
      </>
    );
  }

  return (
    <Box
      sx={{
        width: '100%',
        height: '100%',
        display: 'grid',
        placeItems: 'center',
        overflow: 'auto',
        p: { xs: 2, sm: 4 },
      }}
    >
      <Paper
        variant="outlined"
        sx={{
          width: '100%',
          maxWidth: 560,
          p: { xs: 3, sm: 4 },
          borderRadius: 2,
          bgcolor: 'background.paper',
        }}
      >
        <Stack spacing={2.5}>
          <Box
            sx={{
              width: 48,
              height: 48,
              display: 'grid',
              placeItems: 'center',
              border: 1,
              borderColor: 'divider',
              borderRadius: 1.5,
              color: 'text.primary',
            }}
          >
            <DescriptionOutlined  size={18} strokeWidth={1.75}/>
          </Box>
          <Box>
            <Typography component="h1" variant="h4" sx={{ mb: 1 }}>
              {t('convert.title')}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              {document.fileName}
            </Typography>
          </Box>

          <Alert severity="info">
            {t('convert.ocrNote')}
          </Alert>

          {conversionComplete && (
            <Alert severity="success">{t('convert.downloaded')}</Alert>
          )}

          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5}>
            <PDFToWordButton prominent onConverted={() => setConversionComplete(true)} />
            <Button
              variant="outlined"
              onClick={() => {
                closeDocument();
                setConversionComplete(false);
              }}
            >
              {t('convert.chooseAnother')}
            </Button>
          </Stack>
        </Stack>
      </Paper>
    </Box>
  );
}
