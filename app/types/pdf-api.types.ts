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
}
