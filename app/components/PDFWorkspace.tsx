'use client';

import { usePDF } from '../context/PDFContext';
import { Alert, Snackbar, Box } from '@mui/material';
import { useState } from 'react';
import PDFUploader from './pdf/PDFUploader';
import PDFViewer from './pdf/PDFViewer';
import PDFToolbar from './pdf/PDFToolbar';

export default function PDFWorkspace() {
  const { 
    document, 
    isLoading, 
    error, 
    loadDocument,
    currentPage,
    scale,
    goToPage,
    nextPage,
    previousPage,
    zoomIn,
    zoomOut,
    rotate,
    closeDocument,
  } = usePDF();
  const [snackbarOpen, setSnackbarOpen] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(true);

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

  const toggleSidebar = () => {
    setSidebarOpen((prev) => !prev);
  };

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', width: '100%', height: '100%' }}>
      {/* PDF Toolbar - only show when document is loaded */}
      {document && (
        <PDFToolbar
          currentPage={currentPage}
          totalPages={document.numPages}
          scale={scale}
          fileName={document.fileName}
          onPageChange={goToPage}
          onNextPage={nextPage}
          onPreviousPage={previousPage}
          onZoomIn={zoomIn}
          onZoomOut={zoomOut}
          onRotate={() => rotate(90)}
          onClose={closeDocument}
          onToggleSidebar={toggleSidebar}
          sidebarOpen={sidebarOpen}
        />
      )}

      {/* Main Content */}
      <Box sx={{ flex: 1, overflow: 'hidden', display: 'flex' }}>
        {!document ? (
          <PDFUploader onFileSelect={handleFileSelect} isLoading={isLoading} />
        ) : (
          <PDFViewer sidebarOpen={sidebarOpen} onToggleSidebar={toggleSidebar} />
        )}
      </Box>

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
    </Box>
  );
}
