'use client';

import React, { useState } from 'react';
import {
  Box,
  Drawer,
  Tabs,
  Tab,
  IconButton,
  Tooltip,
  Divider,
} from '@mui/material';
import {
  Close as CloseIcon,
  Description as MetadataIcon,
  AspectRatio as DimensionsIcon,
  TextFields as FontsIcon,
  Image as ImageIcon,
  TextSnippet as TextIcon,
  BarChart as StatsIcon,
} from '@mui/icons-material';

import MetadataPanel from './MetadataPanel';
import DimensionsPanel from './DimensionsPanel';
import FontsPanel from './FontsPanel';
import ImagesPanel from './ImagesPanel';
import TextPanel from './TextPanel';
import StatisticsPanel from './StatisticsPanel';

interface PDFInspectorPanelProps {
  open: boolean;
  onClose: () => void;
}

type InspectorTab = 'metadata' | 'dimensions' | 'fonts' | 'images' | 'text' | 'statistics';

export default function PDFInspectorPanel({ open, onClose }: PDFInspectorPanelProps) {
  const [currentTab, setCurrentTab] = useState<InspectorTab>('metadata');

  const handleTabChange = (_event: React.SyntheticEvent, newValue: InspectorTab) => {
    setCurrentTab(newValue);
  };

  const renderPanel = () => {
    switch (currentTab) {
      case 'metadata':
        return <MetadataPanel />;
      case 'dimensions':
        return <DimensionsPanel />;
      case 'fonts':
        return <FontsPanel />;
      case 'images':
        return <ImagesPanel />;
      case 'text':
        return <TextPanel />;
      case 'statistics':
        return <StatisticsPanel />;
      default:
        return null;
    }
  };

  return (
    <Drawer
      anchor="right"
      open={open}
      onClose={onClose}
      variant="persistent"
      sx={{
        width: 400,
        flexShrink: 0,
        '& .MuiDrawer-paper': {
          width: 400,
          boxSizing: 'border-box',
        },
      }}
    >
      {/* Header */}
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          p: 2,
          pb: 0,
        }}
      >
        <Tabs
          value={currentTab}
          onChange={handleTabChange}
          variant="scrollable"
          scrollButtons="auto"
          sx={{ flex: 1 }}
        >
          <Tab
            icon={<Tooltip title="Metadata"><MetadataIcon fontSize="small" /></Tooltip>}
            value="metadata"
            sx={{ minWidth: 'auto', px: 1 }}
          />
          <Tab
            icon={<Tooltip title="Dimensions"><DimensionsIcon fontSize="small" /></Tooltip>}
            value="dimensions"
            sx={{ minWidth: 'auto', px: 1 }}
          />
          <Tab
            icon={<Tooltip title="Fonts"><FontsIcon fontSize="small" /></Tooltip>}
            value="fonts"
            sx={{ minWidth: 'auto', px: 1 }}
          />
          <Tab
            icon={<Tooltip title="Images"><ImageIcon fontSize="small" /></Tooltip>}
            value="images"
            sx={{ minWidth: 'auto', px: 1 }}
          />
          <Tab
            icon={<Tooltip title="Text"><TextIcon fontSize="small" /></Tooltip>}
            value="text"
            sx={{ minWidth: 'auto', px: 1 }}
          />
          <Tab
            icon={<Tooltip title="Statistics"><StatsIcon fontSize="small" /></Tooltip>}
            value="statistics"
            sx={{ minWidth: 'auto', px: 1 }}
          />
        </Tabs>
        
        <Tooltip title="Close Inspector">
          <IconButton onClick={onClose} size="small">
            <CloseIcon />
          </IconButton>
        </Tooltip>
      </Box>

      <Divider />

      {/* Content */}
      <Box sx={{ flex: 1, overflow: 'auto' }}>
        {renderPanel()}
      </Box>
    </Drawer>
  );
}
