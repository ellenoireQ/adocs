'use client';

import { Box } from '@mui/material';
import { usePDF } from '../../context/PDFContext';
import PDFToolbar from './PDFToolbar';
import PDFPage from './PDFPage';

export default function PDFViewer() {
  const {
    document,
    currentPage,
    scale,
    rotation,
    goToPage,
    nextPage,
    previousPage,
    zoomIn,
    zoomOut,
    rotate,
    closeDocument,
  } = usePDF();

  if (!document) {
    return null;
  }

  return (
    <Box
      sx={{
        display: 'flex',
        flexDirection: 'column',
        width: '100%',
        height: '100%',
      }}
    >
      {/* Toolbar */}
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
      />

      {/* PDF Display Area */}
      <Box
        sx={{
          flex: 1,
          overflow: 'auto',
          bgcolor: 'grey.200',
          p: 3,
          display: 'flex',
          justifyContent: 'center',
        }}
      >
        <PDFPage
          documentProxy={document.proxy}
          pageNumber={currentPage}
          scale={scale}
          rotation={rotation}
        />
      </Box>
    </Box>
  );
}
