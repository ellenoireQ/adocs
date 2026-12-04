'use client';

import { useEffect } from 'react';

interface KeyboardShortcut {
  key: string;
  ctrlKey?: boolean;
  shiftKey?: boolean;
  altKey?: boolean;
  handler: () => void;
  description: string;
}

interface UseKeyboardShortcutsProps {
  shortcuts: KeyboardShortcut[];
  enabled?: boolean;
}

export function useKeyboardShortcuts({ shortcuts, enabled = true }: UseKeyboardShortcutsProps) {
  useEffect(() => {
    if (!enabled) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      // Don't trigger shortcuts if user is typing in an input field
      const target = event.target as HTMLElement;
      if (
        target.tagName === 'INPUT' ||
        target.tagName === 'TEXTAREA' ||
        target.isContentEditable
      ) {
        return;
      }

      for (const shortcut of shortcuts) {
        const keyMatches = event.key.toLowerCase() === shortcut.key.toLowerCase();
        const ctrlMatches = shortcut.ctrlKey === undefined || event.ctrlKey === shortcut.ctrlKey;
        const shiftMatches = shortcut.shiftKey === undefined || event.shiftKey === shortcut.shiftKey;
        const altMatches = shortcut.altKey === undefined || event.altKey === shortcut.altKey;

        if (keyMatches && ctrlMatches && shiftMatches && altMatches) {
          event.preventDefault();
          shortcut.handler();
          break;
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [shortcuts, enabled]);
}

// Export common keyboard shortcuts configuration
export const getViewerShortcuts = (actions: {
  nextPage: () => void;
  previousPage: () => void;
  firstPage: () => void;
  lastPage: () => void;
  zoomIn: () => void;
  zoomOut: () => void;
  rotateClockwise: () => void;
  rotateCounterClockwise: () => void;
  toggleSidebar?: () => void;
  closeDocument?: () => void;
}): KeyboardShortcut[] => [
  // Navigation
  {
    key: 'ArrowRight',
    handler: actions.nextPage,
    description: 'Next page',
  },
  {
    key: 'ArrowDown',
    handler: actions.nextPage,
    description: 'Next page',
  },
  {
    key: 'PageDown',
    handler: actions.nextPage,
    description: 'Next page',
  },
  {
    key: 'ArrowLeft',
    handler: actions.previousPage,
    description: 'Previous page',
  },
  {
    key: 'ArrowUp',
    handler: actions.previousPage,
    description: 'Previous page',
  },
  {
    key: 'PageUp',
    handler: actions.previousPage,
    description: 'Previous page',
  },
  {
    key: 'Home',
    handler: actions.firstPage,
    description: 'First page',
  },
  {
    key: 'End',
    handler: actions.lastPage,
    description: 'Last page',
  },
  
  // Zoom
  {
    key: '+',
    ctrlKey: true,
    handler: actions.zoomIn,
    description: 'Zoom in',
  },
  {
    key: '=',
    ctrlKey: true,
    handler: actions.zoomIn,
    description: 'Zoom in',
  },
  {
    key: '-',
    ctrlKey: true,
    handler: actions.zoomOut,
    description: 'Zoom out',
  },
  
  // Rotation
  {
    key: 'r',
    ctrlKey: true,
    handler: actions.rotateClockwise,
    description: 'Rotate clockwise',
  },
  {
    key: 'r',
    ctrlKey: true,
    shiftKey: true,
    handler: actions.rotateCounterClockwise,
    description: 'Rotate counter-clockwise',
  },
  
  // UI Controls
  ...(actions.toggleSidebar ? [{
    key: 't',
    ctrlKey: true,
    handler: actions.toggleSidebar,
    description: 'Toggle thumbnail sidebar',
  }] : []),
  
  ...(actions.closeDocument ? [{
    key: 'Escape',
    handler: actions.closeDocument,
    description: 'Close document',
  }] : []),
];
