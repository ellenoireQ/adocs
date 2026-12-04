'use client';

import {
  Box,
  Paper,
  ToggleButtonGroup,
  ToggleButton,
  Divider,
  Select,
  MenuItem,
  Tooltip,
  IconButton,
  Badge,
  Button,
} from '@mui/material';
import {
  // Annotation tools
  Highlight,
  FormatUnderlined,
  FormatStrikethrough,
  Draw,
  RectangleOutlined,
  CircleOutlined,
  ArrowForward,
  TextFields,
  PanTool,
  // Editor tools
  Delete,
  RotateLeft,
  RotateRight,
  Image as ImageIcon,
  Draw as SignatureIcon,
  SaveAlt,
  Undo,
  // Inspector
  Info as InfoIcon,
} from '@mui/icons-material';
import { useState, useRef } from 'react';
import { useAnnotations } from '../../context/AnnotationContext';
import { usePDFEditor } from '../../context/PDFEditorContext';
import { usePDF } from '../../context/PDFContext';
import { AnnotationType, AnnotationColor, ANNOTATION_COLORS } from '../../types/annotation.types';

interface UnifiedToolbarProps {
  onToggleInspector?: () => void;
  inspectorOpen?: boolean;
}

export default function UnifiedToolbar({ onToggleInspector, inspectorOpen }: UnifiedToolbarProps) {
  // Annotation context
  const {
    currentTool,
    setAnnotationType,
    setAnnotationColor,
    selectedAnnotationId,
    deleteAnnotation: deleteAnnot,
    exportAnnotations,
  } = useAnnotations();

  // Editor context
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

  // Annotation handlers
  const handleToolChange = (_event: React.MouseEvent<HTMLElement>, value: AnnotationType | null) => {
    setAnnotationType(value);
  };

  const handleColorChange = (event: any) => {
    setAnnotationColor(event.target.value as AnnotationColor);
  };

  const handleDeleteAnnotation = () => {
    if (selectedAnnotationId) {
      deleteAnnot(selectedAnnotationId);
    }
  };

  const handleExportAnnotations = () => {
    const json = exportAnnotations();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `annotations-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Editor handlers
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

    if (signatureInputRef.current) {
      signatureInputRef.current.value = '';
    }
  };

  const handleExportPDF = async () => {
    if (!pdfDocument?.file) {
      alert('No PDF loaded');
      return;
    }

    setIsExporting(true);
    try {
      const arrayBuffer = await pdfDocument.file.arrayBuffer();
      const originalBytes = new Uint8Array(arrayBuffer);
      const modifiedBytes = await exportPDF(originalBytes);

      const blob = new Blob([modifiedBytes], { type: 'application/pdf' });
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
        flexWrap: 'wrap',
      }}
    >
      {/* ========== ANNOTATION TOOLS ========== */}
      
      {/* Selection tool */}
      <ToggleButtonGroup
        value={currentTool.type}
        exclusive
        onChange={handleToolChange}
        size="small"
      >
        <ToggleButton value={null as any}>
          <Tooltip title="Select / Pan">
            <PanTool fontSize="small" />
          </Tooltip>
        </ToggleButton>
      </ToggleButtonGroup>

      <Divider orientation="vertical" flexItem />

      {/* Text markup tools */}
      <ToggleButtonGroup
        value={currentTool.type}
        exclusive
        onChange={handleToolChange}
        size="small"
      >
        <ToggleButton value="highlight">
          <Tooltip title="Highlight">
            <Highlight fontSize="small" />
          </Tooltip>
        </ToggleButton>
        <ToggleButton value="underline">
          <Tooltip title="Underline">
            <FormatUnderlined fontSize="small" />
          </Tooltip>
        </ToggleButton>
        <ToggleButton value="strikethrough">
          <Tooltip title="Strikethrough">
            <FormatStrikethrough fontSize="small" />
          </Tooltip>
        </ToggleButton>
      </ToggleButtonGroup>

      <Divider orientation="vertical" flexItem />

      {/* Drawing tools */}
      <ToggleButtonGroup
        value={currentTool.type}
        exclusive
        onChange={handleToolChange}
        size="small"
      >
        <ToggleButton value="freehand">
          <Tooltip title="Freehand Draw">
            <Draw fontSize="small" />
          </Tooltip>
        </ToggleButton>
        <ToggleButton value="rectangle">
          <Tooltip title="Rectangle">
            <RectangleOutlined fontSize="small" />
          </Tooltip>
        </ToggleButton>
        <ToggleButton value="circle">
          <Tooltip title="Circle">
            <CircleOutlined fontSize="small" />
          </Tooltip>
        </ToggleButton>
        <ToggleButton value="arrow">
          <Tooltip title="Arrow">
            <ArrowForward fontSize="small" />
          </Tooltip>
        </ToggleButton>
      </ToggleButtonGroup>

      <Divider orientation="vertical" flexItem />

      {/* Text annotation */}
      <ToggleButtonGroup
        value={currentTool.type}
        exclusive
        onChange={handleToolChange}
        size="small"
      >
        <ToggleButton value="text">
          <Tooltip title="Text Note">
            <TextFields fontSize="small" />
          </Tooltip>
        </ToggleButton>
      </ToggleButtonGroup>

      <Divider orientation="vertical" flexItem />

      {/* Color picker */}
      <Select
        value={currentTool.color}
        onChange={handleColorChange}
        size="small"
        sx={{ minWidth: 100 }}
        renderValue={(value) => (
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <Box
              sx={{
                width: 16,
                height: 16,
                borderRadius: '50%',
                bgcolor: ANNOTATION_COLORS[value as AnnotationColor],
                border: '1px solid',
                borderColor: 'divider',
              }}
            />
            {value}
          </Box>
        )}
      >
        {Object.entries(ANNOTATION_COLORS).map(([colorName, colorValue]) => (
          <MenuItem key={colorName} value={colorName}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <Box
                sx={{
                  width: 16,
                  height: 16,
                  borderRadius: '50%',
                  bgcolor: colorValue,
                  border: '1px solid',
                  borderColor: 'divider',
                }}
              />
              {colorName}
            </Box>
          </MenuItem>
        ))}
      </Select>

      <Tooltip title="Delete selected annotation">
        <span>
          <IconButton
            size="small"
            onClick={handleDeleteAnnotation}
            disabled={!selectedAnnotationId}
          >
            <Delete fontSize="small" />
          </IconButton>
        </span>
      </Tooltip>

      <Divider orientation="vertical" flexItem sx={{ height: 32, alignSelf: 'center' }} />

      {/* ========== PDF EDITOR TOOLS ========== */}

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

      <Divider orientation="vertical" flexItem sx={{ height: 32, alignSelf: 'center' }} />

      {/* Image & Signature insertion */}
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

      {/* Inspector toggle */}
      <Tooltip title="Toggle Inspector">
        <IconButton
          size="small"
          onClick={onToggleInspector}
          color={inspectorOpen ? 'primary' : 'default'}
        >
          <InfoIcon fontSize="small" />
        </IconButton>
      </Tooltip>

      <Divider orientation="vertical" flexItem sx={{ height: 32, alignSelf: 'center' }} />

      {/* Export actions */}
      <Button
        variant="outlined"
        size="small"
        onClick={handleExportAnnotations}
        sx={{ textTransform: 'none' }}
      >
        Export Annotations
      </Button>

      <Badge
        variant="dot"
        color="error"
        invisible={!hasUnsavedChanges}
      >
        <Button
          variant="contained"
          size="small"
          startIcon={<SaveAlt />}
          onClick={handleExportPDF}
          disabled={isExporting || !hasUnsavedChanges}
          sx={{ textTransform: 'none' }}
        >
          {isExporting ? 'Exporting...' : 'Export PDF'}
        </Button>
      </Badge>
    </Paper>
  );
}
