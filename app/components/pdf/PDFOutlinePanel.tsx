'use client';

import {
  Box,
  List,
  Typography,
  CircularProgress,
  Alert,
} from '@mui/material';
import { usePDF } from '../../context/PDFContext';
import { usePDFOutline } from '../../hooks/usePDFOutline';
import PDFOutlineItem from './PDFOutlineItem';

export default function PDFOutlinePanel() {
  const { document, goToPage } = usePDF();
  const { outline, isLoading, error, hasOutline, getDestinationPage } = usePDFOutline(
    document?.proxy || null
  );

  const handleNavigate = async (dest: string | unknown[] | null) => {
    if (!dest) return;
    
    const pageNumber = await getDestinationPage(dest);
    if (pageNumber) {
      goToPage(pageNumber);
    }
  };

  if (isLoading) {
    return (
      <Box
        sx={{
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          p: 3,
        }}
      >
        <CircularProgress size={24} />
      </Box>
    );
  }

  if (error) {
    return (
      <Box sx={{ p: 2 }}>
        <Alert severity="error" variant="outlined">
          {error}
        </Alert>
      </Box>
    );
  }

  if (!hasOutline) {
    return (
      <Box sx={{ p: 2 }}>
        <Typography variant="body2" color="text.secondary" align="center">
          This document has no outline
        </Typography>
      </Box>
    );
  }

  return (
    <List dense sx={{ width: '100%', bgcolor: 'background.paper' }}>
      {outline?.map((node, index) => (
        <PDFOutlineItem
          key={index}
          node={node}
          level={0}
          onNavigate={handleNavigate}
        />
      ))}
    </List>
  );
}
