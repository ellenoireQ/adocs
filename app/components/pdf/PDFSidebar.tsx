'use client';

import { useState } from 'react';
import {
  Box,
  Drawer,
  IconButton,
  Divider,
  Tabs,
  Tab,
  Toolbar,
} from '@mui/material';
import {
  Close as CloseIcon,
  GridView,
  FormatListBulleted,
} from '@mui/icons-material';
import PDFThumbnailSidebar from './PDFThumbnailSidebar';
import PDFOutlinePanel from './PDFOutlinePanel';

interface PDFSidebarProps {
  open: boolean;
  onClose: () => void;
}

const DRAWER_WIDTH = 250;

type SidebarTab = 'thumbnails' | 'outline';

export default function PDFSidebar({ open, onClose }: PDFSidebarProps) {
  const [activeTab, setActiveTab] = useState<SidebarTab>('thumbnails');

  const handleTabChange = (_event: React.SyntheticEvent, newValue: SidebarTab) => {
    setActiveTab(newValue);
  };

  return (
    <Drawer
      variant="persistent"
      anchor="left"
      open={open}
      sx={{
        width: DRAWER_WIDTH,
        flexShrink: 0,
        '& .MuiDrawer-paper': {
          width: DRAWER_WIDTH,
          boxSizing: 'border-box',
        },
      }}
    >
      <Toolbar />
      
      <Box sx={{ display: 'flex', alignItems: 'center', px: 1, py: 0.5 }}>
        <Tabs
          value={activeTab}
          onChange={handleTabChange}
          variant="fullWidth"
          sx={{ flexGrow: 1 }}
        >
          <Tab
            value="thumbnails"
            icon={<GridView fontSize="small" />}
            iconPosition="start"
            label="Pages"
            sx={{ minHeight: 48, textTransform: 'none' }}
          />
          <Tab
            value="outline"
            icon={<FormatListBulleted fontSize="small" />}
            iconPosition="start"
            label="Outline"
            sx={{ minHeight: 48, textTransform: 'none' }}
          />
        </Tabs>
        <IconButton size="small" onClick={onClose}>
          <CloseIcon fontSize="small" />
        </IconButton>
      </Box>
      
      <Divider />
      
      <Box
        sx={{
          overflow: 'auto',
          flex: 1,
        }}
      >
        {activeTab === 'thumbnails' && <PDFThumbnailSidebar open={open} onClose={onClose} embedded />}
        {activeTab === 'outline' && <PDFOutlinePanel />}
      </Box>
    </Drawer>
  );
}
