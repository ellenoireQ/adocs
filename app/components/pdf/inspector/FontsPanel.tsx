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
  Button,
} from '@mui/material';
import { usePDF } from '@/app/context/PDFContext';
import { usePDFInspector } from '@/app/context/PDFInspectorContext';
import { Type as TextFieldsIcon, CircleCheck as CheckCircleIcon, CircleX as CancelIcon, RefreshCw as RefreshIcon } from 'lucide-react';

export default function FontsPanel() {
  const { document } = usePDF();
  const requestedDocument = useRef<typeof document>(null);
  const { fonts, isLoading, error, extractFonts } = usePDFInspector();

  useEffect(() => {
    if (
      document &&
      requestedDocument.current !== document &&
      fonts.length === 0 &&
      !isLoading
    ) {
      requestedDocument.current = document;
      extractFonts(document.proxy);
    }
  }, [document, fonts.length, isLoading, extractFonts]);

  const handleRefresh = () => {
    if (document) {
      extractFonts(document.proxy);
    }
  };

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

  const embeddedCount = fonts.filter(f => f.isEmbedded).length;
  const subsetCount = fonts.filter(f => f.isSubset).length;

  return (
    <Box sx={{ p: 2 }}>
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <TextFieldsIcon  size={18} strokeWidth={1.75}/>
          <Typography variant="h6">Fonts</Typography>
        </Box>
        <Button
          size="small"
          startIcon={<RefreshIcon  size={18} strokeWidth={1.75}/>}
          onClick={handleRefresh}
          disabled={isLoading}
        >
          Refresh
        </Button>
      </Box>

      {/* Summary */}
      <Paper variant="outlined" sx={{ p: 2, mb: 2 }}>
        <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
          <Box>
            <Typography variant="caption" color="text.secondary">
              Total Fonts
            </Typography>
            <Typography variant="h4">{fonts.length}</Typography>
          </Box>
          <Box>
            <Typography variant="caption" color="text.secondary">
              Embedded
            </Typography>
            <Typography variant="h4" color="success.main">
              {embeddedCount}
            </Typography>
          </Box>
          <Box>
            <Typography variant="caption" color="text.secondary">
              Subset
            </Typography>
            <Typography variant="h4" color="info.main">
              {subsetCount}
            </Typography>
          </Box>
        </Box>
      </Paper>

      {/* Font List */}
      {fonts.length > 0 ? (
        <Paper variant="outlined" sx={{ maxHeight: 500, overflow: 'auto' }}>
          <Table size="small" stickyHeader>
            <TableHead>
              <TableRow>
                <TableCell sx={{ fontWeight: 'bold' }}>Font Name</TableCell>
                <TableCell sx={{ fontWeight: 'bold' }}>Type</TableCell>
                <TableCell sx={{ fontWeight: 'bold' }}>Status</TableCell>
                <TableCell sx={{ fontWeight: 'bold' }}>Pages</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {fonts.map((font, index) => (
                <TableRow key={`${font.name}-${index}`}>
                  <TableCell>
                    <Typography variant="body2" sx={{ fontFamily: 'monospace' }}>
                      {font.name}
                    </Typography>
                  </TableCell>
                  <TableCell>
                    <Typography variant="caption">{font.type}</Typography>
                  </TableCell>
                  <TableCell>
                    <Box sx={{ display: 'flex', gap: 0.5, flexWrap: 'wrap' }}>
                      <Chip
                        icon={font.isEmbedded ? <CheckCircleIcon  size={18} strokeWidth={1.75}/> : <CancelIcon  size={18} strokeWidth={1.75}/>}
                        label="Embedded"
                        size="small"
                        color={font.isEmbedded ? 'success' : 'default'}
                        variant={font.isEmbedded ? 'filled' : 'outlined'}
                      />
                      {font.isSubset && (
                        <Chip
                          label="Subset"
                          size="small"
                          color="info"
                          variant="outlined"
                        />
                      )}
                    </Box>
                  </TableCell>
                  <TableCell>
                    <Chip
                      label={`${font.usedOnPages.length} pages`}
                      size="small"
                      variant="outlined"
                    />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Paper>
      ) : (
        <Alert severity="info">No fonts detected in this document</Alert>
      )}
    </Box>
  );
}
