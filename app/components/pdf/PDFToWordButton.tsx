'use client';

import { useState } from 'react';
import { Alert, Button, Snackbar, Tooltip } from '@mui/material';
import { FileText } from 'lucide-react';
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
      <Tooltip title="Convert text and images to a Word document">
        <span>
          <Button
            variant={prominent ? 'contained' : 'outlined'}
            size={prominent ? 'large' : 'small'}
            startIcon={<FileText size={18} aria-hidden="true" />}
            onClick={handleConvert}
            disabled={!document?.file || isConverting}
            sx={{ px: prominent ? 2.5 : 1.25, minHeight: prominent ? 48 : undefined }}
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
