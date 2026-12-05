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
  Chip,
  CircularProgress,
  Alert,
} from '@mui/material';
import { usePDF } from '@/app/context/PDFContext';
import { usePDFInspector } from '@/app/context/PDFInspectorContext';
import { FileText as DescriptionIcon, CircleCheck as CheckCircleIcon, CircleX as CancelIcon } from 'lucide-react';

export default function MetadataPanel() {
  const { document } = usePDF();
  const requestedDocument = useRef<typeof document>(null);
  const {
    metadata,
    isLoading,
    error,
    apiInspection,
    apiInspectionStatus,
    extractMetadata,
  } = usePDFInspector();

  useEffect(() => {
    if (
      document &&
      requestedDocument.current !== document &&
      !metadata &&
      !isLoading &&
      !apiInspection &&
      apiInspectionStatus !== 'loading'
    ) {
      requestedDocument.current = document;
      extractMetadata(document.proxy, document.fileName, document.fileSize);
    }
  }, [document, metadata, isLoading, apiInspection, apiInspectionStatus, extractMetadata]);

  if (!document) {
    return (
      <Box sx={{ p: 2 }}>
        <Alert severity="info">No document loaded</Alert>
      </Box>
    );
  }

  if (isLoading || (apiInspectionStatus === 'loading' && !metadata)) {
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

  if (!metadata) {
    return null;
  }

  const formatDate = (date: Date | string | undefined) => {
    if (!date) return 'N/A';
    try {
      return new Date(date).toLocaleString();
    } catch {
      return String(date);
    }
  };

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(2)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  };

  return (
    <Box sx={{ p: 2 }}>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
        <DescriptionIcon  size={18} strokeWidth={1.75}/>
        <Typography variant="h6">Document Metadata</Typography>
      </Box>

      <Paper variant="outlined" sx={{ mb: 2 }}>
        <Table size="small">
          <TableBody>
            <TableRow>
              <TableCell sx={{ fontWeight: 'bold', width: '40%' }}>File Name</TableCell>
              <TableCell>{metadata.fileName}</TableCell>
            </TableRow>
            <TableRow>
              <TableCell sx={{ fontWeight: 'bold' }}>File Size</TableCell>
              <TableCell>{formatFileSize(metadata.fileSize)}</TableCell>
            </TableRow>
            <TableRow>
              <TableCell sx={{ fontWeight: 'bold' }}>PDF Version</TableCell>
              <TableCell>{metadata.pdfVersion}</TableCell>
            </TableRow>
            <TableRow>
              <TableCell sx={{ fontWeight: 'bold' }}>Page Count</TableCell>
              <TableCell>{metadata.pageCount}</TableCell>
            </TableRow>
          </TableBody>
        </Table>
      </Paper>

      <Typography variant="subtitle2" sx={{ fontWeight: 'bold', mb: 1 }}>
        Document Information
      </Typography>
      <Paper variant="outlined" sx={{ mb: 2 }}>
        <Table size="small">
          <TableBody>
            <TableRow>
              <TableCell sx={{ fontWeight: 'bold', width: '40%' }}>Title</TableCell>
              <TableCell>{metadata.title || 'N/A'}</TableCell>
            </TableRow>
            <TableRow>
              <TableCell sx={{ fontWeight: 'bold' }}>Author</TableCell>
              <TableCell>{metadata.author || 'N/A'}</TableCell>
            </TableRow>
            <TableRow>
              <TableCell sx={{ fontWeight: 'bold' }}>Subject</TableCell>
              <TableCell>{metadata.subject || 'N/A'}</TableCell>
            </TableRow>
            <TableRow>
              <TableCell sx={{ fontWeight: 'bold' }}>Keywords</TableCell>
              <TableCell>{metadata.keywords || 'N/A'}</TableCell>
            </TableRow>
            <TableRow>
              <TableCell sx={{ fontWeight: 'bold' }}>Creator</TableCell>
              <TableCell>{metadata.creator || 'N/A'}</TableCell>
            </TableRow>
            <TableRow>
              <TableCell sx={{ fontWeight: 'bold' }}>Producer</TableCell>
              <TableCell>{metadata.producer || 'N/A'}</TableCell>
            </TableRow>
            <TableRow>
              <TableCell sx={{ fontWeight: 'bold' }}>Creation Date</TableCell>
              <TableCell>{formatDate(metadata.creationDate)}</TableCell>
            </TableRow>
            <TableRow>
              <TableCell sx={{ fontWeight: 'bold' }}>Modification Date</TableCell>
              <TableCell>{formatDate(metadata.modificationDate)}</TableCell>
            </TableRow>
          </TableBody>
        </Table>
      </Paper>

      <Typography variant="subtitle2" sx={{ fontWeight: 'bold', mb: 1 }}>
        PDF Features
      </Typography>
      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
        <Chip
          icon={metadata.isEncrypted ? <CheckCircleIcon  size={18} strokeWidth={1.75}/> : <CancelIcon  size={18} strokeWidth={1.75}/>}
          label="Encrypted"
          color={metadata.isEncrypted ? 'error' : 'default'}
          size="small"
        />
        <Chip
          icon={metadata.isLinearized ? <CheckCircleIcon  size={18} strokeWidth={1.75}/> : <CancelIcon  size={18} strokeWidth={1.75}/>}
          label="Linearized"
          color={metadata.isLinearized ? 'success' : 'default'}
          size="small"
        />
        <Chip
          icon={metadata.hasAcroForm ? <CheckCircleIcon  size={18} strokeWidth={1.75}/> : <CancelIcon  size={18} strokeWidth={1.75}/>}
          label="Has Forms"
          color={metadata.hasAcroForm ? 'info' : 'default'}
          size="small"
        />
        <Chip
          icon={metadata.hasXFA ? <CheckCircleIcon  size={18} strokeWidth={1.75}/> : <CancelIcon  size={18} strokeWidth={1.75}/>}
          label="Has XFA"
          color={metadata.hasXFA ? 'warning' : 'default'}
          size="small"
        />
      </Box>
    </Box>
  );
}
