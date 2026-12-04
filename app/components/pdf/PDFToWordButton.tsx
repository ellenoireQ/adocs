'use client';

import { useState } from 'react';
import {
  Alert,
  Button,
  CircularProgress,
  IconButton,
  Snackbar,
  Tooltip,
} from '@mui/material';
import { DescriptionOutlined } from '@mui/icons-material';
import { usePDF } from '../../context/PDFContext';
import { convertPDFToWordWithAPI } from '../../lib/pdf-api';

interface PDFToWordButtonProps {
  prominent?: boolean;
  onConverted?: () => void;
}

export default function PDFToWordButton({
  prominent = false,
  onConverted,
}: PDFToWordButtonProps) {
  const { document } = usePDF();
  const [isConverting, setIsConverting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const actionLabel = isConverting ? 'Converting PDF to Word' : 'Convert PDF to Word';

  const handleConvert = async () => {
    if (!document?.file) {
      setError('No PDF loaded');
      return;
    }

    setIsConverting(true);
    try {
      const blob = await convertPDFToWordWithAPI(document.file);
      const objectUrl = URL.createObjectURL(blob);
      const link = window.document.createElement('a');
      link.href = objectUrl;
      link.download = `${document.fileName.replace(/\.pdf$/i, '')}_converted.docx`;
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
      onConverted?.();
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : 'Failed to convert PDF to Word'
      );
    } finally {
      setIsConverting(false);
    }
  };

  return (
    <>
      {prominent ? (
        <Tooltip title="Convert text and images to a Word document">
          <span>
            <Button
              variant="contained"
              size="large"
              startIcon={<DescriptionOutlined fontSize="small" />}
              onClick={handleConvert}
              disabled={!document?.file || isConverting}
              sx={{ px: 2.5, minHeight: 48 }}
            >
              {isConverting ? 'Converting…' : 'Convert to Word'}
            </Button>
          </span>
        </Tooltip>
      ) : (
        <Tooltip title={actionLabel}>
          <span>
            <IconButton
              size="small"
              onClick={handleConvert}
              disabled={!document?.file || isConverting}
              aria-label={actionLabel}
            >
              {isConverting ? (
                <CircularProgress size={18} aria-label="Converting PDF to Word" />
              ) : (
                <DescriptionOutlined fontSize="small" />
              )}
            </IconButton>
          </span>
        </Tooltip>
      )}

      <Snackbar
        open={error !== null}
        autoHideDuration={6000}
        onClose={() => setError(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        <Alert
          onClose={() => setError(null)}
          severity="error"
          sx={{ width: '100%' }}
        >
          {error}
        </Alert>
      </Snackbar>
    </>
  );
}
