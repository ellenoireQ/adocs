'use client';

import { usePDF } from '../context/PDFContext';
import { Alert, Snackbar, Box } from '@mui/material';
import { useState } from 'react';
import PDFUploader from './pdf/PDFUploader';
import PDFViewer from './pdf/PDFViewer';
import PDFToolbar from './pdf/PDFToolbar';
import UnifiedToolbar from './pdf/UnifiedToolbar';
import PDFInspectorPanel from './pdf/inspector/PDFInspectorPanel';
import { usePDFViewMode } from '../hooks/usePDFViewMode';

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
  const [inspectorOpen, setInspectorOpen] = useState(false);
  
  // View mode management
  const { viewMode, toggleViewMode, isContinuous } = usePDFViewMode('continuous');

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

  const toggleInspector = () => {
    setInspectorOpen((prev) => !prev);
  };

  return (
    <>
      {!document && !isLoading ? (
        <Box sx={{ 
          width: '100%', 
          height: '100%',
          display: 'flex',
        }}>
          <PDFUploader onFileSelect={handleFileSelect} isLoading={isLoading} />
        </Box>
      ) : (
        <Box sx={{ 
          display: 'flex', 
          flexDirection: 'column', 
          width: '100%', 
          height: '100%',
          overflow: 'hidden',
        }}>
          {/* PDF Toolbar - only show when document is loaded */}
          {document && (
            <Box sx={{ flexShrink: 0, zIndex: 10 }}>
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
                viewMode={viewMode}
                onToggleViewMode={toggleViewMode}
              />
            </Box>
          )}

          {/* Unified Toolbar - only show when document is loaded */}
          {document && (
            <Box sx={{ flexShrink: 0, px: 2, py: 1, zIndex: 10 }}>
              <UnifiedToolbar onToggleInspector={toggleInspector} inspectorOpen={inspectorOpen} />
            </Box>
          )}

          {/* Main Content - PDF Viewer (with loading skeleton) */}
          <Box sx={{ 
            flex: 1, 
            overflow: 'hidden', 
            display: 'flex',
            minHeight: 0,
            position: 'relative',
          }}>
            <PDFViewer 
              sidebarOpen={sidebarOpen} 
              onToggleSidebar={toggleSidebar}
              viewMode={viewMode}
            />
            
            {/* Inspector Panel */}
            <PDFInspectorPanel open={inspectorOpen} onClose={() => setInspectorOpen(false)} />
          </Box>
        </Box>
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
