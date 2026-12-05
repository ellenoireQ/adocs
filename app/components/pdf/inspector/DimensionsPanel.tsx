'use client';

import React, { useEffect, useRef } from 'react';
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
import { usePDF } from '@/app/context/PDFContext';
import { usePDFInspector } from '@/app/context/PDFInspectorContext';
import { Ratio as AspectRatioIcon, RectangleVertical as PortraitIcon, RectangleHorizontal as LandscapeIcon, Square as SquareIcon } from 'lucide-react';

export default function DimensionsPanel() {
  const { document, currentPage } = usePDF();
  const requestedAllDimensionsDocument = useRef<typeof document>(null);
  const { 
    currentPageDimensions, 
    allPageDimensions,
    isLoading, 
    error, 
    apiInspection,
    apiInspectionStatus,
    extractPageDimensions,
    extractAllPageDimensions 
  } = usePDFInspector();

  useEffect(() => {
    if (document && currentPage && !apiInspection && apiInspectionStatus !== 'loading') {
      extractPageDimensions(document.proxy, currentPage);
    }
  }, [document, currentPage, apiInspection, apiInspectionStatus, extractPageDimensions]);

  useEffect(() => {
    if (
      document &&
      requestedAllDimensionsDocument.current !== document &&
      allPageDimensions.length === 0 &&
      !isLoading &&
      !apiInspection &&
      apiInspectionStatus !== 'loading'
    ) {
      requestedAllDimensionsDocument.current = document;
      extractAllPageDimensions(document.proxy);
    }
  }, [
    document,
    allPageDimensions.length,
    isLoading,
    apiInspection,
    apiInspectionStatus,
    extractAllPageDimensions,
  ]);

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

  const activePageDimensions = apiInspection
    ? allPageDimensions.find(page => page.pageNumber === currentPage) || null
    : currentPageDimensions;

  const getOrientationIcon = (orientation: string) => {
    switch (orientation) {
      case 'portrait':
        return <PortraitIcon size={18}  strokeWidth={1.75}/>;
      case 'landscape':
        return <LandscapeIcon size={18}  strokeWidth={1.75}/>;
      case 'square':
        return <SquareIcon size={18}  strokeWidth={1.75}/>;
      default:
        return <AspectRatioIcon size={18}  strokeWidth={1.75}/>;
    }
  };

  const formatDimension = (value: number) => `${value.toFixed(2)} pt`;
  const formatInches = (points: number) => `${(points / 72).toFixed(2)}"`;
  const formatMM = (points: number) => `${(points * 0.352778).toFixed(2)} mm`;

  return (
    <Box sx={{ p: 2 }}>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
        <AspectRatioIcon  size={18} strokeWidth={1.75}/>
        <Typography variant="h6">Page Dimensions</Typography>
      </Box>

      {/* Current Page Details */}
      {activePageDimensions && (
        <>
          <Typography variant="subtitle2" sx={{ fontWeight: 'bold', mb: 1 }}>
            Current Page ({activePageDimensions.pageNumber})
          </Typography>
          <Paper variant="outlined" sx={{ mb: 3, p: 2 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
              {getOrientationIcon(activePageDimensions.orientation)}
              <Chip 
                label={activePageDimensions.orientation.toUpperCase()}
                size="small" 
               
              />
              {activePageDimensions.rotation !== 0 && (
                <Chip 
                  label={`${activePageDimensions.rotation}°`}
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
                    {formatDimension(activePageDimensions.width)}
                    {' '}({formatInches(activePageDimensions.width)} / {formatMM(activePageDimensions.width)})
                  </TableCell>
                </TableRow>
                <TableRow>
                  <TableCell sx={{ fontWeight: 'bold' }}>Height</TableCell>
                  <TableCell>
                    {formatDimension(activePageDimensions.height)}
                    {' '}({formatInches(activePageDimensions.height)} / {formatMM(activePageDimensions.height)})
                  </TableCell>
                </TableRow>
                <TableRow>
                  <TableCell sx={{ fontWeight: 'bold' }}>Aspect Ratio</TableCell>
                  <TableCell>
                    {(activePageDimensions.width / activePageDimensions.height).toFixed(3)}
                  </TableCell>
                </TableRow>
              </TableBody>
            </Table>

            <Typography variant="caption" sx={{ display: 'block', mt: 1, color: 'text.secondary' }}>
              MediaBox: [{activePageDimensions.mediaBox.x}, {activePageDimensions.mediaBox.y}, {activePageDimensions.mediaBox.width}, {activePageDimensions.mediaBox.height}]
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
