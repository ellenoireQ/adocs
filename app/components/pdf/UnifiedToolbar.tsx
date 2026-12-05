'use client';

import {
  Badge,
  Box,
  Divider,
  IconButton,
  MenuItem,
  Select,
  SelectChangeEvent,
  Tooltip,
  ToggleButton,
  ToggleButtonGroup,
} from '@mui/material';
import {
  ArrowRight,
  CircleHelp,
  Circle,
  Download,
  FileDown,
  Highlighter,
  FilePlus,
  ImagePlus,
  Info,
  LayoutGrid,
  LucideIcon,
  MoreHorizontal,
  MousePointer2,
  TextCursorInput,
  Move,
  Paintbrush,
  Pen,
  PenLine,
  Pencil,
  RotateCcw,
  Wrench,
  RotateCw,
  RotateCwSquare,
  Rows3,
  Search,
  Square,
  Strikethrough,
  Trash2,
  Type,
  Underline,
  Undo2,
  Redo2,
  X,
} from 'lucide-react';
import { useState, useRef } from 'react';
import { useAnnotations } from '../../context/AnnotationContext';
import { usePDFEditor } from '../../context/PDFEditorContext';
import { dataUrlToBytes } from '../../lib/annotation-export';
import { usePDF } from '../../context/PDFContext';
import { useLivePageState } from '../../hooks/useLivePageState';
import { AnnotationType, AnnotationColor, ANNOTATION_COLORS, BrushStyle } from '../../types/annotation.types';
import { BRUSH_LABELS } from '../../lib/brush';
import { PDFViewMode } from '../../hooks/usePDFViewMode';
import { createPDFBlob } from '../../lib/pdf-tools';
import KeyboardShortcutsDialog from './KeyboardShortcutsDialog';
import PDFSearchDialog from './PDFSearchDialog';
import PageManagerDialog from './PageManagerDialog';
import PDFToWordButton from './PDFToWordButton';
import PDFOperationsDialog from './PDFOperationsDialog';
import PDFToolsDialog from './PDFToolsDialog';

const ICON_SIZE = 18;
const ICON_STROKE = 1.75;

const groupSx = {
  display: 'flex',
  alignItems: 'center',
  gap: 0.25,
  '& .MuiToggleButton-root, & .MuiIconButton-root': {
    width: 34,
    height: 34,
    border: 0,
    borderRadius: 1,
    color: 'text.secondary',
  },
  '& .MuiToggleButton-root.Mui-selected': {
    color: 'primary.main',
    bgcolor: 'action.selected',
  },
  '& .MuiToggleButton-root.Mui-selected:hover': {
    bgcolor: 'action.selected',
  },
};

const dividerSx = { height: 22, alignSelf: 'center', mx: 0.75 };

type ToolbarAnnotationType = AnnotationType | 'select';

const MARKUP_TOOLS: { value: AnnotationType; label: string; Icon: LucideIcon }[] = [
  { value: 'highlight', label: 'Highlight', Icon: Highlighter },
  { value: 'underline', label: 'Underline', Icon: Underline },
  { value: 'strikethrough', label: 'Strikethrough', Icon: Strikethrough },
];

const BRUSH_OPTIONS: { value: BrushStyle; Icon: LucideIcon }[] = [
  { value: 'pencil', Icon: Pencil },
  { value: 'pen', Icon: Pen },
  { value: 'crayon', Icon: Paintbrush },
];

const SHAPE_TOOLS: { value: AnnotationType; label: string; Icon: LucideIcon }[] = [
  { value: 'freehand', label: 'Freehand draw', Icon: Pencil },
  { value: 'rectangle', label: 'Rectangle', Icon: Square },
  { value: 'circle', label: 'Circle', Icon: Circle },
  { value: 'arrow', label: 'Arrow', Icon: ArrowRight },
  { value: 'text', label: 'Text note', Icon: Type },
];

function isAnnotationColor(value: string): value is AnnotationColor {
  return Object.keys(ANNOTATION_COLORS).includes(value);
}

function ColorDot({ color }: { color: string }) {
  return (
    <Box
      component="span"
      sx={{
        width: 14,
        height: 14,
        borderRadius: '50%',
        bgcolor: color,
        border: '1px solid',
        borderColor: 'divider',
        flexShrink: 0,
      }}
    />
  );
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
  const {
    currentTool,
    setAnnotationType,
    setAnnotationColor,
    setFreehandBrush,
    selectedAnnotationId,
    deleteAnnotation: deleteAnnot,
    exportAnnotations,
    annotations,
    canUndo,
    canRedo,
    undo,
    redo,
  } = useAnnotations();

  const { currentPage, document: pdfDocument } = usePDF();
  const {
    editState,
    hasUnsavedChanges,
    deletePage,
    undoDeletePage,
    rotatePage,
    exportPDF,
    setPendingPlacement,
    insertBlankPage,
    textEditMode,
    setTextEditMode,
    imageMoveMode,
    setImageMoveMode,
  } = usePDFEditor();
  const { visiblePageNumber } = useLivePageState();

  const [isExporting, setIsExporting] = useState(false);
  const [shortcutsDialogOpen, setShortcutsDialogOpen] = useState(false);
  const [searchDialogOpen, setSearchDialogOpen] = useState(false);
  const [pageManagerOpen, setPageManagerOpen] = useState(false);
  const [pdfOperationsOpen, setPdfOperationsOpen] = useState(false);
  const [pdfToolsOpen, setPdfToolsOpen] = useState(false);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const signatureInputRef = useRef<HTMLInputElement>(null);

  const isPageDeleted = editState.deletedPages.has(currentPage);
  const pageRotation = editState.rotatedPages.get(currentPage) || 0;
  const activeTool = currentTool.type ?? 'select';

  const handleToolChange = (
    _event: React.MouseEvent<HTMLElement>,
    value: ToolbarAnnotationType | null,
  ) => {
    setTextEditMode(false);
    setImageMoveMode(false);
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

  const handleDeletePage = () => {
    if (isPageDeleted) {
      undoDeletePage(currentPage);
    } else if (window.confirm(`Delete page ${currentPage}?`)) {
      deletePage(currentPage);
    }
  };

  // Insert a blank page after the page currently shown, sized like that page.
  const handleInsertBlankPage = async () => {
    if (!pdfDocument) return;
    const page = await pdfDocument.proxy.getPage(visiblePageNumber);
    const [x0, y0, x1, y1] = page.view;
    insertBlankPage(
      visiblePageNumber,
      { width: x1 - x0, height: y1 - y0 },
      pdfDocument.numPages,
    );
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
        gap: 0.5,
        flexWrap: 'wrap',
        minHeight: 48,
        px: 1.5,
        py: 0.75,
        borderBottom: 1,
        borderColor: 'divider',
        bgcolor: 'background.paper',
      }}
    >
      {/* Text edit mode: double-click text in the PDF to replace it */}
      <Box sx={groupSx}>
        <Tooltip title={textEditMode ? 'Keluar dari mode edit teks' : 'Edit teks PDF'} enterDelay={300}>
          <ToggleButton
            value='text-edit'
            selected={textEditMode}
            onChange={() => {
              setImageMoveMode(false);
              setTextEditMode(!textEditMode);
            }}
            size='small'
            aria-label='Edit teks PDF'
            sx={{ display: 'flex', gap: 0.5 }}
          >
            <TextCursorInput size={ICON_SIZE} strokeWidth={ICON_STROKE} />
          </ToggleButton>
        </Tooltip>
        <Tooltip title={imageMoveMode ? 'Keluar dari mode pindah gambar' : 'Pindah gambar PDF'} enterDelay={300}>
          <ToggleButton
            value='image-move'
            selected={imageMoveMode}
            onChange={() => {
              setTextEditMode(false);
              setImageMoveMode(!imageMoveMode);
            }}
            size='small'
            aria-label='Pindah gambar PDF'
            sx={{ display: 'flex', gap: 0.5 }}
          >
            <Move size={ICON_SIZE} strokeWidth={ICON_STROKE} />
          </ToggleButton>
        </Tooltip>
      </Box>

      <Divider orientation='vertical' flexItem sx={dividerSx} />

      {/* Pointer and markup */}
      <Box sx={groupSx}>
        <ToggleButtonGroup
          value={activeTool}
          exclusive
          onChange={handleToolChange}
          size="small"
          aria-label="Selection and markup tools"
          sx={{ display: 'flex', gap: 0.25 }}
        >
          <Tooltip title="Select / pan" enterDelay={300}>
            <ToggleButton value="select" aria-label="Select or pan">
              <MousePointer2 size={ICON_SIZE} strokeWidth={ICON_STROKE} />
            </ToggleButton>
          </Tooltip>
          {MARKUP_TOOLS.map(({ value, label, Icon }) => (
            <Tooltip key={value} title={label} enterDelay={300}>
              <ToggleButton value={value} aria-label={label}>
                <Icon size={ICON_SIZE} strokeWidth={ICON_STROKE} />
              </ToggleButton>
            </Tooltip>
          ))}
        </ToggleButtonGroup>
      </Box>

      <Divider orientation="vertical" flexItem sx={dividerSx} />

      {/* Shapes and text */}
      <ToggleButtonGroup
        value={activeTool}
        exclusive
        onChange={handleToolChange}
        size="small"
        aria-label="Drawing and shape tools"
        sx={{ display: 'flex', gap: 0.25 }}
      >
        {SHAPE_TOOLS.map(({ value, label, Icon }) => (
          <Tooltip key={value} title={label} enterDelay={300}>
            <ToggleButton value={value} aria-label={label}>
              <Icon size={ICON_SIZE} strokeWidth={ICON_STROKE} />
            </ToggleButton>
          </Tooltip>
        ))}
      </ToggleButtonGroup>

      {activeTool === 'freehand' && (
        <ToggleButtonGroup
          value={currentTool.brush}
          exclusive
          onChange={(_e, value: BrushStyle | null) => value && setFreehandBrush(value)}
          size="small"
          aria-label="Brush style"
          sx={{ display: 'flex', gap: 0.25 }}
        >
          {BRUSH_OPTIONS.map(({ value, Icon }) => (
            <Tooltip key={value} title={BRUSH_LABELS[value]} enterDelay={300}>
              <ToggleButton value={value} aria-label={BRUSH_LABELS[value]}>
                <Icon size={ICON_SIZE} strokeWidth={ICON_STROKE} />
              </ToggleButton>
            </Tooltip>
          ))}
        </ToggleButtonGroup>
      )}

      <Divider orientation="vertical" flexItem sx={dividerSx} />

      {/* Color and annotation delete */}
      <Select
        value={currentTool.color}
        onChange={handleColorChange}
        size="small"
        aria-label="Annotation color"
        sx={{ minWidth: 118, '& .MuiSelect-select': { py: 0.75, display: 'flex', alignItems: 'center', gap: 1 } }}
        renderValue={(value) => (
          <>
            <ColorDot color={ANNOTATION_COLORS[value as AnnotationColor]} />
            <span style={{ textTransform: 'capitalize' }}>{value}</span>
          </>
        )}
      >
        {Object.entries(ANNOTATION_COLORS).map(([colorName, color]) => (
          <MenuItem key={colorName} value={colorName} sx={{ textTransform: 'capitalize', gap: 1 }}>
            <ColorDot color={color} />
            {colorName}
          </MenuItem>
        ))}
      </Select>
      <Tooltip title="Undo annotation (Ctrl+Z)">
        <span>
          <IconButton size="small" onClick={undo} disabled={!canUndo} aria-label="Undo annotation" sx={{ width: 34, height: 34 }}>
            <Undo2 size={ICON_SIZE} strokeWidth={ICON_STROKE} />
          </IconButton>
        </span>
      </Tooltip>
      <Tooltip title="Redo annotation (Ctrl+Y)">
        <span>
          <IconButton size="small" onClick={redo} disabled={!canRedo} aria-label="Redo annotation" sx={{ width: 34, height: 34 }}>
            <Redo2 size={ICON_SIZE} strokeWidth={ICON_STROKE} />
          </IconButton>
        </span>
      </Tooltip>
      <Tooltip title="Delete selected annotation">
        <span>
          <IconButton
            size="small"
            onClick={handleDeleteAnnotation}
            disabled={!selectedAnnotationId}
            aria-label="Delete selected annotation"
            sx={{ width: 34, height: 34 }}
          >
            <Trash2 size={ICON_SIZE} strokeWidth={ICON_STROKE} />
          </IconButton>
        </span>
      </Tooltip>

      <Divider orientation="vertical" flexItem sx={dividerSx} />

      {/* Page operations */}
      <Box sx={groupSx}>
        <Tooltip title={isPageDeleted ? 'Undo delete page' : 'Delete current page'}>
          <IconButton
            size="small"
            onClick={handleDeletePage}
            color={isPageDeleted ? 'warning' : 'default'}
            aria-label={isPageDeleted ? 'Undo delete page' : 'Delete current page'}
          >
            {isPageDeleted ? (
              <Undo2 size={ICON_SIZE} strokeWidth={ICON_STROKE} />
            ) : (
              <Trash2 size={ICON_SIZE} strokeWidth={ICON_STROKE} />
            )}
          </IconButton>
        </Tooltip>

        <Tooltip title="Rotate page left">
          <IconButton size="small" onClick={() => rotatePage(currentPage, -90)} aria-label="Rotate page left">
            <RotateCcw size={ICON_SIZE} strokeWidth={ICON_STROKE} />
          </IconButton>
        </Tooltip>

        <Tooltip title="Rotate page right">
          <IconButton size="small" onClick={() => rotatePage(currentPage, 90)} aria-label="Rotate page right">
            <Badge
              badgeContent={pageRotation > 0 ? `${pageRotation}°` : null}
             
              sx={{ '& .MuiBadge-badge': { fontSize: 9, height: 14, minWidth: 14, top: 2, right: -2 } }}
            >
              <RotateCw size={ICON_SIZE} strokeWidth={ICON_STROKE} />
            </Badge>
          </IconButton>
        </Tooltip>

        <input
          ref={imageInputRef}
          type="file"
          accept="image/png,image/jpeg"
          style={{ display: 'none' }}
          aria-label="Choose image to insert"
          onChange={handleImageUpload}
        />
        <Tooltip title="Insert blank page">
          <IconButton size="small" onClick={handleInsertBlankPage} aria-label="Insert blank page">
            <FilePlus size={ICON_SIZE} strokeWidth={ICON_STROKE} />
          </IconButton>
        </Tooltip>
        <Tooltip title="Insert image">
          <IconButton size="small" onClick={() => imageInputRef.current?.click()} aria-label="Insert image">
            <ImagePlus size={ICON_SIZE} strokeWidth={ICON_STROKE} />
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
          <IconButton size="small" onClick={() => signatureInputRef.current?.click()} aria-label="Insert signature">
            <PenLine size={ICON_SIZE} strokeWidth={ICON_STROKE} />
          </IconButton>
        </Tooltip>
      </Box>

      <Divider orientation="vertical" flexItem sx={dividerSx} />

      {/* View and document */}
      <Box sx={groupSx}>
        {onToggleViewMode && (
          <Tooltip title={viewMode === 'continuous' ? 'Single page view' : 'Continuous scroll'}>
            <IconButton
              size="small"
              onClick={onToggleViewMode}
              aria-label={viewMode === 'continuous' ? 'Switch to single page view' : 'Switch to continuous scroll'}
            >
              {viewMode === 'continuous' ? (
                <Rows3 size={ICON_SIZE} strokeWidth={ICON_STROKE} />
              ) : (
                <Square size={ICON_SIZE} strokeWidth={ICON_STROKE} />
              )}
            </IconButton>
          </Tooltip>
        )}

        {onRotateView && (
          <Tooltip title="Rotate view clockwise">
            <IconButton size="small" onClick={onRotateView} aria-label="Rotate view clockwise">
              <RotateCwSquare size={ICON_SIZE} strokeWidth={ICON_STROKE} />
            </IconButton>
          </Tooltip>
        )}

        <Tooltip title="Manage pages">
          <IconButton size="small" onClick={() => setPageManagerOpen(true)} aria-label="Manage pages">
            <LayoutGrid size={ICON_SIZE} strokeWidth={ICON_STROKE} />
          </IconButton>
        </Tooltip>

        <Tooltip title="PDF tools">
          <IconButton size="small" onClick={() => setPdfToolsOpen(true)} aria-label="PDF tools">
            <Wrench size={ICON_SIZE} strokeWidth={ICON_STROKE} />
          </IconButton>
        </Tooltip>

        <Tooltip title="Merge, split, or compress PDFs">
          <IconButton size="small" onClick={() => setPdfOperationsOpen(true)} aria-label="PDF operations">
            <MoreHorizontal size={ICON_SIZE} strokeWidth={ICON_STROKE} />
          </IconButton>
        </Tooltip>

        <Tooltip title="Search in document">
          <IconButton size="small" onClick={() => setSearchDialogOpen(true)} aria-label="Search in document">
            <Search size={ICON_SIZE} strokeWidth={ICON_STROKE} />
          </IconButton>
        </Tooltip>

        <Tooltip title="Keyboard shortcuts">
          <IconButton size="small" onClick={() => setShortcutsDialogOpen(true)} aria-label="Keyboard shortcuts">
            <CircleHelp size={ICON_SIZE} strokeWidth={ICON_STROKE} />
          </IconButton>
        </Tooltip>

        {onCloseDocument && (
          <Tooltip title="Close document">
            <IconButton size="small" onClick={onCloseDocument} aria-label="Close document">
              <X size={ICON_SIZE} strokeWidth={ICON_STROKE} />
            </IconButton>
          </Tooltip>
        )}
      </Box>

      <Box sx={{ flexGrow: 1 }} />

      {/* Inspector, export */}
      <Box sx={groupSx}>
        <Tooltip title="Toggle inspector">
          <IconButton
            size="small"
            onClick={onToggleInspector}
            color={inspectorOpen ? 'primary' : 'default'}
            aria-label="Toggle document inspector"
            aria-pressed={inspectorOpen}
          >
            <Info size={ICON_SIZE} strokeWidth={ICON_STROKE} />
          </IconButton>
        </Tooltip>
      </Box>

      <Divider orientation="vertical" flexItem sx={dividerSx} />

      <Box sx={groupSx}>
        <PDFToWordButton />

        <Tooltip title="Export annotations (JSON)">
          <IconButton size="small" onClick={handleExportAnnotations} aria-label="Export annotations">
            <Download size={ICON_SIZE} strokeWidth={ICON_STROKE} />
          </IconButton>
        </Tooltip>

        <Tooltip title={isExporting ? 'Exporting PDF' : 'Export PDF'}>
          <span>
            <Badge variant="dot" color="error" invisible={!hasUnsavedChanges}>
              <IconButton
                size="small"
                onClick={handleExportPDF}
                disabled={isExporting || (!hasUnsavedChanges && annotations.length === 0)}
                aria-label={isExporting ? 'Exporting PDF' : 'Export PDF'}
                sx={{ color: 'primary.main' }}
              >
                <FileDown size={ICON_SIZE} strokeWidth={ICON_STROKE} />
              </IconButton>
            </Badge>
          </span>
        </Tooltip>
      </Box>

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
      <PDFToolsDialog
        open={pdfToolsOpen}
        onClose={() => setPdfToolsOpen(false)}
        file={pdfDocument?.file ?? null}
      />
    </Box>
  );
}
