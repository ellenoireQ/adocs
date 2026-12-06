'use client';

import React, { useState } from 'react';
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
  Button,
  Chip,
  TextField,
  MenuItem,
} from '@mui/material';
import { usePDF } from '@/app/context/PDFContext';
import { usePDFInspector } from '@/app/context/PDFInspectorContext';
import { Image as ImageIcon, RefreshCw as RefreshIcon } from 'lucide-react';

export default function ImagesPanel() {
  const { document, currentPage } = usePDF();
  const { images, isLoading, error, extractImages } = usePDFInspector();
  const [filterPage, setFilterPage] = useState<number | 'all'>('all');

  const handleExtract = () => {
    if (document) {
      const pageNum = filterPage === 'all' ? undefined : filterPage;
      extractImages(document.proxy, pageNum);
    }
  };

  if (!document) {
    return (
      <Box sx={{ p: 2 }}>
        <Alert severity="info">No document loaded</Alert>
      </Box>
    );
  }

  const filteredImages = filterPage === 'all' 
    ? images 
    : images.filter(img => img.pageNumber === filterPage);

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return 'Unknown';
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(2)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  };

  return (
    <Box sx={{ p: 2 }}>
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <ImageIcon  size={18} strokeWidth={1.75}/>
          <Typography variant="h6">Images</Typography>
        </Box>
      </Box>

      {/* Controls */}
      <Paper variant="outlined" sx={{ p: 2, mb: 2 }}>
        <Box sx={{ display: 'flex', gap: 2, alignItems: 'center' }}>
          <TextField
            select
            size="small"
            label="Filter by Page"
            value={filterPage}
            onChange={(e) => setFilterPage(e.target.value === 'all' ? 'all' : Number(e.target.value))}
            sx={{ minWidth: 150 }}
          >
            <MenuItem value="all">All Pages</MenuItem>
            <MenuItem value={currentPage}>Current Page ({currentPage})</MenuItem>
            {Array.from({ length: document.numPages }, (_, i) => i + 1).map(pageNum => (
              <MenuItem key={pageNum} value={pageNum}>
                Page {pageNum}
              </MenuItem>
            ))}
          </TextField>
          
          <Button
            variant="contained"
            size="small"
            startIcon={<RefreshIcon  size={18} strokeWidth={1.75}/>}
            onClick={handleExtract}
            disabled={isLoading}
          >
            Extract Images
          </Button>
        </Box>
      </Paper>

      {isLoading && (
        <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', p: 4 }}>
          <CircularProgress />
        </Box>
      )}

      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}

      {/* Summary */}
      {images.length > 0 && (
        <Paper variant="outlined" sx={{ p: 2, mb: 2 }}>
          <Box sx={{ display: 'flex', gap: 3 }}>
            <Box>
              <Typography variant="caption" color="text.secondary">
                Total Images
              </Typography>
              <Typography variant="h4">{filteredImages.length}</Typography>
            </Box>
            <Box>
              <Typography variant="caption" color="text.secondary">
                Total Size
              </Typography>
              <Typography variant="h4">
                {formatFileSize(filteredImages.reduce((sum, img) => sum + img.estimatedSize, 0))}
              </Typography>
            </Box>
          </Box>
        </Paper>
      )}

      {/* Image List */}
      {filteredImages.length > 0 ? (
        <Paper variant="outlined" sx={{ maxHeight: 500, overflow: 'auto' }}>
          <Table size="small" stickyHeader>
            <TableHead>
              <TableRow>
                <TableCell sx={{ fontWeight: 'bold' }}>ID</TableCell>
                <TableCell sx={{ fontWeight: 'bold' }}>Page</TableCell>
                <TableCell sx={{ fontWeight: 'bold' }}>Dimensions</TableCell>
                <TableCell sx={{ fontWeight: 'bold' }}>Color Space</TableCell>
                <TableCell sx={{ fontWeight: 'bold' }}>Size</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {filteredImages.map((image) => (
                <TableRow key={image.id}>
                  <TableCell>
                    <Typography variant="caption" sx={{ fontFamily: 'monospace' }}>
                      {image.id}
                    </Typography>
                  </TableCell>
                  <TableCell>
                    <Chip label={`Page ${image.pageNumber}`} size="small" />
                  </TableCell>
                  <TableCell>
                    {image.width > 0 ? (
                      `${image.width} × ${image.height} px`
                    ) : (
                      <Typography variant="caption" color="text.secondary">
                        Unknown
                      </Typography>
                    )}
                  </TableCell>
                  <TableCell>
                    <Chip label={image.colorSpace} size="small" variant="outlined" />
                  </TableCell>
                  <TableCell>{formatFileSize(image.estimatedSize)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Paper>
      ) : !isLoading && images.length === 0 ? (
        <Alert severity="info">
          Click &quot;Extract Images&quot; to analyze images in the document
        </Alert>
      ) : !isLoading ? (
        <Alert severity="info">No images found on selected page(s)</Alert>
      ) : null}
    </Box>
  );
}
