'use client';

import { useRef, useState } from 'react';
import { Box, Button, Typography, Paper, Stack } from '@mui/material';
import {
  ArticleOutlined,
  BorderColorOutlined,
  Description,
  ManageSearch,
  UploadFile,
} from '@mui/icons-material';

interface PDFUploaderProps {
  onFileSelect: (file: File) => void;
  isLoading?: boolean;
  title?: string;
  description?: string;
  helperText?: string;
  showFeatures?: boolean;
}

export default function PDFUploader({
  onFileSelect,
  isLoading,
  title,
  description,
  helperText,
  showFeatures = true,
}: PDFUploaderProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [dragActive, setDragActive] = useState(false);

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file && file.type === 'application/pdf') {
      onFileSelect(file);
    }
  };

  const handleClick = () => {
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
    fileInputRef.current?.click();
  };

  const handleDrop = (event: React.DragEvent) => {
    event.preventDefault();
    setDragActive(false);
    const file = event.dataTransfer.files?.[0];
    if (file && file.type === 'application/pdf') {
      onFileSelect(file);
    }
  };

  const handleDragOver = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
  };

  const features = [
    { label: 'Read', icon: <ArticleOutlined fontSize="small" /> },
    { label: 'Annotate', icon: <BorderColorOutlined fontSize="small" /> },
    { label: 'Inspect', icon: <ManageSearch fontSize="small" /> },
  ];

  return (
    <Box
      sx={{
        flex: 1,
        display: 'grid',
        placeItems: 'center',
        p: { xs: 2.5, sm: 4, md: 6 },
        overflow: 'auto',
      }}
    >
      <Box
        sx={{
          width: '100%',
          maxWidth: 1040,
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', md: 'minmax(0, 1fr) minmax(320px, 0.82fr)' },
          alignItems: 'center',
          gap: { xs: 5, md: 8 },
        }}
      >
        <Stack spacing={3}>
          <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
            <Box sx={{ width: 20, height: 1, bgcolor: 'primary.main' }} />
            <Typography
              variant="overline"
              sx={{ color: 'text.secondary', letterSpacing: '0.12em', lineHeight: 1 }}
            >
              PaperMind / PDF workspace
            </Typography>
          </Stack>

          <Box>
            <Typography
              component="h1"
              variant="h1"
              sx={{
                maxWidth: 520,
                fontSize: { xs: '2.25rem', sm: '3rem' },
                lineHeight: 1.08,
              }}
            >
              A closer look at every PDF.
            </Typography>
            <Typography
              variant="body1"
              color="text.secondary"
              sx={{ mt: 2, maxWidth: 420, lineHeight: 1.7 }}
            >
              Read, annotate, and inspect a document in one focused workspace.
            </Typography>
          </Box>

          {showFeatures && (
            <Stack
              direction="row"
              spacing={{ xs: 2, sm: 3 }}
              useFlexGap
              sx={{ pt: 1, flexWrap: 'wrap' }}
            >
              {features.map(({ label, icon }) => (
                <Stack key={label} direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                  <Box sx={{ display: 'flex', color: 'text.secondary' }}>{icon}</Box>
                  <Typography variant="body2" sx={{ fontWeight: 500 }}>
                    {label}
                  </Typography>
                </Stack>
              ))}
            </Stack>
          )}
        </Stack>

        <Paper
          onDrop={handleDrop}
          onDragOver={handleDragOver}
          onDragEnter={(event) => {
            event.preventDefault();
            setDragActive(true);
          }}
          onDragLeave={(event) => {
            const nextTarget = event.relatedTarget;
            if (!(nextTarget instanceof Node) || !event.currentTarget.contains(nextTarget)) {
              setDragActive(false);
            }
          }}
          variant="outlined"
          sx={{
            p: { xs: 3, sm: 4 },
            minHeight: 320,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            textAlign: 'center',
            borderStyle: 'dashed',
            borderWidth: dragActive ? 2 : 1,
            borderColor: dragActive ? 'primary.main' : 'divider',
            bgcolor: dragActive ? 'action.selected' : 'background.paper',
            borderRadius: 2,
            transition: 'border-color 160ms ease, background-color 160ms ease',
          }}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept="application/pdf"
            onChange={handleFileChange}
            style={{ display: 'none' }}
          />

          <Stack spacing={2} sx={{ alignItems: 'center' }}>
            <Box
              sx={{
                width: 52,
                height: 52,
                display: 'grid',
                placeItems: 'center',
                border: 1,
                borderColor: dragActive ? 'primary.main' : 'divider',
                borderRadius: 1.5,
                color: 'text.primary',
                transition: 'border-color 160ms ease',
              }}
            >
              <Description />
            </Box>

            <Box>
              <Typography variant="subtitle1" component="h2" sx={{ fontWeight: 600 }}>
                {isLoading ? 'Opening your document' : title ?? 'Drop a PDF to get started'}
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mt: 0.75 }}>
                {description ?? 'Or choose a file from your device'}
              </Typography>
            </Box>

            <Button
              variant="contained"
              startIcon={<UploadFile />}
              disabled={isLoading}
              onClick={handleClick}
              sx={{ minWidth: 156, minHeight: 42, mt: 0.5 }}
            >
              {isLoading ? 'Opening…' : 'Choose a PDF'}
            </Button>

            <Typography variant="caption" color="text.secondary">
              {helperText ?? 'PDF files · Up to 100 MB'}
            </Typography>
          </Stack>
        </Paper>
      </Box>
    </Box>
  );
}
