'use client';

import { useState } from 'react';
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Dialog,
  DialogContent,
  DialogTitle,
  FormControl,
  FormControlLabel,
  FormLabel,
  IconButton,
  Paper,
  Radio,
  RadioGroup,
  Stack,
  Tab,
  Tabs,
  TextField,
  Tooltip,
  Typography,
} from '@mui/material';
import { usePDF } from '../../context/PDFContext';
import { usePDFEditor } from '../../context/PDFEditorContext';
import { useAnnotations } from "../../context/AnnotationContext";
import type { PDFCompressionProfile } from '../../lib/pdf-api';
import { compressPDFWithAPI } from '../../lib/pdf-api';
import {
  createPDFBlob,
  getPDFFileError,
  mergePDFs,
  splitPDF,
} from '../../lib/pdf-tools';
import { ArrowDown as ArrowDownward, ArrowUp as ArrowUpward, X as Close, Download as DownloadOutlined, FileUp as UploadFile } from 'lucide-react';

type PDFOperation = 'merge' | 'split' | 'compress';

interface PDFOperationsDialogProps {
  open: boolean;
  onClose: () => void;
}

interface PDFOperationResult {
  fileName: string;
  blob: Blob;
  originalSize?: number;
  pageRange?: string;
}

const operationLabels: Record<PDFOperation, string> = {
  merge: 'Merge',
  split: 'Split',
  compress: 'Compress',
};

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function safeFileStem(fileName: string): string {
  return fileName
    .replace(/\.pdf$/i, '')
    .replace(/[^A-Za-z0-9._-]+/g, '_')
    .replace(/^[_ .-]+|[_ .-]+$/g, '') || 'document';
}

function downloadResult(result: PDFOperationResult): void {
  const objectUrl = URL.createObjectURL(result.blob);
  const link = window.document.createElement('a');
  link.href = objectUrl;
  link.download = result.fileName;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
}

export default function PDFOperationsDialog({
  open,
  onClose,
}: PDFOperationsDialogProps) {
  const { document } = usePDF();
  const { exportPDF, hasUnsavedChanges } = usePDFEditor();
  const { annotations } = useAnnotations();
  const [activeOperation, setActiveOperation] = useState<PDFOperation>('merge');
  const [additionalFiles, setAdditionalFiles] = useState<File[]>([]);
  const [pageRanges, setPageRanges] = useState('');
  const [compressionProfile, setCompressionProfile] =
    useState<PDFCompressionProfile>('balanced');
  const [results, setResults] = useState<PDFOperationResult[]>([]);
  const [error, setError] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);

  const resetOutcome = () => {
    setError('');
    setResults([]);
  };

  const getCurrentPDFFile = async (): Promise<File> => {
    if (!document?.file) {
      throw new Error('No PDF is open in the editor.');
    }

    if (!hasUnsavedChanges && annotations.length === 0) return document.file;

    const originalBytes = new Uint8Array(await document.file.arrayBuffer());
    const editedBytes = await exportPDF(originalBytes, annotations);
    const editedBlob = createPDFBlob(editedBytes);
    return new File([editedBlob], document.file.name, { type: 'application/pdf' });
  };

  const handleAdditionalFiles = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.currentTarget.files ?? []);
    event.currentTarget.value = '';
    if (files.length === 0) return;

    const allFiles = [...additionalFiles, ...files];
    if (allFiles.length > 9) {
      setAdditionalFiles([]);
      setError('You can merge up to 10 PDFs, including the open document.');
      return;
    }
    for (const file of files) {
      const fileError = getPDFFileError(file);
      if (fileError) {
        setAdditionalFiles([]);
        setError(fileError);
        return;
      }
    }

    setAdditionalFiles(allFiles);
    resetOutcome();
  };

  const handleMerge = async () => {
    setError('');
    setResults([]);
    setIsProcessing(true);
    try {
      const currentFile = await getCurrentPDFFile();
      const files = [currentFile, ...additionalFiles];
      const bytes = await mergePDFs(files);
      setResults([
        {
          fileName: `${safeFileStem(document?.fileName ?? 'document')}_merged.pdf`,
          blob: createPDFBlob(bytes),
          originalSize: files.reduce((total, file) => total + file.size, 0),
        },
      ]);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Failed to merge the PDFs.');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleSplit = async () => {
    setError('');
    setResults([]);
    setIsProcessing(true);
    try {
      const currentFile = await getCurrentPDFFile();
      const outputs = await splitPDF(currentFile, pageRanges);
      const stem = safeFileStem(document?.fileName ?? 'document');
      setResults(
        outputs.map(({ range, bytes }) => ({
          fileName: `${stem}_pages_${range}.pdf`,
          blob: createPDFBlob(bytes),
          pageRange: range,
        })),
      );
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Failed to split the PDF.');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleCompress = async () => {
    setError('');
    setResults([]);
    setIsProcessing(true);
    try {
      const currentFile = await getCurrentPDFFile();
      const blob = await compressPDFWithAPI(currentFile, compressionProfile);
      setResults([
        {
          fileName: `${safeFileStem(document?.fileName ?? 'document')}_compressed.pdf`,
          blob,
          originalSize: currentFile.size,
        },
      ]);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Failed to compress the PDF.');
    } finally {
      setIsProcessing(false);
    }
  };

  const moveFile = (index: number, direction: -1 | 1) => {
    setAdditionalFiles((current) => {
      const target = index + direction;
      if (target < 0 || target >= current.length) return current;
      const next = [...current];
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
    resetOutcome();
  };

  const removeFile = (index: number) => {
    setAdditionalFiles((current) => current.filter((_, fileIndex) => fileIndex !== index));
    resetOutcome();
  };

  const handleOperationChange = (_event: React.SyntheticEvent, value: PDFOperation) => {
    setActiveOperation(value);
    resetOutcome();
  };

  const readyToProcess =
    activeOperation === 'merge'
      ? additionalFiles.length > 0
      : activeOperation === 'split'
        ? Boolean(pageRanges.trim())
        : Boolean(document?.file);

  return (
    <Dialog
      open={open}
      onClose={isProcessing ? undefined : onClose}
      fullWidth
      maxWidth="sm"
      aria-labelledby="pdf-operations-title"
    >
      <DialogTitle
        id="pdf-operations-title"
        sx={{ display: 'flex', alignItems: 'center', gap: 1, pr: 1 }}
      >
        <Box sx={{ flex: 1, minWidth: 0 }}>
          PDF operations
          <Typography variant="caption" color="text.secondary" noWrap sx={{ display: 'block' }}>
            {document?.fileName}
          </Typography>
        </Box>
        <IconButton
          aria-label="Close PDF operations"
          onClick={onClose}
          disabled={isProcessing}
          size="small"
        >
          <Close size={18}  strokeWidth={1.75}/>
        </IconButton>
      </DialogTitle>

      <DialogContent dividers sx={{ p: 0 }}>
        <Tabs
          value={activeOperation}
          onChange={handleOperationChange}
          variant="fullWidth"
          aria-label="PDF operations"
          sx={{ borderBottom: 1, borderColor: 'divider' }}
        >
          {(Object.keys(operationLabels) as PDFOperation[]).map((operation) => (
            <Tab
              key={operation}
              value={operation}
              label={operationLabels[operation]}
              disabled={isProcessing}
            />
          ))}
        </Tabs>

        <Box sx={{ p: { xs: 2, sm: 3 } }}>
          {activeOperation === 'merge' && (
            <Stack spacing={2}>
              <Box>
                <Typography component="h2" variant="subtitle1" sx={{ fontWeight: 600 }}>
                  Merge the open PDF with other files
                </Typography>
                <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                  The open document comes first. Add up to 9 more PDFs and arrange their order.
                </Typography>
              </Box>

              <Paper variant="outlined" sx={{ p: 1.5 }}>
                <Typography variant="body2" sx={{ fontWeight: 600, overflowWrap: 'anywhere' }}>
                  1. {document?.fileName}
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  Open document
                </Typography>
              </Paper>

              <Button
                component="label"
                variant="outlined"
                startIcon={<UploadFile  size={18} strokeWidth={1.75}/>}
                disabled={isProcessing}
                sx={{ alignSelf: 'flex-start', minHeight: 40 }}
              >
                Add PDFs
                <input
                  hidden
                  multiple
                  type="file"
                  accept=".pdf,application/pdf"
                  aria-label="Add PDFs to merge"
                  onChange={handleAdditionalFiles}
                />
              </Button>

              {additionalFiles.map((file, index) => (
                <Paper
                  variant="outlined"
                  key={`${file.name}-${file.lastModified}-${index}`}
                  sx={{ p: 1.25, display: 'flex', alignItems: 'center', gap: 0.5 }}
                >
                  <Box sx={{ flex: 1, minWidth: 0 }}>
                    <Typography variant="body2" sx={{ overflowWrap: 'anywhere' }}>
                      {index + 2}. {file.name}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      {formatFileSize(file.size)}
                    </Typography>
                  </Box>
                  <Tooltip title="Move up">
                    <span>
                      <IconButton
                        aria-label={`Move ${file.name} up`}
                        size="small"
                        disabled={index === 0 || isProcessing}
                        onClick={() => moveFile(index, -1)}
                      >
                        <ArrowUpward size={18}  strokeWidth={1.75}/>
                      </IconButton>
                    </span>
                  </Tooltip>
                  <Tooltip title="Move down">
                    <span>
                      <IconButton
                        aria-label={`Move ${file.name} down`}
                        size="small"
                        disabled={index === additionalFiles.length - 1 || isProcessing}
                        onClick={() => moveFile(index, 1)}
                      >
                        <ArrowDownward size={18}  strokeWidth={1.75}/>
                      </IconButton>
                    </span>
                  </Tooltip>
                  <Button
                    size="small"
                    aria-label={`Remove ${file.name}`}
                    disabled={isProcessing}
                    onClick={() => removeFile(index)}
                  >
                    Remove
                  </Button>
                </Paper>
              ))}

              <Button
                variant="contained"
                onClick={handleMerge}
                disabled={!readyToProcess || isProcessing}
                startIcon={isProcessing ? <CircularProgress size={18} color="inherit" /> : undefined}
                sx={{ alignSelf: 'flex-start', minHeight: 40 }}
              >
                {isProcessing ? 'Merging PDFs…' : 'Merge PDFs'}
              </Button>
            </Stack>
          )}

          {activeOperation === 'split' && (
            <Stack spacing={2}>
              <Box>
                <Typography component="h2" variant="subtitle1" sx={{ fontWeight: 600 }}>
                  Extract pages from the open PDF
                </Typography>
                <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                  Each comma-separated page or range becomes a separate PDF.
                </Typography>
              </Box>
              <TextField
                label="Page ranges"
                placeholder="1-3, 5, 7-9"
                value={pageRanges}
                onChange={(event) => {
                  setPageRanges(event.target.value);
                  resetOutcome();
                }}
                helperText="Example: 1-3, 5, 7-9 creates three PDF files."
                disabled={isProcessing}
                fullWidth
              />
              <Button
                variant="contained"
                onClick={handleSplit}
                disabled={!readyToProcess || isProcessing}
                startIcon={isProcessing ? <CircularProgress size={18} color="inherit" /> : undefined}
                sx={{ alignSelf: 'flex-start', minHeight: 40 }}
              >
                {isProcessing ? 'Splitting PDF…' : 'Create PDFs'}
              </Button>
            </Stack>
          )}

          {activeOperation === 'compress' && (
            <Stack spacing={2}>
              <Box>
                <Typography component="h2" variant="subtitle1" sx={{ fontWeight: 600 }}>
                  Compress the open PDF
                </Typography>
                <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                  Re-encode eligible images and optimize the PDF structure. Text and vector content stay intact.
                </Typography>
              </Box>
              <FormControl>
                <FormLabel id="compression-profile-label">Compression level</FormLabel>
                <RadioGroup
                  aria-labelledby="compression-profile-label"
                  value={compressionProfile}
                  onChange={(event) => {
                    if (event.target.value === 'balanced' || event.target.value === 'strong') {
                      setCompressionProfile(event.target.value);
                      resetOutcome();
                    }
                  }}
                >
                  <FormControlLabel
                    value="balanced"
                    control={<Radio />}
                    label="Balanced — preserve more image detail"
                    disabled={isProcessing}
                  />
                  <FormControlLabel
                    value="strong"
                    control={<Radio />}
                    label="Smaller file — lower image resolution and quality"
                    disabled={isProcessing}
                  />
                </RadioGroup>
              </FormControl>
              <Alert severity="info">
                Compression runs on the PaperMind API. Files are processed in memory and are not stored.
              </Alert>
              <Button
                variant="contained"
                onClick={handleCompress}
                disabled={!readyToProcess || isProcessing}
                startIcon={isProcessing ? <CircularProgress size={18} color="inherit" /> : undefined}
                sx={{ alignSelf: 'flex-start', minHeight: 40 }}
              >
                {isProcessing ? 'Compressing PDF…' : 'Compress PDF'}
              </Button>
            </Stack>
          )}
        </Box>

        {error && <Alert severity="error" sx={{ mx: 3, mb: 2 }}>{error}</Alert>}

        {results.length > 0 && (
          <Box component="section" aria-labelledby="pdf-operation-results" sx={{ px: 3, pb: 3 }}>
            <Typography id="pdf-operation-results" component="h2" variant="subtitle1" sx={{ fontWeight: 600, mb: 1 }}>
              {activeOperation === 'split' ? 'PDF files are ready' : 'PDF is ready'}
            </Typography>
            <Stack spacing={1}>
              {results.map((result) => {
                const difference =
                  result.originalSize === undefined ? undefined : result.originalSize - result.blob.size;
                const sizeSummary =
                  difference === undefined
                    ? formatFileSize(result.blob.size)
                    : difference > 0
                      ? `${formatFileSize(result.blob.size)} · ${formatFileSize(difference)} smaller`
                      : difference < 0
                        ? `${formatFileSize(result.blob.size)} · ${formatFileSize(-difference)} larger`
                        : `${formatFileSize(result.blob.size)} · no size change`;

                return (
                  <Stack
                    key={result.fileName}
                    direction={{ xs: 'column', sm: 'row' }}
                    spacing={1}
                    sx={{
                      alignItems: { sm: 'center' },
                      justifyContent: 'space-between',
                      borderTop: 1,
                      borderColor: 'divider',
                      pt: 1.25,
                    }}
                  >
                    <Box sx={{ minWidth: 0 }}>
                      <Typography variant="body2" sx={{ fontWeight: 600, overflowWrap: 'anywhere' }}>
                        {result.fileName}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        {result.pageRange ? `Pages ${result.pageRange} · ` : ''}
                        {sizeSummary}
                      </Typography>
                    </Box>
                    <Button
                      variant="outlined"
                      size="small"
                      startIcon={<DownloadOutlined  size={18} strokeWidth={1.75}/>}
                      onClick={() => downloadResult(result)}
                      sx={{ flexShrink: 0, minHeight: 40 }}
                    >
                      Download
                    </Button>
                  </Stack>
                );
              })}
            </Stack>
          </Box>
        )}
      </DialogContent>
    </Dialog>
  );
}
