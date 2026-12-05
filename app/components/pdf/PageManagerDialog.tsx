'use client';

import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Box,
  Typography,
  IconButton,
  Tooltip,
} from '@mui/material';
import { GripVertical, Trash2, Undo2, X } from 'lucide-react';
import { usePDF } from '../../context/PDFContext';
import { usePDFEditor } from '../../context/PDFEditorContext';
import { useState } from 'react';
import PDFThumbnail from './PDFThumbnail';

interface PageManagerDialogProps {
  open: boolean;
  onClose: () => void;
}

export default function PageManagerDialog({ open, onClose }: PageManagerDialogProps) {
  const { document } = usePDF();
  const { editState, deletePage, undoDeletePage, reorderPages } = usePDFEditor();
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);

  const pageOrder = editState.reorderedPages.length === 0 && document
    ? Array.from({ length: document.numPages }, (_, i) => i + 1)
    : editState.reorderedPages;

  if (!document) return null;

  const resetDrag = () => {
    setDraggedIndex(null);
    setDragOverIndex(null);
  };

  const handleDrop = (dropIndex: number) => {
    if (draggedIndex === null || draggedIndex === dropIndex) {
      resetDrag();
      return;
    }

    reorderPages({ fromIndex: draggedIndex, toIndex: dropIndex }, document.numPages);
    resetDrag();
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="md"
      fullWidth
      slotProps={{ paper: { sx: { height: '80vh' } } }}
    >
      <DialogTitle sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', pr: 1 }}>
        Pages
        <IconButton onClick={onClose} size="small" aria-label="Close page manager">
          <X size={18} strokeWidth={1.75} />
        </IconButton>
      </DialogTitle>

      <DialogContent dividers>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
          Drag pages to reorder, or remove them. Changes apply when you export.
        </Typography>

        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))',
            gap: 2,
          }}
        >
          {pageOrder.map((pageNumber, index) => {
            const isDeleted = editState.deletedPages.has(pageNumber);
            const rotation = editState.rotatedPages.get(pageNumber) || 0;
            const isDragging = draggedIndex === index;
            const isDragOver = dragOverIndex === index;

            return (
              <Box
                key={pageNumber}
                draggable={!isDeleted}
                onDragStart={(e) => {
                  setDraggedIndex(index);
                  e.dataTransfer.effectAllowed = 'move';
                }}
                onDragOver={(e) => {
                  e.preventDefault();
                  e.dataTransfer.dropEffect = 'move';
                  if (draggedIndex !== null && draggedIndex !== index) {
                    setDragOverIndex(index);
                  }
                }}
                onDragLeave={() => setDragOverIndex(null)}
                onDrop={(e) => {
                  e.preventDefault();
                  handleDrop(index);
                }}
                onDragEnd={resetDrag}
                sx={{
                  position: 'relative',
                  opacity: isDeleted || isDragging ? 0.45 : 1,
                  outline: isDragOver ? '2px solid' : '2px solid transparent',
                  outlineColor: isDragOver ? 'primary.main' : 'transparent',
                  borderRadius: 1.5,
                  cursor: isDeleted ? 'default' : 'grab',
                  transition: 'opacity 160ms ease, outline-color 160ms ease',
                }}
              >
                {pageNumber < 0 ? (
                  <Box
                    aria-label="Blank page"
                    sx={{
                      width: '100%',
                      aspectRatio: '1 / 1.414',
                      bgcolor: '#fff',
                      border: 1,
                      borderColor: 'divider',
                      borderRadius: 0.5,
                    }}
                  />
                ) : (
                  <PDFThumbnail
                    document={document}
                    pageNumber={pageNumber}
                    isActive={false}
                    onClick={() => {}}
                  />
                )}

                <Box
                  sx={{
                    mt: 1,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 0.5,
                    color: 'text.secondary',
                  }}
                >
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, minWidth: 0 }}>
                    <GripVertical size={16} strokeWidth={1.75} aria-hidden />
                    <Typography variant="caption" noWrap>
                      {pageNumber < 0 ? 'Blank' : pageNumber}
                      {rotation !== 0 && ` · ${rotation}°`}
                      {isDeleted && ' · removed'}
                    </Typography>
                  </Box>

                  {isDeleted ? (
                    <Tooltip title="Restore page">
                      <IconButton size="small" color="warning" onClick={() => undoDeletePage(pageNumber)} aria-label={`Restore page ${pageNumber}`}>
                        <Undo2 size={16} strokeWidth={1.75} />
                      </IconButton>
                    </Tooltip>
                  ) : (
                    <Tooltip title="Remove page">
                      <IconButton size="small" onClick={() => deletePage(pageNumber)} aria-label={`Remove page ${pageNumber}`}>
                        <Trash2 size={16} strokeWidth={1.75} />
                      </IconButton>
                    </Tooltip>
                  )}
                </Box>
              </Box>
            );
          })}
        </Box>
      </DialogContent>

      <DialogActions sx={{ px: 3, py: 1.5 }}>
        <Typography variant="body2" color="text.secondary" sx={{ flexGrow: 1 }}>
          {editState.deletedPages.size} removed
          {editState.reorderedPages.length > 0 ? ' · reordered' : ''}
        </Typography>
        <Button onClick={onClose} variant="contained">
          Done
        </Button>
      </DialogActions>
    </Dialog>
  );
}
