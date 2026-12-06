'use client';

import { useState, useEffect } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  IconButton,
  TextField,
  Box,
  Typography,
  List,
  ListItemButton,
  ListItemText,
  CircularProgress,
  InputAdornment,
} from '@mui/material';
import { usePDF } from '../../context/PDFContext';
import { usePDFSearch } from '../../hooks/usePDFSearch';
import { X as CloseIcon, Search as SearchIcon, ChevronLeft as NavigateBefore, ChevronRight as NavigateNext } from 'lucide-react';

interface PDFSearchDialogProps {
  open: boolean;
  onClose: () => void;
}

export default function PDFSearchDialog({ open, onClose }: PDFSearchDialogProps) {
  const { document, goToPage } = usePDF();
  const {
    searchQuery,
    matches,
    currentMatchIndex,
    currentMatch,
    isSearching,
    search,
    nextMatch,
    previousMatch,
    clearSearch,
    hasMatches,
    matchCount,
  } = usePDFSearch(document?.proxy || null);

  const [inputValue, setInputValue] = useState('');
  const [prevOpen, setPrevOpen] = useState(open);

  // Reset input when the dialog closes (state adjusted during render, not in an effect).
  if (open !== prevOpen) {
    setPrevOpen(open);
    if (!open) {
      setInputValue('');
    }
  }

  useEffect(() => {
    if (!open) {
      clearSearch();
    }
  }, [open, clearSearch]);

  const handleSearch = () => {
    if (inputValue.trim()) {
      search(inputValue);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      if (e.shiftKey) {
        handlePreviousMatch();
      } else if (hasMatches) {
        handleNextMatch();
      } else {
        handleSearch();
      }
    }
  };

  const handleNextMatch = () => {
    const match = nextMatch();
    if (match) {
      goToPage(match.pageNumber);
    }
  };

  const handlePreviousMatch = () => {
    const match = previousMatch();
    if (match) {
      goToPage(match.pageNumber);
    }
  };

  const handleMatchClick = (pageNumber: number) => {
    goToPage(pageNumber);
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="sm"
      fullWidth
      slotProps={{
        paper: {
          sx: { minHeight: 400, maxHeight: '80vh' },
        },
      }}
    >
      <DialogTitle sx={{ display: 'flex', alignItems: 'center', gap: 2, pb: 1 }}>
        <Typography variant="h6" component="div" sx={{ flexGrow: 1 }}>
          Search Document
        </Typography>
        <IconButton onClick={onClose} size="small">
          <CloseIcon  size={18} strokeWidth={1.75}/>
        </IconButton>
      </DialogTitle>

      <DialogContent>
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
          {/* Search Input */}
          <Box sx={{ display: 'flex', gap: 1 }}>
            <TextField
              fullWidth
              size="small"
              placeholder="Search in document..."
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              onKeyDown={handleKeyPress}
              autoFocus
              slotProps={{
                input: {
                  startAdornment: (
                    <InputAdornment position="start">
                      <SearchIcon size={18}  strokeWidth={1.75}/>
                    </InputAdornment>
                  ),
                },
              }}
            />
            <IconButton
              onClick={handleSearch}
              disabled={!inputValue.trim() || isSearching}
             
            >
              {isSearching ? <CircularProgress size={24} /> : <SearchIcon  size={18} strokeWidth={1.75}/>}
            </IconButton>
          </Box>

          {/* Search Results Info */}
          {searchQuery && (
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              {hasMatches ? (
                <>
                  <Typography variant="body2" color="text.secondary">
                    {currentMatchIndex + 1} of {matchCount} matches
                  </Typography>
                  <Box sx={{ flexGrow: 1 }} />
                  <IconButton
                    size="small"
                    onClick={handlePreviousMatch}
                    disabled={!hasMatches}
                  >
                    <NavigateBefore  size={18} strokeWidth={1.75}/>
                  </IconButton>
                  <IconButton
                    size="small"
                    onClick={handleNextMatch}
                    disabled={!hasMatches}
                  >
                    <NavigateNext  size={18} strokeWidth={1.75}/>
                  </IconButton>
                </>
              ) : !isSearching ? (
                <Typography variant="body2" color="text.secondary">
                  No matches found for &quot;{searchQuery}&quot;
                </Typography>
              ) : null}
            </Box>
          )}

          {/* Search Results List */}
          {hasMatches && (
            <List
              dense
              sx={{
                maxHeight: '400px',
                overflow: 'auto',
                border: 1,
                borderColor: 'divider',
                borderRadius: 1,
              }}
            >
              {matches.map((match, index) => (
                <ListItemButton
                  key={`${match.pageNumber}-${match.matchIndex}`}
                  selected={index === currentMatchIndex}
                  onClick={() => handleMatchClick(match.pageNumber)}
                >
                  <ListItemText
                    primary={`Page ${match.pageNumber}`}
                    secondary={`...${match.text}...`}
                    slotProps={{
                      secondary: {
                        noWrap: true,
                        sx: { fontSize: '0.75rem' },
                      },
                    }}
                  />
                </ListItemButton>
              ))}
            </List>
          )}

          {/* Help Text */}
          {!searchQuery && (
            <Typography variant="caption" color="text.secondary">
              Press Enter to search, Shift+Enter for previous match
            </Typography>
          )}
        </Box>
      </DialogContent>
    </Dialog>
  );
}
