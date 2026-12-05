'use client';

import { useState } from 'react';
import {
  Box,
  IconButton,
  Divider,
  Tabs,
  Tab,
} from '@mui/material';
import PDFThumbnailSidebar from './PDFThumbnailSidebar';
import PDFOutlinePanel from './PDFOutlinePanel';
import { X as CloseIcon, LayoutGrid as GridView, List as FormatListBulleted } from 'lucide-react';

interface PDFSidebarProps {
  open: boolean;
  onClose: () => void;
}

const DRAWER_WIDTH = 248;

type SidebarTab = 'thumbnails' | 'outline';

export default function PDFSidebar({ open, onClose }: PDFSidebarProps) {
  const [activeTab, setActiveTab] = useState<SidebarTab>('thumbnails');

  const handleTabChange = (_event: React.SyntheticEvent, newValue: SidebarTab) => {
    setActiveTab(newValue);
  };

  if (!open) return null;

  return (
    <Box
      sx={{
        width: DRAWER_WIDTH,
        flexShrink: 0,
        height: '100%',
        borderRight: 1,
        borderColor: 'divider',
        bgcolor: 'background.paper',
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      <Box sx={{ display: 'flex', alignItems: 'center', px: 1.25, py: 0.5, minHeight: 52 }}>
        <Tabs
          value={activeTab}
          onChange={handleTabChange}
          variant="fullWidth"
          aria-label="Document navigation"
          sx={{
            flexGrow: 1,
            '& .MuiTab-root': { minHeight: 48, px: 1, fontWeight: 500 },
          }}
        >
          <Tab
            value="thumbnails"
            icon={<GridView size={18}  strokeWidth={1.75}/>}
            iconPosition="start"
            label="Pages"
            sx={{ minHeight: 48, textTransform: 'none' }}
          />
          <Tab
            value="outline"
            icon={<FormatListBulleted size={18}  strokeWidth={1.75}/>}
            iconPosition="start"
            label="Outline"
            sx={{ minHeight: 48, textTransform: 'none' }}
          />
        </Tabs>
        <IconButton size="small" onClick={onClose} aria-label="Close page navigation">
          <CloseIcon size={18}  strokeWidth={1.75}/>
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
    </Box>
  );
}
