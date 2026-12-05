'use client';


import { IconButton, Tooltip } from '@mui/material';
import { useThemeMode } from '../theme/ThemeRegistry';
import { Moon as DarkModeOutlined, Sun as LightModeOutlined } from 'lucide-react';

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
        {mode === 'light' ? <DarkModeOutlined  size={18} strokeWidth={1.75}/> : <LightModeOutlined  size={18} strokeWidth={1.75}/>}
      </IconButton>
    </Tooltip>
  );
}
