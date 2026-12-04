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
  ArrowUpward,
  ArrowDownward,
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

  const handleMoveUp = (index: number) => {
    if (index === 0) return;
    const newOrder = [...pageOrder];
    [newOrder[index], newOrder[index - 1]] = [newOrder[index - 1], newOrder[index]];
    setPageOrder(newOrder);
    reorderPages({ fromIndex: index, toIndex: index - 1 });
  };

  const handleMoveDown = (index: number) => {
    if (index === pageOrder.length - 1) return;
    const newOrder = [...pageOrder];
    [newOrder[index], newOrder[index + 1]] = [newOrder[index + 1], newOrder[index]];
    setPageOrder(newOrder);
    reorderPages({ fromIndex: index, toIndex: index + 1 });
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
          Reorder, rotate, or delete pages. Changes will be applied when you export the PDF.
        </Typography>

        <Grid container spacing={2}>
          {pageOrder.map((pageNumber, index) => {
            const isDeleted = editState.deletedPages.has(pageNumber);
            const rotation = editState.rotatedPages.get(pageNumber) || 0;

            return (
              <Grid item xs={6} sm={4} md={3} key={pageNumber}>
                <Paper
                  elevation={isDeleted ? 0 : 2}
                  sx={{
                    p: 2,
                    opacity: isDeleted ? 0.5 : 1,
                    bgcolor: isDeleted ? 'action.disabledBackground' : 'background.paper',
                    position: 'relative',
                  }}
                >
                  {/* Page number */}
                  <Typography variant="caption" sx={{ mb: 1, display: 'block', textAlign: 'center' }}>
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
                    }}
                  >
                    <Typography variant="h4" color="text.secondary">
                      {pageNumber}
                    </Typography>
                  </Box>

                  {/* Actions */}
                  <Box sx={{ display: 'flex', gap: 0.5, justifyContent: 'center' }}>
                    <IconButton
                      size="small"
                      onClick={() => handleMoveUp(index)}
                      disabled={index === 0 || isDeleted}
                    >
                      <ArrowUpward fontSize="small" />
                    </IconButton>

                    <IconButton
                      size="small"
                      onClick={() => handleMoveDown(index)}
                      disabled={index === pageOrder.length - 1 || isDeleted}
                    >
                      <ArrowDownward fontSize="small" />
                    </IconButton>

                    {isDeleted ? (
                      <IconButton
                        size="small"
                        onClick={() => handleUndoDelete(pageNumber)}
                        color="warning"
                      >
                        <Undo fontSize="small" />
                      </IconButton>
                    ) : (
                      <IconButton
                        size="small"
                        onClick={() => handleDelete(pageNumber)}
                        color="error"
                      >
                        <Delete fontSize="small" />
                      </IconButton>
                    )}
                  </Box>
                </Paper>
              </Grid>
            );
          })}
        </Grid>
      </DialogContent>

      <DialogActions>
        <Typography variant="body2" color="text.secondary" sx={{ mr: 'auto' }}>
          {editState.deletedPages.size} page(s) deleted
        </Typography>
        <Button onClick={onClose}>Close</Button>
      </DialogActions>
    </Dialog>
  );
}
