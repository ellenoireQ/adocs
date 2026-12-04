'use client';

import { useState } from 'react';
import { Alert, Button, Snackbar, Tooltip } from '@mui/material';
import { FileText } from 'lucide-react';
import { usePDF } from '../../context/PDFContext';
import { convertPDFToWordWithAPI } from '../../lib/pdf-api';

export default function PDFToWordButton() {
  const { document } = usePDF();
  const [isConverting, setIsConverting] = useState(false);
  const [error, setError] = useState<string | null>(null);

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
      <Tooltip title="Convert text and images to a Word document">
        <span>
          <Button
            variant="outlined"
            size="small"
            startIcon={<FileText size={18} aria-hidden="true" />}
            onClick={handleConvert}
            disabled={!document?.file || isConverting}
            sx={{ px: 1.25 }}
          >
            {isConverting ? 'Converting…' : 'Convert to Word'}
          </Button>
        </span>
      </Tooltip>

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
