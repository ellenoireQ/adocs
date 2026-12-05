'use client';

import { useRef, useState } from 'react';
import { Box, Button, Typography, Paper, Stack } from '@mui/material';
import { Newspaper as ArticleOutlined, PenLine as BorderColorOutlined, ScanSearch as ManageSearch, FileUp as UploadFile, FileText } from 'lucide-react';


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
    { label: 'Read', icon: <ArticleOutlined size={18}  strokeWidth={1.75}/> },
    { label: 'Annotate', icon: <BorderColorOutlined size={18}  strokeWidth={1.75}/> },
    { label: 'Inspect', icon: <ManageSearch size={18}  strokeWidth={1.75}/> },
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
          maxWidth: 1000,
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
              Open a PDF to edit
            </Typography>
            <Typography
              variant="body1"
              color="text.secondary"
              sx={{ mt: 2, maxWidth: 420, lineHeight: 1.7 }}
            >
              Read pages, add signatures, reorganize, or inspect a PDF in one workspace.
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
            minHeight: 360,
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
            boxShadow: '0 16px 40px rgba(0, 0, 0, 0.06)',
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
                borderColor: dragActive ? 'primary.main' : 'primary.light',
                borderRadius: 1.5,
                color: 'primary.main',
                bgcolor: 'action.selected',
                transition: 'border-color 160ms ease',
              }}
            >
              <FileText size={24} strokeWidth={1.8} aria-hidden="true" />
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
              startIcon={<UploadFile  size={18} strokeWidth={1.75}/>}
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
