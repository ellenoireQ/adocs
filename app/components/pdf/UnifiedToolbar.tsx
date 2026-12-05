'use client';

import {
  Box,
  ToggleButtonGroup,
  ToggleButton,
  Divider,
  Select,
  SelectChangeEvent,
  MenuItem,
  Tooltip,
  IconButton,
  Badge,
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
  RotateRight as RotateViewIcon,
  ViewAgenda,
  ViewDay,
  ViewModule,
  Search,
  Help,
  Close,
  FileDownloadOutlined,
  MoreHoriz,
  // Inspector
  Info as InfoIcon,
} from '@mui/icons-material';
import { useState, useRef } from 'react';
import { useAnnotations } from '../../context/AnnotationContext';
import { usePDFEditor } from '../../context/PDFEditorContext';
import { dataUrlToBytes } from '../../lib/annotation-export';
import { usePDF } from '../../context/PDFContext';
import { AnnotationType, AnnotationColor, ANNOTATION_COLORS } from '../../types/annotation.types';
import { PDFViewMode } from '../../hooks/usePDFViewMode';
import { createPDFBlob } from '../../lib/pdf-tools';
import KeyboardShortcutsDialog from './KeyboardShortcutsDialog';
import PDFSearchDialog from './PDFSearchDialog';
import PageManagerDialog from './PageManagerDialog';
import PDFToWordButton from './PDFToWordButton';
import PDFOperationsDialog from './PDFOperationsDialog';

const toolGroupSx = {
  p: 0.25,
  border: 1,
  borderColor: 'divider',
  borderRadius: 1.5,
  bgcolor: 'background.paper',
  '& .MuiToggleButton-root': {
    px: 0.75,
    py: 0.75,
    minWidth: 36,
    minHeight: 36,
    border: 0,
    borderRadius: 1,
    color: 'text.secondary',
    '&.Mui-selected': {
      color: 'primary.main',
      bgcolor: 'action.selected',
    },
    '&:hover': {
      bgcolor: 'action.hover',
    },
  },
};

type ToolbarAnnotationType = AnnotationType | 'select';

function isAnnotationColor(value: string): value is AnnotationColor {
  return Object.keys(ANNOTATION_COLORS).includes(value);
}

interface UnifiedToolbarProps {
  onToggleInspector?: () => void;
  inspectorOpen?: boolean;
  viewMode?: PDFViewMode;
  onToggleViewMode?: () => void;
  onRotateView?: () => void;
  onCloseDocument?: () => void;
}

export default function UnifiedToolbar({
  onToggleInspector,
  inspectorOpen,
  viewMode = 'continuous',
  onToggleViewMode,
  onRotateView,
  onCloseDocument,
}: UnifiedToolbarProps) {
  // Annotation context
  const {
    currentTool,
    setAnnotationType,
    setAnnotationColor,
    selectedAnnotationId,
    deleteAnnotation: deleteAnnot,
    exportAnnotations,
    annotations,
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
    exportPDF,
    setPendingPlacement,
  } = usePDFEditor();

  const [isExporting, setIsExporting] = useState(false);
  const [shortcutsDialogOpen, setShortcutsDialogOpen] = useState(false);
  const [searchDialogOpen, setSearchDialogOpen] = useState(false);
  const [pageManagerOpen, setPageManagerOpen] = useState(false);
  const [pdfOperationsOpen, setPdfOperationsOpen] = useState(false);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const signatureInputRef = useRef<HTMLInputElement>(null);

  const isPageDeleted = editState.deletedPages.has(currentPage);
  const pageRotation = editState.rotatedPages.get(currentPage) || 0;

  // Annotation handlers
  const handleToolChange = (
    _event: React.MouseEvent<HTMLElement>,
    value: ToolbarAnnotationType | null,
  ) => {
    if (value === 'select') {
      setAnnotationType(null);
    } else if (value !== null) {
      setAnnotationType(value);
    }
  };

  const handleColorChange = (event: SelectChangeEvent<AnnotationColor>) => {
    const color = event.target.value;
    if (isAnnotationColor(color)) {
      setAnnotationColor(color);
    }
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

      // Size is fixed for now; the user clicks the page to choose the position.
      setPendingPlacement({ kind: 'image', bytes: imageData, imageType, width: 200, height: 200 });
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

      setPendingPlacement({
        kind: 'signature',
        bytes: dataUrlToBytes(dataUrl),
        dataUrl,
        imageType: 'png',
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
      const modifiedBytes = await exportPDF(originalBytes, annotations);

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
    <Box
      component="section"
      aria-label="Annotation and editing tools"
      sx={{
        display: 'flex',
        alignItems: 'center',
        gap: 1,
        flexWrap: 'wrap',
        minHeight: 48,
      }}
    >
      <ToggleButtonGroup
        value={currentTool.type ?? 'select'}
        exclusive
        onChange={handleToolChange}
        size="small"
        aria-label="Selection tool"
        sx={toolGroupSx}
      >
        <ToggleButton value="select" aria-label="Select or pan">
          <Tooltip title="Select / Pan" enterDelay={300}>
            <PanTool fontSize="small" />
          </Tooltip>
        </ToggleButton>
      </ToggleButtonGroup>

      <Divider orientation="vertical" flexItem />

      <ToggleButtonGroup
        value={currentTool.type ?? 'select'}
        exclusive
        onChange={handleToolChange}
        size="small"
        aria-label="Text markup tools"
        sx={toolGroupSx}
      >
        <ToggleButton value="highlight" aria-label="Highlight text">
          <Tooltip title="Highlight" enterDelay={300}>
            <Highlight fontSize="small" />
          </Tooltip>
        </ToggleButton>
        <ToggleButton value="underline" aria-label="Underline text">
          <Tooltip title="Underline" enterDelay={300}>
            <FormatUnderlined fontSize="small" />
          </Tooltip>
        </ToggleButton>
        <ToggleButton value="strikethrough" aria-label="Strikethrough text">
          <Tooltip title="Strikethrough" enterDelay={300}>
            <FormatStrikethrough fontSize="small" />
          </Tooltip>
        </ToggleButton>
      </ToggleButtonGroup>

      <Divider orientation="vertical" flexItem />

      {/* Drawing tools */}
      <ToggleButtonGroup
        value={currentTool.type ?? 'select'}
        exclusive
        onChange={handleToolChange}
        size="small"
        aria-label="Drawing and shape tools"
        sx={toolGroupSx}
      >
        <ToggleButton value="freehand" aria-label="Freehand drawing">
          <Tooltip title="Freehand draw" enterDelay={300}>
            <Draw fontSize="small" />
          </Tooltip>
        </ToggleButton>
        <ToggleButton value="rectangle" aria-label="Rectangle">
          <Tooltip title="Rectangle" enterDelay={300}>
            <RectangleOutlined fontSize="small" />
          </Tooltip>
        </ToggleButton>
        <ToggleButton value="circle" aria-label="Circle">
          <Tooltip title="Circle" enterDelay={300}>
            <CircleOutlined fontSize="small" />
          </Tooltip>
        </ToggleButton>
        <ToggleButton value="arrow" aria-label="Arrow">
          <Tooltip title="Arrow" enterDelay={300}>
            <ArrowForward fontSize="small" />
          </Tooltip>
        </ToggleButton>
      </ToggleButtonGroup>

      <Divider orientation="vertical" flexItem />

      {/* Text annotation */}
      <ToggleButtonGroup
        value={currentTool.type ?? 'select'}
        exclusive
        onChange={handleToolChange}
        size="small"
        aria-label="Text annotation tool"
        sx={toolGroupSx}
      >
        <ToggleButton value="text" aria-label="Text note">
          <Tooltip title="Text note" enterDelay={300}>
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
        aria-label="Annotation color"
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
            aria-label="Delete selected annotation"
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
          aria-label={isPageDeleted ? 'Undo delete page' : 'Delete current page'}
        >
          {isPageDeleted ? <Undo fontSize="small" /> : <Delete fontSize="small" />}
        </IconButton>
      </Tooltip>

      <Tooltip title="Rotate left">
        <IconButton size="small" onClick={handleRotateLeft} aria-label="Rotate page left">
          <RotateLeft fontSize="small" />
        </IconButton>
      </Tooltip>

      <Tooltip title="Rotate right">
        <Badge
          badgeContent={pageRotation > 0 ? `${pageRotation}°` : null}
          color="primary"
        >
          <IconButton size="small" onClick={handleRotateRight} aria-label="Rotate page right">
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
        aria-label="Choose image to insert"
        onChange={handleImageUpload}
      />
      <Tooltip title="Insert image">
        <IconButton
          size="small"
          onClick={() => imageInputRef.current?.click()}
          aria-label="Insert image"
        >
          <ImageIcon fontSize="small" />
        </IconButton>
      </Tooltip>

      <input
        ref={signatureInputRef}
        type="file"
        accept="image/png"
        style={{ display: 'none' }}
        aria-label="Choose signature image"
        onChange={handleSignatureUpload}
      />
      <Tooltip title="Insert signature">
        <IconButton
          size="small"
          onClick={() => signatureInputRef.current?.click()}
          aria-label="Insert signature"
        >
          <SignatureIcon fontSize="small" />
        </IconButton>
      </Tooltip>

      <Divider orientation="vertical" flexItem sx={{ height: 32, alignSelf: 'center' }} />

      {onToggleViewMode && (
        <Tooltip title={viewMode === 'continuous' ? 'Single page view' : 'Continuous scroll'}>
          <IconButton
            size="small"
            onClick={onToggleViewMode}
            color={viewMode === 'continuous' ? 'primary' : 'default'}
            aria-label={viewMode === 'continuous' ? 'Switch to single page view' : 'Switch to continuous scroll'}
          >
            {viewMode === 'continuous' ? <ViewDay /> : <ViewAgenda />}
          </IconButton>
        </Tooltip>
      )}

      {onRotateView && (
        <Tooltip title="Rotate view clockwise">
          <IconButton size="small" onClick={onRotateView} aria-label="Rotate view clockwise">
            <RotateViewIcon fontSize="small" />
          </IconButton>
        </Tooltip>
      )}

      <Tooltip title="Manage pages">
        <IconButton
          size="small"
          onClick={() => setPageManagerOpen(true)}
          aria-label="Manage pages"
        >
          <ViewModule fontSize="small" />
        </IconButton>
      </Tooltip>

      <Tooltip title="Merge, split, or compress PDFs">
        <IconButton
          size="small"
          onClick={() => setPdfOperationsOpen(true)}
          aria-label="PDF operations"
        >
          <MoreHoriz fontSize="small" />
        </IconButton>
      </Tooltip>

      <Tooltip title="Search in document">
        <IconButton
          size="small"
          onClick={() => setSearchDialogOpen(true)}
          aria-label="Search in document"
        >
          <Search />
        </IconButton>
      </Tooltip>

      <Tooltip title="Keyboard shortcuts">
        <IconButton
          size="small"
          onClick={() => setShortcutsDialogOpen(true)}
          aria-label="Keyboard shortcuts"
        >
          <Help />
        </IconButton>
      </Tooltip>

      {onCloseDocument && (
        <Tooltip title="Close document">
          <IconButton
            size="small"
            onClick={onCloseDocument}
            aria-label="Close document"
          >
            <Close />
          </IconButton>
        </Tooltip>
      )}

      <Box sx={{ flexGrow: 1 }} />

      {/* Inspector toggle */}
      <Tooltip title="Toggle Inspector">
        <IconButton
          size="small"
          onClick={onToggleInspector}
          color={inspectorOpen ? 'primary' : 'default'}
          aria-label="Toggle document inspector"
          aria-pressed={inspectorOpen}
        >
          <InfoIcon fontSize="small" />
        </IconButton>
      </Tooltip>

      <Divider orientation="vertical" flexItem sx={{ height: 32, alignSelf: 'center' }} />

      {/* Export actions */}
      <PDFToWordButton />

      <Tooltip title="Export annotations">
        <IconButton
          size="small"
          onClick={handleExportAnnotations}
          aria-label="Export annotations"
        >
          <FileDownloadOutlined fontSize="small" />
        </IconButton>
      </Tooltip>

      <Tooltip title={isExporting ? 'Exporting PDF' : 'Export PDF'}>
        <span>
          <Badge
            variant="dot"
            color="error"
            invisible={!hasUnsavedChanges}
          >
            <IconButton
              size="small"
              onClick={handleExportPDF}
              disabled={isExporting || (!hasUnsavedChanges && annotations.length === 0)}
              aria-label={isExporting ? 'Exporting PDF' : 'Export PDF'}
            >
              <SaveAlt fontSize="small" />
            </IconButton>
          </Badge>
        </span>
      </Tooltip>

      <KeyboardShortcutsDialog
        open={shortcutsDialogOpen}
        onClose={() => setShortcutsDialogOpen(false)}
      />
      <PDFSearchDialog
        open={searchDialogOpen}
        onClose={() => setSearchDialogOpen(false)}
      />
      <PageManagerDialog
        open={pageManagerOpen}
        onClose={() => setPageManagerOpen(false)}
      />
      <PDFOperationsDialog
        key={
          pdfDocument?.file
            ? `${pdfDocument.file.name}-${pdfDocument.file.size}-${pdfDocument.file.lastModified}`
            : 'no-document'
        }
        open={pdfOperationsOpen}
        onClose={() => setPdfOperationsOpen(false)}
      />
    </Box>
  );
}
