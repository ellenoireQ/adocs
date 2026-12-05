'use client';

import React, { useEffect } from 'react';
import {
  Box,
  Drawer,
  IconButton,
  Tooltip,
  Divider,
  Typography,
  Alert,
  Button,
  CircularProgress,
} from '@mui/material';

import MetadataPanel from './MetadataPanel';
import { usePDF } from '@/app/context/PDFContext';
import { usePDFInspector } from '@/app/context/PDFInspectorContext';
import { X as CloseIcon } from 'lucide-react';

interface PDFInspectorPanelProps {
  open: boolean;
  onClose: () => void;
}

export default function PDFInspectorPanel({ open, onClose }: PDFInspectorPanelProps) {
  const { document } = usePDF();
  const {
    apiInspectionStatus,
    apiInspectionError,
    inspectDocument,
  } = usePDFInspector();

  useEffect(() => {
    if (
      open &&
      document?.file &&
      apiInspectionStatus === 'idle'
    ) {
      void inspectDocument(document.file);
    }
  }, [open, document, apiInspectionStatus, inspectDocument]);

  return (
    <Drawer
      anchor="right"
      open={open}
      onClose={onClose}
      variant="persistent"
      sx={{
        width: { xs: '100%', sm: 360 },
        flexShrink: 0,
        '& .MuiDrawer-paper': {
          width: { xs: '100%', sm: 360 },
          boxSizing: 'border-box',
          borderLeft: 1,
          borderColor: 'divider',
          bgcolor: 'background.paper',
        },
      }}
    >
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          px: 2,
          pt: 2,
          pb: 1.25,
        }}
      >
        <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
          Inspect document
        </Typography>
        <Tooltip title="Close Inspector">
          <IconButton onClick={onClose} size="small" aria-label="Close inspector">
            <CloseIcon  size={18} strokeWidth={1.75}/>
          </IconButton>
        </Tooltip>
      </Box>

      <Divider />

      {apiInspectionStatus === 'loading' && (
        <Alert
          icon={<CircularProgress size={18} />}
          severity="info"
          sx={{ m: 1 }}
        >
          Inspecting document with Python...
        </Alert>
      )}
      {apiInspectionStatus === 'error' && (
        <Alert
          severity="warning"
          sx={{ m: 1 }}
          action={
            <Button
              color="inherit"
              size="small"
              onClick={() => document?.file && void inspectDocument(document.file)}
            >
              Retry
            </Button>
          }
        >
          Python API unavailable: {apiInspectionError}. Browser inspection is still available.
        </Alert>
      )}

      {open && (
        <Box sx={{ flex: 1, overflow: 'auto' }}>
          <MetadataPanel />
        </Box>
      )}
    </Drawer>
  );
}
