'use client';

import type { ReactNode } from 'react';
import Link from 'next/link';
import { ArrowForward } from '@mui/icons-material';
import Button from '@mui/material/Button';

interface RouteButtonProps {
  href: string;
  children: ReactNode;
  size?: 'small' | 'medium' | 'large';
}

export default function RouteButton({ href, children, size = 'medium' }: RouteButtonProps) {
  return (
    <Button
      component={Link}
      href={href}
      variant="contained"
      size={size}
      endIcon={<ArrowForward />}
    >
      {children}
    </Button>
  );
}
