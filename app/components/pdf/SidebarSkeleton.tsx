'use client';

import { Box, Skeleton, Divider } from '@mui/material';

const DRAWER_WIDTH = 250;

export default function SidebarSkeleton() {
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
      {/* Tabs skeleton */}
      <Box sx={{ display: 'flex', alignItems: 'center', px: 1, py: 1, gap: 1 }}>
        <Skeleton variant="rectangular" width="45%" height={40} />
        <Skeleton variant="rectangular" width="45%" height={40} />
        <Skeleton variant="circular" width={24} height={24} sx={{ ml: 'auto' }} />
      </Box>
      
      <Divider />
      
      {/* Thumbnails skeleton */}
      <Box
        sx={{
          overflow: 'hidden',
          flex: 1,
          p: 1,
          display: 'flex',
          flexDirection: 'column',
          gap: 1,
        }}
      >
        {Array.from({ length: 8 }).map((_, index) => (
          <Box
            key={index}
            sx={{
              p: 1,
              display: 'flex',
              flexDirection: 'column',
              gap: 1,
              alignItems: 'center',
            }}
          >
            {/* Thumbnail skeleton */}
            <Skeleton
              variant="rectangular"
              width="100%"
              sx={{ aspectRatio: '8.5 / 11' }}
            />
            {/* Page number skeleton */}
            <Skeleton variant="text" width={60} />
          </Box>
        ))}
      </Box>
    </Box>
  );
}
