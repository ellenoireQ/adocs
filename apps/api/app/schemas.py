from pydantic import BaseModel


class PDFMetadata(BaseModel):
    title: str | None = None
    author: str | None = None
    subject: str | None = None
    keywords: str | None = None
    creator: str | None = None
    producer: str | None = None
    creation_date: str | None = None
    modification_date: str | None = None


class PageSummary(BaseModel):
    page_number: int
    width: float
    height: float
    orientation: str
    rotation: int


class DocumentStatistics(BaseModel):
    total_characters: int
    total_words: int
    total_lines: int
    total_images: int
    total_links: int
    total_annotations: int


class PDFInspectionResponse(BaseModel):
    file_name: str
    file_size: int
    pdf_version: str | None
    page_count: int
    metadata: PDFMetadata
    pages: list[PageSummary]
    statistics: DocumentStatistics
