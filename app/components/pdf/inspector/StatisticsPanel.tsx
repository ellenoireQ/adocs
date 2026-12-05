'use client';

import React, { useEffect, useRef } from 'react';
import {
  Box,
  Typography,
  Paper,
  Grid,
  CircularProgress,
  Alert,
  Button,
  Divider,
} from '@mui/material';
import { usePDF } from '@/app/context/PDFContext';
import { usePDFInspector } from '@/app/context/PDFInspectorContext';
import { ChartColumn as BarChartIcon, RefreshCw as RefreshIcon, FileText as DescriptionIcon, Type as TextFieldsIcon, Image as ImageIcon, Ratio as AspectRatioIcon } from 'lucide-react';

interface StatCardProps {
  icon: React.ReactNode;
  title: string;
  value: string | number;
  subtitle?: string;
  color?: 'primary' | 'secondary' | 'success' | 'info' | 'warning' | 'error';
}

function StatCard({
  icon,
  title,
  value,
  subtitle,
  color = 'primary',
}: StatCardProps) {
  return (
    <Paper variant="outlined" sx={{ p: 2 }}>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
        <Box sx={{ color: `${color}.main` }}>{icon}</Box>
        <Typography variant="caption" color="text.secondary">
          {title}
        </Typography>
      </Box>
      <Typography variant="h4" sx={{ mb: subtitle ? 0.5 : 0 }}>
        {value}
      </Typography>
      {subtitle && (
        <Typography variant="caption" color="text.secondary">
          {subtitle}
        </Typography>
      )}
    </Paper>
  );
}

export default function StatisticsPanel() {
  const { document } = usePDF();
  const requestedDocument = useRef<typeof document>(null);
  const {
    statistics,
    isLoading,
    error,
    apiInspection,
    apiInspectionStatus,
    inspectDocument,
    calculateStatistics,
  } = usePDFInspector();

  useEffect(() => {
    if (
      document &&
      requestedDocument.current !== document &&
      !statistics &&
      !isLoading &&
      !apiInspection &&
      apiInspectionStatus !== 'loading'
    ) {
      requestedDocument.current = document;
      calculateStatistics(document.proxy);
    }
  }, [
    document,
    statistics,
    isLoading,
    apiInspection,
    apiInspectionStatus,
    calculateStatistics,
  ]);

  const handleRefresh = () => {
    if (document) {
      if (document.file) {
        inspectDocument(document.file);
      } else {
        calculateStatistics(document.proxy);
      }
    }
  };

  if (!document) {
    return (
      <Box sx={{ p: 2 }}>
        <Alert severity="info">No document loaded</Alert>
      </Box>
    );
  }

  if (isLoading || apiInspectionStatus === 'loading') {
    return (
      <Box sx={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', p: 4, gap: 2 }}>
        <CircularProgress />
        <Typography variant="caption" color="text.secondary">
          Analyzing document...
        </Typography>
      </Box>
    );
  }

  if (error) {
    return (
      <Box sx={{ p: 2 }}>
        <Alert severity="error">{error}</Alert>
      </Box>
    );
  }

  if (!statistics) {
    return null;
  }

  const formatNumber = (num: number) => {
    return new Intl.NumberFormat().format(Math.round(num));
  };

  return (
    <Box sx={{ p: 2 }}>
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <BarChartIcon  size={18} strokeWidth={1.75}/>
          <Typography variant="h6">Document Statistics</Typography>
        </Box>
        <Button
          size="small"
          startIcon={<RefreshIcon  size={18} strokeWidth={1.75}/>}
          onClick={handleRefresh}
          disabled={isLoading}
        >
          Refresh
        </Button>
      </Box>

      {/* Page Statistics */}
      <Typography variant="subtitle2" sx={{ fontWeight: 'bold', mb: 1, display: 'flex', alignItems: 'center', gap: 1 }}>
        <DescriptionIcon size={18}  strokeWidth={1.75}/>
        Page Statistics
      </Typography>
      <Grid container spacing={2} sx={{ mb: 3 }}>
        <Grid size={6}>
          <StatCard
            icon={<DescriptionIcon  size={18} strokeWidth={1.75}/>}
            title="Total Pages"
            value={statistics.totalPages}
           
          />
        </Grid>
        <Grid size={6}>
          <StatCard
            icon={<AspectRatioIcon  size={18} strokeWidth={1.75}/>}
            title="Avg Page Size"
            value={`${statistics.averagePageSize.width.toFixed(0)} × ${statistics.averagePageSize.height.toFixed(0)}`}
            subtitle="points (width × height)"
            color="info"
          />
        </Grid>
      </Grid>

      <Divider sx={{ my: 2 }} />

      {/* Text Statistics */}
      <Typography variant="subtitle2" sx={{ fontWeight: 'bold', mb: 1, display: 'flex', alignItems: 'center', gap: 1 }}>
        <TextFieldsIcon size={18}  strokeWidth={1.75}/>
        Text Statistics
      </Typography>
      <Grid container spacing={2} sx={{ mb: 3 }}>
        <Grid size={6}>
          <StatCard
            icon={<TextFieldsIcon  size={18} strokeWidth={1.75}/>}
            title="Total Characters"
            value={formatNumber(statistics.totalCharacters)}
            color="success"
          />
        </Grid>
        <Grid size={6}>
          <StatCard
            icon={<TextFieldsIcon  size={18} strokeWidth={1.75}/>}
            title="Total Words"
            value={formatNumber(statistics.totalWords)}
            color="success"
          />
        </Grid>
        <Grid size={6}>
          <StatCard
            icon={<TextFieldsIcon  size={18} strokeWidth={1.75}/>}
            title="Total Lines"
            value={formatNumber(statistics.totalLines)}
            color="success"
          />
        </Grid>
        <Grid size={6}>
          <StatCard
            icon={<TextFieldsIcon  size={18} strokeWidth={1.75}/>}
            title="Avg Words/Page"
            value={statistics.averageWordsPerPage.toFixed(1)}
            color="success"
          />
        </Grid>
      </Grid>

      <Divider sx={{ my: 2 }} />

      {/* Font Statistics */}
      <Typography variant="subtitle2" sx={{ fontWeight: 'bold', mb: 1, display: 'flex', alignItems: 'center', gap: 1 }}>
        <TextFieldsIcon size={18}  strokeWidth={1.75}/>
        Font Statistics
      </Typography>
      <Grid container spacing={2} sx={{ mb: 3 }}>
        <Grid size={6}>
          <StatCard
            icon={<TextFieldsIcon  size={18} strokeWidth={1.75}/>}
            title="Unique Fonts"
            value={statistics.uniqueFonts}
            color="warning"
          />
        </Grid>
        <Grid size={6}>
          <StatCard
            icon={<TextFieldsIcon  size={18} strokeWidth={1.75}/>}
            title="Embedded Fonts"
            value={statistics.embeddedFonts}
            color="warning"
          />
        </Grid>
      </Grid>

      <Divider sx={{ my: 2 }} />

      {/* Image Statistics */}
      <Typography variant="subtitle2" sx={{ fontWeight: 'bold', mb: 1, display: 'flex', alignItems: 'center', gap: 1 }}>
        <ImageIcon size={18}  strokeWidth={1.75}/>
        Image Statistics
      </Typography>
      <Grid container spacing={2} sx={{ mb: 3 }}>
        <Grid size={6}>
          <StatCard
            icon={<ImageIcon  size={18} strokeWidth={1.75}/>}
            title="Total Images"
            value={statistics.totalImages}
            color="error"
          />
        </Grid>
        <Grid size={6}>
          <StatCard
            icon={<ImageIcon  size={18} strokeWidth={1.75}/>}
            title="Total Image Size"
            value={statistics.totalImageSize === 0 ? 'Unknown' : `${(statistics.totalImageSize / 1024).toFixed(2)} KB`}
            color="error"
          />
        </Grid>
      </Grid>

      <Divider sx={{ my: 2 }} />

      {/* Object Statistics */}
      <Typography variant="subtitle2" sx={{ fontWeight: 'bold', mb: 1 }}>
        Object Counts
      </Typography>
      <Grid container spacing={2}>
        <Grid size={4}>
          <StatCard
            icon={<DescriptionIcon size={18}  strokeWidth={1.75}/>}
            title="Annotations"
            value={statistics.totalAnnotations}
            color="secondary"
          />
        </Grid>
        <Grid size={4}>
          <StatCard
            icon={<DescriptionIcon size={18}  strokeWidth={1.75}/>}
            title="Links"
            value={statistics.totalLinks}
            color="secondary"
          />
        </Grid>
        <Grid size={4}>
          <StatCard
            icon={<DescriptionIcon size={18}  strokeWidth={1.75}/>}
            title="Form Fields"
            value={statistics.totalFormFields}
            color="secondary"
          />
        </Grid>
      </Grid>
    </Box>
  );
}
