"use client";

import React, { useState, useEffect, useRef, FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  UploadCloud, FileText, CheckCircle2, AlertTriangle, Play, Sparkles, 
  Loader2, Globe, Server, ArrowLeft, ArrowRight, RotateCcw, Copy, 
  Download, RefreshCw, X, Check, FileCode, Binary, Languages, Brain
} from "lucide-react";
import { Tool } from "@/utils/toolsRegistry";
import { detectBackend, detectOllama, runDirectInference, type BackendType } from "@/utils/aiBackend";
import { pdfToText } from "@/utils/pdfTools";
import { motion, AnimatePresence } from "framer-motion";

interface AiToolWorkspaceProps {
  tool: Tool;
}

interface UploadedAiFile {
  file: File;
  pageCount: number;
}

const SUPPORTED_LANGUAGES = [
  "Spanish", "French", "German", "Chinese", "Japanese", 
  "Italian", "Portuguese", "Russian", "Arabic", "Hindi"
];

export const AiToolWorkspace = ({ tool }: AiToolWorkspaceProps) => {
  const router = useRouter();

  // AI Backend states
  const [backend, setBackend] = useState<BackendType | null>(null);
  const [backendChecked, setBackendChecked] = useState(false);
  const [webGPUAvailable, setWebGPUAvailable] = useState(false);
  const [forceWebLLM, setForceWebLLM] = useState(false);
  const [backendChoice, setBackendChoice] = useState<"pending" | "ollama">("pending");
  const [isModelCached, setIsModelCached] = useState<boolean | null>(null);

  // File Upload states
  const [uploadedFiles, setUploadedFiles] = useState<UploadedAiFile[]>([]);
  const [isDragActive, setIsDragActive] = useState(false);
  const [selectedFileIdx, setSelectedFileIdx] = useState<number>(0);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Processing States
  const [processingMap, setProcessingMap] = useState<Record<string, boolean>>({});
  const [statusMap, setStatusMap] = useState<Record<string, string>>({});
  const [progressMap, setProgressMap] = useState<Record<string, string>>({});
  const [resultsMap, setResultsMap] = useState<Record<string, string>>({});
  const [copied, setCopied] = useState(false);

  const activeFileKey = uploadedFiles[selectedFileIdx] ? `${uploadedFiles[selectedFileIdx].file.name}_${uploadedFiles[selectedFileIdx].file.size}` : "";
  const resultText = resultsMap[activeFileKey] || "";
  const isProcessing = processingMap[activeFileKey] || false;
  const processingStatus = statusMap[activeFileKey] || "";
  const webllmProgress = progressMap[activeFileKey] || "";

  // Tool Specific configuration
  const [targetLanguage, setTargetLanguage] = useState("Spanish");
  const [markdownViewMode, setMarkdownViewMode] = useState<"preview" | "raw">("preview");

  // Detect AI Backend on Mount
  useEffect(() => {
    (async () => {
      const detected = await detectBackend();
      setBackend(detected);
      setBackendChecked(true);
      setWebGPUAvailable(typeof navigator !== "undefined" && "gpu" in navigator);
    })();
  }, []);

  // Check WebLLM Cache if applicable
  const effectiveBackend: BackendType = forceWebLLM ? "webllm" : backend ?? "none";
  useEffect(() => {
    if (effectiveBackend === "webllm") {
      const checkCache = async () => {
        try {
          const { hasModelInCache } = await import("@mlc-ai/web-llm");
          const cached = await hasModelInCache("Llama-3.2-3B-Instruct-q4f16_1-MLC");
          setIsModelCached(cached);
        } catch (err) {
          console.error("Cache check failed:", err);
          setIsModelCached(false);
        }
      };
      checkCache();
    }
  }, [effectiveBackend]);

  const showChoiceScreen = backendChecked && backend !== "ollama" && !forceWebLLM;
  const showUploadScreen = backendChecked && (backend === "ollama" || forceWebLLM) && uploadedFiles.length === 0;
  const showWorkspaceScreen = backendChecked && (backend === "ollama" || forceWebLLM) && uploadedFiles.length > 0;

  // Helper: PDF Page Count
  const getPdfPageCount = async (file: File): Promise<number> => {
    try {
      const { PDFDocument } = await import("pdf-lib");
      const buf = await file.arrayBuffer();
      const pdf = await PDFDocument.load(buf, { ignoreEncryption: true });
      return pdf.getPageCount();
    } catch {
      return 0;
    }
  };

  // Handlers for File Selection
  const processFiles = async (files: File[]) => {
    const pdfs = files.filter((f) => f.type === "application/pdf" || f.name.toLowerCase().endsWith(".pdf"));
    if (pdfs.length === 0) return;

    const newFiles: UploadedAiFile[] = [];
    for (const file of pdfs) {
      const pageCount = await getPdfPageCount(file);
      newFiles.push({ file, pageCount });
    }
    setUploadedFiles((prev) => {
      const updated = [...prev, ...newFiles];
      // Reset selected file index if it's the first upload
      if (prev.length === 0) {
        setSelectedFileIdx(0);
      }
      return updated;
    });
  };

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    if (e.type === "dragenter" || e.type === "dragover") {
      setIsDragActive(true);
    } else if (e.type === "dragleave") {
      setIsDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragActive(false);
    const files = Array.from(e.dataTransfer.files);
    processFiles(files);
  };

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    processFiles(files);
    e.target.value = "";
  };

  // Inference Execution
  const handleProcess = async () => {
    if (uploadedFiles.length === 0) return;
    const activeFile = uploadedFiles[selectedFileIdx].file;
    const targetFileKey = activeFileKey;

    setProcessingMap((prev) => ({ ...prev, [targetFileKey]: true }));
    setResultsMap((prev) => ({
      ...prev,
      [targetFileKey]: ""
    }));
    setProgressMap((prev) => ({ ...prev, [targetFileKey]: "" }));
    setStatusMap((prev) => ({ ...prev, [targetFileKey]: "Extracting text from PDF locally..." }));

    try {
      // 1. Extract Text
      const text = await pdfToText(activeFile);
      if (!text || text.trim().length === 0) {
        throw new Error("Could not extract any readable text from this PDF file.");
      }

      setStatusMap((prev) => ({ ...prev, [targetFileKey]: "Running local AI model inference..." }));

      // 2. Determine Prompts based on tool
      let systemPrompt = "";
      let userPrompt = `PDF TEXT:\n\n${text.slice(0, 30000)}`; // Limit context to 30k characters for local performance

      if (tool.id === "ai-pdf-summarizer") {
        systemPrompt = "You are an expert document analyst. Provide an extremely detailed, exhaustive, and comprehensive summary of the provided PDF text. You must carefully cover every single section, key argument, minor subtopic, statistic, and main finding. Do not skip or omit any points whatsoever. Structure the summary beautifully with clear, bold headers, detailed paragraphs, and thorough bullet points. Do not include page numbers, metadata descriptions, or conversational greetings/fillers.";
      } else if (tool.id === "ai-pdf-translator") {
        systemPrompt = `You are a professional multi-lingual translator. Translate the provided document text into ${targetLanguage}. Maintain the formatting, headers, paragraphs, and list items. Respond ONLY with the translated text in ${targetLanguage}.`;
      } else if (tool.id === "ai-pdf-to-markdown") {
        systemPrompt = "You are a precise, exhaustive document converter. Translate every single page and piece of content from the provided PDF text into clean, structured Markdown formatting. Do not omit, truncate, summarize, or skip any sections, tables, headers, lists, or text details. You must output the entire text structure page-by-page. Use headers (#, ##, etc.), bullet lists (-), and tables where appropriate. Output ONLY clean markdown syntax, without conversational prefaces or trailing comments.";
      } else if (tool.id === "ai-pdf-to-json") {
        systemPrompt = "You are a precise, exhaustive data extraction utility. Translate every single page and piece of content from the provided PDF text into a highly structured JSON document. Do not summarize, skip, or omit any sections, statistics, tables, lists, or text details. Organize the JSON structure to comprehensively capture all keys, metrics, headers, and values. Respond ONLY with raw, valid JSON. Do not include markdown code block backticks (`), explanations, or trailing commentary.";
      }

      // 3. Inference call
      const output = await runDirectInference(
        systemPrompt,
        userPrompt,
        effectiveBackend,
        (progress) => {
          setProgressMap((prev) => ({ ...prev, [targetFileKey]: progress }));
        }
      );

      // Clean output if JSON tool output includes backticks
      let cleanOutput = output.trim();
      if (tool.id === "ai-pdf-to-json") {
        if (cleanOutput.startsWith("```json")) {
          cleanOutput = cleanOutput.slice(7);
        } else if (cleanOutput.startsWith("```")) {
          cleanOutput = cleanOutput.slice(3);
        }
        if (cleanOutput.endsWith("```")) {
          cleanOutput = cleanOutput.slice(0, -3);
        }
        cleanOutput = cleanOutput.trim();
        // format nicely if possible
        try {
          cleanOutput = JSON.stringify(JSON.parse(cleanOutput), null, 2);
        } catch {
          // ignore parsing error, display raw
        }
      }

      setResultsMap((prev) => ({
        ...prev,
        [targetFileKey]: cleanOutput
      }));
    } catch (err: any) {
      console.error(err);
      window.dispatchEvent(
        new CustomEvent("show-toast", {
          detail: {
            message: err.message || "Failed to process PDF file. Please try again.",
            type: "error",
          },
        })
      );
    } finally {
      setProcessingMap((prev) => ({ ...prev, [targetFileKey]: false }));
      setProgressMap((prev) => ({ ...prev, [targetFileKey]: "" }));
    }
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(resultText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const stripMarkdownToCleanText = (text: string): string => {
    const lines = text.split("\n");
    const cleanedLines = lines.map((line) => {
      // 1. Headers: ### Title or ## Title -> UPPERCASE title and underline
      const headerMatch = line.match(/^(#{1,6})\s+(.*)$/);
      if (headerMatch) {
        const level = headerMatch[1].length;
        const titleText = headerMatch[2].replace(/\*\*/g, ""); // strip bold
        if (level === 1) {
          return `\n${titleText.toUpperCase()}\n${"=".repeat(titleText.length)}\n`;
        }
        if (level === 2) {
          return `\n${titleText.toUpperCase()}\n${"-".repeat(titleText.length)}\n`;
        }
        return `\n${titleText.toUpperCase()}\n`;
      }

      // 2. Bullet list: - item or * item -> • bullet item
      const listMatch = line.match(/^[-*+]\s+(.*)$/);
      if (listMatch) {
        const itemText = listMatch[1].replace(/\*\*/g, "");
        return `• ${itemText}`;
      }

      // 3. Regular text: just strip bold indicators
      return line.replace(/\*\*/g, "");
    });

    return cleanedLines.join("\n");
  };

  const handleDownloadAs = async (format: "txt" | "md" | "pdf" | "json") => {
    let type = "text/plain";
    let extension = format;
    let contentBlob: Blob;

    let cleanText = resultText;
    if (format === "json" || tool.id === "ai-pdf-to-json") {
      let clean = resultText.trim();
      if (clean.startsWith("```json")) clean = clean.slice(7);
      else if (clean.startsWith("```")) clean = clean.slice(3);
      if (clean.endsWith("```")) clean = clean.slice(0, -3);
      clean = clean.trim();
      try {
        cleanText = JSON.stringify(JSON.parse(clean), null, 2);
      } catch {
        cleanText = clean;
      }
    } else if (format !== "md") {
      cleanText = stripMarkdownToCleanText(resultText);
    }

    if (format === "pdf") {
      const targetFileKey = activeFileKey;
      setStatusMap((prev) => ({ ...prev, [targetFileKey]: "Generating PDF binary locally..." }));
      setProcessingMap((prev) => ({ ...prev, [targetFileKey]: true }));
      try {
        const { PDFDocument, rgb, StandardFonts } = await import("pdf-lib");
        const pdfDoc = await PDFDocument.create();
        const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
        
        // Simple word wrap (increased to 90 characters for better width fit)
        const rawLines = cleanText.split("\n");
        const formattedLines: string[] = [];
        for (const rawLine of rawLines) {
          if (rawLine.trim().length === 0) {
            formattedLines.push("");
            continue;
          }
          const words = rawLine.split(/\s+/);
          let currentLine = "";
          for (const word of words) {
            if ((currentLine + " " + word).length > 90) {
              formattedLines.push(currentLine);
              currentLine = word;
            } else {
              currentLine = currentLine ? currentLine + " " + word : word;
            }
          }
          if (currentLine) {
            formattedLines.push(currentLine);
          }
        }

        const margin = 40; // reduced to 40 pt for better margins
        const fontSize = 10;
        const lineHeight = 13.5;
        let page = pdfDoc.addPage([595, 842]);
        let y = 842 - margin;

        for (const line of formattedLines) {
          if (y < margin + 20) {
            page = pdfDoc.addPage([595, 842]);
            y = 842 - margin;
          }
          if (line.trim().length > 0) {
            page.drawText(line, {
              x: margin,
              y,
              size: fontSize,
              font,
              color: rgb(0.1, 0.1, 0.1),
            });
          }
          y -= lineHeight;
        }

        const pdfBytes = await pdfDoc.save();
        contentBlob = new Blob([pdfBytes.buffer as ArrayBuffer], { type: "application/pdf" });
      } catch (err: any) {
        console.error("PDF generation failed:", err);
        window.dispatchEvent(
          new CustomEvent("show-toast", {
            detail: {
              message: "Failed to generate PDF. Downloading as TXT instead.",
              type: "warning",
            },
          })
        );
        contentBlob = new Blob([cleanText], { type: "text/plain" });
        extension = "txt";
      } finally {
        setProcessingMap((prev) => ({ ...prev, [targetFileKey]: false }));
      }
    } else {
      if (format === "md") {
        type = "text/markdown";
      } else if (format === "json") {
        type = "application/json";
      }
      contentBlob = new Blob([cleanText], { type });
    }

    const url = URL.createObjectURL(contentBlob);
    const a = document.createElement("a");
    const filename = uploadedFiles[selectedFileIdx].file.name.replace(/\.[^/.]+$/, "");
    a.href = url;
    a.download = `${filename}_${tool.id.replace("ai-", "")}.${extension}`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const parseInlineMarkdown = (content: string) => {
    const parts = content.split(/(\*\*.*?\*\*)/g);
    return parts.map((part, index) => {
      if (part.startsWith("**") && part.endsWith("**")) {
        return (
          <strong key={index} className="font-bold text-white">
            {part.slice(2, -2)}
          </strong>
        );
      }
      return part;
    });
  };

  const renderFormattedText = (text: string) => {
    const lines = text.split("\n");
    return lines.map((line, idx) => {
      const headerMatch = line.match(/^(#{1,6})\s+(.*)$/);
      if (headerMatch) {
        const level = headerMatch[1].length;
        const content = parseInlineMarkdown(headerMatch[2]);
        if (level === 1) {
          return (
            <h1 key={idx} className="text-base font-bold uppercase tracking-wider text-white mt-5 mb-2.5 font-mono">
              {content}
            </h1>
          );
        }
        if (level === 2) {
          return (
            <h2 key={idx} className="text-xs font-bold uppercase tracking-wider text-accent mt-4.5 mb-2 font-mono">
              {content}
            </h2>
          );
        }
        return (
          <h3 key={idx} className="text-[11px] font-bold uppercase tracking-wider text-white/90 mt-4 mb-1.5 font-mono">
            {content}
          </h3>
        );
      }

      const listMatch = line.match(/^[-*+]\s+(.*)$/);
      if (listMatch) {
        return (
          <div key={idx} className="flex items-start gap-2 pl-4 my-1 font-mono">
            <span className="text-accent shrink-0 select-none">•</span>
            <span className="text-white/80 text-xs leading-relaxed">
              {parseInlineMarkdown(listMatch[1])}
            </span>
          </div>
        );
      }

      if (line.trim().length === 0) return <div key={idx} className="h-3" />;
      return (
        <p key={idx} className="text-white/80 text-xs leading-relaxed my-1.5 font-mono">
          {parseInlineMarkdown(line)}
        </p>
      );
    });
  };

  // Visual Assets for AI Tools
  const getToolTheme = () => {
    switch (tool.id) {
      case "ai-pdf-summarizer":
        return { icon: <Brain className="w-5 h-5" />, label: "Summarize", actionName: "Generate Summary", reActionName: "RE-SUMMARIZE" };
      case "ai-pdf-translator":
        return { icon: <Languages className="w-5 h-5" />, label: "Translate", actionName: "Translate PDF", reActionName: "RE-TRANSLATE" };
      case "ai-pdf-to-markdown":
        return { icon: <FileCode className="w-5 h-5" />, label: "Markdown", actionName: "Convert to Markdown", reActionName: "RE-CONVERT" };
      case "ai-pdf-to-json":
        return { icon: <Binary className="w-5 h-5" />, label: "JSON Schema", actionName: "Convert to JSON", reActionName: "RE-CONVERT" };
      default:
        return { icon: <Sparkles className="w-5 h-5" />, label: "Process", actionName: "Process Document", reActionName: "RE-PROCESS" };
    }
  };

  const theme = getToolTheme();

  return (
    <div className="w-full max-w-[1280px] mx-auto px-4 md:px-8 relative z-10 font-mono">
      <input
        type="file"
        multiple
        accept=".pdf"
        onChange={handleFileInput}
        className="hidden"
        ref={fileInputRef}
        id="ai-file-input"
      />

      {/* Choice Screen */}
      {showChoiceScreen && (
        <div className="ai-setup-container max-w-[640px] mx-auto pt-8">
          <div className="ai-setup-header">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-accent to-purple-600 flex items-center justify-center shadow-lg shadow-accent/25">
                <Sparkles className="w-5 h-5 text-white" />
              </div>
              <div>
                <h1 className="text-lg font-bold text-white uppercase tracking-wider">{tool.name}</h1>
                <div className="text-[10px] text-text-secondary mt-0.5 uppercase tracking-wide">
                  Local AI Intelligence Engine · 100% Sandbox
                </div>
              </div>
            </div>
          </div>

          {backendChoice === "pending" ? (
            <div className="w-full mt-6">
              <div className="text-center mb-8">
                <div className="w-13 h-13 rounded-2xl bg-gradient-to-tr from-accent/10 to-purple-600/10 border border-accent/20 flex items-center justify-center mx-auto mb-4">
                  <Sparkles className="w-6 h-6 text-accent" />
                </div>
                <h2 className="text-base font-bold text-white uppercase tracking-wider mb-2">Select Local AI Core</h2>
                <p className="text-xs text-text-secondary leading-relaxed">
                  No local backend is running. Choose how you'd like to power {tool.name}.<br />
                  Your documents are processed <strong>entirely</strong> on your local device.
                </p>
              </div>

              <div className="flex flex-col gap-4">
                {/* Ollama option */}
                <button
                  onClick={() => setBackendChoice("ollama")}
                  className="w-full text-left p-6 rounded-2xl bg-accent/5 border border-accent/20 hover:bg-accent/10 hover:border-accent/40 hover:scale-[1.005] transition-all cursor-pointer flex flex-col gap-2.5"
                >
                  <div className="flex items-center justify-between w-full">
                    <div className="w-9 h-9 rounded-xl bg-accent/15 flex items-center justify-center text-accent">
                      <Server className="w-5 h-5" />
                    </div>
                    <span className="text-[9px] px-2 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/25 text-emerald-400 font-bold uppercase tracking-wider">RECOMMENDED</span>
                  </div>
                  <div>
                    <h3 className="text-xs font-bold text-white uppercase tracking-wider mb-1">Ollama Runner</h3>
                    <p className="text-[11px] text-text-secondary leading-relaxed">Local server setup · Fastest inference speed · Supports Llama 3.2 (3B) · 5-minute setup</p>
                  </div>
                </button>

                {/* OR divider */}
                <div className="flex items-center gap-3 my-2 select-none">
                  <div className="flex-1 h-[1px] bg-white/5" />
                  <span className="text-[10px] text-text-secondary font-bold">OR</span>
                  <div className="flex-1 h-[1px] bg-white/5" />
                </div>

                {/* WebLLM option */}
                <button
                  disabled={!webGPUAvailable}
                  onClick={() => {
                    setForceWebLLM(true);
                    setBackend("webllm");
                  }}
                  className={`w-full text-left p-6 rounded-2xl flex flex-col gap-2.5 transition-all ${
                    webGPUAvailable 
                      ? "bg-purple-600/5 border border-purple-600/20 hover:bg-purple-600/10 hover:border-purple-600/40 hover:scale-[1.005] cursor-pointer" 
                      : "bg-white/2 border border-white/5 opacity-40 cursor-not-allowed"
                  }`}
                >
                  <div className="flex items-center justify-between w-full">
                    <div className="w-9 h-9 rounded-xl bg-purple-600/15 flex items-center justify-center text-purple-400">
                      <Globe className="w-5 h-5" />
                    </div>
                    {!webGPUAvailable && (
                      <span className="text-[9px] px-2 py-0.5 rounded-full bg-rose-500/10 border border-rose-500/25 text-rose-400 font-bold uppercase tracking-wider">NO WEBGPU SUPPORTED</span>
                    )}
                  </div>
                  <div>
                    <h3 className="text-xs font-bold text-white uppercase tracking-wider mb-1">WebGPU In-Browser AI</h3>
                    <p className="text-[11px] text-text-secondary leading-relaxed">No installers required · Runs directly in your browser tab · Downloads ~1.8GB model to local browser cache</p>
                  </div>
                </button>
              </div>
            </div>
          ) : (
            /* Ollama Setup Steps */
            <div className="w-full mt-6">
              <div className="text-center mb-6">
                <h2 className="text-base font-bold text-white uppercase tracking-wider mb-1">Configure Local Ollama</h2>
                <p className="text-[11px] text-text-secondary">Ollama runs client-side. Complete these steps once to bind it to Maverick.</p>
              </div>

              <div className="flex flex-col gap-3 mb-6">
                {[
                  { step: 1, title: "Download Ollama App", desc: "Download and run the free, open-source model manager.", url: "https://ollama.com", label: "ollama.com ↗" },
                  { step: 2, title: "Launch background service", desc: "Run Ollama. An icon will appear in your system toolbar." },
                  { step: 3, title: "Download model run-time", desc: "Open terminal or command prompt and run:", cmd: "ollama pull llama3.2:3b" },
                  { step: 4, title: "Confirm connectivity", desc: "Ensure the model is loaded and click check status below." }
                ].map((s, idx) => (
                  <div key={idx} className="flex gap-3.5 p-4 rounded-xl bg-white/2 border border-white/5">
                    <div className="w-6.5 h-6.5 rounded-full bg-accent/10 border border-accent/20 flex items-center justify-center text-accent text-[10px] font-bold shrink-0">{s.step}</div>
                    <div className="flex-1">
                      <h4 className="text-xs font-bold text-white uppercase tracking-wider mb-1">
                        {s.title}
                        {s.url && (
                          <a href={s.url} target="_blank" rel="noopener noreferrer" className="text-accent underline text-[10px] lowercase ml-2 font-normal">{s.label}</a>
                        )}
                      </h4>
                      <p className="text-[11px] text-text-secondary leading-relaxed">{s.desc}</p>
                      {s.cmd && (
                        <code className="block mt-2 p-2 bg-black/40 border border-white/5 rounded-md text-[11px] text-emerald-400 select-all font-mono">{s.cmd}</code>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex gap-3">
                <button
                  onClick={() => setBackendChoice("pending")}
                  className="flex-1 py-3 rounded-lg border border-white/10 hover:bg-white/5 text-text-secondary hover:text-white transition-all cursor-pointer text-xs uppercase font-bold"
                >
                  Back
                </button>
                <button
                  onClick={async () => {
                    const ok = await detectOllama();
                    if (ok) {
                      setBackend("ollama");
                      setBackendChoice("pending");
                    } else {
                      window.dispatchEvent(
                        new CustomEvent("show-toast", {
                          detail: {
                            message: "Ollama still not detected. Confirm the server is running and the llama3.2:3b model has been pulled.",
                            type: "warning",
                          },
                        })
                      );
                    }
                  }}
                  className="flex-1 py-3 rounded-lg bg-gradient-to-r from-accent to-amber-500 hover:scale-[1.01] transition-all cursor-pointer text-black text-xs font-bold uppercase flex items-center justify-center gap-2"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Connect
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Upload Screen - DISTINCT, GLOWING GRADIENT DESIGN */}
      {showUploadScreen && (
        <div className="max-w-[640px] mx-auto pt-8">
          {/* Back button */}
          <button
            onClick={() => router.push("/#tools-section")}
            className="inline-flex items-center space-x-2 text-[11px] font-mono text-text-secondary hover:text-white mb-6 transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to all tools</span>
          </button>

          <div className="relative p-[1.5px] rounded-3xl bg-gradient-to-tr from-accent to-purple-600 shadow-2xl shadow-accent/10">
            <div className="bg-surface/95 backdrop-blur-md rounded-[23px] p-8 md:p-10 flex flex-col items-center justify-center text-center relative overflow-hidden">
              {/* Subtle back meshes */}
              <div className="absolute -top-32 -left-32 w-64 h-64 bg-accent/5 rounded-full filter blur-3xl pointer-events-none" />
              <div className="absolute -bottom-32 -right-32 w-64 h-64 bg-purple-600/5 rounded-full filter blur-3xl pointer-events-none" />

              {/* Sparkles Floating */}
              <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-accent/25 to-purple-600/25 border border-accent/35 flex items-center justify-center text-white mb-6">
                <Sparkles className="w-7 h-7 text-accent" />
              </div>

              <h2 className="text-lg font-bold text-white uppercase tracking-wider mb-2">
                {tool.name}
              </h2>
              <p className="text-xs text-text-secondary max-w-sm mb-8 leading-relaxed">
                Run local LLM parameters to parse text directly inside your browser sandbox. 100% private.
              </p>

              {/* Drop Area */}
              <div
                onDragEnter={handleDrag}
                onDragOver={handleDrag}
                onDragLeave={handleDrag}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                className={`w-full py-12 rounded-2xl border border-dashed flex flex-col items-center justify-center gap-3 transition-all cursor-pointer ${
                  isDragActive 
                    ? "border-accent bg-accent/5 scale-[1.01]" 
                    : "border-white/10 bg-black/20 hover:border-white/20 hover:bg-black/35"
                }`}
              >
                <UploadCloud className="w-10 h-10 text-text-secondary group-hover:scale-105 transition-transform" />
                <div>
                  <p className="text-xs font-semibold text-white uppercase tracking-wider">
                    Drag & Drop PDF here
                  </p>
                  <p className="text-[10px] text-text-secondary mt-1">
                    or click to search file explorer
                  </p>
                </div>
              </div>

              {/* Backend indicator */}
              <div className="mt-8 flex items-center gap-2 text-[10px] uppercase text-text-secondary font-semibold">
                <span>Core:</span>
                <span className="px-2 py-0.5 rounded bg-white/5 border border-white/5 text-white flex items-center gap-1">
                  {effectiveBackend === "ollama" ? (
                    <>
                      <Server className="w-3 h-3 text-accent" /> Ollama Local (Llama 3.2)
                    </>
                  ) : (
                    <>
                      <Globe className="w-3 h-3 text-purple-400" /> WebGPU In-Tab (Llama 3.2)
                    </>
                  )}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Chatbot Split Layout Workspace */}
      {showWorkspaceScreen && (
        <div className="ai-main-layout h-[calc(100vh-140px)] min-h-[560px]">
          
          {/* Left Column: Loaded PDFs */}
          <div className="ai-left-column flex flex-col h-full bg-surface/50 p-4 border-r border-white/5 rounded-2xl md:w-[320px]">
            {/* Header */}
            <div className="flex items-center justify-between pb-4 border-b border-white/5 mb-4 shrink-0">
              <div className="flex items-center gap-2">
                <button
                  onClick={() => {
                    setUploadedFiles([]);
                    setResultsMap({});
                    setProcessingMap({});
                    setStatusMap({});
                    setProgressMap({});
                    setMarkdownViewMode("preview");
                  }}
                  className="p-1 rounded bg-white/5 hover:bg-white/10 text-text-secondary hover:text-white cursor-pointer transition-all"
                  title="Upload New Files"
                >
                  <ArrowLeft className="w-4 h-4" />
                </button>
                <span className="text-[11px] uppercase font-bold text-white tracking-wider">PDF Workspace</span>
              </div>
              <button
                onClick={() => {
                  setUploadedFiles([]);
                  setResultsMap({});
                  setProcessingMap({});
                  setStatusMap({});
                  setProgressMap({});
                  setMarkdownViewMode("preview");
                }}
                className="text-[10px] text-rose-400 hover:text-rose-300 font-bold uppercase cursor-pointer"
              >
                Clear
              </button>
            </div>

            {/* List */}
            <div className="flex-grow overflow-y-auto space-y-2.5 pr-1">
              {uploadedFiles.map((fileObj, idx) => (
                <button
                  key={idx}
                  onClick={() => {
                    setSelectedFileIdx(idx);
                  }}
                  className={`w-full text-left p-3.5 rounded-xl border flex items-center justify-between transition-all cursor-pointer ${
                    selectedFileIdx === idx
                      ? "bg-accent/5 border-accent/30 shadow-md shadow-accent/5"
                      : "bg-black/20 border-white/5 hover:border-white/10 hover:bg-black/30"
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <FileText className={`w-4 h-4 shrink-0 ${selectedFileIdx === idx ? "text-accent" : "text-text-secondary"}`} />
                    <div className="min-w-0">
                      <p className={`text-[11px] font-bold truncate ${selectedFileIdx === idx ? "text-white" : "text-text-secondary"}`}>
                        {fileObj.file.name}
                      </p>
                      <p className="text-[9px] text-text-secondary mt-0.5">{fileObj.pageCount} pages · {(fileObj.file.size / (1024 * 1024)).toFixed(2)} MB</p>
                    </div>
                  </div>
                </button>
              ))}
            </div>

            {/* Add More */}
            <button
              onClick={() => fileInputRef.current?.click()}
              className="w-full mt-4 py-3 bg-white/5 hover:bg-white/10 border border-white/10 rounded-xl text-[10px] text-white hover:text-accent font-bold uppercase transition-all cursor-pointer flex items-center justify-center gap-2"
            >
              <UploadCloud className="w-3.5 h-3.5" />
              Add documents
            </button>
          </div>

          {/* Right Column: Processing Board & Output Viewer */}
          <div className="ai-right-column flex-1 flex flex-col h-full bg-surface/30 border border-white/5 rounded-2xl p-6 relative">
            
            {/* Active File Header */}
            <div className="flex items-center justify-between pb-4 border-b border-white/5 mb-6 shrink-0 text-[10px]">
              <div className="flex items-center gap-2 text-text-secondary uppercase">
                <span>Active Document:</span>
                <span className="text-white font-bold max-w-[200px] md:max-w-[320px] truncate">{uploadedFiles[selectedFileIdx]?.file.name}</span>
              </div>
              <span className="px-2 py-0.5 rounded bg-white/5 border border-white/5 text-text-secondary">
                {effectiveBackend === "ollama" ? "Ollama Runner" : "WebGPU Core"}
              </span>
            </div>

            {/* Content Area */}
            <div className="flex-grow flex flex-col justify-center items-center">
              <AnimatePresence mode="wait">
                {/* 1. INITIAL RUN STATE */}
                {!isProcessing && !resultText && (
                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    className="w-full max-w-md flex flex-col items-center text-center gap-6"
                  >
                    <div className="w-14 h-14 rounded-2xl bg-accent/10 border border-accent/20 flex items-center justify-center text-accent">
                      {theme.icon}
                    </div>

                    <div>
                      <h3 className="text-sm font-bold text-white uppercase tracking-wider">{tool.name}</h3>
                      <p className="text-xs text-text-secondary mt-1.5 leading-relaxed">
                        {tool.description}
                      </p>
                    </div>

                    {/* CONFIG PANEL: Translator Dropdown */}
                    {tool.id === "ai-pdf-translator" && (
                      <div className="w-full flex flex-col items-start gap-1.5 text-left bg-black/20 border border-white/5 p-4 rounded-xl">
                        <label htmlFor="language-select" className="text-[9px] font-bold text-text-secondary uppercase tracking-wider">Target Language</label>
                        <select
                          id="language-select"
                          value={targetLanguage}
                          onChange={(e) => setTargetLanguage(e.target.value)}
                          className="w-full text-xs font-mono bg-black/40 border border-white/10 rounded-lg px-3.5 py-2.5 text-white focus:border-accent/50 focus:shadow-md focus:shadow-accent/10 transition-all"
                        >
                          {SUPPORTED_LANGUAGES.map((lang) => (
                            <option key={lang} value={lang} className="bg-surface">{lang}</option>
                          ))}
                        </select>
                      </div>
                    )}

                    <button
                      onClick={handleProcess}
                      className="w-full py-3.5 bg-gradient-to-r from-accent to-purple-600 hover:scale-[1.01] hover:shadow-lg hover:shadow-accent/15 transition-all text-black font-bold uppercase tracking-wider text-xs rounded-xl flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <Play className="w-4 h-4 text-black fill-black" />
                      {theme.actionName}
                    </button>
                  </motion.div>
                )}

                {/* 2. LOADING STATE */}
                {isProcessing && (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.98 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0 }}
                    className="w-full max-w-sm flex flex-col items-center text-center gap-5"
                  >
                    <div className="w-12 h-12 rounded-xl bg-accent/5 border border-accent/10 flex items-center justify-center text-accent animate-spin duration-3000">
                      <RefreshCw className="w-6 h-6 text-accent" />
                    </div>

                    <div className="w-full">
                      <h4 className="text-xs font-bold text-white uppercase tracking-wider mb-2">Processing Document</h4>
                      <p className="text-[10px] text-text-secondary tracking-wide uppercase">{processingStatus}</p>
                    </div>

                    {/* WebLLM cache loading progress indicator */}
                    {webllmProgress && (
                      <div className="w-full bg-black/30 border border-white/5 rounded-xl p-4 text-left">
                        <div className="flex justify-between items-center mb-2 text-[9px] text-text-secondary font-bold uppercase tracking-wider">
                          <span>Loading Model weights</span>
                          <span className="text-white">Active</span>
                        </div>
                        <p className="text-[10px] text-purple-400 font-mono leading-relaxed max-h-16 overflow-y-auto break-words select-none">{webllmProgress}</p>
                      </div>
                    )}
                  </motion.div>
                )}

                {/* 3. OUTPUT COMPLETE VIEWER */}
                {!isProcessing && resultText && (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.98 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0 }}
                    className="w-full h-full flex flex-col gap-4"
                  >
                    {/* Action Bar */}
                    <div className="flex items-center justify-between shrink-0">
                      {tool.id === "ai-pdf-to-markdown" ? (
                        <div className="flex items-center gap-1 bg-white/5 border border-white/10 rounded-lg p-0.5 select-none">
                          <button
                            onClick={() => setMarkdownViewMode("preview")}
                            className={`px-3 py-1.5 rounded-md text-[10px] font-bold uppercase transition-all cursor-pointer ${
                              markdownViewMode === "preview"
                                ? "bg-accent text-black"
                                : "text-text-secondary hover:text-white"
                            }`}
                          >
                            Preview
                          </button>
                          <button
                            onClick={() => setMarkdownViewMode("raw")}
                            className={`px-3 py-1.5 rounded-md text-[10px] font-bold uppercase transition-all cursor-pointer ${
                              markdownViewMode === "raw"
                                ? "bg-accent text-black"
                                : "text-text-secondary hover:text-white"
                            }`}
                          >
                            Raw Markdown
                          </button>
                        </div>
                      ) : (
                        <span className="text-[10px] font-bold text-accent uppercase tracking-wider flex items-center gap-1.5">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                          Inference Complete
                        </span>
                      )}

                      <div className="flex gap-2">
                        {/* Copy */}
                        <button
                          onClick={handleCopy}
                          className="px-3 py-1.5 bg-white/5 hover:bg-white/10 border border-white/10 rounded-lg text-[10px] font-bold uppercase text-white hover:text-accent flex items-center gap-1.5 transition-all cursor-pointer"
                        >
                          {copied ? (
                            <>
                              <Check className="w-3 h-3 text-emerald-400" /> Copied
                            </>
                          ) : (
                            <>
                              <Copy className="w-3 h-3" /> Copy
                            </>
                          )}
                        </button>
                        {/* Download MD/JSON only or Full selector */}
                        {tool.id === "ai-pdf-to-markdown" ? (
                          <button
                            onClick={() => handleDownloadAs("md")}
                            className="px-3 py-1.5 bg-white/5 hover:bg-white/10 border border-white/10 rounded-lg text-[10px] font-bold uppercase text-white hover:text-accent flex items-center gap-1.5 transition-all cursor-pointer"
                          >
                            <Download className="w-3 h-3" /> Download MD
                          </button>
                        ) : tool.id === "ai-pdf-to-json" ? (
                          <button
                            onClick={() => handleDownloadAs("json")}
                            className="px-3 py-1.5 bg-white/5 hover:bg-white/10 border border-white/10 rounded-lg text-[10px] font-bold uppercase text-white hover:text-accent flex items-center gap-1.5 transition-all cursor-pointer"
                          >
                            <Download className="w-3 h-3" /> Download JSON
                          </button>
                        ) : (
                          <div className="flex items-center gap-1 bg-white/5 border border-white/10 rounded-lg px-2.5 py-1 text-[10px] text-white">
                            <Download className="w-3.5 h-3.5 text-text-secondary mr-1 shrink-0" />
                            <span className="text-[9px] uppercase font-bold text-text-secondary mr-2 select-none">Download:</span>
                            <button
                              onClick={() => handleDownloadAs("txt")}
                              className="px-2 py-0.5 hover:bg-white/10 rounded text-[9px] font-bold text-white hover:text-accent uppercase transition-all cursor-pointer border border-transparent hover:border-white/5"
                              title="Download as TXT"
                            >
                              TXT
                            </button>
                            <span className="text-white/10 text-[9px] select-none">|</span>
                            <button
                              onClick={() => handleDownloadAs("md")}
                              className="px-2 py-0.5 hover:bg-white/10 rounded text-[9px] font-bold text-white hover:text-accent uppercase transition-all cursor-pointer border border-transparent hover:border-white/5"
                              title="Download as MD"
                            >
                              MD
                            </button>
                            <span className="text-white/10 text-[9px] select-none">|</span>
                            <button
                              onClick={() => handleDownloadAs("pdf")}
                              className="px-2 py-0.5 hover:bg-white/10 rounded text-[9px] font-bold text-white hover:text-accent uppercase transition-all cursor-pointer border border-transparent hover:border-white/5"
                              title="Download as PDF"
                            >
                              PDF
                            </button>
                          </div>
                        )}
                        {/* Re-Summarize */}
                        <button
                          onClick={handleProcess}
                          className="px-3 py-1.5 bg-rose-500/5 hover:bg-rose-500/10 border border-rose-500/20 hover:border-rose-500/40 rounded-lg text-[10px] font-bold uppercase text-rose-400 transition-all cursor-pointer flex items-center gap-1.5"
                        >
                          <RotateCcw className="w-3 h-3" /> {theme.reActionName}
                        </button>
                      </div>
                    </div>

                    {/* Output Viewer Area */}
                    <div className="flex-grow w-full overflow-y-auto bg-black/40 border border-white/5 rounded-2xl p-6 relative select-text text-left">
                      {tool.id === "ai-pdf-to-json" ? (
                        <pre className="text-xs text-white/90 font-mono whitespace-pre-wrap leading-relaxed">
                          {resultText}
                        </pre>
                      ) : tool.id === "ai-pdf-to-markdown" && markdownViewMode === "raw" ? (
                        <pre className="text-xs text-white/90 font-mono whitespace-pre-wrap leading-relaxed">
                          {resultText}
                        </pre>
                      ) : (
                        <div className="space-y-0.5">
                          {renderFormattedText(resultText)}
                        </div>
                      )}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
