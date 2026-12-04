'use client';

import { usePDF } from '../context/PDFContext';
import { Alert, Snackbar } from '@mui/material';
import { useState } from 'react';
import PDFUploader from './pdf/PDFUploader';
import PDFViewer from './pdf/PDFViewer';

export default function PDFWorkspace() {
  const { document, isLoading, error, loadDocument } = usePDF();
  const [snackbarOpen, setSnackbarOpen] = useState(false);

  const handleFileSelect = async (file: File) => {
    try {
      await loadDocument(file);
    } catch (err) {
      setSnackbarOpen(true);
    }
  };

  const handleCloseSnackbar = () => {
    setSnackbarOpen(false);
  };

  return (
    <>
      {!document ? (
        <PDFUploader onFileSelect={handleFileSelect} isLoading={isLoading} />
      ) : (
        <PDFViewer />
      )}

      <Snackbar
        open={snackbarOpen}
        autoHideDuration={6000}
        onClose={handleCloseSnackbar}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        <Alert onClose={handleCloseSnackbar} severity="error" sx={{ width: '100%' }}>
          {error || 'Failed to load PDF document'}
        </Alert>
      </Snackbar>
    </>
  );
}
