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
  Paper,
  Grid,
} from '@mui/material';
import {
  Close,
  Delete,
  Undo,
  DragIndicator,
} from '@mui/icons-material';
import { usePDF } from '../../context/PDFContext';
import { usePDFEditor } from '../../context/PDFEditorContext';
import { useState, useEffect } from 'react';

interface PageManagerDialogProps {
  open: boolean;
  onClose: () => void;
}

export default function PageManagerDialog({ open, onClose }: PageManagerDialogProps) {
  const { document } = usePDF();
  const { editState, deletePage, undoDeletePage, reorderPages } = usePDFEditor();
  const [pageOrder, setPageOrder] = useState<number[]>([]);
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);

  useEffect(() => {
    if (document) {
      // Initialize page order if not set
      if (editState.reorderedPages.length === 0) {
        setPageOrder(Array.from({ length: document.numPages }, (_, i) => i + 1));
      } else {
        setPageOrder(editState.reorderedPages);
      }
    }
  }, [document, editState.reorderedPages]);

  if (!document) return null;

  const handleDragStart = (e: React.DragEvent, index: number) => {
    setDraggedIndex(index);
    e.dataTransfer.effectAllowed = 'move';
    // Set drag image
    if (e.currentTarget instanceof HTMLElement) {
      e.dataTransfer.setDragImage(e.currentTarget, 50, 50);
    }
  };

  const handleDragOver = (e: React.DragEvent, index: number) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    
    if (draggedIndex !== null && draggedIndex !== index) {
      setDragOverIndex(index);
    }
  };

  const handleDragLeave = () => {
    setDragOverIndex(null);
  };

  const handleDrop = (e: React.DragEvent, dropIndex: number) => {
    e.preventDefault();
    
    if (draggedIndex === null || draggedIndex === dropIndex) {
      setDraggedIndex(null);
      setDragOverIndex(null);
      return;
    }

    // Reorder the array
    const newOrder = [...pageOrder];
    const [draggedPage] = newOrder.splice(draggedIndex, 1);
    newOrder.splice(dropIndex, 0, draggedPage);

    setPageOrder(newOrder);
    reorderPages({ fromIndex: draggedIndex, toIndex: dropIndex }, document.numPages);
    
    setDraggedIndex(null);
    setDragOverIndex(null);
  };

  const handleDragEnd = () => {
    setDraggedIndex(null);
    setDragOverIndex(null);
  };

  const handleDelete = (pageNumber: number) => {
    deletePage(pageNumber);
  };

  const handleUndoDelete = (pageNumber: number) => {
    undoDeletePage(pageNumber);
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="md"
      fullWidth
      PaperProps={{
        sx: { height: '80vh' },
      }}
    >
      <DialogTitle sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        Page Manager
        <IconButton onClick={onClose} size="small">
          <Close />
        </IconButton>
      </DialogTitle>

      <DialogContent dividers>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
          Drag and drop to reorder pages, or delete unwanted pages. Changes will be applied when you export the PDF.
        </Typography>

        <Grid container spacing={2}>
          {pageOrder.map((pageNumber, index) => {
            const isDeleted = editState.deletedPages.has(pageNumber);
            const rotation = editState.rotatedPages.get(pageNumber) || 0;
            const isDragging = draggedIndex === index;
            const isDragOver = dragOverIndex === index;

            return (
              <Grid item xs={6} sm={4} md={3} key={pageNumber}>
                <Paper
                  draggable={!isDeleted}
                  onDragStart={(e) => handleDragStart(e, index)}
                  onDragOver={(e) => handleDragOver(e, index)}
                  onDragLeave={handleDragLeave}
                  onDrop={(e) => handleDrop(e, index)}
                  onDragEnd={handleDragEnd}
                  elevation={isDragging ? 8 : isDragOver ? 4 : 2}
                  sx={{
                    p: 2,
                    opacity: isDeleted ? 0.5 : isDragging ? 0.5 : 1,
                    bgcolor: isDeleted 
                      ? 'action.disabledBackground' 
                      : isDragOver 
                      ? 'action.hover' 
                      : 'background.paper',
                    position: 'relative',
                    cursor: isDeleted ? 'default' : 'grab',
                    transition: 'all 0.2s ease',
                    transform: isDragging ? 'scale(1.05)' : 'scale(1)',
                    border: isDragOver ? '2px dashed' : '2px solid transparent',
                    borderColor: isDragOver ? 'primary.main' : 'transparent',
                    '&:active': {
                      cursor: isDeleted ? 'default' : 'grabbing',
                    },
                  }}
                >
                  {/* Drag handle indicator */}
                  {!isDeleted && (
                    <Box
                      sx={{
                        position: 'absolute',
                        top: 8,
                        right: 8,
                        color: 'text.secondary',
                        display: 'flex',
                        alignItems: 'center',
                      }}
                    >
                      <DragIndicator fontSize="small" />
                    </Box>
                  )}

                  {/* Page number */}
                  <Typography 
                    variant="caption" 
                    sx={{ 
                      mb: 1, 
                      display: 'block', 
                      textAlign: 'center',
                      fontWeight: 'bold',
                    }}
                  >
                    Page {pageNumber}
                    {rotation !== 0 && ` (${rotation}°)`}
                  </Typography>

                  {/* Thumbnail placeholder */}
                  <Box
                    sx={{
                      width: '100%',
                      aspectRatio: '8.5 / 11',
                      bgcolor: 'grey.300',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      mb: 1,
                      border: 1,
                      borderColor: 'divider',
                      borderRadius: 1,
                    }}
                  >
                    <Typography variant="h4" color="text.secondary">
                      {pageNumber}
                    </Typography>
                  </Box>

                  {/* Actions */}
                  <Box sx={{ display: 'flex', gap: 0.5, justifyContent: 'center' }}>
                    {isDeleted ? (
                      <Button
                        size="small"
                        onClick={() => handleUndoDelete(pageNumber)}
                        color="warning"
                        startIcon={<Undo fontSize="small" />}
                        fullWidth
                      >
                        Undo
                      </Button>
                    ) : (
                      <Button
                        size="small"
                        onClick={() => handleDelete(pageNumber)}
                        color="error"
                        startIcon={<Delete fontSize="small" />}
                        fullWidth
                      >
                        Delete
                      </Button>
                    )}
                  </Box>
                </Paper>
              </Grid>
            );
          })}
        </Grid>
      </DialogContent>

      <DialogActions>
        <Box sx={{ display: 'flex', gap: 2, alignItems: 'center', width: '100%' }}>
          <Typography variant="body2" color="text.secondary">
            {editState.deletedPages.size} page(s) deleted
          </Typography>
          <Typography variant="body2" color="text.secondary">
            {editState.reorderedPages.length > 0 ? 'Pages reordered' : ''}
          </Typography>
          <Box sx={{ flexGrow: 1 }} />
          <Button onClick={onClose} variant="contained">
            Done
          </Button>
        </Box>
      </DialogActions>
    </Dialog>
  );
}
