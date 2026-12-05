'use client';

import React, { useEffect, useState } from 'react';
import {
  Box,
  Drawer,
  Tabs,
  Tab,
  IconButton,
  Tooltip,
  Divider,
  Typography,
  Alert,
  Button,
  CircularProgress,
} from '@mui/material';

import MetadataPanel from './MetadataPanel';
import DimensionsPanel from './DimensionsPanel';
import FontsPanel from './FontsPanel';
import ImagesPanel from './ImagesPanel';
import TextPanel from './TextPanel';
import StatisticsPanel from './StatisticsPanel';
import { usePDF } from '@/app/context/PDFContext';
import { usePDFInspector } from '@/app/context/PDFInspectorContext';
import { X as CloseIcon, FileText as MetadataIcon, Ratio as DimensionsIcon, Type as FontsIcon, Image as ImageIcon, FileText as TextIcon, ChartColumn as StatsIcon } from 'lucide-react';

interface PDFInspectorPanelProps {
  open: boolean;
  onClose: () => void;
}

type InspectorTab = 'metadata' | 'dimensions' | 'fonts' | 'images' | 'text' | 'statistics';

export default function PDFInspectorPanel({ open, onClose }: PDFInspectorPanelProps) {
  const [currentTab, setCurrentTab] = useState<InspectorTab>('metadata');
  const { document } = usePDF();
  const {
    apiInspection,
    apiInspectionStatus,
    apiInspectionError,
    inspectDocument,
  } = usePDFInspector();

  useEffect(() => {
    if (
      open &&
      document?.file &&
      apiInspectionStatus === 'idle'
    ) {
      void inspectDocument(document.file);
    }
  }, [open, document, apiInspectionStatus, inspectDocument]);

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
        width: { xs: '100%', sm: 360 },
        flexShrink: 0,
        '& .MuiDrawer-paper': {
          width: { xs: '100%', sm: 360 },
          boxSizing: 'border-box',
          borderLeft: 1,
          borderColor: 'divider',
          bgcolor: 'background.paper',
        },
      }}
    >
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          px: 2,
          pt: 2,
          pb: 1.25,
        }}
      >
        <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
          Inspect document
        </Typography>
        <Tooltip title="Close Inspector">
          <IconButton onClick={onClose} size="small" aria-label="Close inspector">
            <CloseIcon  size={18} strokeWidth={1.75}/>
          </IconButton>
        </Tooltip>
      </Box>

      <Box sx={{ px: 1 }}>
        <Tabs
          value={currentTab}
          onChange={handleTabChange}
          variant="scrollable"
          scrollButtons="auto"
          sx={{ minHeight: 44, '& .MuiTab-root': { minWidth: 44, minHeight: 44, px: 1 } }}
        >
          <Tab
            icon={<Tooltip title="Metadata"><MetadataIcon size={18}  strokeWidth={1.75}/></Tooltip>}
            value="metadata"
            aria-label="Metadata"
          />
          <Tab
            icon={<Tooltip title="Dimensions"><DimensionsIcon size={18}  strokeWidth={1.75}/></Tooltip>}
            value="dimensions"
            aria-label="Dimensions"
          />
          <Tab
            icon={<Tooltip title="Fonts"><FontsIcon size={18}  strokeWidth={1.75}/></Tooltip>}
            value="fonts"
            aria-label="Fonts"
          />
          <Tab
            icon={<Tooltip title="Images"><ImageIcon size={18}  strokeWidth={1.75}/></Tooltip>}
            value="images"
            aria-label="Images"
          />
          <Tab
            icon={<Tooltip title="Text"><TextIcon size={18}  strokeWidth={1.75}/></Tooltip>}
            value="text"
            aria-label="Text"
          />
          <Tab
            icon={<Tooltip title="Statistics"><StatsIcon size={18}  strokeWidth={1.75}/></Tooltip>}
            value="statistics"
            aria-label="Statistics"
          />
        </Tabs>
      </Box>

      <Divider />

      {apiInspectionStatus === 'loading' && (
        <Alert
          icon={<CircularProgress size={18} />}
          severity="info"
          sx={{ m: 1 }}
        >
          Inspecting document with Python...
        </Alert>
      )}
      {apiInspectionStatus === 'ready' && apiInspection && (
        <Alert severity="success" sx={{ m: 1 }}>
          Python inspection complete
        </Alert>
      )}
      {apiInspectionStatus === 'error' && (
        <Alert
          severity="warning"
          sx={{ m: 1 }}
          action={
            <Button
              color="inherit"
              size="small"
              onClick={() => document?.file && void inspectDocument(document.file)}
            >
              Retry
            </Button>
          }
        >
          Python API unavailable: {apiInspectionError}. Browser inspection is still available.
        </Alert>
      )}

      {open && (
        <Box sx={{ flex: 1, overflow: 'auto' }}>
          {renderPanel()}
        </Box>
      )}
    </Drawer>
  );
}
