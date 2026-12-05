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



class PDFInspectionResponse(BaseModel):
    file_name: str
    file_size: int
    pdf_version: str | None
    page_count: int
    metadata: PDFMetadata
