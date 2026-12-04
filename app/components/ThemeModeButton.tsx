'use client';

import { DarkModeOutlined, LightModeOutlined } from '@mui/icons-material';
import { IconButton, Tooltip } from '@mui/material';
import { useThemeMode } from '../theme/ThemeRegistry';

export default function ThemeModeButton() {
  const { mode, toggleTheme } = useThemeMode();
  const nextMode = mode === 'light' ? 'dark' : 'light';

  return (
    <Tooltip title={`Switch to ${nextMode} mode`}>
      <IconButton
        onClick={toggleTheme}
        aria-label={`Switch to ${nextMode} mode`}
        color="inherit"
        sx={{ borderRadius: 2 }}
      >
        {mode === 'light' ? <DarkModeOutlined /> : <LightModeOutlined />}
      </IconButton>
    </Tooltip>
  );
}
