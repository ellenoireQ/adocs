# PaperMind

**PDF Inspection & Editing Workspace**

PaperMind is a web-based PDF workspace for viewing, inspecting,
annotating, and manipulating PDF documents through a unified interface.

The product combines three capabilities:

1.  **PDF Viewer** --- A high-performance document viewing experience.
2.  **PDF Editor** --- Tools for annotating and manipulating PDF
    documents.
3.  **PDF Inspector** --- Tools for examining document metadata, page
    geometry, fonts, images, text, and internal properties.

PaperMind prioritizes deterministic document-processing techniques. It
does not require generative AI or LLM services. Machine Learning may be
introduced later where it provides measurable value.

------------------------------------------------------------------------

## 1. Product Vision

PaperMind should feel like a professional document workspace rather than
a basic PDF preview page.

Users should be able to open a document, navigate its pages, inspect its
properties, annotate content, and export changes without leaving the
workspace.

The interface must follow **Material Design principles using Material UI
(MUI)**. Use MUI components and theming consistently instead of building
a separate visual system with ad hoc CSS.

------------------------------------------------------------------------

## 2. Core Features

### 2.1 PDF Viewer

-   PDF document rendering.
-   Page navigation.
-   Zoom in / zoom out.
-   Page rotation.
-   Single-page and continuous scrolling modes.
-   Thumbnail navigation.
-   Text selection.
-   Text search.
-   Bookmark navigation.
-   Document outline navigation.

### 2.2 PDF Editor

-   Text highlighting.
-   Underlining and strikethrough.
-   Freehand drawing.
-   Shape and arrow annotations.
-   Text annotations.
-   Signature insertion.
-   Image insertion.
-   Page reordering and deletion.
-   Page rotation.
-   PDF export.

### 2.3 PDF Inspection Tools

**Document information** - File name and file size. - PDF version and
page count. - Creation and modification dates. - Author, title, subject,
and keywords.

**Page inspection** - Page dimensions and orientation. - MediaBox,
CropBox, BleedBox, and TrimBox. - Page rotation.

**Content inspection** - Extracted text. - Font information. - Embedded
images. - Text coordinates. - Object information and document structure.

**Document analysis** - Word and character counts. - Page statistics. -
Document comparison. - Text extraction. - Metadata validation.

### 2.4 PDF File Tools

-   Merge PDF files and choose their page order.
-   Extract selected pages or page ranges into separate PDFs.
-   Compress image-heavy PDFs while preserving searchable text and vector
    content.
-   Convert a PDF to Word and add a signature in the PDF editor.
-   OCR scanned pages without selectable text during PDF-to-Word conversion so
    recognized text can be edited in Word. Tesseract setup requirements are documented in
    [`apps/api/README.md`](apps/api/README.md).

------------------------------------------------------------------------

## 3. Technology Stack

### Frontend

-   TypeScript
-   Next.js
-   React
-   Material UI (MUI)
-   MUI Icons

### PDF Engine

-   Mozilla PDF.js --- PDF rendering and text-layer support.
-   pdf-lib --- PDF modification and generation.

### Backend

-   Python
-   FastAPI
-   PyMuPDF

### Database and Infrastructure

-   PostgreSQL
-   Supabase Authentication
-   Object Storage

### Optional Processing Tools

-   Tesseract OCR
-   OpenCV
-   Camelot
-   pdfplumber
-   Scikit-learn for optional classical Machine Learning features.

------------------------------------------------------------------------

## 4. UI and Design System

### 4.1 Design Direction

The application must use **Material UI (MUI)** as its primary component
library and design system.

Design goals:

-   Professional, clean, and information-dense.
-   Consistent Material Design patterns.
-   Clear visual hierarchy.
-   Predictable interaction behavior.
-   Strong keyboard and accessibility support.
-   Suitable for long document-inspection sessions.
-   Responsive, with desktop as the primary workspace target.

### 4.2 MUI Implementation Rules

-   Use MUI components for standard interface elements.
-   Use `ThemeProvider` and `createTheme` for global design tokens.
-   Use `CssBaseline` to establish consistent browser defaults.
-   Use the MUI `sx` prop for small, local styling adjustments.
-   Use theme overrides for shared component styling.
-   Avoid scattered hardcoded colors, spacing values, and typography.
-   Do not mix MUI with another component library for equivalent
    controls.
-   Use MUI Icons for toolbar and navigation icons.
-   Prefer accessible MUI components over custom controls when suitable.

Custom CSS is allowed when required for the PDF canvas, text layer,
annotation overlays, or specialized workspace behavior. These areas
should not be forced into standard MUI components.

### 4.3 Suggested Workspace Layout

``` text
+----------------------------------------------------------------+
| AppBar: Logo | File | Edit | View | Tools | Export | Account   |
+----------------------------------------------------------------+
| Toolbar: Select | Hand | Highlight | Draw | Text | Search     |
+----------+--------------------------------------+--------------+
|          |                                      |              |
| LEFT     |          PDF WORKSPACE               | RIGHT        |
| DRAWER   |                                      | INSPECTOR    |
|          |                                      |              |
| Pages    |          DOCUMENT VIEWER             | Properties   |
| Outline  |                                      | Annotations  |
| Bookmarks|                                      | Page Details |
|          |                                      | Fonts        |
|          |                                      | Images       |
+----------+--------------------------------------+--------------+
| Status Bar: Page 1 of N | Zoom | Dimensions | Document Status  |
+----------------------------------------------------------------+
```

### 4.4 Suggested MUI Components

  UI area                      MUI component
  ---------------------------- ----------------------------------------------
  Application header           `AppBar`, `Toolbar`
  Main layout                  `Box`, `Stack`, `Grid`
  Navigation                   `Drawer`, `List`, `ListItemButton`
  Toolbars                     `ToggleButtonGroup`, `IconButton`, `Tooltip`
  Actions                      `Button`, `Menu`, `MenuItem`
  Properties                   `Tabs`, `Tab`, `Paper`, `Accordion`
  Dialogs                      `Dialog`, `DialogTitle`, `DialogContent`
  Status and feedback          `Snackbar`, `Alert`, `LinearProgress`
  Inputs                       `TextField`, `Select`, `Checkbox`
  Document labels              `Chip`, `Badge`
  Resizable workspace panels   Custom layout implementation

The PDF page rendering surface should remain a dedicated rendering
layer. MUI should provide the surrounding application interface, not
replace the PDF rendering engine.

### 4.5 Theme Requirements

Provide light and dark themes using MUI's theme system.

Centralize:

-   Color palette.
-   Typography.
-   Spacing.
-   Shape and border radius.
-   Shadows.
-   Component defaults.
-   Component style overrides.

Avoid defining unrelated one-off visual styles inside individual
components.

------------------------------------------------------------------------

## 5. Architecture Principles

PaperMind must follow a modular architecture.

The PDF viewer, editor, and inspection engine must not be tightly
coupled.

### Architectural Requirements

1.  Separate rendering logic from document manipulation.
2.  Keep PDF processing independent from UI components.
3.  Avoid unnecessary global state.
4.  Use strongly typed interfaces.
5.  Prefer reusable and composable modules.
6.  Keep document-processing operations testable.
7.  Avoid unnecessary dependencies.
8.  Design for future feature extensions.

### Suggested Module Structure

``` text
papermind/
├── apps/
│   ├── web/
│   │   ├── app/
│   │   ├── components/
│   │   ├── features/
│   │   ├── hooks/
│   │   ├── theme/
│   │   └── styles/
│   │
│   └── api/
│       ├── app/
│       ├── routes/
│       ├── services/
│       └── schemas/
│
├── packages/
│   ├── pdf-core/
│   │   ├── document/
│   │   ├── rendering/
│   │   ├── navigation/
│   │   └── types/
│   │
│   ├── pdf-editor/
│   │   ├── annotations/
│   │   ├── drawing/
│   │   ├── pages/
│   │   └── export/
│   │
│   ├── pdf-inspector/
│   │   ├── metadata/
│   │   ├── fonts/
│   │   ├── images/
│   │   ├── text/
│   │   └── structure/
│   │
│   └── shared/
│       ├── types/
│       └── utilities/
│
├── infrastructure/
├── docs/
└── README.md
```

This is a proposed logical structure. Adjust physical package boundaries
when implementation requirements justify it.

------------------------------------------------------------------------

## 6. Development Roadmap

### Phase 1 --- Foundation

-   Initialize project structure.
-   Configure TypeScript and Next.js.
-   Install and configure Material UI.
-   Establish the MUI theme and application shell.
-   Integrate PDF.js.
-   Implement PDF loading and page rendering.
-   Implement basic page navigation.

### Phase 2 --- Viewer Experience

-   Zoom controls.
-   Page rotation.
-   Thumbnail sidebar.
-   Document outline.
-   Text selection.
-   Text search.
-   Keyboard shortcuts.
-   Light and dark themes.

### Phase 3 --- Annotation Engine

-   Highlight annotations.
-   Underline and strikethrough.
-   Freehand drawing.
-   Shape annotations.
-   Text annotations.
-   Annotation persistence.

### Phase 4 --- PDF Editing

-   Page deletion and reordering.
-   Page rotation.
-   Image insertion.
-   Signature insertion.
-   PDF export.

### Phase 5 --- Inspection Engine

-   Metadata extraction.
-   Page dimension inspection.
-   Font inspection.
-   Image extraction.
-   Text coordinate inspection.
-   Document statistics.

### Phase 6 --- SaaS Infrastructure

-   User authentication.
-   Document storage.
-   User workspaces.
-   Document permissions.
-   Subscription management.
-   Usage limits.

### Phase 7 --- Advanced Analytics

-   Document comparison.
-   OCR integration.
-   Document classification.
-   Statistical analysis.
-   Optional anomaly detection.

------------------------------------------------------------------------

## 7. Performance Requirements

PDF rendering performance is a major priority.

The implementation should consider:

-   Lazy page rendering.
-   Virtualized page lists.
-   Rendering only visible pages.
-   Efficient thumbnail generation.
-   Web Workers for PDF processing.
-   Avoiding unnecessary React re-renders.
-   Proper memory management.
-   Efficient handling of large documents.

Do not render every page simultaneously when dealing with large PDF
files.

Annotation coordinates must be stored relative to the PDF page
coordinate system rather than screen pixels. This ensures annotations
remain correctly positioned when zooming, rotating, or resizing the
workspace.

------------------------------------------------------------------------

## 8. Security Requirements

PDF documents are untrusted user input.

The application must:

-   Validate uploaded file types.
-   Enforce upload size limits.
-   Isolate document processing.
-   Avoid executing embedded document content.
-   Apply access control to stored documents.
-   Use secure temporary file handling.
-   Prevent unauthorized document access.
-   Avoid exposing internal storage paths.

Document processing should be designed with malformed and potentially
malicious PDF files in mind.

------------------------------------------------------------------------

## 9. AI Coding Agent Instructions

When contributing to PaperMind, follow these instructions.

### General Rules

1.  Understand the existing project architecture before making changes.
2.  Do not introduce unnecessary abstractions.
3.  Do not implement unrelated features.
4.  Keep modules focused on their responsibilities.
5.  Avoid duplicating existing functionality.
6.  Prefer simple, maintainable solutions.
7.  Use TypeScript strict typing.
8.  Handle errors explicitly.
9.  Write tests for important functionality.
10. Update documentation when architecture changes.

### UI and MUI Rules

-   Use Material UI as the primary UI component library.
-   Follow the established MUI theme.
-   Do not introduce a second component library without a clear
    technical reason.
-   Do not hardcode styles that should be theme tokens.
-   Keep PDF canvas and annotation rendering separate from standard MUI
    layout components.
-   Ensure toolbars, drawers, dialogs, and controls are keyboard
    accessible.
-   Maintain consistent spacing, typography, and interaction patterns.

### PDF Implementation Rules

-   Do not put PDF processing logic directly inside React components.
-   Keep PDF rendering separate from annotation logic.
-   Do not mix PDF manipulation with UI state management.
-   Use Web Workers when appropriate.
-   Prefer existing stable PDF libraries over reinventing complex PDF
    internals.
-   Do not assume all PDFs contain extractable text.
-   Support scanned PDFs as a separate processing case.
-   Preserve original documents unless the user explicitly exports
    modifications.

### Development Workflow

Before implementing a feature:

1.  Inspect the existing source code.
2.  Identify the responsible module.
3.  Define required interfaces and types.
4.  Implement the smallest working solution.
5.  Add appropriate tests.
6.  Verify integration with existing modules.
7.  Document important architectural decisions.

Do not generate the entire application in one step. Implement features
incrementally and verify each phase before proceeding.

------------------------------------------------------------------------

## 10. Project Philosophy

PaperMind is an engineering-focused product.

The priority is not the number of features but the quality of the
underlying document-processing architecture.

The application should be:

-   Modular.
-   Predictable.
-   Performant.
-   Extensible.
-   Maintainable.
-   Reliable.

Prefer deterministic processing whenever possible. Machine Learning
should only be introduced when it provides a measurable advantage over
conventional algorithms.

------------------------------------------------------------------------

## 11. License

Licensed under the GNU Affero General Public License v3.0 (AGPL-3.0). See [LICENSE](./LICENSE).

PyMuPDF (used in `apps/api`) is also AGPL-3.0, so AGPL-3.0 keeps the project consistent with it. Other dependencies (pdfjs-dist, pdf-lib, MUI) are permissive and compatible. Review license compatibility before commercial distribution.

------------------------------------------------------------------------

**Project:** PaperMind\
**Category:** PDF Workspace / Document Processing SaaS\
**Platform:** Web-based\
**UI System:** Material UI (MUI)\
**Primary Focus:** PDF Viewing, Editing, and Inspection\
**AI Dependency:** None required\
**Development Status:** In Progress - frontend phases 1-5 complete; Python API foundation started

------------------------------------------------------------------------

## Python Backend API

The initial FastAPI backend is in `apps/api/`. It provides a health check, an
in-memory PDF inspection endpoint, and PDF-to-Word conversion with text and
image extraction powered by PyMuPDF. It does not yet provide authentication or
persistent document storage.

On Windows, start it from `apps/api`:

```powershell
py -3 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements-dev.txt
.\.venv\Scripts\python.exe -m uvicorn app.main:app --reload --port 8000
```

API documentation: `http://localhost:8000/docs`.
The web app uses `http://localhost:8000` by default. Set
`NEXT_PUBLIC_API_URL` before starting Next.js to use a different API origin.

See [`apps/api/README.md`](apps/api/README.md) for endpoint details and limits.
