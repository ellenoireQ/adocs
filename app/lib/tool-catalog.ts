import type { LucideIcon } from 'lucide-react';
import {
  Combine,
  Droplet,
  FileImage,
  FileArchive,
  Hash,
  Lock,
  LockOpen,
  Scissors,
} from 'lucide-react';

export type ToolField =
  | { kind: 'text'; name: string; label: string; defaultValue: string; helperText?: string; required?: boolean; maxLength?: number }
  | { kind: 'number'; name: string; label: string; defaultValue: number; min: number; max: number; step?: number }
  | { kind: 'password'; name: string; label: string; required: boolean; helperText?: string }
  | { kind: 'select'; name: string; label: string; defaultValue: string; options: { value: string; label: string }[] };

export type ToolRunner =
  | { type: 'client'; operation: 'merge' | 'split' }
  | { type: 'api'; endpoint: string; multiple: boolean; accept: string };

export interface ToolDefinition {
  slug: string;
  title: string;
  description: string;
  icon: LucideIcon;
  runner: ToolRunner;
  fields: ToolField[];
  outputNote: string;
}

const PDF_ACCEPT = 'application/pdf,.pdf';
const IMAGE_ACCEPT = 'image/png,image/jpeg,image/webp,image/gif,image/bmp,image/tiff';

export const TOOLS: ToolDefinition[] = [
  {
    slug: 'merge',
    title: 'Merge PDF',
    description: 'Combine several PDFs into one file, in the order you add them.',
    icon: Combine,
    runner: { type: 'client', operation: 'merge' },
    fields: [],
    outputNote: 'Downloads one merged PDF.',
  },
  {
    slug: 'split',
    title: 'Split PDF',
    description: 'Extract page ranges from a PDF into separate files.',
    icon: Scissors,
    runner: { type: 'client', operation: 'split' },
    fields: [
      { kind: 'text', name: 'ranges', label: 'Page ranges', defaultValue: '1-2, 3', helperText: 'Separate ranges with commas. Each range becomes one file.', required: true },
    ],
    outputNote: 'Downloads one PDF per range.',
  },
  {
    slug: 'page-numbers',
    title: 'Add page numbers',
    description: 'Stamp page numbers on every page of a PDF.',
    icon: Hash,
    runner: { type: 'api', endpoint: '/api/v1/tools/page-numbers', multiple: false, accept: PDF_ACCEPT },
    fields: [
      {
        kind: 'select',
        name: 'position',
        label: 'Position',
        defaultValue: 'bottom-center',
        options: [
          { value: 'bottom-center', label: 'Bottom center' },
          { value: 'bottom-right', label: 'Bottom right' },
          { value: 'top-center', label: 'Top center' },
          { value: 'top-right', label: 'Top right' },
        ],
      },
      { kind: 'number', name: 'start', label: 'Start number', defaultValue: 1, min: 0, max: 100000 },
      { kind: 'text', name: 'fmt', label: 'Format', defaultValue: '{n}', helperText: 'Use {n} where the number goes, e.g. "Page {n}".', required: true, maxLength: 40 },
    ],
    outputNote: 'Downloads a numbered PDF.',
  },
  {
    slug: 'watermark',
    title: 'Add watermark',
    description: 'Place a diagonal text watermark across every page.',
    icon: Droplet,
    runner: { type: 'api', endpoint: '/api/v1/tools/watermark', multiple: false, accept: PDF_ACCEPT },
    fields: [
      { kind: 'text', name: 'text', label: 'Watermark text', defaultValue: 'CONFIDENTIAL', required: true, maxLength: 80 },
      { kind: 'number', name: 'opacity', label: 'Opacity (0.05 to 1)', defaultValue: 0.3, min: 0.05, max: 1, step: 0.05 },
    ],
    outputNote: 'Downloads a watermarked PDF.',
  },
  {
    slug: 'protect',
    title: 'Protect PDF',
    description: 'Encrypt a PDF with a password (AES-256).',
    icon: Lock,
    runner: { type: 'api', endpoint: '/api/v1/tools/protect', multiple: false, accept: PDF_ACCEPT },
    fields: [
      { kind: 'password', name: 'password', label: 'Password', required: true, helperText: 'At least 4 characters. Keep it safe; it cannot be recovered.' },
    ],
    outputNote: 'Downloads an encrypted PDF.',
  },
  {
    slug: 'unlock',
    title: 'Unlock PDF',
    description: 'Remove password protection from a PDF you have the password for.',
    icon: LockOpen,
    runner: { type: 'api', endpoint: '/api/v1/tools/unlock', multiple: false, accept: PDF_ACCEPT },
    fields: [
      { kind: 'password', name: 'password', label: 'Current password', required: false, helperText: 'Leave empty if the PDF only restricts editing.' },
    ],
    outputNote: 'Downloads an unlocked PDF.',
  },
  {
    slug: 'pdf-to-jpg',
    title: 'PDF to JPG',
    description: 'Export every page of a PDF as a JPG image, packaged in a ZIP.',
    icon: FileArchive,
    runner: { type: 'api', endpoint: '/api/v1/tools/pdf-to-jpg', multiple: false, accept: PDF_ACCEPT },
    fields: [
      { kind: 'number', name: 'dpi', label: 'Resolution (DPI)', defaultValue: 150, min: 72, max: 300, step: 1 },
    ],
    outputNote: 'Downloads a ZIP with one JPG per page.',
  },
  {
    slug: 'images-to-pdf',
    title: 'Images to PDF',
    description: 'Combine JPG, PNG, or other images into one PDF, one image per page.',
    icon: FileImage,
    runner: { type: 'api', endpoint: '/api/v1/tools/images-to-pdf', multiple: true, accept: IMAGE_ACCEPT },
    fields: [],
    outputNote: 'Downloads one PDF with the images in the order you add them.',
  },
];

export function getToolBySlug(slug: string): ToolDefinition | undefined {
  return TOOLS.find((tool) => tool.slug === slug);
}
