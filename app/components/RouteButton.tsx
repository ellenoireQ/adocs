'use client';

import type { ReactNode } from 'react';
import Link from 'next/link';

import Button from '@mui/material/Button';
import { ArrowRight as ArrowForward } from 'lucide-react';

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
      endIcon={<ArrowForward  size={18} strokeWidth={1.75}/>}
    >
      {children}
    </Button>
  );
}
