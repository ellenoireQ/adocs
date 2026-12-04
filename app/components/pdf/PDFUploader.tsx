'use client';

import { useRef } from 'react';
import { Box, Button, Typography, Paper, Stack } from '@mui/material';
import { Upload, Description } from '@mui/icons-material';

interface PDFUploaderProps {
  onFileSelect: (file: File) => void;
  isLoading?: boolean;
}

export default function PDFUploader({ onFileSelect, isLoading }: PDFUploaderProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file && file.type === 'application/pdf') {
      onFileSelect(file);
    }
  };

  const handleClick = () => {
    fileInputRef.current?.click();
  };

  const handleDrop = (event: React.DragEvent) => {
    event.preventDefault();
    const file = event.dataTransfer.files?.[0];
    if (file && file.type === 'application/pdf') {
      onFileSelect(file);
    }
  };

  const handleDragOver = (event: React.DragEvent) => {
    event.preventDefault();
  };

  return (
    <Box
      sx={{
        flex: 1,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        p: 3,
      }}
    >
      <Paper
        onDrop={handleDrop}
        onDragOver={handleDragOver}
        sx={{
          p: 6,
          maxWidth: 600,
          width: '100%',
          textAlign: 'center',
          border: '2px dashed',
          borderColor: 'divider',
          bgcolor: 'background.default',
          cursor: 'pointer',
          transition: 'all 0.2s',
          '&:hover': {
            borderColor: 'primary.main',
            bgcolor: 'action.hover',
          },
        }}
        onClick={handleClick}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept="application/pdf"
          onChange={handleFileChange}
          style={{ display: 'none' }}
        />

        <Stack spacing={3} sx={{ alignItems: 'center' }}>
          <Description sx={{ fontSize: 80, opacity: 0.3 }} />
          
          <Typography variant="h5" component="h2">
            {isLoading ? 'Loading PDF...' : 'Open PDF Document'}
          </Typography>
          
          <Typography variant="body2" color="text.secondary">
            Drag and drop a PDF file here, or click to browse
          </Typography>

          <Button
            variant="contained"
            size="large"
            startIcon={<Upload />}
            disabled={isLoading}
          >
            Choose File
          </Button>

          <Typography variant="caption" color="text.secondary">
            Supports PDF files up to 100MB
          </Typography>
        </Stack>
      </Paper>
    </Box>
  );
}
