export interface Tool {
  id: string;
  name: string;
  description: string;
  category: string;
  iconName: string;
  path: string;
  isFunctional: boolean;
  tagline: string;
  instructions: string;
  isComingSoon?: boolean;
}

export const CATEGORIES = {
  ORGANIZE: "Organize PDF",
  EDIT: "Edit PDF",
  SECURITY: "PDF Security",
  INTELLIGENCE: "PDF Intelligence",
  CONVERT_FROM: "Convert from PDF",
  CONVERT_TO: "Convert to PDF"
};

export const toolsRegistry: Tool[] = [
  // Organize PDF
  {
    id: "merge-pdf",
    name: "Merge PDF",
    description: "Combine multiple PDF files into one document in your preferred order.",
    category: CATEGORIES.ORGANIZE,
    iconName: "Combine",
    path: "/tools/merge-pdf",
    isFunctional: true,
    tagline: "Merge multiple PDFs locally.",
    instructions: "Upload two or more PDF files. Reorder them and merge into a single PDF in seconds."
  },
  {
    id: "split-pdf",
    name: "Split PDF",
    description: "Extract specific page ranges or split every page into separate PDF files.",
    category: CATEGORIES.ORGANIZE,
    iconName: "Scissors",
    path: "/tools/split-pdf",
    isFunctional: true,
    tagline: "Split PDF pages instantly.",
    instructions: "Upload a PDF, specify your page ranges, and generate split PDFs locally."
  },
  {
    id: "remove-pages",
    name: "Remove pages",
    description: "Delete unwanted pages from your PDF file and save the rest.",
    category: CATEGORIES.ORGANIZE,
    iconName: "Trash2",
    path: "/tools/remove-pages",
    isFunctional: true,
    tagline: "Delete pages from PDF.",
    instructions: "Upload a PDF, select pages to exclude, and download the new sanitized PDF."
  },
  {
    id: "extract-pages",
    name: "Extract pages",
    description: "Extract only the pages you need from your PDF into a separate file.",
    category: CATEGORIES.ORGANIZE,
    iconName: "Download",
    path: "/tools/extract-pages",
    isFunctional: true,
    tagline: "Extract pages from PDF.",
    instructions: "Select and download only specific pages from your uploaded PDF."
  },
  {
    id: "organize-pdf",
    name: "Organize PDF",
    description: "Reorder and delete pages visually in a page layout editor.",
    category: CATEGORIES.ORGANIZE,
    iconName: "LayoutGrid",
    path: "/tools/organize-pdf",
    isFunctional: true,
    tagline: "Reorder and organize pages visually.",
    instructions: "Drag to reorder or trash pages in my visual page organizer."
  },
  {
    id: "scan-to-pdf",
    name: "Scan to PDF",
    description: "Scan documents using your webcam or camera and compile them into a PDF.",
    category: CATEGORIES.ORGANIZE,
    iconName: "Camera",
    path: "/tools/scan-to-pdf",
    isFunctional: true,
    tagline: "Convert camera frames into PDF.",
    instructions: "Allow camera access, capture document snapshots, and compile them to a single PDF."
  },



  // Convert to PDF
  {
    id: "jpg-to-pdf",
    name: "JPG → PDF",
    description: "Convert JPG, JPEG, and PNG images into a clean PDF document.",
    category: CATEGORIES.CONVERT_TO,
    iconName: "Image",
    path: "/tools/jpg-to-pdf",
    isFunctional: true,
    tagline: "Pack images into a PDF.",
    instructions: "Drag and drop one or more images, reorder them, and convert them to a PDF."
  },
  {
    id: "word-to-pdf",
    name: "WORD → PDF",
    description: "Convert DOCX and DOC documents into PDF layout format.",
    category: CATEGORIES.CONVERT_TO,
    iconName: "FileText",
    path: "/tools/word-to-pdf",
    isFunctional: true,
    tagline: "Convert Word documents to PDF.",
    instructions: "Upload your .docx file. The text contents will be formatted and exported as a PDF.",
    isComingSoon: true
  },
  {
    id: "ppt-to-pdf",
    name: "POWERPOINT → PDF",
    description: "Convert PowerPoint slides (PPTX) into a portable PDF document.",
    category: CATEGORIES.CONVERT_TO,
    iconName: "Presentation",
    path: "/tools/ppt-to-pdf",
    isFunctional: true,
    tagline: "Convert PowerPoint to PDF.",
    instructions: "Upload PowerPoint slides. My client-side rendering engine converts them to PDF pages.",
    isComingSoon: true
  },
  {
    id: "excel-to-pdf",
    name: "EXCEL → PDF",
    description: "Convert Excel spreadsheets (XLSX) to clean tables inside a PDF.",
    category: CATEGORIES.CONVERT_TO,
    iconName: "FileSpreadsheet",
    path: "/tools/excel-to-pdf",
    isFunctional: true,
    tagline: "Convert spreadsheet tables to PDF.",
    instructions: "Upload a spreadsheet. My engine parses rows and cells to generate a clean table inside a PDF.",
    isComingSoon: true
  },

  // Convert from PDF
  {
    id: "pdf-to-jpg",
    name: "PDF → JPG",
    description: "Render PDF pages into high-resolution JPG images.",
    category: CATEGORIES.CONVERT_FROM,
    iconName: "ImageDown",
    path: "/tools/pdf-to-jpg",
    isFunctional: true,
    tagline: "Export PDF pages as JPGs.",
    instructions: "Upload a PDF. My browser engine renders each page onto a canvas and downloads them."
  },
  {
    id: "pdf-to-word",
    name: "PDF → WORD",
    description: "Extract text from PDF pages and format it into a editable DOCX document.",
    category: CATEGORIES.CONVERT_FROM,
    iconName: "FileDown",
    path: "/tools/pdf-to-word",
    isFunctional: true,
    tagline: "Export text to DOCX format.",
    instructions: "Upload a PDF and extract text structures directly into a clean Word document (.docx).",
    isComingSoon: true
  },
  {
    id: "pdf-to-ppt",
    name: "PDF → POWERPOINT",
    description: "Convert pages of a PDF document into a slide presentation (PPTX).",
    category: CATEGORIES.CONVERT_FROM,
    iconName: "Presentation",
    path: "/tools/pdf-to-ppt",
    isFunctional: true,
    tagline: "Convert PDF slides to PPTX.",
    instructions: "Convert your PDF pages into slides using my offline presentation builder.",
    isComingSoon: true
  },
  {
    id: "pdf-to-excel",
    name: "PDF → EXCEL",
    description: "Extract tables and rows from a PDF and structure them into an XLSX file.",
    category: CATEGORIES.CONVERT_FROM,
    iconName: "FileSpreadsheet",
    path: "/tools/pdf-to-excel",
    isFunctional: true,
    tagline: "Extract tables to spreadsheet.",
    instructions: "Upload a PDF containing tables and structure them directly into an Excel worksheet.",
    isComingSoon: true
  },

  // Edit PDF
  {
    id: "rotate-pdf",
    name: "Rotate PDF",
    description: "Rotate one or multiple pages in your PDF by 90, 180, or 270 degrees.",
    category: CATEGORIES.EDIT,
    iconName: "RotateCw",
    path: "/tools/rotate-pdf",
    isFunctional: true,
    tagline: "Rotate PDF pages.",
    instructions: "Upload a PDF, select pages, choose rotation angle, and compile locally."
  },
  {
    id: "add-page-numbers",
    name: "Add page numbers",
    description: "Number the pages of your PDF document automatically at the top or bottom.",
    category: CATEGORIES.EDIT,
    iconName: "Binary",
    path: "/tools/add-page-numbers",
    isFunctional: true,
    tagline: "Add dynamic page numbers.",
    instructions: "Select position, format, start index, and add page numbers directly to your PDF."
  },
  {
    id: "add-watermark",
    name: "Add watermark",
    description: "Add a text overlay or image watermark across your PDF pages.",
    category: CATEGORIES.EDIT,
    iconName: "Stamp",
    path: "/tools/add-watermark",
    isFunctional: true,
    tagline: "Add text or image watermark.",
    instructions: "Customize text, opacity, size, and rotation angle to stamp watermark on all pages."
  },
  {
    id: "crop-pdf",
    name: "Crop PDF",
    description: "Adjust the margins and crop boundary dimensions of your PDF pages.",
    category: CATEGORIES.EDIT,
    iconName: "Crop",
    path: "/tools/crop-pdf",
    isFunctional: true,
    tagline: "Crop PDF viewport boundaries.",
    instructions: "Specify padding and cropping boxes to clean up page margins locally."
  },


  // PDF Security
  {
    id: "unlock-pdf",
    name: "Unlock PDF",
    description: "Remove security passwords and decryption keys from your PDF files.",
    category: CATEGORIES.SECURITY,
    iconName: "LockOpen",
    path: "/tools/unlock-pdf",
    isFunctional: true,
    tagline: "Remove PDF security passwords.",
    instructions: "Provide the current owner password to unlock and decrypt your PDF permanently."
  },
  {
    id: "protect-pdf",
    name: "Protect PDF",
    description: "Encrypt and secure your PDF with owner and user access passwords.",
    category: CATEGORIES.SECURITY,
    iconName: "Lock",
    path: "/tools/protect-pdf",
    isFunctional: true,
    tagline: "Password-encrypt PDF files.",
    instructions: "Provide passwords to encrypt your PDF with modern AES standards directly in-browser."
  },

  // PDF Intelligence
  {
    id: "ai-pdf-summarizer",
    name: "Ai PDF Summarizer",
    description: "Summarize text content, sections, and tables inside your PDF document using AI models.",
    category: CATEGORIES.INTELLIGENCE,
    iconName: "Brain",
    path: "/tools/ai-pdf-summarizer",
    isFunctional: true,
    tagline: "Summarize PDF documents locally.",
    instructions: "Upload your PDF file. The browser intelligence parser extracts content and returns a summarized brief."
  },
  {
    id: "ai-pdf-translator",
    name: "Ai PDF Translator",
    description: "Translate multi-language text runs and documents in your PDF cleanly using local AI.",
    category: CATEGORIES.INTELLIGENCE,
    iconName: "Languages",
    path: "/tools/ai-pdf-translator",
    isFunctional: true,
    tagline: "Translate PDF documents locally.",
    instructions: "Upload a PDF, select target language, and generate translated output in seconds."
  },
  {
    id: "ai-pdf-to-markdown",
    name: "Ai PDF → Markdown",
    description: "Convert PDF structures, page elements, and tables into clean formatted Markdown code.",
    category: CATEGORIES.INTELLIGENCE,
    iconName: "FileCode",
    path: "/tools/ai-pdf-to-markdown",
    isFunctional: true,
    tagline: "Export PDF layout to Markdown syntax.",
    instructions: "Upload a PDF to parse titles, headings, and lists directly to markdown."
  },
  {
    id: "ai-pdf-to-json",
    name: "Ai PDF → JSON",
    description: "Extract text paragraphs, schema structures, and data arrays from a PDF into JSON structures.",
    category: CATEGORIES.INTELLIGENCE,
    iconName: "Binary",
    path: "/tools/ai-pdf-to-json",
    isFunctional: true,
    tagline: "Unpack PDF properties into JSON schema.",
    instructions: "Upload a PDF containing layout nodes to compile them into standard JSON data properties."
  },
];
