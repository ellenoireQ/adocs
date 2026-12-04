'use client';

import {
  Box,
  Toolbar,
  IconButton,
  Typography,
  TextField,
  Tooltip,
  Stack,
} from '@mui/material';
import {
  ZoomIn,
  ZoomOut,
  NavigateBefore,
  NavigateNext,
  ViewSidebar,
} from '@mui/icons-material';
import { FileText } from 'lucide-react';
import { useState } from 'react';
import { useLivePageState } from '../../hooks/useLivePageState';

interface PDFToolbarProps {
  currentPage: number;
  totalPages: number;
  scale: number;
  onPageChange: (page: number) => void;
  onNextPage: () => void;
  onPreviousPage: () => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
  fileName?: string;
  onToggleSidebar?: () => void;
  sidebarOpen?: boolean;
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
  fileName,
  onToggleSidebar,
  sidebarOpen = false,
}: PDFToolbarProps) {
  const [pageInputState, setPageInputState] = useState(() => ({
    page: currentPage,
    value: currentPage.toString(),
  }));
  const pageInput =
    pageInputState.page === currentPage
      ? pageInputState.value
      : currentPage.toString();

  // Get live page state
  const { totalActivePages } = useLivePageState();
  const displayTotalPages = totalActivePages > 0 ? totalActivePages : totalPages;

  const handlePageInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setPageInputState({ page: currentPage, value: e.target.value });
  };

  const handlePageInputSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const pageNum = parseInt(pageInput, 10);
    if (!isNaN(pageNum) && pageNum >= 1 && pageNum <= displayTotalPages) {
      onPageChange(pageNum);
    } else {
      setPageInputState({ page: currentPage, value: currentPage.toString() });
    }
  };

  const zoomPercentage = Math.round(scale * 100);
  const controlGroupSx = {
    display: 'flex',
    alignItems: 'center',
    gap: 0.25,
    p: 0.25,
    border: 1,
    borderColor: 'divider',
    borderRadius: 1.5,
    bgcolor: 'background.paper',
  };

  return (
    <Toolbar
      sx={{
        bgcolor: 'background.paper',
        px: { xs: 1, sm: 2.5 },
        py: 1.25,
        minHeight: 'unset !important',
        '& .MuiIconButton-root': {
          transition: 'background-color 140ms ease, color 140ms ease, transform 140ms ease',
          '&:hover': { transform: 'translateY(-1px)' },
          '&:active': { transform: 'translateY(1px)' },
          '&.Mui-disabled': { transform: 'none' },
        },
      }}
    >
      <Box
        sx={{
          width: '100%',
          display: 'grid',
          gridTemplateColumns: {
            xs: 'minmax(0, 1fr)',
            sm: 'minmax(0, 1fr) auto minmax(0, 1fr)',
          },
          gridTemplateAreas: {
            xs: '"file" "controls"',
            sm: '"file controls spacer"',
          },
          alignItems: 'center',
          columnGap: { xs: 1, md: 2 },
          rowGap: 1,
        }}
      >
        <Stack
          direction="row"
          spacing={1}
          sx={{ gridArea: 'file', minWidth: 0, alignItems: 'center' }}
        >
          {onToggleSidebar && (
            <Tooltip title="Toggle thumbnails">
              <IconButton
                onClick={onToggleSidebar}
                size="small"
                color={sidebarOpen ? 'primary' : 'default'}
                aria-label="Toggle thumbnails"
              >
                <ViewSidebar />
              </IconButton>
            </Tooltip>
          )}
          {fileName && (
            <Stack direction="row" spacing={1} sx={{ minWidth: 0, alignItems: 'center' }}>
              <Box
                sx={{
                  width: 30,
                  height: 30,
                  display: 'grid',
                  placeItems: 'center',
                  flexShrink: 0,
                  border: 1,
                  borderColor: 'primary.light',
                  borderRadius: 1,
                  color: 'primary.main',
                  bgcolor: 'action.selected',
                }}
              >
                <FileText size={17} strokeWidth={1.8} aria-hidden="true" />
              </Box>
              <Box sx={{ minWidth: 0 }}>
                <Typography
                  variant="body2"
                  noWrap
                  title={fileName}
                  sx={{ minWidth: 0, fontWeight: 600, lineHeight: 1.3 }}
                >
                  {fileName}
                </Typography>
                <Typography variant="caption" color="text.secondary" sx={{ display: 'block', lineHeight: 1.2 }}>
                  {displayTotalPages} {displayTotalPages === 1 ? 'page' : 'pages'}
                </Typography>
              </Box>
            </Stack>
          )}
        </Stack>

        <Stack
          direction="row"
          spacing={1}
          sx={{ gridArea: 'controls', minWidth: 0, alignItems: 'center', justifyContent: 'center' }}
        >
          <Box
            component="form"
            onSubmit={handlePageInputSubmit}
            aria-label="Page navigation"
            sx={controlGroupSx}
          >
            <Tooltip title="Previous page">
              <span>
                <IconButton
                  onClick={onPreviousPage}
                  disabled={currentPage <= 1}
                  size="small"
                  aria-label="Previous page"
                >
                  <NavigateBefore />
                </IconButton>
              </span>
            </Tooltip>
            <TextField
              size="small"
              value={pageInput}
              onChange={handlePageInputChange}
              aria-label="Current page"
              sx={{ width: 48, '& .MuiOutlinedInput-root': { height: 32 } }}
              slotProps={{
                input: {
                  sx: { px: 0.5, '& input': { textAlign: 'center', p: 0.5 } },
                },
              }}
            />
            <Typography variant="caption" color="text.secondary" sx={{ whiteSpace: 'nowrap', px: 0.25 }}>
              of {displayTotalPages}
              {displayTotalPages < totalPages && (
                <Typography
                  component="span"
                  variant="caption"
                  color="warning.main"
                  sx={{ ml: 0.75 }}
                >
                  · {totalPages - displayTotalPages} removed
                </Typography>
              )}
            </Typography>
            <Tooltip title="Next page">
              <span>
                <IconButton
                  onClick={onNextPage}
                  disabled={currentPage >= displayTotalPages}
                  size="small"
                  aria-label="Next page"
                >
                  <NavigateNext />
                </IconButton>
              </span>
            </Tooltip>
          </Box>

          <Box sx={controlGroupSx}>
            <Tooltip title="Zoom out">
              <IconButton onClick={onZoomOut} size="small" aria-label="Zoom out">
                <ZoomOut />
              </IconButton>
            </Tooltip>
            <Typography
              variant="caption"
              sx={{ minWidth: 42, textAlign: 'center', fontVariantNumeric: 'tabular-nums' }}
            >
              {zoomPercentage}%
            </Typography>
            <Tooltip title="Zoom in">
              <IconButton onClick={onZoomIn} size="small" aria-label="Zoom in">
                <ZoomIn />
              </IconButton>
            </Tooltip>
          </Box>
        </Stack>

        <Box sx={{ gridArea: 'spacer', display: { xs: 'none', sm: 'block' } }} />
      </Box>
    </Toolbar>
  );
}
