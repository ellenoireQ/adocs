'use client';

import { ReactNode } from 'react';
import { Box } from '@mui/material';

interface AppShellProps {
  children: ReactNode;
}

export default function AppShell({ children }: AppShellProps) {
  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', height: '100dvh' }}>
      <Box
        component="main"
        sx={{
          flexGrow: 1,
          display: 'flex',
          overflow: 'hidden',
          minHeight: 0,
          bgcolor: 'background.default',
        }}
      >
        {children}
      </Box>
    </Box>
  );
}
