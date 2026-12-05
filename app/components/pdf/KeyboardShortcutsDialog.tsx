'use client';

import {
  Dialog,
  DialogTitle,
  DialogContent,
  IconButton,
  Typography,
  Box,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  Chip,
} from '@mui/material';
import { X as CloseIcon } from 'lucide-react';

interface KeyboardShortcutsDialogProps {
  open: boolean;
  onClose: () => void;
}

interface ShortcutGroup {
  title: string;
  shortcuts: Array<{
    keys: string[];
    description: string;
  }>;
}

const shortcutGroups: ShortcutGroup[] = [
  {
    title: 'Navigation',
    shortcuts: [
      { keys: ['→', '↓', 'Page Down'], description: 'Next page' },
      { keys: ['←', '↑', 'Page Up'], description: 'Previous page' },
      { keys: ['Home'], description: 'First page' },
      { keys: ['End'], description: 'Last page' },
    ],
  },
  {
    title: 'Zoom',
    shortcuts: [
      { keys: ['Ctrl', '+'], description: 'Zoom in' },
      { keys: ['Ctrl', '-'], description: 'Zoom out' },
    ],
  },
  {
    title: 'Rotation',
    shortcuts: [
      { keys: ['Ctrl', 'R'], description: 'Rotate clockwise' },
      { keys: ['Ctrl', 'Shift', 'R'], description: 'Rotate counter-clockwise' },
    ],
  },
  {
    title: 'UI Controls',
    shortcuts: [
      { keys: ['Ctrl', 'T'], description: 'Toggle thumbnail sidebar' },
      { keys: ['Esc'], description: 'Close document' },
    ],
  },
];

export default function KeyboardShortcutsDialog({ open, onClose }: KeyboardShortcutsDialogProps) {
  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="md"
      fullWidth
      slotProps={{
        paper: {
          sx: { minHeight: 400 },
        },
      }}
    >
      <DialogTitle sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
        <Typography variant="h6" component="div" sx={{ flexGrow: 1 }}>
          Keyboard Shortcuts
        </Typography>
        <IconButton onClick={onClose} size="small">
          <CloseIcon  size={18} strokeWidth={1.75}/>
        </IconButton>
      </DialogTitle>

      <DialogContent dividers>
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
          {shortcutGroups.map((group) => (
            <Box key={group.title}>
              <Typography variant="subtitle1" sx={{ fontWeight: 'bold' }} gutterBottom>
                {group.title}
              </Typography>
              <TableContainer component={Paper} variant="outlined">
                <Table size="small">
                  <TableBody>
                    {group.shortcuts.map((shortcut, index) => (
                      <TableRow key={index}>
                        <TableCell sx={{ width: '40%' }}>
                          <Box sx={{ display: 'flex', gap: 0.5, flexWrap: 'wrap' }}>
                            {shortcut.keys.map((key, keyIndex) => (
                              <Box key={keyIndex} sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                                <Chip
                                  label={key}
                                  size="small"
                                  sx={{
                                    fontFamily: 'monospace',
                                    fontWeight: 'bold',
                                    bgcolor: 'grey.200',
                                    minWidth: 40,
                                  }}
                                />
                                {keyIndex < shortcut.keys.length - 1 && (
                                  <Typography variant="body2" color="text.secondary">
                                    +
                                  </Typography>
                                )}
                              </Box>
                            ))}
                          </Box>
                        </TableCell>
                        <TableCell>
                          <Typography variant="body2">{shortcut.description}</Typography>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            </Box>
          ))}
        </Box>
      </DialogContent>
    </Dialog>
  );
}
