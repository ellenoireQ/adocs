'use client';

import { usePDF } from '../context/PDFContext';
import { Alert, Snackbar, Box, Divider, Paper } from '@mui/material';
import { useState } from 'react';
import PDFUploader from './pdf/PDFUploader';
import PDFViewer from './pdf/PDFViewer';
import PDFToolbar from './pdf/PDFToolbar';
import UnifiedToolbar from './pdf/UnifiedToolbar';
import PDFInspectorPanel from './pdf/inspector/PDFInspectorPanel';
import { usePDFViewMode } from '../hooks/usePDFViewMode';
import { usePDFInspector } from '../context/PDFInspectorContext';

interface PDFWorkspaceProps {
  initialTool?: 'inspect';
}

export default function PDFWorkspace({ initialTool }: PDFWorkspaceProps) {
  const { reset: resetInspector } = usePDFInspector();
  const { 
    document, 
    isLoading, 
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
  const [snackbarMessage, setSnackbarMessage] = useState('');
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [inspectorOpen, setInspectorOpen] = useState(initialTool === 'inspect');
  
  // View mode management
  const { viewMode, toggleViewMode, isContinuous } = usePDFViewMode('continuous');

  const handleFileSelect = async (file: File) => {
    try {
      await loadDocument(file);
      resetInspector();
    } catch (err) {
      setSnackbarMessage(
        err instanceof Error ? err.message : 'Failed to load PDF document'
      );
      setSnackbarOpen(true);
    }
  };

  const handleCloseSnackbar = () => {
    setSnackbarOpen(false);
    setSnackbarMessage('');
  };

  const toggleSidebar = () => {
    setSidebarOpen((prev) => !prev);
  };

  const toggleInspector = () => {
    setInspectorOpen((prev) => !prev);
  };

  const handleCloseDocument = () => {
    resetInspector();
    closeDocument();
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
          bgcolor: 'background.default',
        }}>
          {document && (
            <Paper
              square
              variant="outlined"
              sx={{
                flexShrink: 0,
                zIndex: 10,
                borderTop: 0,
                borderLeft: 0,
                borderRight: 0,
                borderBottom: 1,
                borderColor: 'divider',
                bgcolor: 'background.paper',
              }}
            >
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
                onToggleSidebar={toggleSidebar}
                sidebarOpen={sidebarOpen}
              />
              <Divider />
              <Box
                sx={{
                  px: { xs: 1, sm: 1.5 },
                  py: 0.75,
                  bgcolor: 'background.default',
                }}
              >
                <UnifiedToolbar
                  onToggleInspector={toggleInspector}
                  inspectorOpen={inspectorOpen}
                  viewMode={viewMode}
                  onToggleViewMode={toggleViewMode}
                  onRotateView={() => rotate(90)}
                  onCloseDocument={handleCloseDocument}
                />
              </Box>
            </Paper>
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
          {snackbarMessage || 'Failed to load PDF document'}
        </Alert>
      </Snackbar>
    </>
  );
}
