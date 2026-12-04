'use client';

import {
  Box,
  Paper,
  IconButton,
  Tooltip,
  Divider,
  Badge,
  CircularProgress,
} from '@mui/material';
import {
  Delete,
  RotateLeft,
  RotateRight,
  Image as ImageIcon,
  Draw as SignatureIcon,
  SaveAlt,
  Undo,
} from '@mui/icons-material';
import { useState, useRef } from 'react';
import { usePDFEditor } from '../../context/PDFEditorContext';
import { usePDF } from '../../context/PDFContext';
import { createPDFBlob } from '../../lib/pdf-tools';

export default function PDFEditorToolbar() {
  const { currentPage, document: pdfDocument } = usePDF();
  const {
    editState,
    hasUnsavedChanges,
    deletePage,
    undoDeletePage,
    rotatePage,
    insertImage,
    insertSignature,
    exportPDF,
  } = usePDFEditor();

  const [isExporting, setIsExporting] = useState(false);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const signatureInputRef = useRef<HTMLInputElement>(null);

  const isPageDeleted = editState.deletedPages.has(currentPage);
  const pageRotation = editState.rotatedPages.get(currentPage) || 0;

  const handleDeletePage = () => {
    if (isPageDeleted) {
      undoDeletePage(currentPage);
    } else {
      if (window.confirm(`Delete page ${currentPage}?`)) {
        deletePage(currentPage);
      }
    }
  };

  const handleRotateLeft = () => {
    rotatePage(currentPage, -90);
  };

  const handleRotateRight = () => {
    rotatePage(currentPage, 90);
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (event) => {
      const arrayBuffer = event.target?.result as ArrayBuffer;
      const imageData = new Uint8Array(arrayBuffer);
      const imageType = file.type === 'image/png' ? 'png' : 'jpg';

      // Insert at center of page with default size
      insertImage({
        pageNumber: currentPage,
        imageData,
        imageType,
        x: 100,
        y: 100,
        width: 200,
        height: 200,
      });
    };
    reader.readAsArrayBuffer(file);

    // Reset input
    if (imageInputRef.current) {
      imageInputRef.current.value = '';
    }
  };

  const handleSignatureUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const dataUrl = event.target?.result as string;

      // Insert signature at bottom right
      insertSignature({
        pageNumber: currentPage,
        signatureData: dataUrl,
        x: 400,
        y: 50,
        width: 150,
        height: 50,
      });
    };
    reader.readAsDataURL(file);

    // Reset input
    if (signatureInputRef.current) {
      signatureInputRef.current.value = '';
    }
  };

  const handleExport = async () => {
    if (!pdfDocument?.file) {
      alert('No PDF loaded');
      return;
    }

    setIsExporting(true);
    try {
      // Read original PDF bytes
      const arrayBuffer = await pdfDocument.file.arrayBuffer();
      const originalBytes = new Uint8Array(arrayBuffer);

      // Export with modifications
      const modifiedBytes = await exportPDF(originalBytes);

      // Download
      const blob = createPDFBlob(modifiedBytes);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${pdfDocument.fileName?.replace('.pdf', '')}_edited.pdf` || 'edited.pdf';
      a.click();
      URL.revokeObjectURL(url);
    } catch (error) {
      console.error('Export failed:', error);
      alert('Failed to export PDF');
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <Paper
      elevation={2}
      sx={{
        p: 1,
        display: 'flex',
        alignItems: 'center',
        gap: 1,
        bgcolor: 'background.paper',
        borderRadius: 1,
      }}
    >
      {/* Page operations */}
      <Tooltip title={isPageDeleted ? 'Undo delete page' : 'Delete current page'}>
        <IconButton
          size="small"
          onClick={handleDeletePage}
          color={isPageDeleted ? 'warning' : 'default'}
        >
          {isPageDeleted ? <Undo fontSize="small" /> : <Delete fontSize="small" />}
        </IconButton>
      </Tooltip>

      <Divider orientation="vertical" flexItem />

      {/* Rotation */}
      <Tooltip title="Rotate left">
        <IconButton size="small" onClick={handleRotateLeft}>
          <RotateLeft fontSize="small" />
        </IconButton>
      </Tooltip>

      <Tooltip title="Rotate right">
        <Badge
          badgeContent={pageRotation > 0 ? `${pageRotation}°` : null}
          color="primary"
        >
          <IconButton size="small" onClick={handleRotateRight}>
            <RotateRight fontSize="small" />
          </IconButton>
        </Badge>
      </Tooltip>

      <Divider orientation="vertical" flexItem />

      {/* Image insertion */}
      <input
        ref={imageInputRef}
        type="file"
        accept="image/png,image/jpeg"
        style={{ display: 'none' }}
        onChange={handleImageUpload}
      />
      <Tooltip title="Insert image">
        <IconButton
          size="small"
          onClick={() => imageInputRef.current?.click()}
        >
          <ImageIcon fontSize="small" />
        </IconButton>
      </Tooltip>

      {/* Signature insertion */}
      <input
        ref={signatureInputRef}
        type="file"
        accept="image/png"
        style={{ display: 'none' }}
        onChange={handleSignatureUpload}
      />
      <Tooltip title="Insert signature">
        <IconButton
          size="small"
          onClick={() => signatureInputRef.current?.click()}
        >
          <SignatureIcon fontSize="small" />
        </IconButton>
      </Tooltip>

      <Box sx={{ flexGrow: 1 }} />

      {/* Export */}
      <Tooltip title={isExporting ? 'Exporting PDF' : 'Export PDF'}>
        <span>
          <Badge
            variant="dot"
            color="error"
            invisible={!hasUnsavedChanges}
          >
            <IconButton
              size="small"
              onClick={handleExport}
              disabled={isExporting || !hasUnsavedChanges}
              aria-label={isExporting ? 'Exporting PDF' : 'Export PDF'}
            >
              {isExporting ? <CircularProgress size={18} /> : <SaveAlt fontSize="small" />}
            </IconButton>
          </Badge>
        </span>
      </Tooltip>
    </Paper>
  );
}
