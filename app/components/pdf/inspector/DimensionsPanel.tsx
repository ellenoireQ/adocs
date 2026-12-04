'use client';

import React, { useEffect } from 'react';
import {
  Box,
  Typography,
  Paper,
  Table,
  TableBody,
  TableRow,
  TableCell,
  TableHead,
  CircularProgress,
  Alert,
  Chip,
} from '@mui/material';
import {
  AspectRatio as AspectRatioIcon,
  CropPortrait as PortraitIcon,
  CropLandscape as LandscapeIcon,
  CropSquare as SquareIcon,
} from '@mui/icons-material';
import { usePDF } from '@/app/context/PDFContext';
import { usePDFInspector } from '@/app/context/PDFInspectorContext';

export default function DimensionsPanel() {
  const { document, currentPage } = usePDF();
  const { 
    currentPageDimensions, 
    allPageDimensions,
    isLoading, 
    error, 
    extractPageDimensions,
    extractAllPageDimensions 
  } = usePDFInspector();

  useEffect(() => {
    if (document && currentPage) {
      extractPageDimensions(document.proxy, currentPage);
    }
  }, [document, currentPage, extractPageDimensions]);

  useEffect(() => {
    if (document && allPageDimensions.length === 0 && !isLoading) {
      extractAllPageDimensions(document.proxy);
    }
  }, [document, allPageDimensions.length, isLoading, extractAllPageDimensions]);

  if (!document) {
    return (
      <Box sx={{ p: 2 }}>
        <Alert severity="info">No document loaded</Alert>
      </Box>
    );
  }

  if (isLoading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', p: 4 }}>
        <CircularProgress />
      </Box>
    );
  }

  if (error) {
    return (
      <Box sx={{ p: 2 }}>
        <Alert severity="error">{error}</Alert>
      </Box>
    );
  }

  const getOrientationIcon = (orientation: string) => {
    switch (orientation) {
      case 'portrait':
        return <PortraitIcon fontSize="small" />;
      case 'landscape':
        return <LandscapeIcon fontSize="small" />;
      case 'square':
        return <SquareIcon fontSize="small" />;
      default:
        return <AspectRatioIcon fontSize="small" />;
    }
  };

  const formatDimension = (value: number) => `${value.toFixed(2)} pt`;
  const formatInches = (points: number) => `${(points / 72).toFixed(2)}"`;
  const formatMM = (points: number) => `${(points * 0.352778).toFixed(2)} mm`;

  return (
    <Box sx={{ p: 2 }}>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
        <AspectRatioIcon color="primary" />
        <Typography variant="h6">Page Dimensions</Typography>
      </Box>

      {/* Current Page Details */}
      {currentPageDimensions && (
        <>
          <Typography variant="subtitle2" sx={{ fontWeight: 'bold', mb: 1 }}>
            Current Page ({currentPageDimensions.pageNumber})
          </Typography>
          <Paper variant="outlined" sx={{ mb: 3, p: 2 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
              {getOrientationIcon(currentPageDimensions.orientation)}
              <Chip 
                label={currentPageDimensions.orientation.toUpperCase()} 
                size="small" 
                color="primary"
              />
              {currentPageDimensions.rotation !== 0 && (
                <Chip 
                  label={`${currentPageDimensions.rotation}°`} 
                  size="small" 
                  color="secondary"
                />
              )}
            </Box>

            <Table size="small">
              <TableBody>
                <TableRow>
                  <TableCell sx={{ fontWeight: 'bold', width: '30%' }}>Width</TableCell>
                  <TableCell>
                    {formatDimension(currentPageDimensions.width)}
                    {' '}({formatInches(currentPageDimensions.width)} / {formatMM(currentPageDimensions.width)})
                  </TableCell>
                </TableRow>
                <TableRow>
                  <TableCell sx={{ fontWeight: 'bold' }}>Height</TableCell>
                  <TableCell>
                    {formatDimension(currentPageDimensions.height)}
                    {' '}({formatInches(currentPageDimensions.height)} / {formatMM(currentPageDimensions.height)})
                  </TableCell>
                </TableRow>
                <TableRow>
                  <TableCell sx={{ fontWeight: 'bold' }}>Aspect Ratio</TableCell>
                  <TableCell>
                    {(currentPageDimensions.width / currentPageDimensions.height).toFixed(3)}
                  </TableCell>
                </TableRow>
              </TableBody>
            </Table>

            <Typography variant="caption" sx={{ display: 'block', mt: 1, color: 'text.secondary' }}>
              MediaBox: [{currentPageDimensions.mediaBox.x}, {currentPageDimensions.mediaBox.y}, {currentPageDimensions.mediaBox.width}, {currentPageDimensions.mediaBox.height}]
            </Typography>
          </Paper>
        </>
      )}

      {/* All Pages Summary */}
      {allPageDimensions.length > 0 && (
        <>
          <Typography variant="subtitle2" sx={{ fontWeight: 'bold', mb: 1 }}>
            All Pages Summary
          </Typography>
          <Paper variant="outlined" sx={{ maxHeight: 400, overflow: 'auto' }}>
            <Table size="small" stickyHeader>
              <TableHead>
                <TableRow>
                  <TableCell sx={{ fontWeight: 'bold' }}>Page</TableCell>
                  <TableCell sx={{ fontWeight: 'bold' }}>Size</TableCell>
                  <TableCell sx={{ fontWeight: 'bold' }}>Orientation</TableCell>
                  <TableCell sx={{ fontWeight: 'bold' }}>Rotation</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {allPageDimensions.map((dim) => (
                  <TableRow 
                    key={dim.pageNumber}
                    sx={{
                      backgroundColor: dim.pageNumber === currentPage ? 'action.selected' : 'inherit',
                    }}
                  >
                    <TableCell>{dim.pageNumber}</TableCell>
                    <TableCell>
                      {dim.width.toFixed(0)} × {dim.height.toFixed(0)} pt
                    </TableCell>
                    <TableCell>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                        {getOrientationIcon(dim.orientation)}
                        <Typography variant="caption">
                          {dim.orientation}
                        </Typography>
                      </Box>
                    </TableCell>
                    <TableCell>{dim.rotation}°</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Paper>
        </>
      )}
    </Box>
  );
}
