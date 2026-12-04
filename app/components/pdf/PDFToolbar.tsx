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
} from '@mui/icons-material';
import { useState, useEffect } from 'react';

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
}: PDFToolbarProps) {
  const [pageInput, setPageInput] = useState(currentPage.toString());

  useEffect(() => {
    setPageInput(currentPage.toString());
  }, [currentPage]);

  const handlePageInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setPageInput(e.target.value);
  };

  const handlePageInputSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const pageNum = parseInt(pageInput, 10);
    if (!isNaN(pageNum) && pageNum >= 1 && pageNum <= totalPages) {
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
      }}
    >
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
          inputProps={{
            style: { textAlign: 'center' },
          }}
        />
        <Typography variant="body2" color="text.secondary">
          / {totalPages}
        </Typography>
      </Box>

      <Tooltip title="Next page">
        <span>
          <IconButton
            onClick={onNextPage}
            disabled={currentPage >= totalPages}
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

      {/* Rotate */}
      <Tooltip title="Rotate clockwise">
        <IconButton onClick={onRotate} size="small">
          <RotateRight />
        </IconButton>
      </Tooltip>

      <Box sx={{ flexGrow: 1 }} />

      {/* Close button */}
      <Tooltip title="Close document">
        <IconButton onClick={onClose} size="small">
          <Close />
        </IconButton>
      </Tooltip>
    </Toolbar>
  );
}
