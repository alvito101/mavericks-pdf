import { PDFDocument, rgb, degrees, StandardFonts, PDFName } from "pdf-lib";
import JSZip from "jszip";
// @ts-ignore
import { encryptPDF } from "@pdfsmaller/pdf-encrypt-lite";
// @ts-ignore
import { decryptPDF } from "@pdfsmaller/pdf-decrypt";

// Helper to convert hexadecimal color to rgb color values
function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const cleanHex = hex.replace("#", "");
  const num = parseInt(cleanHex, 16);
  return {
    r: ((num >> 16) & 255) / 255,
    g: ((num >> 8) & 255) / 255,
    b: (num & 255) / 255,
  };
}

// 1. Merge PDF files
export async function mergePDFs(files: File[]): Promise<Uint8Array> {
  const mergedPdf = await PDFDocument.create();
  for (const file of files) {
    const buffer = await file.arrayBuffer();
    const pdf = await PDFDocument.load(buffer);
    const pages = await mergedPdf.copyPages(pdf, pdf.getPageIndices());
    pages.forEach((page) => mergedPdf.addPage(page));
  }
  return await mergedPdf.save();
}

// 2. Split PDF files
export async function splitPDF(
  file: File,
  rangesStr: string
): Promise<{ name: string; bytes: Uint8Array }[]> {
  const buffer = await file.arrayBuffer();
  const pdf = await PDFDocument.load(buffer);
  const totalPages = pdf.getPageCount();
  const outputFiles: { name: string; bytes: Uint8Array }[] = [];

  // Parse ranges (e.g. "1-2, 4, 5-7")
  const ranges = rangesStr.split(",").map((r) => r.trim());
  
  for (let i = 0; i < ranges.length; i++) {
    const range = ranges[i];
    if (!range) continue;
    
    let start = 0;
    let end = 0;
    
    if (range.includes("-")) {
      const parts = range.split("-");
      start = parseInt(parts[0], 10) - 1;
      end = parseInt(parts[1], 10) - 1;
    } else {
      start = parseInt(range, 10) - 1;
      end = start;
    }

    if (isNaN(start) || isNaN(end) || start < 0 || end >= totalPages || start > end) {
      throw new Error(`Invalid range: ${range}`);
    }

    const subPdf = await PDFDocument.create();
    const indices: number[] = [];
    for (let idx = start; idx <= end; idx++) {
      indices.push(idx);
    }

    const pages = await subPdf.copyPages(pdf, indices);
    pages.forEach((page) => subPdf.addPage(page));
    const bytes = await subPdf.save();
    
    const baseName = file.name.replace(/\.[^/.]+$/, "");
    outputFiles.push({
      name: `${baseName}_part_${i + 1}.pdf`,
      bytes,
    });
  }

  return outputFiles;
}

// 3. Remove Pages
export async function removePages(file: File, pagesToRemoveStr: string): Promise<Uint8Array> {
  const buffer = await file.arrayBuffer();
  const pdf = await PDFDocument.load(buffer);
  const totalPages = pdf.getPageCount();

  const toRemove = pagesToRemoveStr
    .split(",")
    .map((p) => parseInt(p.trim(), 10) - 1)
    .filter((p) => !isNaN(p) && p >= 0 && p < totalPages)
    .sort((a, b) => b - a); // Sort descending to prevent shift issues

  if (toRemove.length === 0) {
    throw new Error("No valid pages selected for removal.");
  }
  if (toRemove.length >= totalPages) {
    throw new Error("Cannot remove all pages from a PDF.");
  }

  toRemove.forEach((idx) => {
    pdf.removePage(idx);
  });

  return await pdf.save();
}

// 4. Extract Pages
export async function extractPages(file: File, pagesToExtractStr: string): Promise<Uint8Array> {
  const buffer = await file.arrayBuffer();
  const pdf = await PDFDocument.load(buffer);
  const totalPages = pdf.getPageCount();

  const toExtract = pagesToExtractStr
    .split(",")
    .map((p) => parseInt(p.trim(), 10) - 1)
    .filter((p) => !isNaN(p) && p >= 0 && p < totalPages);

  if (toExtract.length === 0) {
    throw new Error("No valid pages selected for extraction.");
  }

  const subPdf = await PDFDocument.create();
  const pages = await subPdf.copyPages(pdf, toExtract);
  pages.forEach((page) => subPdf.addPage(page));

  return await subPdf.save();
}

// 5. Rotate PDF
export async function rotatePDF(
  file: File,
  angle: number,
  pagesStr: string = "all",
  customRotations?: { index: number; rotation: number }[]
): Promise<Uint8Array> {
  const buffer = await file.arrayBuffer();
  const pdf = await PDFDocument.load(buffer);
  const totalPages = pdf.getPageCount();

  if (customRotations && customRotations.length > 0) {
    customRotations.forEach((item) => {
      const idx = item.index - 1;
      if (idx >= 0 && idx < totalPages) {
        const page = pdf.getPage(idx);
        const currentRotation = page.getRotation().angle;
        page.setRotation(degrees((currentRotation + item.rotation) % 360));
      }
    });
  } else {
    let targetIndices: number[] = [];
    if (pagesStr.toLowerCase() === "all") {
      targetIndices = pdf.getPageIndices();
    } else if (pagesStr.toLowerCase() === "odd") {
      targetIndices = pdf.getPageIndices().filter((idx) => idx % 2 === 0); // 0-indexed is page 1 (odd)
    } else if (pagesStr.toLowerCase() === "even") {
      targetIndices = pdf.getPageIndices().filter((idx) => idx % 2 !== 0); // 0-indexed is page 2 (even)
    } else if (pagesStr.toLowerCase() !== "none") {
      targetIndices = pagesStr
        .split(",")
        .map((p) => parseInt(p.trim(), 10) - 1)
        .filter((p) => !isNaN(p) && p >= 0 && p < totalPages);
    }

    targetIndices.forEach((idx) => {
      const page = pdf.getPage(idx);
      const currentRotation = page.getRotation().angle;
      page.setRotation(degrees((currentRotation + angle) % 360));
    });
  }

  return await pdf.save();
}

// 6. Add Page Numbers
export async function addPageNumbers(
  file: File,
  position: string,
  startNumber: number = 1,
  style: string = "x-of-y"
): Promise<Uint8Array> {
  const buffer = await file.arrayBuffer();
  const pdf = await PDFDocument.load(buffer);
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const totalPages = pdf.getPageCount();

  for (let idx = 0; idx < totalPages; idx++) {
    const page = pdf.getPage(idx);
    const { width, height } = page.getSize();
    
    let text = "";
    const currentNum = idx + startNumber;
    const totalNum = totalPages + startNumber - 1;
    
    switch (style) {
      case "x":
        text = `${currentNum}`;
        break;
      case "x-dot":
        text = `${currentNum}.`;
        break;
      case "angle-x":
        text = `<${currentNum}>`;
        break;
      case "bracket-x":
        text = `[${currentNum}]`;
        break;
      case "paren-x":
        text = `(${currentNum})`;
        break;
      case "x-of-y":
      default:
        text = `${currentNum} of ${totalNum}`;
        break;
    }

    const textWidth = text.length * 5;
    
    let x = width / 2 - textWidth / 2;
    let y = 20;

    if (position === "bottom-right") {
      x = width - textWidth - 20;
    } else if (position === "top-right") {
      x = width - textWidth - 20;
      y = height - 30;
    } else if (position === "top-center") {
      x = width / 2 - textWidth / 2;
      y = height - 30;
    }

    page.drawText(text, {
      x,
      y,
      size: 9,
      font,
      color: rgb(0.63, 0.63, 0.67), // secondary gray
    });
  }

  return await pdf.save();
}

// 7. Add Watermark
export async function addWatermark(
  file: File,
  text: string,
  opacity: number = 0.3,
  rotationAngle: number = 45,
  colorHex: string = "#FF8A00",
  imageFile: File | null = null,
  imageScale: number = 50
): Promise<Uint8Array> {
  const buffer = await file.arrayBuffer();
  const pdf = await PDFDocument.load(buffer);
  const totalPages = pdf.getPageCount();

  let watermarkImage;
  if (imageFile) {
    const imageBytes = await imageFile.arrayBuffer();
    if (imageFile.type === "image/png" || imageFile.name.toLowerCase().endsWith(".png")) {
      watermarkImage = await pdf.embedPng(imageBytes);
    } else {
      watermarkImage = await pdf.embedJpg(imageBytes);
    }
  }

  const font = await pdf.embedFont(StandardFonts.HelveticaBold);
  const color = hexToRgb(colorHex);

  for (let idx = 0; idx < totalPages; idx++) {
    const page = pdf.getPage(idx);
    const { width, height } = page.getSize();
    
    if (watermarkImage) {
      const { width: imgWidth, height: imgHeight } = watermarkImage.scale(imageScale / 100);
      page.drawImage(watermarkImage, {
        x: width / 2 - imgWidth / 2,
        y: height / 2 - imgHeight / 2,
        width: imgWidth,
        height: imgHeight,
        opacity,
        rotate: degrees(rotationAngle),
      });
    } else {
      page.drawText(text, {
        x: width / 2 - 120,
        y: height / 2 - 20,
        size: 40,
        font,
        color: rgb(color.r, color.g, color.b),
        opacity,
        rotate: degrees(rotationAngle),
      });
    }
  }

  return await pdf.save();
}

// 8. Crop PDF page boundaries
export async function cropPDF(
  file: File,
  topPercent: number,
  bottomPercent: number,
  leftPercent: number,
  rightPercent: number
): Promise<Uint8Array> {
  const buffer = await file.arrayBuffer();
  const pdf = await PDFDocument.load(buffer);
  const totalPages = pdf.getPageCount();

  for (let idx = 0; idx < totalPages; idx++) {
    const page = pdf.getPage(idx);
    const { width, height } = page.getSize();
    
    // Convert percentage values to PDF points
    const cropLeftPoints = (leftPercent / 100) * width;
    const cropRightPoints = (rightPercent / 100) * width;
    const cropTopPoints = (topPercent / 100) * height;
    const cropBottomPoints = (bottomPercent / 100) * height;
    
    page.setCropBox(
      cropLeftPoints,
      cropBottomPoints,
      width - cropRightPoints - cropLeftPoints,
      height - cropTopPoints - cropBottomPoints
    );
  }

  return await pdf.save();
}

// 9. JPG / PNG to PDF
export async function imagesToPDF(
  files: File[],
  pageSize?: { width: number; height: number },
  border?: { enabled: boolean; size: "narrow" | "medium" | "large" }
): Promise<Uint8Array> {
  const pdf = await PDFDocument.create();

  for (const file of files) {
    const buffer = await file.arrayBuffer();
    const page = pageSize ? pdf.addPage([pageSize.width, pageSize.height]) : pdf.addPage();
    const { width, height } = page.getSize();
    
    let embeddedImg;
    if (file.type === "image/png") {
      embeddedImg = await pdf.embedPng(buffer);
    } else {
      embeddedImg = await pdf.embedJpg(buffer);
    }

    const { width: imgW, height: imgH } = embeddedImg.scale(1);
    
    let pad = 0;
    if (border && border.enabled) {
      if (border.size === "narrow") pad = 12;
      else if (border.size === "medium") pad = 24;
      else if (border.size === "large") pad = 48;
    }

    const availW = width - 2 * pad;
    const availH = height - 2 * pad;

    // Scale image to fit available page size maintaining ratio
    const scale = Math.min(availW / imgW, availH / imgH);
    const finalW = imgW * scale;
    const finalH = imgH * scale;

    page.drawImage(embeddedImg, {
      x: pad + (availW - finalW) / 2,
      y: pad + (availH - finalH) / 2,
      width: finalW,
      height: finalH,
    });
  }

  return await pdf.save();
}

// 10. Unlock Password-Protected PDF
export async function unlockPDF(file: File, passwordStr: string): Promise<Uint8Array> {
  try {
    const buffer = await file.arrayBuffer();
    const decryptedBytes = await decryptPDF(new Uint8Array(buffer), passwordStr);
    return decryptedBytes;
  } catch (err: any) {
    const msg = err.message || "";
    if (
      msg.includes("password") ||
      msg.includes("decrypt") ||
      msg.includes("encrypted") ||
      msg.includes("authenticate") ||
      msg.includes("incorrect") ||
      msg.includes("invalid") ||
      msg.includes("fail")
    ) {
      throw new Error("Invalid password. Please enter the correct password to unlock this PDF.");
    }
    throw err;
  }
}

// 11. PDF to Text
export async function pdfToText(file: File): Promise<string> {
  const pdfjsLib = await import("pdfjs-dist");
  pdfjsLib.GlobalWorkerOptions.workerSrc = "https://unpkg.com/pdfjs-dist@6.1.200/build/pdf.worker.min.mjs";
  const buffer = await file.arrayBuffer();
  const loadingTask = pdfjsLib.getDocument({ data: buffer });
  const pdf = await loadingTask.promise;
  let fullText = "";

  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i);
    const textContent = await page.getTextContent();
    const pageText = textContent.items
      .map((item: any) => item.str)
      .join(" ");
    fullText += `--- Page ${i} ---\n${pageText}\n\n`;
  }

  return fullText;
}

interface DocxParagraph {
  runs: { text: string; isBold: boolean; isItalic: boolean; isUnderlined: boolean; size: number }[];
  isHeading: boolean;
  align: "left" | "center" | "right";
  spacingAfter: number;
}

function parseOcrText(text: string): DocxParagraph[] {
  const lines = text.split("\n").map(l => l.trim()).filter(Boolean);
  return lines.map((line) => {
    const isHeading = line.length < 60 && line === line.toUpperCase() && !line.match(/[0-9]/);
    return {
      runs: [{ text: line, isBold: isHeading, isItalic: false, isUnderlined: false, size: isHeading ? 26 : 22 }],
      isHeading,
      align: "left",
      spacingAfter: isHeading ? 180 : 120,
    };
  });
}

function escapeXml(unsafe: string): string {
  return unsafe
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function buildDocxXmlFromParagraphs(
  pagesParagraphs: DocxParagraph[][],
  docWidth: number,
  docHeight: number,
  isLandscape: boolean
): string {
  let bodyXml = "";

  for (let pIdx = 0; pIdx < pagesParagraphs.length; pIdx++) {
    const paragraphs = pagesParagraphs[pIdx];
    
    // Page break before pages > 1
    if (pIdx > 0) {
      bodyXml += `
        <w:p>
          <w:r>
            <w:br w:type="page"/>
          </w:r>
        </w:p>
      `;
    }

    paragraphs.forEach((p) => {
      // Build runs XML
      const runsXml = p.runs.map(run => {
        const escapedText = escapeXml(run.text);
        
        let rPr = `<w:rFonts w:ascii="Calibri" w:hAnsi="Calibri"/>`;
        if (run.isBold) rPr += `<w:b/>`;
        if (run.isItalic) rPr += `<w:i/>`;
        if (run.isUnderlined) rPr += `<w:u w:val="single"/>`;
        rPr += `<w:sz w:val="${run.size}"/>`;
        
        return `<w:r><w:rPr>${rPr}</w:rPr><w:t xml:space="preserve">${escapedText}</w:t></w:r>`;
      }).join("\n");

      // Paragraph Properties
      let pPr = `<w:spacing w:after="${p.spacingAfter}" w:line="240" w:lineRule="auto"/>`;
      if (p.align === "center") {
        pPr += `<w:jc w:val="center"/>`;
      } else if (p.align === "right") {
        pPr += `<w:jc w:val="right"/>`;
      }
      if (p.isHeading) {
        pPr += `<w:pStyle w:val="Heading${p.runs[0]?.size > 24 ? '1' : '2'}"/>`;
        pPr += `<w:keepNext/>`;
      }

      bodyXml += `
        <w:p>
          <w:pPr>${pPr}</w:pPr>
          ${runsXml}
        </w:p>
      `;
    });
  }

  const orientAttr = isLandscape ? ' w:orient="landscape"' : "";

  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:body>
    ${bodyXml}
    <w:sectPr>
      <w:pgSz w:w="${docWidth}" w:h="${docHeight}"${orientAttr}/>
      <w:pgMar w:top="1440" w:right="1440" w:bottom="1440" w:left="1440"/>
    </w:sectPr>
  </w:body>
</w:document>`;
}

// 12. PDF to Word (constructs genuine Word .docx OpenXML document with dynamic OCR fallback)
export async function pdfToWord(
  file: File,
  onPageDone?: (pageNum: number, textLen: number, ocrRun: boolean) => void
): Promise<Blob> {
  const pdfjsLib = await import("pdfjs-dist");
  pdfjsLib.GlobalWorkerOptions.workerSrc = "https://unpkg.com/pdfjs-dist@6.1.200/build/pdf.worker.min.mjs";
  
  const buffer = await file.arrayBuffer();
  const loadingTask = pdfjsLib.getDocument({ data: buffer });
  const pdf = await loadingTask.promise;
  
  // Extract document page dimensions from first page
  const firstPage = await pdf.getPage(1);
  const firstViewport = firstPage.getViewport({ scale: 1.0 });
  const docWidth = Math.round(firstViewport.width * 20);
  const docHeight = Math.round(firstViewport.height * 20);
  const isLandscape = firstViewport.width > firstViewport.height;

  const pagesParagraphs: DocxParagraph[][] = [];
  let totalTextLen = 0;

  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i);
    const textContent = await page.getTextContent();
    const styles = textContent.styles || {};
    
    // Quick estimation if page is scanned or text-based
    const initialRawText = textContent.items.map((item: any) => item.str).join(" ");
    
    let pageParagraphs: DocxParagraph[] = [];
    let ocrRun = false;
    
    if (initialRawText.trim().length < 15) {
      // Scanned document page: run OCR
      try {
        const viewport = page.getViewport({ scale: 2.0 });
        const canvas = document.createElement("canvas");
        canvas.width = viewport.width;
        canvas.height = viewport.height;
        const ctx = canvas.getContext("2d");
        
        if (ctx) {
          ctx.imageSmoothingEnabled = true;
          ctx.imageSmoothingQuality = "high";
          
          await page.render({
            canvasContext: ctx,
            viewport,
            canvas,
          }).promise;
          
          const dataUrl = canvas.toDataURL("image/png");
          
          const { createWorker } = await import("tesseract.js");
          const worker = await createWorker("eng");
          const ret = await worker.recognize(dataUrl);
          const ocrText = ret.data.text;
          await worker.terminate();
          
          pageParagraphs = parseOcrText(ocrText);
          ocrRun = true;
        }
      } catch (ocrErr) {
        console.warn(`OCR failed for page ${i}`, ocrErr);
      }
    } else {
      // Text-based page: reconstruct layout by X/Y coordinates
      const positionedItems = textContent.items.map((item: any) => {
        const transform = item.transform || [1, 0, 0, 1, 0, 0];
        
        const fontStyleInfo = styles[item.fontName] || {};
        const fontName = (item.fontName || "").toLowerCase();
        const fontFamily = (fontStyleInfo.fontFamily || "").toLowerCase();
        
        const isBold = fontName.includes("bold") || fontName.includes("black") || 
                       fontName.includes("goth") || fontName.includes("heavy") || 
                       fontName.includes("w7") || fontName.includes("w8") || 
                       fontName.includes("w9") || fontName.includes("sb") || 
                       fontName.includes("semibold") || fontName.includes("bd") ||
                       fontFamily.includes("bold") || fontFamily.includes("black") ||
                       fontFamily.includes("semibold");
                       
        const isItalic = fontName.includes("italic") || fontName.includes("oblique") || 
                         fontName.includes("ital") || fontName.includes("obli") ||
                         fontFamily.includes("italic") || fontFamily.includes("oblique");

        const isUnderlined = item.str.trim().startsWith("http://") || 
                             item.str.trim().startsWith("https://") || 
                             item.str.trim().startsWith("www.") ||
                             fontName.includes("underline") ||
                             fontFamily.includes("underline");
        
        return {
          str: item.str,
          x: transform[4],
          y: transform[5],
          width: item.width,
          height: Math.abs(transform[3] || item.height || 10),
          isBold,
          isItalic,
          isUnderlined,
        };
      });

      // Sort primarily by Y coordinate descending (top to bottom), then X coordinate ascending (left to right)
      positionedItems.sort((a, b) => b.y - a.y);
      
      const lines: typeof positionedItems[] = [];
      positionedItems.forEach((item) => {
        const tolerance = 4; // points tolerance to group items on same line
        const existingLine = lines.find((line) => Math.abs(line[0].y - item.y) <= tolerance);
        if (existingLine) {
          existingLine.push(item);
        } else {
          lines.push([item]);
        }
      });
      
      // Sort items within each line left to right
      lines.forEach((line) => {
        line.sort((a, b) => a.x - b.x);
      });
      
      // Sort lines top to bottom
      lines.sort((a, b) => b[0].y - a[0].y);

      // Find average font height for heading determination
      const fontHeights = positionedItems.map(item => item.height);
      const avgFontHeight = fontHeights.length > 0
        ? fontHeights.reduce((sum, h) => sum + h, 0) / fontHeights.length
        : 10;

      let currentParagraph: DocxParagraph | null = null;
      
      for (let j = 0; j < lines.length; j++) {
        const line = lines[j];
        
        const lineText = line.map(item => item.str).join(" ");
        const lineFontHeight = line.reduce((sum, item) => sum + item.height, 0) / line.length;
        const isLineHeading = lineFontHeight > avgFontHeight * 1.3 && lineText.length < 80;
        
        // Horizontal alignment check
        const lineLeft = line[0].x;
        const lastItem = line[line.length - 1];
        const lineRight = lastItem.x + lastItem.width;
        const lineCenter = (lineLeft + lineRight) / 2;
        const isLineCentered = Math.abs(lineCenter - 297.5) < 50 && (lineRight - lineLeft) < 450;
        const isLineRightAligned = lineLeft > 350 && (lineRight - lineLeft) < 200;
        
        let startNewPara = false;
        
        if (!currentParagraph) {
          startNewPara = true;
        } else {
          const prevLine = lines[j - 1];
          const prevLineY = prevLine[0].y;
          const currentLineY = line[0].y;
          const gap = prevLineY - currentLineY;
          
          const prevFontSize = prevLine.reduce((sum, item) => sum + item.height, 0) / prevLine.length;
          
          // Large vertical gap or layout style change forces a new paragraph block
          if (
            gap > prevFontSize * 1.6 || 
            isLineHeading || 
            currentParagraph.isHeading || 
            isLineCentered || 
            currentParagraph.align === "center" ||
            isLineRightAligned ||
            currentParagraph.align === "right"
          ) {
            startNewPara = true;
          }
        }
        
        const runs = line.map(item => ({
          text: item.str,
          isBold: item.isBold,
          isItalic: item.isItalic,
          isUnderlined: item.isUnderlined,
          size: Math.round(item.height * 2), // Word standard half-point units
        }));
        
        if (startNewPara) {
          if (currentParagraph) {
            pageParagraphs.push(currentParagraph);
          }
          currentParagraph = {
            runs: [...runs],
            isHeading: isLineHeading,
            align: isLineCentered ? "center" : isLineRightAligned ? "right" : "left",
            spacingAfter: isLineHeading ? 180 : 120,
          };
        } else if (currentParagraph) {
          currentParagraph.runs.push({ text: " ", isBold: false, isItalic: false, isUnderlined: false, size: currentParagraph.runs[0]?.size || 22 });
          currentParagraph.runs.push(...runs);
        }
      }
      
      if (currentParagraph) {
        pageParagraphs.push(currentParagraph);
      }
    }
    
    pagesParagraphs.push(pageParagraphs);
    
    const pageTextLen = pageParagraphs.reduce((sum, p) => sum + p.runs.reduce((rSum, r) => rSum + r.text.length, 0), 0);
    totalTextLen += pageTextLen;
    
    if (onPageDone) {
      onPageDone(i, pageTextLen, ocrRun);
    }
  }

  const zip = new JSZip();

  zip.file("_rels/.rels", `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>
</Relationships>`);

  zip.file("[Content_Types].xml", `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>
</Types>`);

  const docXml = buildDocxXmlFromParagraphs(pagesParagraphs, docWidth, docHeight, isLandscape);
  zip.file("word/document.xml", docXml);

  return await zip.generateAsync({ type: "blob" });
}

// 13. PDF to images rendering
export async function pdfToImages(
  file: File,
  scale: number = 4.0,
  format: "jpeg" | "png" = "jpeg"
): Promise<string[]> {
  const pdfjsLib = await import("pdfjs-dist");
  pdfjsLib.GlobalWorkerOptions.workerSrc = "https://unpkg.com/pdfjs-dist@6.1.200/build/pdf.worker.min.mjs";
  const buffer = await file.arrayBuffer();
  const loadingTask = pdfjsLib.getDocument({ data: buffer });
  const pdf = await loadingTask.promise;
  const imageUrls: string[] = [];

  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i);
    const viewport = page.getViewport({ scale });
    
    // Create offscreen canvas
    const canvas = document.createElement("canvas");
    canvas.width = viewport.width;
    canvas.height = viewport.height;
    const ctx = canvas.getContext("2d");
    
    if (ctx) {
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";
      
      await page.render({
        canvasContext: ctx,
        viewport,
        canvas,
      }).promise;
      
      const mimeType = format === "png" ? "image/png" : "image/jpeg";
      const quality = format === "jpeg" ? 0.98 : undefined;
      imageUrls.push(canvas.toDataURL(mimeType, quality));
    }
  }
  return imageUrls;
}

// 13. Protect PDF with password
export async function protectPDF(file: File, passwordStr: string): Promise<Uint8Array> {
  const buffer = await file.arrayBuffer();
  // Encrypt the PDF bytes using @pdfsmaller/pdf-encrypt-lite
  const encryptedBytes = await encryptPDF(new Uint8Array(buffer), passwordStr);
  return encryptedBytes;
}

// 14. Word (.docx) to PDF conversion (High fidelity rendering preserving all fonts, layouts, borders, tables)
export async function wordToPDF(file: File, withOcr: boolean): Promise<Uint8Array> {
  const container = document.createElement("div");
  container.style.position = "fixed";
  container.style.left = "0";
  container.style.top = "0";
  container.style.width = "815px"; // standard A4/letter page print width
  container.style.zIndex = "-9999";
  container.style.opacity = "0.01";
  container.style.pointerEvents = "none";
  container.style.background = "#ffffff";
  document.body.appendChild(container);

  try {
    // @ts-ignore
    const docx = await import("docx-preview");
    // @ts-ignore
    const html2canvas = (await import("html2canvas")).default;

    await docx.renderAsync(file, container, undefined, {
      className: "docx-preview",
      inWrapper: true,
      ignoreWidth: false,
      ignoreHeight: false,
      experimental: true,
    });

    // Wait for fonts and styling calculations to paint
    await new Promise((resolve) => setTimeout(resolve, 300));

    const pageElements = container.querySelectorAll(".docx-preview > section, .docx-preview article, .docx-preview .docx-page");
    const targets: HTMLElement[] = [];
    
    if (pageElements.length > 0) {
      pageElements.forEach((el) => targets.push(el as HTMLElement));
    } else {
      const firstChild = container.firstChild as HTMLElement;
      if (firstChild) {
        targets.push(firstChild);
      }
    }

    if (targets.length === 0) {
      throw new Error("No page layouts could be parsed from the DOCX file.");
    }

    const pdfDoc = await PDFDocument.create();
    const helveticaFont = await pdfDoc.embedFont(StandardFonts.Helvetica);

    for (let i = 0; i < targets.length; i++) {
      const pageEl = targets[i];

      const pageRect = pageEl.getBoundingClientRect();
      const pageWidth = pageRect.width || 794;
      const pageHeight = pageRect.height || 1123;

      // Render the DOM page element onto a high-definition canvas (using 2.5x scale for max quality, no blurs)
      const canvas = await html2canvas(pageEl, {
        scale: 2.5,
        useCORS: true,
        logging: false,
        backgroundColor: "#ffffff",
        allowTaint: true,
        imageTimeout: 0,
      });

      const pngData = canvas.toDataURL("image/png");
      const res = await fetch(pngData);
      const pngBytes = await res.arrayBuffer();
      const pngImage = await pdfDoc.embedPng(pngBytes);

      // Create matching A4 page layout
      const pdfPage = pdfDoc.addPage([595, 842]);

      // If text selection is enabled (With OCR mode), overlay invisible searchable text node coordinates
      if (withOcr) {
        const scaleX = 595 / pageWidth;
        const scaleY = 842 / pageHeight;

        const textElements: { text: string; x: number; y: number; width: number; height: number; fontSize: number }[] = [];
        const walkers = document.createTreeWalker(pageEl, NodeFilter.SHOW_TEXT, null);
        let node: Node | null = null;
        while ((node = walkers.nextNode())) {
          const textNode = node as Text;
          const text = textNode.nodeValue || "";
          if (!text.trim()) continue;

          const parent = textNode.parentElement;
          if (!parent) continue;

          const computedStyle = window.getComputedStyle(parent);
          const fontSize = parseFloat(computedStyle.fontSize || "11");

          // Split by words to measure bounding rects of each word precisely (preventing letter width accumulation issues)
          let startIdx = 0;
          const words = text.split(/(\s+)/);

          words.forEach((word) => {
            if (!word) return;
            const endIdx = startIdx + word.length;
            
            if (word.trim()) {
              const range = document.createRange();
              try {
                range.setStart(textNode, startIdx);
                range.setEnd(textNode, endIdx);
                const rects = range.getClientRects();
                
                if (rects.length > 0) {
                  const rect = rects[0];
                  const x = rect.left - pageRect.left;
                  const y = rect.top - pageRect.top;
                  
                  textElements.push({
                    text: word,
                    x,
                    y,
                    width: rect.width,
                    height: rect.height,
                    fontSize,
                  });
                }
              } catch (rangeErr) {
                // Ignore range construction errors on whitespace/boundary issues
              }
            }
            startIdx = endIdx;
          });
        }

        // Draw selectable text underneath the screenshot layer
        textElements.forEach((txt) => {
          try {
            const pdfX = txt.x * scaleX;
            const pdfY = 842 - (txt.y * scaleY) - (txt.height * scaleY);
            const pdfSize = Math.max(txt.fontSize * scaleY, 4);

            const cleanText = txt.text.replace(/[\u0000-\u001F\u007F-\u009F]/g, "");

            if (cleanText) {
              pdfPage.drawText(cleanText, {
                x: pdfX,
                y: pdfY,
                size: pdfSize,
                font: helveticaFont,
                color: rgb(0, 0, 0),
              });
            }
          } catch (txtErr) {
            console.warn("Failed drawing select run", txtErr);
          }
        });
      }

      // Draw the page screenshot image on top
      pdfPage.drawImage(pngImage, {
        x: 0,
        y: 0,
        width: 595,
        height: 842,
      });
    }

    const pdfBytes = await pdfDoc.save();
    return pdfBytes;
  } finally {
    // Cleanup hidden container
    if (document.body.contains(container)) {
      document.body.removeChild(container);
    }
  }
}

// 15. PowerPoint (.pptx) to PDF conversion
export async function pptxToPDF(file: File): Promise<Uint8Array> {
  const container = document.createElement("div");
  container.style.position = "fixed";
  container.style.left = "0";
  container.style.top = "0";
  container.style.width = "960px";
  container.style.zIndex = "-9999";
  container.style.opacity = "0.01";
  container.style.pointerEvents = "none";
  document.body.appendChild(container);

  try {
    const pptxZip = await JSZip.loadAsync(file);
    
    const slideFiles: string[] = [];
    pptxZip.forEach((path) => {
      if (path.startsWith("ppt/slides/slide") && path.endsWith(".xml")) {
        slideFiles.push(path);
      }
    });

    slideFiles.sort((a, b) => {
      const numA = parseInt(a.replace(/[^\d]/g, ""));
      const numB = parseInt(b.replace(/[^\d]/g, ""));
      return numA - numB;
    });

    if (slideFiles.length === 0) {
      throw new Error("No slide files found inside the PowerPoint document.");
    }

    const presText = await pptxZip.file("ppt/presentation.xml")?.async("text");
    let slideWidthEmu = 12192000;
    let slideHeightEmu = 6858000;
    
    if (presText) {
      const parser = new DOMParser();
      const presDoc = parser.parseFromString(presText, "application/xml");
      const sldSz = presDoc.getElementsByTagName("p:sldSz")[0];
      if (sldSz) {
        slideWidthEmu = parseInt(sldSz.getAttribute("cx") || "12192000");
        slideHeightEmu = parseInt(sldSz.getAttribute("cy") || "6858000");
      }
    }

    // @ts-ignore
    const html2canvas = (await import("html2canvas")).default;
    const pdfDoc = await PDFDocument.create();

    for (let i = 0; i < slideFiles.length; i++) {
      const slidePath = slideFiles[i];
      const slideNum = slidePath.replace(/[^\d]/g, "");

      const slideXmlText = await pptxZip.file(slidePath)?.async("text");
      if (!slideXmlText) continue;

      const relMap = new Map<string, string>();
      const relPath = `ppt/slides/_rels/slide${slideNum}.xml.rels`;
      const relXmlText = await pptxZip.file(relPath)?.async("text");
      
      if (relXmlText) {
        const parser = new DOMParser();
        const relsDoc = parser.parseFromString(relXmlText, "application/xml");
        const rels = relsDoc.getElementsByTagName("Relationship");
        for (let j = 0; j < rels.length; j++) {
          const rel = rels[j];
          const rId = rel.getAttribute("Id") || "";
          const target = rel.getAttribute("Target") || "";
          const cleanTarget = target.replace(/^\.\.\//, "ppt/");
          relMap.set(rId, cleanTarget);
        }
      }

      const slideEl = await buildSlideHtml(slideXmlText, relMap, pptxZip, slideWidthEmu, slideHeightEmu);
      container.appendChild(slideEl);

      await new Promise((resolve) => setTimeout(resolve, 150));

      const canvas = await html2canvas(slideEl, {
        scale: 2.5,
        useCORS: true,
        logging: false,
        backgroundColor: "#ffffff",
        allowTaint: true,
        imageTimeout: 0,
      });

      const pngData = canvas.toDataURL("image/png");
      const res = await fetch(pngData);
      const pngBytes = await res.arrayBuffer();
      const pngImage = await pdfDoc.embedPng(pngBytes);

      const pdfPage = pdfDoc.addPage([960, 540]);
      pdfPage.drawImage(pngImage, {
        x: 0,
        y: 0,
        width: 960,
        height: 540,
      });

      container.removeChild(slideEl);
    }

    return await pdfDoc.save();
  } finally {
    if (document.body.contains(container)) {
      document.body.removeChild(container);
    }
  }
}

async function buildSlideHtml(
  slideXmlText: string,
  relMap: Map<string, string>,
  pptxZip: JSZip,
  slideWidthEmu: number,
  slideHeightEmu: number
): Promise<HTMLElement> {
  const parser = new DOMParser();
  const xmlDoc = parser.parseFromString(slideXmlText, "application/xml");
  
  const slideDiv = document.createElement("div");
  slideDiv.style.position = "relative";
  slideDiv.style.width = "960px";
  slideDiv.style.height = "540px";
  slideDiv.style.background = "#ffffff";
  slideDiv.style.overflow = "hidden";
  
  const emuToPx = 960 / slideWidthEmu;

  const shapes = xmlDoc.getElementsByTagName("p:sp");
  for (let i = 0; i < shapes.length; i++) {
    const sp = shapes[i];
    const xfrm = sp.getElementsByTagName("a:xfrm")[0];
    if (!xfrm) continue;

    const off = xfrm.getElementsByTagName("a:off")[0];
    const ext = xfrm.getElementsByTagName("a:ext")[0];
    const x = parseInt(off?.getAttribute("x") || "0") * emuToPx;
    const y = parseInt(off?.getAttribute("y") || "0") * emuToPx;
    const w = parseInt(ext?.getAttribute("cx") || "0") * emuToPx;
    const h = parseInt(ext?.getAttribute("cy") || "0") * emuToPx;

    const box = document.createElement("div");
    box.style.position = "absolute";
    box.style.left = `${x}px`;
    box.style.top = `${y}px`;
    box.style.width = `${w}px`;
    box.style.height = `${h}px`;
    box.style.display = "flex";
    box.style.flexDirection = "column";
    box.style.justifyContent = "center";
    
    const solidFill = sp.getElementsByTagName("a:solidFill")[0];
    if (solidFill) {
      const srgbClr = solidFill.getElementsByTagName("a:srgbClr")[0];
      if (srgbClr) {
        box.style.backgroundColor = `#${srgbClr.getAttribute("val")}`;
      }
    }

    const txBody = sp.getElementsByTagName("p:txBody")[0];
    if (txBody) {
      const paragraphs = txBody.getElementsByTagName("a:p");
      for (let j = 0; j < paragraphs.length; j++) {
        const p = paragraphs[j];
        
        const pDiv = document.createElement("div");
        const pPr = p.getElementsByTagName("a:pPr")[0];
        const algn = pPr?.getAttribute("algn") || "l";
        pDiv.style.textAlign = algn === "ctr" ? "center" : algn === "r" ? "right" : "left";
        pDiv.style.marginBottom = "4px";

        const runs = p.getElementsByTagName("a:r");
        for (let k = 0; k < runs.length; k++) {
          const r = runs[k];
          const t = r.getElementsByTagName("a:t")[0];
          if (!t) continue;

          const span = document.createElement("span");
          span.textContent = t.textContent || "";

          const rPr = r.getElementsByTagName("a:rPr")[0];
          if (rPr) {
            if (rPr.getAttribute("b") === "1") span.style.fontWeight = "bold";
            if (rPr.getAttribute("i") === "1") span.style.fontStyle = "italic";
            
            const sz = rPr.getAttribute("sz");
            if (sz) span.style.fontSize = `${parseInt(sz) / 100}pt`;
            else span.style.fontSize = "14pt";

            const srgbClr = rPr.getElementsByTagName("a:srgbClr")[0];
            if (srgbClr) span.style.color = `#${srgbClr.getAttribute("val")}`;
          } else {
            span.style.fontSize = "14pt";
          }
          pDiv.appendChild(span);
        }
        box.appendChild(pDiv);
      }
    }
    slideDiv.appendChild(box);
  }

  const pictures = xmlDoc.getElementsByTagName("p:pic");
  for (let i = 0; i < pictures.length; i++) {
    const pic = pictures[i];
    const xfrm = pic.getElementsByTagName("a:xfrm")[0];
    if (!xfrm) continue;

    const off = xfrm.getElementsByTagName("a:off")[0];
    const ext = xfrm.getElementsByTagName("a:ext")[0];
    const x = parseInt(off?.getAttribute("x") || "0") * emuToPx;
    const y = parseInt(off?.getAttribute("y") || "0") * emuToPx;
    const w = parseInt(ext?.getAttribute("cx") || "0") * emuToPx;
    const h = parseInt(ext?.getAttribute("cy") || "0") * emuToPx;

    const blip = pic.getElementsByTagName("a:blip")[0];
    const rId = blip?.getAttribute("r:embed") || blip?.getAttribute("r:link") || "";
    const relPath = relMap.get(rId);

    if (relPath) {
      const file = pptxZip.file(relPath);
      if (file) {
        const blob = await file.async("blob");
        const img = document.createElement("img");
        img.src = URL.createObjectURL(blob);
        img.style.position = "absolute";
        img.style.left = `${x}px`;
        img.style.top = `${y}px`;
        img.style.width = `${w}px`;
        img.style.height = `${h}px`;
        img.style.objectFit = "fill";
        slideDiv.appendChild(img);
      }
    }
  }

  return slideDiv;
}

// 16. PDF to PowerPoint (.pptx) conversion
export async function pdfToPPT(file: File): Promise<Blob> {
  const imageUrls = await pdfToImages(file, 2.5, "png");
  
  // @ts-ignore
  const PptxGenJS = (await import("pptxgenjs")).default;
  const pptx = new PptxGenJS();
  
  pptx.layout = "LAYOUT_16x9";
  
  for (let i = 0; i < imageUrls.length; i++) {
    const url = imageUrls[i];
    const slide = pptx.addSlide();
    
    slide.addImage({
      path: url,
      x: 0,
      y: 0,
      w: "100%",
      h: "100%",
    });
  }
  
  const pptxBlob = await pptx.write({ outputType: "blob" }) as Blob;
  return pptxBlob;
}
