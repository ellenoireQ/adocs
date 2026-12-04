'use client';

import { Box, Skeleton, Paper } from '@mui/material';

export default function PDFViewerSkeleton() {
  return (
    <Box
      sx={{
        width: '100%',
        height: '100%',
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        bgcolor: 'grey.200',
        p: 3,
      }}
    >
      <Paper
        elevation={3}
        sx={{
          width: '100%',
          maxWidth: 800,
          aspectRatio: '8.5 / 11',
          p: 3,
          display: 'flex',
          flexDirection: 'column',
          gap: 2,
        }}
      >
        {/* Title skeleton */}
        <Skeleton variant="text" width="60%" height={40} />
        
        {/* Subtitle skeleton */}
        <Skeleton variant="text" width="40%" height={30} />
        
        <Box sx={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 1, mt: 2 }}>
          {/* Content lines */}
          <Skeleton variant="text" width="100%" />
          <Skeleton variant="text" width="95%" />
          <Skeleton variant="text" width="98%" />
          <Skeleton variant="text" width="92%" />
          <Skeleton variant="text" width="100%" />
          <Skeleton variant="text" width="88%" />
          <Skeleton variant="text" width="96%" />
          <Skeleton variant="text" width="100%" />
          <Skeleton variant="text" width="90%" />
          <Skeleton variant="text" width="94%" />
        </Box>

        {/* Image placeholder skeleton */}
        <Skeleton 
          variant="rectangular" 
          width="100%" 
          height={200}
          sx={{ mt: 2 }}
        />
        
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1, mt: 2 }}>
          <Skeleton variant="text" width="100%" />
          <Skeleton variant="text" width="85%" />
          <Skeleton variant="text" width="92%" />
        </Box>
      </Paper>
    </Box>
  );
}
