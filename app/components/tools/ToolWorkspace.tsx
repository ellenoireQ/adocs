'use client';

import Link from 'next/link';
import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { Alert, Box, Button, Container, IconButton, Paper, Stack, TextField, Typography, MenuItem } from '@mui/material';
import { ArrowLeft, Download, FileUp, Play, X } from 'lucide-react';

import { getPDFFileError, createPDFBlob, mergePDFs, splitPDF } from '../../lib/pdf-tools';
import { runPDFToolWithAPI } from '../../lib/tools-api';
import { useI18n } from '../../lib/i18n/I18nProvider';
import { getToolBySlug, type ToolDefinition, type ToolField } from '../../lib/tool-catalog';

const ICON_SIZE = 18;
const ICON_STROKE = 1.75;

interface ToolResult {
  name: string;
  blob: Blob;
}

function initialValues(fields: ToolField[]): Record<string, string> {
  return Object.fromEntries(
    fields.map((field) => [field.name, 'defaultValue' in field ? String(field.defaultValue) : '']),
  );
}

function downloadBlob(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = name;
  anchor.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function toErrorMessage(cause: unknown, fallback: string): string {
  return cause instanceof Error ? cause.message : fallback;
}

// Tool definitions contain icon components, so they are resolved here on the client
// instead of being passed from a server component.
// `embedded` hides the page-level back link (used inside the editor dialog).
// `initialFile` pre-fills the file input, e.g. with the PDF open in the editor.
export default function ToolWorkspace({
  slug,
  embedded = false,
  initialFile = null,
}: {
  slug: string;
  embedded?: boolean;
  initialFile?: File | null;
}) {
  const tool = getToolBySlug(slug);
  if (!tool) return null;
  return <ToolWorkspaceContent tool={tool} embedded={embedded} initialFile={initialFile} />;
}

function ToolWorkspaceContent({
  tool,
  embedded,
  initialFile,
}: {
  tool: ToolDefinition;
  embedded: boolean;
  initialFile: File | null;
}) {
  const { t } = useI18n();
  const multiple = tool.runner.type === 'api' ? tool.runner.multiple : true;
  const accept = tool.runner.type === 'api' ? tool.runner.accept : 'application/pdf,.pdf';

  const [files, setFiles] = useState<File[]>(() => (initialFile ? [initialFile] : []));
  const [values, setValues] = useState<Record<string, string>>(() => initialValues(tool.fields));
  const [isRunning, setIsRunning] = useState(false);
  const [error, setError] = useState('');
  const [results, setResults] = useState<ToolResult[]>([]);
  const resultsRef = useRef<HTMLDivElement>(null);
  const submitRef = useRef<HTMLButtonElement>(null);

  // Bring the download card into view; inside a dialog the card sits below the fold.
  useEffect(() => {
    if (results.length > 0) resultsRef.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }, [results]);

  // Adding files pushes the Run button down; keep it reachable on short screens.
  useEffect(() => {
    if (files.length > 0) submitRef.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }, [files.length]);

  const handleFiles = (event: ChangeEvent<HTMLInputElement>) => {
    const selected = Array.from(event.target.files ?? []);
    event.target.value = '';
    // Cancelling the file picker reports no files; keep the current selection.
    if (selected.length === 0) return;
    setResults([]);
    setError('');
    setFiles(multiple ? [...files, ...selected] : selected.slice(0, 1));
  };

  const removeFile = (index: number) => {
    setFiles(files.filter((_, position) => position !== index));
    setResults([]);
  };

  const validate = (): string => {
    if (files.length === 0) return t('tools.addFileFirst');
    const isSplit = tool.runner.type === 'client' && Boolean(values.ranges?.trim());
    if (tool.runner.type === 'client' && !isSplit && files.length < 2) {
      return t('tools.addTwoFiles');
    }
    if (isSplit && files.length > 1) {
      return t('tools.splitOneFile');
    }
    if (tool.runner.type === 'api' && tool.runner.accept === 'application/pdf,.pdf') {
      const fileError = getPDFFileError(files[0]);
      if (fileError) return fileError;
    }
    for (const field of tool.fields) {
      const value = values[field.name] ?? '';
      if (field.kind === 'password' && field.required && value.length < 4) {
        return t('tools.passwordShort');
      }
      const isRequired = field.kind === 'number' || ('required' in field && field.required === true);
      if (field.kind !== 'select' && isRequired && !value.trim()) {
        return t('tools.fieldRequired', { label: field.label });
      }
    }
    return '';
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const validationError = validate();
    if (validationError) {
      setError(validationError);
      return;
    }

    setIsRunning(true);
    setError('');
    setResults([]);
    try {
      if (tool.runner.type === 'client') {
        if (!values.ranges?.trim()) {
          const bytes = await mergePDFs(files);
          setResults([{ name: 'merged.pdf', blob: createPDFBlob(bytes) }]);
        } else {
          const outputs = await splitPDF(files[0], values.ranges);
          setResults(
            outputs.map((output, index) => ({
              name: `split-${index + 1}.pdf`,
              blob: createPDFBlob(output.bytes),
            })),
          );
        }
      } else {
        const output = await runPDFToolWithAPI(tool.runner.endpoint, files, values, tool.slug);
        setResults([{ name: output.fileName, blob: output.blob }]);
      }
    } catch (cause) {
      setError(toErrorMessage(cause, t('tools.genericError')));
    } finally {
      setIsRunning(false);
    }
  };

  const renderField = (field: ToolField) => {
    if (field.kind === 'select') {
      return (
        <TextField
          key={field.name}
          select
          label={field.label}
          value={values[field.name]}
          onChange={(event) => setValues({ ...values, [field.name]: event.target.value })}
          fullWidth
        >
          {field.options.map((option) => (
            <MenuItem key={option.value} value={option.value}>
              {option.label}
            </MenuItem>
          ))}
        </TextField>
      );
    }
    if (field.kind === 'number') {
      return (
        <TextField
          key={field.name}
          type="number"
          label={field.label}
          value={values[field.name]}
          onChange={(event) => setValues({ ...values, [field.name]: event.target.value })}
          slotProps={{ htmlInput: { min: field.min, max: field.max, step: field.step ?? 1 } }}
          fullWidth
        />
      );
    }
    return (
      <TextField
        key={field.name}
        type={field.kind === 'password' ? 'password' : 'text'}
        label={field.label}
        value={values[field.name]}
        onChange={(event) => setValues({ ...values, [field.name]: event.target.value })}
        helperText={field.helperText}
        required={'required' in field && field.required === true}
        slotProps={{ htmlInput: { maxLength: field.kind === 'text' ? field.maxLength : undefined } }}
        fullWidth
        autoComplete={field.kind === 'password' ? 'new-password' : 'off'}
      />
    );
  };

  const Icon = tool.icon;

  return (
    <Container
      maxWidth={embedded ? false : 'sm'}
      disableGutters={embedded}
      sx={{ py: embedded ? 0 : 6, ...(embedded ? {} : {
            flexGrow: 1,
            minHeight: 0,
            overflowY: 'auto',
            scrollbarWidth: 'none',
            '&::-webkit-scrollbar': { display: 'none' },
          }) }}
    >
      <Stack spacing={3}>
        {!embedded && (
          <Button component={Link} href="/workspace" startIcon={<ArrowLeft size={ICON_SIZE} strokeWidth={ICON_STROKE} />} sx={{ alignSelf: 'flex-start' }}>
            {t('tools.back')}
          </Button>
        )}

        {!embedded && (
          <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
            <Icon size={28} strokeWidth={ICON_STROKE} aria-hidden="true" />
            <Typography component="h1" variant="h4" sx={{ fontWeight: 700 }}>
              {tool.title}
            </Typography>
          </Stack>
        )}
        <Typography color="text.secondary">{tool.description}</Typography>

        <Paper
          variant={embedded ? 'elevation' : 'outlined'}
          elevation={0}
          component="form"
          onSubmit={handleSubmit}
          sx={{ p: embedded ? 0 : 3, borderRadius: 1.5 }}
        >
          <Stack spacing={2.5}>
            <Box>
              <Button
                component="label"
                variant="outlined"
                startIcon={<FileUp size={ICON_SIZE} strokeWidth={ICON_STROKE} />}
              >
                {multiple ? t('tools.addFiles') : files.length ? t('tools.replaceFile') : t('tools.chooseFile')}
                <input hidden type="file" accept={accept} multiple={multiple} onChange={handleFiles} />
              </Button>
            </Box>

            {files.length > 0 && (
              <Stack spacing={1}>
                {files.map((file, index) => (
                  <Stack key={`${file.name}-${index}`} direction="row" spacing={1} sx={{ alignItems: 'center', justifyContent: 'space-between' }}>
                    <Typography variant="body2" noWrap>
                      {index + 1}. {file.name}
                    </Typography>
                    <IconButton
                      size="small"
                      aria-label={t('tools.remove', { name: file.name })}
                      onClick={() => removeFile(index)}
                    >
                      <X size={ICON_SIZE} strokeWidth={ICON_STROKE} aria-hidden="true" />
                    </IconButton>
                  </Stack>
                ))}
              </Stack>
            )}

            {tool.fields.map(renderField)}

            {error && <Alert severity="error">{error}</Alert>}

            <Stack
              direction={embedded ? 'row' : 'column'}
              spacing={2}
              sx={{ alignItems: embedded ? 'center' : 'stretch', justifyContent: 'space-between' }}
            >
              <Typography variant="caption" color="text.secondary" sx={{ flex: 1 }}>
                {tool.outputNote}
              </Typography>
              <Button
                ref={submitRef}
                type="submit"
                variant="contained"
                disabled={isRunning}
                startIcon={<Play size={ICON_SIZE} strokeWidth={ICON_STROKE} />}
                sx={{ flexShrink: 0, minWidth: embedded ? 132 : undefined }}
              >
                {isRunning ? t('tools.processing') : t('tools.run')}
              </Button>
            </Stack>
          </Stack>
        </Paper>

        {results.length > 0 && (
          <Paper ref={resultsRef} variant="outlined" sx={{ p: embedded ? 2 : 3, borderRadius: 1.5 }}>
            <Stack spacing={1.5}>
              {results.map((result) => (
                <Button
                  key={result.name}
                  variant="contained"
                  color="success"
                  startIcon={<Download size={ICON_SIZE} strokeWidth={ICON_STROKE} />}
                  onClick={() => downloadBlob(result.blob, result.name)}
                  sx={{ alignSelf: 'flex-start' }}
                >
                  {t('tools.download', { name: result.name })}
                </Button>
              ))}
            </Stack>
          </Paper>
        )}
      </Stack>
    </Container>
  );
}
