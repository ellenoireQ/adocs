import type { LucideIcon } from 'lucide-react';
import {
  Combine,
  Crop,
  Droplet,
  EyeOff,
  FileImage,
  FileArchive,
  FileText,
  Hash,
  HeartPulse,
  Image as ImageIcon,
  Images,
  Layers,
  ListOrdered,
  Lock,
  LockOpen,
  Minimize2,
  RotateCw,
  Scissors,
  Tags,
} from 'lucide-react';

export type ToolField =
  | { kind: 'text'; name: string; label: string; defaultValue: string; helperText?: string; required?: boolean; maxLength?: number }
  | { kind: 'number'; name: string; label: string; defaultValue: number; min: number; max: number; step?: number }
  | { kind: 'password'; name: string; label: string; required: boolean; helperText?: string }
  | { kind: 'select'; name: string; label: string; defaultValue: string; options: { value: string; label: string }[] };

export type ToolRunner = { type: 'api'; endpoint: string; multiple: boolean; accept: string };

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
    slug: 'merge-split',
    title: 'Merge or split PDF',
    description: 'Combine several PDFs into one, or split a PDF into files by page ranges.',
    icon: Combine,
    runner: { type: 'api', endpoint: '/api/v1/tools/merge-split', multiple: true, accept: PDF_ACCEPT },
    fields: [
      { kind: 'text', name: 'ranges', label: 'Page ranges to split (optional)', defaultValue: '', helperText: 'Leave empty to merge the files in order. Enter ranges like 1-2, 3 to split one PDF; each range becomes one file.', required: false },
    ],
    outputNote: 'Merges all files into one PDF, or splits one PDF into a file per range (ZIP when there are several).',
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
    slug: 'rotate',
    title: 'Rotate PDF',
    description: 'Turn pages 90, 180, or 270 degrees.',
    icon: RotateCw,
    runner: { type: 'api', endpoint: '/api/v1/tools/rotate', multiple: false, accept: PDF_ACCEPT },
    fields: [
      {
        kind: 'select',
        name: 'angle',
        label: 'Rotation',
        defaultValue: '90',
        options: [
          { value: '90', label: '90 degrees clockwise' },
          { value: '180', label: '180 degrees' },
          { value: '270', label: '270 degrees clockwise' },
        ],
      },
      { kind: 'text', name: 'pages', label: 'Pages (optional)', defaultValue: '', helperText: 'Leave empty to rotate every page. Enter pages like 1-3, 5.', required: false },
    ],
    outputNote: 'Downloads a PDF with the chosen pages rotated.',
  },
  {
    slug: 'extract-pages',
    title: 'Extract or delete pages',
    description: 'Keep only the pages you list, or remove them from the PDF.',
    icon: Scissors,
    runner: { type: 'api', endpoint: '/api/v1/tools/extract-pages', multiple: false, accept: PDF_ACCEPT },
    fields: [
      { kind: 'text', name: 'pages', label: 'Pages', defaultValue: '1', helperText: 'Enter pages like 1-3, 5. Extract keeps them in the order you type.', required: true, maxLength: 200 },
      {
        kind: 'select',
        name: 'mode',
        label: 'Action',
        defaultValue: 'extract',
        options: [
          { value: 'extract', label: 'Extract listed pages' },
          { value: 'delete', label: 'Delete listed pages' },
        ],
      },
    ],
    outputNote: 'Downloads a PDF with only the kept pages.',
  },
  {
    slug: 'reorder-pages',
    title: 'Reorder pages',
    description: 'Set a new page order by listing every page number.',
    icon: ListOrdered,
    runner: { type: 'api', endpoint: '/api/v1/tools/reorder-pages', multiple: false, accept: PDF_ACCEPT },
    fields: [
      { kind: 'text', name: 'order', label: 'New page order', defaultValue: '', helperText: 'List every page once, e.g. 3, 1, 2 moves page 3 to the front.', required: true, maxLength: 200 },
    ],
    outputNote: 'Downloads a PDF with the pages in your new order.',
  },
  {
    slug: 'pdf-to-png',
    title: 'PDF to PNG',
    description: 'Export every page of a PDF as a lossless PNG image, packaged in a ZIP.',
    icon: ImageIcon,
    runner: { type: 'api', endpoint: '/api/v1/tools/pdf-to-png', multiple: false, accept: PDF_ACCEPT },
    fields: [
      { kind: 'number', name: 'dpi', label: 'Resolution (DPI)', defaultValue: 150, min: 72, max: 300, step: 1 },
    ],
    outputNote: 'Downloads a ZIP with one PNG per page.',
  },
  {
    slug: 'pdf-to-text',
    title: 'PDF to text',
    description: 'Extract the selectable text of a PDF into a plain text file.',
    icon: FileText,
    runner: { type: 'api', endpoint: '/api/v1/tools/pdf-to-text', multiple: false, accept: PDF_ACCEPT },
    fields: [],
    outputNote: 'Downloads a .txt file with a header for each page. Scanned pages have no text unless they were OCRed.',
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
  {
    slug: 'crop',
    title: 'Crop PDF',
    description: 'Trim margins from every page.',
    icon: Crop,
    runner: { type: 'api', endpoint: '/api/v1/tools/crop', multiple: false, accept: PDF_ACCEPT },
    fields: [
      { kind: 'number', name: 'left', label: 'Left (pt)', defaultValue: 0, min: 0, max: 2000 },
      { kind: 'number', name: 'top', label: 'Top (pt)', defaultValue: 0, min: 0, max: 2000 },
      { kind: 'number', name: 'right', label: 'Right (pt)', defaultValue: 0, min: 0, max: 2000 },
      { kind: 'number', name: 'bottom', label: 'Bottom (pt)', defaultValue: 0, min: 0, max: 2000 },
    ],
    outputNote: 'Downloads a PDF with the page margins trimmed.',
  },
  {
    slug: 'extract-images',
    title: 'Extract images',
    description: 'Save the embedded images of a PDF as a ZIP file.',
    icon: Images,
    runner: { type: 'api', endpoint: '/api/v1/tools/extract-images', multiple: false, accept: PDF_ACCEPT },
    fields: [],
    outputNote: 'Downloads a ZIP with every embedded image.',
  },
  {
    slug: 'redact',
    title: 'Redact text',
    description: 'Permanently remove every occurrence of a word or phrase.',
    icon: EyeOff,
    runner: { type: 'api', endpoint: '/api/v1/tools/redact', multiple: false, accept: PDF_ACCEPT },
    fields: [
      { kind: 'text', name: 'text', label: 'Text to redact', defaultValue: '', required: true, maxLength: 200 },
    ],
    outputNote: 'Downloads a PDF where the text is removed, not just covered.',
  },
  {
    slug: 'flatten',
    title: 'Flatten PDF',
    description: 'Bake annotations and form fields into the page content.',
    icon: Layers,
    runner: { type: 'api', endpoint: '/api/v1/tools/flatten', multiple: false, accept: PDF_ACCEPT },
    fields: [],
    outputNote: 'Downloads a PDF whose annotations and form fields are no longer editable.',
  },
  {
    slug: 'metadata',
    title: 'Edit metadata',
    description: 'Change the title, author, subject, and keywords.',
    icon: Tags,
    runner: { type: 'api', endpoint: '/api/v1/tools/metadata', multiple: false, accept: PDF_ACCEPT },
    fields: [
      { kind: 'text', name: 'title', label: 'Title', defaultValue: '', maxLength: 300, helperText: 'Leave empty to keep the current value.' },
      { kind: 'text', name: 'author', label: 'Author', defaultValue: '', maxLength: 300, helperText: 'Leave empty to keep the current value.' },
      { kind: 'text', name: 'subject', label: 'Subject', defaultValue: '', maxLength: 300, helperText: 'Leave empty to keep the current value.' },
      { kind: 'text', name: 'keywords', label: 'Keywords', defaultValue: '', maxLength: 300, helperText: 'Leave empty to keep the current value.' },
    ],
    outputNote: 'Downloads a PDF with the updated document properties.',
  },
  {
    slug: 'repair',
    title: 'Repair PDF',
    description: 'Rebuild a damaged PDF file structure where possible.',
    icon: HeartPulse,
    runner: { type: 'api', endpoint: '/api/v1/tools/repair', multiple: false, accept: PDF_ACCEPT },
    fields: [],
    outputNote: 'Downloads a rebuilt copy. Some damage cannot be recovered.',
  },
  {
    slug: 'compress',
    title: 'Compress PDF',
    description: 'Reduce file size with a balanced or strong profile.',
    icon: Minimize2,
    runner: { type: 'api', endpoint: '/api/v1/pdf/compress', multiple: false, accept: PDF_ACCEPT },
    fields: [
      {
        kind: 'select',
        name: 'profile',
        label: 'Profile',
        defaultValue: 'balanced',
        options: [
          { value: 'balanced', label: 'Balanced' },
          { value: 'strong', label: 'Strong (smaller, lower quality)' },
        ],
      },
    ],
    outputNote: 'Downloads a compressed PDF.',
  },
];

export function getToolBySlug(slug: string): ToolDefinition | undefined {
  return TOOLS.find((tool) => tool.slug === slug);
}
