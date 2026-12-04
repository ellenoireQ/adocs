'use client';

import {
  Box,
  Toolbar,
  IconButton,
  Typography,
  TextField,
  Tooltip,
  Divider,
} from '@mui/material';
import {
  ZoomIn,
  ZoomOut,
  NavigateBefore,
  NavigateNext,
  RotateRight,
  Close,
  ViewSidebar,
  Help,
  Search,
  ViewModule,
  ViewAgenda,
  ViewDay,
} from '@mui/icons-material';
import { useState, useEffect } from 'react';
import KeyboardShortcutsDialog from './KeyboardShortcutsDialog';
import PDFSearchDialog from './PDFSearchDialog';
import PageManagerDialog from './PageManagerDialog';
import { useLivePageState } from '../../hooks/useLivePageState';
import { PDFViewMode } from '../../hooks/usePDFViewMode';

interface PDFToolbarProps {
  currentPage: number;
  totalPages: number;
  scale: number;
  onPageChange: (page: number) => void;
  onNextPage: () => void;
  onPreviousPage: () => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onRotate: () => void;
  onClose: () => void;
  fileName?: string;
  onToggleSidebar?: () => void;
  sidebarOpen?: boolean;
  viewMode?: PDFViewMode;
  onToggleViewMode?: () => void;
}

export default function PDFToolbar({
  currentPage,
  totalPages,
  scale,
  onPageChange,
  onNextPage,
  onPreviousPage,
  onZoomIn,
  onZoomOut,
  onRotate,
  onClose,
  fileName,
  onToggleSidebar,
  sidebarOpen = false,
  viewMode = 'continuous',
  onToggleViewMode,
}: PDFToolbarProps) {
  const [pageInput, setPageInput] = useState(currentPage.toString());
  const [shortcutsDialogOpen, setShortcutsDialogOpen] = useState(false);
  const [searchDialogOpen, setSearchDialogOpen] = useState(false);
  const [pageManagerOpen, setPageManagerOpen] = useState(false);

  // Get live page state
  const { totalActivePages } = useLivePageState();
  const displayTotalPages = totalActivePages > 0 ? totalActivePages : totalPages;

  useEffect(() => {
    setPageInput(currentPage.toString());
  }, [currentPage]);

  const handlePageInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setPageInput(e.target.value);
  };

  const handlePageInputSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const pageNum = parseInt(pageInput, 10);
    if (!isNaN(pageNum) && pageNum >= 1 && pageNum <= displayTotalPages) {
      onPageChange(pageNum);
    } else {
      setPageInput(currentPage.toString());
    }
  };

  const zoomPercentage = Math.round(scale * 100);

  return (
    <Toolbar
      sx={{
        bgcolor: 'background.paper',
        borderBottom: 1,
        borderColor: 'divider',
        gap: 1,
        minHeight: '64px !important',
        position: 'relative',
      }}
    >
      {/* Thumbnail sidebar toggle */}
      {onToggleSidebar && (
        <>
          <Tooltip title="Toggle thumbnails">
            <IconButton
              onClick={onToggleSidebar}
              size="small"
              color={sidebarOpen ? 'primary' : 'default'}
            >
              <ViewSidebar />
            </IconButton>
          </Tooltip>
          <Divider orientation="vertical" flexItem />
        </>
      )}

      {/* File name */}
      {fileName && (
        <>
          <Typography
            variant="body2"
            noWrap
            sx={{ maxWidth: 200, mr: 2 }}
          >
            {fileName}
          </Typography>
          <Divider orientation="vertical" flexItem />
        </>
      )}

      {/* Page navigation */}
      <Tooltip title="Previous page">
        <span>
          <IconButton
            onClick={onPreviousPage}
            disabled={currentPage <= 1}
            size="small"
          >
            <NavigateBefore />
          </IconButton>
        </span>
      </Tooltip>

      <Box
        component="form"
        onSubmit={handlePageInputSubmit}
        sx={{ display: 'flex', alignItems: 'center', gap: 1 }}
      >
        <TextField
          size="small"
          value={pageInput}
          onChange={handlePageInputChange}
          sx={{ width: 60 }}
          slotProps={{
            input: {
              style: { textAlign: 'center' },
            },
          }}
        />
        <Typography variant="body2" color="text.secondary">
          / {displayTotalPages}
          {displayTotalPages < totalPages && (
            <Typography 
              component="span" 
              variant="caption" 
              color="warning.main"
              sx={{ ml: 0.5 }}
            >
              ({totalPages - displayTotalPages} deleted)
            </Typography>
          )}
        </Typography>
      </Box>

      <Tooltip title="Next page">
        <span>
          <IconButton
            onClick={onNextPage}
            disabled={currentPage >= displayTotalPages}
            size="small"
          >
            <NavigateNext />
          </IconButton>
        </span>
      </Tooltip>

      <Divider orientation="vertical" flexItem sx={{ mx: 1 }} />

      {/* Zoom controls */}
      <Tooltip title="Zoom out">
        <IconButton onClick={onZoomOut} size="small">
          <ZoomOut />
        </IconButton>
      </Tooltip>

      <Typography variant="body2" sx={{ minWidth: 50, textAlign: 'center' }}>
        {zoomPercentage}%
      </Typography>

      <Tooltip title="Zoom in">
        <IconButton onClick={onZoomIn} size="small">
          <ZoomIn />
        </IconButton>
      </Tooltip>

      <Divider orientation="vertical" flexItem sx={{ mx: 1 }} />

      {/* View Mode Toggle */}
      {onToggleViewMode && (
        <>
          <Tooltip title={viewMode === 'continuous' ? 'Single page view' : 'Continuous scroll'}>
            <IconButton onClick={onToggleViewMode} size="small">
              {viewMode === 'continuous' ? <ViewDay /> : <ViewAgenda />}
            </IconButton>
          </Tooltip>
          <Divider orientation="vertical" flexItem sx={{ mx: 1 }} />
        </>
      )}

      {/* Rotate */}
      <Tooltip title="Rotate clockwise">
        <IconButton onClick={onRotate} size="small">
          <RotateRight />
        </IconButton>
      </Tooltip>

      <Divider orientation="vertical" flexItem sx={{ mx: 1 }} />

      {/* Page Manager */}
      <Tooltip title="Manage pages">
        <IconButton onClick={() => setPageManagerOpen(true)} size="small">
          <ViewModule fontSize="small" />
        </IconButton>
      </Tooltip>

      <Divider orientation="vertical" flexItem sx={{ mx: 1 }} />

      {/* Search */}
      <Tooltip title="Search in document">
        <IconButton onClick={() => setSearchDialogOpen(true)} size="small">
          <Search />
        </IconButton>
      </Tooltip>

      <Box sx={{ flexGrow: 1 }} />

      {/* Help button */}
      <Tooltip title="Keyboard shortcuts">
        <IconButton onClick={() => setShortcutsDialogOpen(true)} size="small">
          <Help />
        </IconButton>
      </Tooltip>

      {/* Close button */}
      <Tooltip title="Close document">
        <IconButton onClick={onClose} size="small">
          <Close />
        </IconButton>
      </Tooltip>

      {/* Keyboard Shortcuts Dialog */}
      <KeyboardShortcutsDialog
        open={shortcutsDialogOpen}
        onClose={() => setShortcutsDialogOpen(false)}
      />

      {/* Search Dialog */}
      <PDFSearchDialog
        open={searchDialogOpen}
        onClose={() => setSearchDialogOpen(false)}
      />

      {/* Page Manager Dialog */}
      <PageManagerDialog
        open={pageManagerOpen}
        onClose={() => setPageManagerOpen(false)}
      />
    </Toolbar>
  );
}
