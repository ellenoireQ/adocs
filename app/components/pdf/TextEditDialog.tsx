'use client';

import { useState } from 'react';
import {
  Alert,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { editPDFTextWithAPI } from '../../lib/pdf-api';

interface TextEditDialogProps {
  file: File;
  pageNumber: number;
  originalText: string;
  onClose: () => void;
  onApplied: (file: File, fits: boolean) => void;
}

export default function TextEditDialog({
  file,
  pageNumber,
  originalText,
  onClose,
  onApplied,
}: TextEditDialogProps) {
  const [value, setValue] = useState(originalText);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleApply = async () => {
    setIsSaving(true);
    setError(null);
    try {
      const { blob, fits } = await editPDFTextWithAPI(file, pageNumber, originalText, value);
      const edited = new File([blob], file.name.replace(/\.pdf$/i, '_edited.pdf'), {
        type: 'application/pdf',
      });
      onApplied(edited, fits);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to edit text.');
      setIsSaving(false);
    }
  };

  return (
    <Dialog open onClose={isSaving ? undefined : onClose} fullWidth maxWidth="sm">
      <DialogTitle>Edit teks PDF</DialogTitle>
      <DialogContent>
        <Stack spacing={2} sx={{ pt: 1 }}>
          <Typography variant="body2" color="text.secondary">
            Teks asli di halaman {pageNumber} akan diganti. Dokumen dimuat ulang setelah disimpan,
            sehingga anotasi dan perubahan halaman yang belum diekspor akan hilang.
          </Typography>
          <TextField
            label="Teks"
            value={value}
            onChange={(event) => setValue(event.target.value)}
            multiline
            minRows={2}
            fullWidth
            autoFocus
            disabled={isSaving}
          />
          {error && <Alert severity="error">{error}</Alert>}
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose} disabled={isSaving}>Batal</Button>
        <Button
          variant="contained"
          onClick={handleApply}
          disabled={isSaving || value === originalText || value.length === 0}
        >
          {isSaving ? 'Menyimpan...' : 'Terapkan'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
