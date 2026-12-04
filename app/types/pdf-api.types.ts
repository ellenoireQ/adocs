export interface PDFInspectionResponse {
  file_name: string;
  file_size: number;
  pdf_version: string | null;
  page_count: number;
  metadata: {
    title: string | null;
    author: string | null;
    subject: string | null;
    keywords: string | null;
    creator: string | null;
    producer: string | null;
    creation_date: string | null;
    modification_date: string | null;
  };
  pages: Array<{
    page_number: number;
    width: number;
    height: number;
    orientation: 'portrait' | 'landscape' | 'square';
    rotation: number;
  }>;
  statistics: {
    total_characters: number;
    total_words: number;
    total_lines: number;
    total_images: number;
    total_links: number;
    total_annotations: number;
  };
}
