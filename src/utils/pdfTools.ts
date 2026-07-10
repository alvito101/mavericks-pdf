import { PDFDocument, rgb, degrees, StandardFonts, PDFName } from "pdf-lib";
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

// 12. PDF to Word (basic text content representation container)
export async function pdfToWord(file: File): Promise<Blob> {
  const text = await pdfToText(file);
  
  // Format text into a clean Word document file wrapper
  // Creating a basic HTML format wrapped inside a word-compatible document stream
  const docHtml = `
    <html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40">
    <head><meta charset="utf-8"><title>Converted PDF</title></head>
    <body style="font-family: Arial, sans-serif; line-height: 1.6; padding: 40px;">
      <h2 style="font-family: 'Courier New', monospace; border-bottom: 2px solid #FF8A00; padding-bottom: 10px;">MAVERICK PDF LOCAL EXPORT</h2>
      <p style="color: #666; font-size: 11px;">Document: ${file.name} (Converted fully client-side)</p>
      <hr/>
      <pre style="white-space: pre-wrap; font-size: 14px;">${text}</pre>
    </body>
    </html>
  `;
  
  return new Blob([docHtml], { type: "application/msword" });
}

// 13. PDF to images rendering
export async function pdfToImages(file: File): Promise<string[]> {
  const pdfjsLib = await import("pdfjs-dist");
  pdfjsLib.GlobalWorkerOptions.workerSrc = "https://unpkg.com/pdfjs-dist@6.1.200/build/pdf.worker.min.mjs";
  const buffer = await file.arrayBuffer();
  const loadingTask = pdfjsLib.getDocument({ data: buffer });
  const pdf = await loadingTask.promise;
  const imageUrls: string[] = [];

  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i);
    const viewport = page.getViewport({ scale: 1.5 }); // Higher DPI quality
    
    // Create offscreen canvas
    const canvas = document.createElement("canvas");
    canvas.width = viewport.width;
    canvas.height = viewport.height;
    const ctx = canvas.getContext("2d");
    
    if (ctx) {
      await page.render({
        canvasContext: ctx,
        viewport,
        canvas,
      }).promise;
      imageUrls.push(canvas.toDataURL("image/jpeg"));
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
