'use client';

import React, { useEffect, useState } from 'react';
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
  TextField,
  Chip,
} from '@mui/material';
import {
  TextFields as TextFieldsIcon,
} from '@mui/icons-material';
import { usePDF } from '@/app/context/PDFContext';
import { usePDFInspector } from '@/app/context/PDFInspectorContext';

export default function TextPanel() {
  const { document, currentPage } = usePDF();
  const { textItems, isLoading, error, extractText } = usePDFInspector();
  const [searchFilter, setSearchFilter] = useState('');

  useEffect(() => {
    if (document && currentPage) {
      extractText(document.proxy, currentPage);
    }
  }, [document, currentPage, extractText]);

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

  const filteredItems = searchFilter
    ? textItems.filter(item => 
        item.text.toLowerCase().includes(searchFilter.toLowerCase())
      )
    : textItems;

  const totalChars = textItems.reduce((sum, item) => sum + item.text.length, 0);
  const totalWords = textItems.reduce((sum, item) => {
    return sum + item.text.split(/\s+/).filter(w => w.length > 0).length;
  }, 0);

  return (
    <Box sx={{ p: 2 }}>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
        <TextFieldsIcon color="primary" />
        <Typography variant="h6">Text Content & Coordinates</Typography>
      </Box>

      <Typography variant="subtitle2" color="text.secondary" sx={{ mb: 2 }}>
        Current Page: {currentPage}
      </Typography>

      {/* Summary */}
      <Paper variant="outlined" sx={{ p: 2, mb: 2 }}>
        <Box sx={{ display: 'flex', gap: 3 }}>
          <Box>
            <Typography variant="caption" color="text.secondary">
              Text Items
            </Typography>
            <Typography variant="h4">{textItems.length}</Typography>
          </Box>
          <Box>
            <Typography variant="caption" color="text.secondary">
              Characters
            </Typography>
            <Typography variant="h4">{totalChars}</Typography>
          </Box>
          <Box>
            <Typography variant="caption" color="text.secondary">
              Words
            </Typography>
            <Typography variant="h4">{totalWords}</Typography>
          </Box>
        </Box>
      </Paper>

      {/* Search Filter */}
      <TextField
        fullWidth
        size="small"
        label="Filter text"
        placeholder="Search in text content..."
        value={searchFilter}
        onChange={(e) => setSearchFilter(e.target.value)}
        sx={{ mb: 2 }}
      />

      {/* Text Items Table */}
      {filteredItems.length > 0 ? (
        <Paper variant="outlined" sx={{ maxHeight: 500, overflow: 'auto' }}>
          <Table size="small" stickyHeader>
            <TableHead>
              <TableRow>
                <TableCell sx={{ fontWeight: 'bold', width: '30%' }}>Text</TableCell>
                <TableCell sx={{ fontWeight: 'bold' }}>Position (x, y)</TableCell>
                <TableCell sx={{ fontWeight: 'bold' }}>Size (w × h)</TableCell>
                <TableCell sx={{ fontWeight: 'bold' }}>Font</TableCell>
                <TableCell sx={{ fontWeight: 'bold' }}>Direction</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {filteredItems.map((item, index) => (
                <TableRow key={index}>
                  <TableCell>
                    <Typography 
                      variant="caption" 
                      sx={{ 
                        fontFamily: 'monospace',
                        display: 'block',
                        maxWidth: 200,
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                      }}
                      title={item.text}
                    >
                      {item.text}
                    </Typography>
                  </TableCell>
                  <TableCell>
                    <Typography variant="caption" sx={{ fontFamily: 'monospace' }}>
                      ({item.x.toFixed(1)}, {item.y.toFixed(1)})
                    </Typography>
                  </TableCell>
                  <TableCell>
                    <Typography variant="caption" sx={{ fontFamily: 'monospace' }}>
                      {item.width.toFixed(1)} × {item.height.toFixed(1)}
                    </Typography>
                  </TableCell>
                  <TableCell>
                    <Box>
                      <Typography variant="caption" sx={{ display: 'block', fontFamily: 'monospace' }}>
                        {item.fontName}
                      </Typography>
                      <Chip label={`${item.fontSize.toFixed(1)}pt`} size="small" />
                    </Box>
                  </TableCell>
                  <TableCell>
                    <Chip 
                      label={item.direction.toUpperCase()} 
                      size="small" 
                      variant="outlined"
                    />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Paper>
      ) : searchFilter ? (
        <Alert severity="info">No text items match your search</Alert>
      ) : (
        <Alert severity="info">No text found on this page</Alert>
      )}
    </Box>
  );
}
