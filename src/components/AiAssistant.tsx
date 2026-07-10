"use client";

import React, { useState, useRef, useCallback, useEffect } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
  Upload,
  Send,
  X,
  FileText,
  Sparkles,
  Play,
  RotateCcw,
  Download,
  AlertCircle,
  CheckCircle2,
  Loader2,
  ChevronRight,
  Zap,
  Server,
  Globe,
  ArrowRight,
  Info,
  ArrowLeft,
  Trash2,
  Pencil,
} from "lucide-react";
import {
  detectBackend,
  detectOllama,
  runInference,
  type BackendType,
  type FileContext,
  type AiAction,
} from "@/utils/aiBackend";
import {
  executeAiPlan,
  describeAction,
  operationIcon,
  type ExecutionResult,
  type ProgressEvent,
} from "@/utils/aiActionExecutor";

// ─── Types ────────────────────────────────────────────────────────────────────

interface UploadedFile {
  label: string; // "PDF 1", "PDF 2", etc.
  file: File;
  pageCount: number;
}

type MessageRole = "user" | "assistant" | "system";

interface StepStatus {
  step: number;
  total: number;
  message: string;
  status: "pending" | "running" | "done" | "error";
}

interface ChatMessage {
  id: string;
  role: MessageRole;
  content: string;
  actions?: AiAction[];
  stepStatuses?: StepStatus[];
  outputs?: ExecutionResult[];
  error?: string;
  isExecuting?: boolean;
  isPlanning?: boolean;
  isRevising?: boolean;
  revisionInput?: string;
}

// ─── PDF Page Count Helper ────────────────────────────────────────────────────

async function getPdfPageCount(file: File): Promise<number> {
  try {
    const { PDFDocument } = await import("pdf-lib");
    const buf = await file.arrayBuffer();
    const pdf = await PDFDocument.load(buf, { ignoreEncryption: true });
    return pdf.getPageCount();
  } catch {
    return 0;
  }
}

// ─── Sub-components ───────────────────────────────────────────────────────────

const BackendBadge = ({ backend }: { backend: BackendType | null }) => {
  if (!backend || backend === "none") return null;
  return (
    <span
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: "5px",
        padding: "3px 10px",
        borderRadius: "20px",
        fontSize: "10px",
        fontFamily: "var(--font-mono), monospace",
        fontWeight: 600,
        letterSpacing: "0.05em",
        background:
          backend === "ollama"
            ? "rgba(34,197,94,0.12)"
            : "rgba(99,102,241,0.12)",
        border:
          backend === "ollama"
            ? "1px solid rgba(34,197,94,0.3)"
            : "1px solid rgba(99,102,241,0.3)",
        color: backend === "ollama" ? "#4ade80" : "#818cf8",
      }}
    >
      {backend === "ollama" ? (
        <Server style={{ width: 9, height: 9 }} />
      ) : (
        <Globe style={{ width: 9, height: 9 }} />
      )}
      {backend === "ollama" ? "Ollama" : "WebLLM"}
    </span>
  );
};

const ActionStepCard = ({
  action,
  status,
  index,
}: {
  action: AiAction;
  status?: StepStatus;
  index: number;
}) => {
  const icon = operationIcon(action.operation);
  const desc = describeAction(action);
  const st = status?.status ?? "pending";

  return (
    <div
      style={{
        display: "flex",
        alignItems: "flex-start",
        gap: "12px",
        padding: "12px 14px",
        borderRadius: "10px",
        background:
          st === "done"
            ? "rgba(34,197,94,0.06)"
            : st === "error"
            ? "rgba(239,68,68,0.06)"
            : st === "running"
            ? "rgba(255,122,0,0.08)"
            : "rgba(255,255,255,0.03)",
        border:
          st === "done"
            ? "1px solid rgba(34,197,94,0.2)"
            : st === "error"
            ? "1px solid rgba(239,68,68,0.2)"
            : st === "running"
            ? "1px solid rgba(255,122,0,0.3)"
            : "1px solid rgba(255,255,255,0.06)",
        transition: "all 0.25s ease",
      }}
    >
      {/* Step number */}
      <div
        style={{
          width: "24px",
          height: "24px",
          borderRadius: "6px",
          background:
            st === "done"
              ? "rgba(34,197,94,0.2)"
              : st === "error"
              ? "rgba(239,68,68,0.2)"
              : st === "running"
              ? "rgba(255,122,0,0.25)"
              : "rgba(255,255,255,0.06)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontSize: "10px",
          fontWeight: 700,
          color:
            st === "done"
              ? "#4ade80"
              : st === "error"
              ? "#f87171"
              : st === "running"
              ? "#FF7A00"
              : "#8E8E93",
          flexShrink: 0,
          fontFamily: "var(--font-mono), monospace",
        }}
      >
        {st === "running" ? (
          <Loader2 style={{ width: 12, height: 12, animation: "spin 1s linear infinite" }} />
        ) : st === "done" ? (
          <CheckCircle2 style={{ width: 12, height: 12 }} />
        ) : st === "error" ? (
          <AlertCircle style={{ width: 12, height: 12 }} />
        ) : (
          index + 1
        )}
      </div>

      {/* Content */}
      <div style={{ flex: 1, minWidth: 0 }}>
        <div
          style={{
            fontSize: "11px",
            color: "#8E8E93",
            marginBottom: "3px",
            fontFamily: "var(--font-mono), monospace",
            textTransform: "uppercase",
            letterSpacing: "0.06em",
          }}
        >
          {icon} {action.operation}
        </div>
        <div
          style={{
            fontSize: "13px",
            color:
              st === "running"
                ? "#FF7A00"
                : st === "error"
                ? "#f87171"
                : "#fff",
            fontFamily: "var(--font-mono), monospace",
            wordBreak: "break-word",
          }}
        >
          {st === "error" ? status?.message : desc}
        </div>
      </div>
    </div>
  );
};

// ── Backend Choice Screen ───────────────────────────────────────────────────
// Shown when no backend is auto-detected. User picks: setup Ollama OR use WebLLM.
const BackendChoiceScreen = ({
  webGPUAvailable,
  onChooseOllama,
  onChooseWebLLM,
}: {
  webGPUAvailable: boolean;
  onChooseOllama: () => void;
  onChooseWebLLM: () => void;
}) => (
  <div style={{ width: "100%", maxWidth: "640px", margin: "0 auto", padding: "0 4px" }}>
    {/* Header */}
    <div style={{ textAlign: "center", marginBottom: "28px" }}>
      <div
        style={{
          width: "52px",
          height: "52px",
          borderRadius: "16px",
          background: "linear-gradient(135deg, rgba(255,122,0,0.2), rgba(201,79,255,0.2))",
          border: "1px solid rgba(255,122,0,0.25)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          margin: "0 auto 14px",
        }}
      >
        <Sparkles style={{ width: 24, height: 24, color: "#FF7A00" }} />
      </div>
      <div style={{ fontSize: "17px", fontWeight: 800, color: "#fff", fontFamily: "var(--font-mono), monospace", marginBottom: "6px" }}>
        Choose your AI backend
      </div>
      <div style={{ fontSize: "12px", color: "#8E8E93", fontFamily: "var(--font-mono), monospace", lineHeight: 1.6 }}>
        No AI backend was detected. Select how you'd like to power Maverick AI.
        <br />Your PDF files <strong style={{ color: "#fff" }}>never</strong> leave your device either way.
      </div>
    </div>

    {/* Two option cards stacked vertically */}
    <div style={{ display: "flex", flexDirection: "column", gap: "14px", marginBottom: "20px" }}>

      {/* Card 1: Ollama */}
      <button
        id="ai-choose-ollama"
        onClick={onChooseOllama}
        style={{
          padding: "20px",
          borderRadius: "14px",
          background: "rgba(255,122,0,0.05)",
          border: "1px solid rgba(255,122,0,0.25)",
          textAlign: "left",
          cursor: "pointer",
          transition: "all 0.2s ease",
          display: "flex",
          flexDirection: "column",
          gap: "10px",
          width: "100%",
        }}
        onMouseEnter={e => {
          (e.currentTarget as HTMLElement).style.background = "rgba(255,122,0,0.1)";
          (e.currentTarget as HTMLElement).style.borderColor = "rgba(255,122,0,0.45)";
        }}
        onMouseLeave={e => {
          (e.currentTarget as HTMLElement).style.background = "rgba(255,122,0,0.05)";
          (e.currentTarget as HTMLElement).style.borderColor = "rgba(255,122,0,0.25)";
        }}
      >
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ width: "36px", height: "36px", borderRadius: "10px", background: "rgba(255,122,0,0.15)", display: "flex", alignItems: "center", justifyContent: "center" }}>
            <Server style={{ width: 18, height: 18, color: "#FF7A00" }} />
          </div>
          <span style={{ fontSize: "9px", padding: "3px 8px", borderRadius: "20px", background: "rgba(34,197,94,0.12)", border: "1px solid rgba(34,197,94,0.25)", color: "#4ade80", fontFamily: "var(--font-mono), monospace", fontWeight: 700, letterSpacing: "0.06em" }}>RECOMMENDED</span>
        </div>
        <div>
          <div style={{ fontSize: "13px", fontWeight: 700, color: "#fff", fontFamily: "var(--font-mono), monospace", marginBottom: "4px" }}>Ollama</div>
          <div style={{ fontSize: "11px", color: "#8E8E93", fontFamily: "var(--font-mono), monospace", lineHeight: 1.5 }}>Local server · Best quality · Works on all browsers · ~5 min one-time setup</div>
        </div>
      </button>

      {/* Modern OR Separator Line */}
      <div style={{ display: "flex", alignItems: "center", gap: "12px", margin: "6px 0", userSelect: "none" }}>
        <div style={{ flex: 1, height: "1px", background: "rgba(255, 255, 255, 0.08)" }} />
        <span style={{ fontSize: "10px", color: "#8E8E93", fontFamily: "var(--font-mono), monospace", fontWeight: 700 }}>OR</span>
        <div style={{ flex: 1, height: "1px", background: "rgba(255, 255, 255, 0.08)" }} />
      </div>

      {/* Card 2: WebLLM */}
      <button
        id="ai-choose-webllm"
        onClick={onChooseWebLLM}
        style={{
          padding: "20px",
          borderRadius: "14px",
          background: webGPUAvailable ? "rgba(99,102,241,0.05)" : "rgba(255,255,255,0.02)",
          border: webGPUAvailable ? "1px solid rgba(99,102,241,0.25)" : "1px solid rgba(255,255,255,0.06)",
          textAlign: "left",
          cursor: webGPUAvailable ? "pointer" : "not-allowed",
          transition: "all 0.2s ease",
          display: "flex",
          flexDirection: "column",
          gap: "10px",
          opacity: webGPUAvailable ? 1 : 0.5,
          width: "100%",
        }}
        onMouseEnter={e => {
          if (webGPUAvailable) {
            (e.currentTarget as HTMLElement).style.background = "rgba(99,102,241,0.1)";
            (e.currentTarget as HTMLElement).style.borderColor = "rgba(99,102,241,0.45)";
          }
        }}
        onMouseLeave={e => {
          if (webGPUAvailable) {
            (e.currentTarget as HTMLElement).style.background = "rgba(99,102,241,0.05)";
            (e.currentTarget as HTMLElement).style.borderColor = "rgba(99,102,241,0.25)";
          }
        }}
      >
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ width: "36px", height: "36px", borderRadius: "10px", background: "rgba(99,102,241,0.15)", display: "flex", alignItems: "center", justifyContent: "center" }}>
            <Globe style={{ width: 18, height: 18, color: "#818cf8" }} />
          </div>
          {!webGPUAvailable && (
            <span style={{ fontSize: "9px", padding: "3px 8px", borderRadius: "20px", background: "rgba(239,68,68,0.1)", border: "1px solid rgba(239,68,68,0.2)", color: "#f87171", fontFamily: "var(--font-mono), monospace", fontWeight: 700, letterSpacing: "0.06em" }}>NO WEBGPU</span>
          )}
        </div>
        <div>
          <div style={{ fontSize: "13px", fontWeight: 700, color: webGPUAvailable ? "#fff" : "#555", fontFamily: "var(--font-mono), monospace", marginBottom: "4px" }}>In-Browser AI</div>
          <div style={{ fontSize: "11px", color: "#8E8E93", fontFamily: "var(--font-mono), monospace", lineHeight: 1.5 }}>
            {webGPUAvailable
              ? "Runs via WebGPU · Chrome/Edge 113+ · ~1.8 GB one-time download"
              : "Requires Chrome or Edge 113+ with WebGPU support"}
          </div>
        </div>
      </button>
    </div>
  </div>
);

// ── Ollama Setup Steps screen ───────────────────────────────────────────────
const OllamaSetupSteps = ({ onRetry, onBack }: { onRetry: () => void; onBack: () => void }) => (
  <div style={{ width: "100%", maxWidth: "540px", margin: "0 auto", padding: "0 4px" }}>
    <div style={{ textAlign: "center", marginBottom: "24px" }}>
      <div style={{ fontSize: "16px", fontWeight: 800, color: "#fff", fontFamily: "var(--font-mono), monospace", marginBottom: "4px" }}>
        Set up Ollama
      </div>
      <div style={{ fontSize: "11px", color: "#8E8E93", fontFamily: "var(--font-mono), monospace" }}>
        Follow these steps once — Ollama auto-starts on every login after that.
      </div>
    </div>

    <div style={{ display: "flex", flexDirection: "column", gap: "10px", marginBottom: "20px" }}>
      {[
        { step: 1, text: "Download Ollama", sub: "Free and open-source local model runner for macOS, Windows, and Linux.", link: "https://ollama.com", linkLabel: "ollama.com ↗" },
        { step: 2, text: "Install and launch it", sub: "Run the downloaded installer and launch the app. It will run in your system tray or background." },
        { step: 3, text: "Pull the AI model", sub: "Open your Terminal, Command Prompt, or PowerShell and run:", code: "ollama pull llama3.2:3b" },
        { step: 4, text: "Come back and click Retry", sub: "Verify Ollama is running, then click the button below to connect." },
      ].map(({ step, text, sub, link, linkLabel, code }) => (
        <div
          key={step}
          style={{ display: "flex", gap: "12px", padding: "14px", borderRadius: "10px", background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.05)" }}
        >
          <div
            style={{
              width: "24px", height: "24px", borderRadius: "50%",
              background: "rgba(255,122,0,0.18)", border: "1px solid rgba(255,122,0,0.35)",
              display: "flex", alignItems: "center", justifyContent: "center",
              fontSize: "10px", fontWeight: 700, color: "#FF7A00", flexShrink: 0,
              fontFamily: "var(--font-mono), monospace",
            }}
          >
            {step}
          </div>
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: "12px", fontWeight: 700, color: "#fff", fontFamily: "var(--font-mono), monospace", marginBottom: "3px" }}>
              {text}
              {link && (
                <a href={link} target="_blank" rel="noopener noreferrer"
                  style={{ color: "#FF7A00", textDecoration: "none", marginLeft: "8px", fontSize: "11px" }}
                >{linkLabel}</a>
              )}
            </div>
            <div style={{ fontSize: "11px", color: "#8E8E93", fontFamily: "var(--font-mono), monospace" }}>{sub}</div>
            {code && (
              <div style={{
                marginTop: "8px", padding: "8px 12px", borderRadius: "7px",
                background: "rgba(0,0,0,0.5)", border: "1px solid rgba(255,255,255,0.07)",
                fontFamily: "var(--font-mono), monospace", fontSize: "12px", color: "#4ade80",
                letterSpacing: "0.04em", userSelect: "all",
              }}>
                {code}
              </div>
            )}
          </div>
        </div>
      ))}
    </div>

    <div style={{ display: "flex", gap: "10px" }}>
      <button
        onClick={onBack}
        style={{
          flex: 1, padding: "11px", borderRadius: "8px",
          background: "transparent",
          border: "1px solid rgba(255,255,255,0.1)",
          color: "#8E8E93", fontSize: "12px", fontWeight: 700,
          fontFamily: "var(--font-mono), monospace", cursor: "pointer",
        }}
      >
        Back
      </button>
      <button
        id="ai-retry-ollama"
        onClick={onRetry}
        style={{
          flex: 1, padding: "11px", borderRadius: "8px",
          background: "linear-gradient(135deg, #FF7A00, #FF9A00)",
          border: "none", color: "#000", fontSize: "12px", fontWeight: 700,
          fontFamily: "var(--font-mono), monospace", cursor: "pointer",
          display: "flex", alignItems: "center", justifyContent: "center", gap: "6px",
        }}
      >
        <RotateCcw style={{ width: 12, height: 12 }} />
        I've set it up — Retry
      </button>
    </div>
  </div>
);

// ─── Main Component ───────────────────────────────────────────────────────────

export const AiAssistant = ({
  onChatUIChange,
}: {
  onChatUIChange?: (showChatUI: boolean) => void;
}) => {
  const [uploadedFiles, setUploadedFiles] = useState<UploadedFile[]>([]);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [isDragging, setIsDragging] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [backend, setBackend] = useState<BackendType | null>(null);
  const [backendChecked, setBackendChecked] = useState(false);
  const [webGPUAvailable, setWebGPUAvailable] = useState(false);
  const [webLLMProgress, setWebLLMProgress] = useState<string | null>(null);
  const [forceWebLLM, setForceWebLLM] = useState(false);
  // "pending" = user hasn't chosen yet | "ollama" = showing ollama steps | "webllm" = use webllm
  const [backendChoice, setBackendChoice] = useState<"pending" | "ollama" | "webllm">("pending");
  const [toast, setToast] = useState<{ message: string; type: string } | null>(null);
  const [mounted, setMounted] = useState(false);
  const [dismissedWebGPUInfo, setDismissedWebGPUInfo] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);
  const [isModelCached, setIsModelCached] = useState<boolean | null>(null);
  const [isDownloadingCache, setIsDownloadingCache] = useState(false);
  const [downloadProgress, setDownloadProgress] = useState<string | null>(null);



  const handleClearChat = () => {
    if (!confirmClear) {
      setConfirmClear(true);
      return;
    }
    setMessages([]);
    setUploadedFiles([]);
    setConfirmClear(false);
    
    window.dispatchEvent(
      new CustomEvent("show-toast", {
        detail: {
          message: "Chat and files cleared successfully.",
          type: "success",
        },
      })
    );
  };

  useEffect(() => {
    if (confirmClear) {
      const timer = setTimeout(() => {
        setConfirmClear(false);
      }, 4000);
      return () => clearTimeout(timer);
    }
  }, [confirmClear]);

  const handleDownloadCache = async () => {
    setIsDownloadingCache(true);
    setDownloadProgress("Initializing model download...");
    try {
      const { CreateMLCEngine } = await import("@mlc-ai/web-llm");
      const engine = await CreateMLCEngine("Llama-3.2-3B-Instruct-q4f16_1-MLC", {
        initProgressCallback: (info) => {
          setDownloadProgress(info.text);
        },
      });
      await engine.unload();
      setIsModelCached(true);
      setDownloadProgress("Download completed successfully!");
      setTimeout(() => setDownloadProgress(null), 3000);
      
      window.dispatchEvent(
        new CustomEvent("show-toast", {
          detail: {
            message: "Model successfully cached.",
            type: "success",
          },
        })
      );
    } catch (err: any) {
      console.error(err);
      setDownloadProgress(`Error: ${err.message || "Download failed"}`);
    } finally {
      setIsDownloadingCache(false);
    }
  };

  const handleDeleteCache = async () => {
    if (typeof window === "undefined") return;
    try {
      if (window.caches) {
        const keys = await window.caches.keys();
        for (const key of keys) {
          if (key.toLowerCase().includes("webllm")) {
            await window.caches.delete(key);
          }
        }
      }
      if (window.indexedDB && window.indexedDB.databases) {
        const dbs = await window.indexedDB.databases();
        for (const db of dbs) {
          if (db.name && db.name.toLowerCase().includes("webllm")) {
            window.indexedDB.deleteDatabase(db.name);
          }
        }
      }
      setIsModelCached(false);
      window.dispatchEvent(
        new CustomEvent("show-toast", {
          detail: {
            message: "Model cache successfully deleted from browser.",
            type: "success",
          },
        })
      );
    } catch (err: any) {
      console.error("Failed to delete cache:", err);
      window.dispatchEvent(
        new CustomEvent("show-toast", {
          detail: {
            message: `Failed to delete cache: ${err.message}`,
            type: "error",
          },
        })
      );
    }
  };

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    const handleShowToast = (e: Event) => {
      const customEvent = e as CustomEvent;
      setToast({
        message: customEvent.detail.message,
        type: customEvent.detail.type || "info",
      });
    };
    window.addEventListener("show-toast", handleShowToast);
    return () => window.removeEventListener("show-toast", handleShowToast);
  }, []);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => {
        setToast(null);
      }, 4000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const chatEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const backdropRef = useRef<HTMLDivElement>(null);

  // Detect backend on mount
  useEffect(() => {
    (async () => {
      const detected = await detectBackend();
      setBackend(detected);
      setBackendChecked(true);
      setWebGPUAvailable(typeof navigator !== "undefined" && "gpu" in navigator);
    })();
  }, []);

  const showChatUI = backend === "ollama" || forceWebLLM;

  useEffect(() => {
    if (onChatUIChange) {
      onChatUIChange(showChatUI);
    }
  }, [showChatUI, onChatUIChange]);

  // Scroll to bottom only when new messages are added (NOT on initial mount)
  useEffect(() => {
    if (messages.length > 0) {
      chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages]);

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

  // ─── File Upload ──────────────────────────────────────────────────────────

  const processFiles = useCallback(
    async (files: File[]) => {
      const pdfs = files.filter((f) => f.type === "application/pdf");
      if (pdfs.length === 0) return;

      const newFiles: UploadedFile[] = [];
      for (const file of pdfs) {
        const labelNum = uploadedFiles.length + newFiles.length + 1;
        const pageCount = await getPdfPageCount(file);
        newFiles.push({ label: `PDF ${labelNum}`, file, pageCount });
      }
      setUploadedFiles((prev) => [...prev, ...newFiles]);
    },
    [uploadedFiles.length]
  );

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    processFiles(files);
    e.target.value = "";
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const files = Array.from(e.dataTransfer.files);
    processFiles(files);
  };

  const removeFile = (label: string) => {
    setUploadedFiles((prev) => {
      const remaining = prev.filter((f) => f.label !== label);
      // Re-number remaining
      return remaining.map((f, i) => ({ ...f, label: `PDF ${i + 1}` }));
    });
  };

  // ─── Chat Logic ───────────────────────────────────────────────────────────

  const appendMessage = (msg: ChatMessage) => {
    setMessages((prev) => [...prev, msg]);
    return msg.id;
  };

  const updateMessage = (id: string, updates: Partial<ChatMessage>) => {
    setMessages((prev) =>
      prev.map((m) => (m.id === id ? { ...m, ...updates } : m))
    );
  };

  const handleSend = async () => {
    const text = input.trim();
    if (!text || isProcessing) return;
    if (uploadedFiles.length === 0) {
      appendMessage({
        id: Date.now().toString(),
        role: "system",
        content: "Please upload at least one PDF file before giving a command.",
      });
      return;
    }
    if (effectiveBackend === "none") return;

    setInput("");
    setIsProcessing(true);

    // User message
    appendMessage({
      id: `user-${Date.now()}`,
      role: "user",
      content: text,
    });

    // AI planning message
    const planMsgId = `plan-${Date.now()}`;
    appendMessage({
      id: planMsgId,
      role: "assistant",
      content: "",
      isPlanning: true,
    });

    try {
      // Build file context
      const fileContext: FileContext[] = uploadedFiles.map((f) => ({
        label: f.label,
        filename: f.file.name,
        pageCount: f.pageCount,
      }));

      // Run inference
      let actions: AiAction[];
      try {
        actions = await runInference(
          text,
          fileContext,
          effectiveBackend,
          (progress) => setWebLLMProgress(progress)
        );
        setWebLLMProgress(null);
      } catch (inferErr) {
        updateMessage(planMsgId, {
          isPlanning: false,
          error: `AI inference failed: ${(inferErr as Error).message}`,
        });
        setIsProcessing(false);
        return;
      }

      if (!actions || actions.length === 0) {
        updateMessage(planMsgId, {
          isPlanning: false,
          error: "The AI couldn't understand your request. Please rephrase it.",
        });
        setIsProcessing(false);
        return;
      }

      // Show action plan (not yet executing)
      updateMessage(planMsgId, {
        isPlanning: false,
        content: `Here's my plan (${actions.length} step${actions.length !== 1 ? "s" : ""}):`,
        actions,
        stepStatuses: actions.map((_, i) => ({
          step: i + 1,
          total: actions.length,
          message: describeAction(actions[i]),
          status: "pending" as const,
        })),
      });
    } catch (err) {
      updateMessage(planMsgId, {
        isPlanning: false,
        error: `Unexpected error: ${(err as Error).message}`,
      });
    } finally {
      setIsProcessing(false);
    }
  };

  const handleRevisePlan = async (msgId: string) => {
    const msg = messages.find((m) => m.id === msgId);
    if (!msg?.revisionInput?.trim()) return;

    const correctionText = msg.revisionInput.trim();
    setIsProcessing(true);

    // Clear revision state and show replanning
    updateMessage(msgId, {
      isRevising: false,
      revisionInput: "",
      isPlanning: true,
      actions: undefined,
      stepStatuses: undefined,
      outputs: undefined,
      error: undefined,
      content: "",
    });

    try {
      const fileContext: FileContext[] = uploadedFiles.map((f) => ({
        label: f.label,
        filename: f.file.name,
        pageCount: f.pageCount,
      }));

      // Build a correction prompt that includes the original request and the correction
      const originalUserMsg = [...messages]
        .reverse()
        .find((m) => m.role === "user")?.content ?? "";
      const correctionPrompt = `Original request: ${originalUserMsg}\n\nRevision: ${correctionText}`;

      let actions: AiAction[];
      try {
        actions = await runInference(
          correctionPrompt,
          fileContext,
          effectiveBackend,
          (progress) => setWebLLMProgress(progress)
        );
        setWebLLMProgress(null);
      } catch (inferErr) {
        updateMessage(msgId, {
          isPlanning: false,
          error: `AI revision failed: ${(inferErr as Error).message}`,
        });
        setIsProcessing(false);
        return;
      }

      if (!actions || actions.length === 0) {
        updateMessage(msgId, {
          isPlanning: false,
          error: "The AI couldn't understand the revision. Please try again.",
        });
        setIsProcessing(false);
        return;
      }

      updateMessage(msgId, {
        isPlanning: false,
        content: `Here's my revised plan (${actions.length} step${actions.length !== 1 ? "s" : ""}):`,
        actions,
        stepStatuses: actions.map((_, i) => ({
          step: i + 1,
          total: actions.length,
          message: describeAction(actions[i]),
          status: "pending" as const,
        })),
      });
    } catch (err) {
      updateMessage(msgId, {
        isPlanning: false,
        error: `Unexpected error: ${(err as Error).message}`,
      });
    } finally {
      setIsProcessing(false);
    }
  };

  const handleExecutePlan = async (msgId: string) => {
    const msg = messages.find((m) => m.id === msgId);
    if (!msg?.actions) return;

    setIsProcessing(true);
    updateMessage(msgId, {
      isExecuting: true,
      stepStatuses: msg.actions.map((a, i) => ({
        step: i + 1,
        total: msg.actions!.length,
        message: describeAction(a),
        status: "pending" as const,
      })),
    });

    try {
      const fileMap = new Map<string, File>(
        uploadedFiles.map((f) => [f.label, f.file])
      );

      const outputs = await executeAiPlan(
        msg.actions,
        fileMap,
        (event: ProgressEvent) => {
          updateMessage(msgId, {
            stepStatuses: msg.actions!.map((a, i) => {
              const sNum = i + 1;
              if (sNum < event.step) return { step: sNum, total: event.total, message: describeAction(a), status: "done" as const };
              if (sNum === event.step) return { step: sNum, total: event.total, message: event.message, status: event.status as "running" | "done" | "error" | "pending" };
              return { step: sNum, total: event.total, message: describeAction(a), status: "pending" as const };
            }),
          });
        }
      );

      // Final done state
      updateMessage(msgId, {
        isExecuting: false,
        outputs,
        stepStatuses: msg.actions.map((a, i) => ({
          step: i + 1,
          total: msg.actions!.length,
          message: describeAction(a),
          status: "done" as const,
        })),
      });
    } catch (err) {
      updateMessage(msgId, {
        isExecuting: false,
        error: `Execution failed: ${(err as Error).message}`,
      });
    } finally {
      setIsProcessing(false);
    }
  };

  const handleDownload = (output: ExecutionResult) => {
    const safeBuf = new Uint8Array(output.bytes).buffer as ArrayBuffer;
    const url = URL.createObjectURL(new Blob([safeBuf], { type: "application/pdf" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = output.name;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  // ─── Render ───────────────────────────────────────────────────────────────

  const showBackendChoice = backendChecked && backend !== "ollama" && !forceWebLLM && backendChoice === "pending";
  const showOllamaSteps   = backendChecked && backend !== "ollama" && !forceWebLLM && backendChoice === "ollama";
  const showWebGPUWarning = forceWebLLM || backend === "webllm";

  return (
    <div className="ai-assistant-wrapper">
      {!showChatUI && (
        <div className="ai-setup-container">
          {/* Setup screen Header */}
          <div className="ai-setup-header">
            <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
              <div
                style={{
                  width: "40px",
                  height: "40px",
                  borderRadius: "12px",
                  background: "linear-gradient(135deg, #FF7A00, #c94fff)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  boxShadow: "0 4px 16px rgba(255,122,0,0.3)",
                }}
              >
                <Sparkles style={{ width: 20, height: 20, color: "#fff" }} />
              </div>
              <div>
                <h1
                  style={{
                    fontSize: "18px",
                    fontWeight: 700,
                    color: "#fff",
                    fontFamily: "var(--font-mono), monospace",
                    margin: 0,
                    letterSpacing: "-0.02em",
                  }}
                >
                  Maverick AI
                </h1>
                <div
                  style={{
                    fontSize: "11px",
                    color: "#8E8E93",
                    fontFamily: "var(--font-mono), monospace",
                    marginTop: "1px",
                  }}
                >
                  Natural language PDF operations · 100% local
                </div>
              </div>
            </div>
          </div>

          {/* Centered screens */}
          {showBackendChoice && (
            <div style={{ display: "flex", alignItems: "center", justifyContent: "center", padding: "16px 0", width: "100%" }}>
              <BackendChoiceScreen
                webGPUAvailable={webGPUAvailable}
                onChooseOllama={() => setBackendChoice("ollama")}
                onChooseWebLLM={() => {
                  setForceWebLLM(true);
                  setBackend("webllm");
                }}
              />
            </div>
          )}

          {showOllamaSteps && (
            <div style={{ display: "flex", alignItems: "center", justifyContent: "center", padding: "16px 0", width: "100%" }}>
              <OllamaSetupSteps
                onBack={() => setBackendChoice("pending")}
                onRetry={async () => {
                  const ok = await (await import("@/utils/aiBackend")).detectOllama();
                  if (ok) {
                    setBackend("ollama");
                    setBackendChoice("pending");
                  } else {
                    window.dispatchEvent(
                      new CustomEvent("show-toast", {
                        detail: {
                          message: "Ollama not detected yet — make sure it's running and the model is pulled, then try again.",
                          type: "warning",
                        },
                      })
                    );
                  }
                }}
              />
            </div>
          )}
        </div>
      )}

      {showChatUI && (
        <div className="ai-main-layout">
          {/* Left Column: Brand Header & PDF Drop Zone */}
          <div className="ai-left-column">
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                paddingBottom: "16px",
                borderBottom: "1px solid rgba(255,255,255,0.06)",
                marginBottom: "20px",
                flexShrink: 0,
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                <Link
                  href="/"
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    width: "36px",
                    height: "36px",
                    borderRadius: "10px",
                    background: "rgba(255, 255, 255, 0.04)",
                    border: "1px solid rgba(255, 255, 255, 0.08)",
                    color: "#8E8E93",
                    cursor: "pointer",
                    transition: "all 0.15s ease",
                    marginRight: "4px",
                  }}
                  onMouseEnter={e => {
                    e.currentTarget.style.color = "#FF7A00";
                    e.currentTarget.style.borderColor = "rgba(255, 122, 0, 0.3)";
                    e.currentTarget.style.background = "rgba(255, 122, 0, 0.04)";
                  }}
                  onMouseLeave={e => {
                    e.currentTarget.style.color = "#8E8E93";
                    e.currentTarget.style.borderColor = "rgba(255, 255, 255, 0.08)";
                    e.currentTarget.style.background = "rgba(255, 255, 255, 0.04)";
                  }}
                  title="Back to Home"
                >
                  <ArrowLeft style={{ width: "18px", height: "18px" }} />
                </Link>
                <div
                  style={{
                    width: "36px",
                    height: "36px",
                    borderRadius: "10px",
                    background: "linear-gradient(135deg, #FF7A00, #c94fff)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    boxShadow: "0 4px 12px rgba(255,122,0,0.25)",
                  }}
                >
                  <Sparkles style={{ width: 18, height: 18, color: "#fff" }} />
                </div>
                <div>
                  <h1
                    style={{
                      fontSize: "16px",
                      fontWeight: 700,
                      color: "#fff",
                      fontFamily: "var(--font-mono), monospace",
                      margin: 0,
                      letterSpacing: "-0.02em",
                    }}
                  >
                    Maverick AI
                  </h1>
                </div>
              </div>

              <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                {backendChecked && <BackendBadge backend={effectiveBackend} />}
              </div>
            </div>

            <div className="ai-upload-container">
              {uploadedFiles.length > 0 ? (
                <div>
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      marginBottom: "8px",
                    }}
                  >
                    <div
                      style={{
                        fontSize: "10px",
                        color: "#8E8E93",
                        fontFamily: "var(--font-mono), monospace",
                        textTransform: "uppercase",
                        letterSpacing: "0.08em",
                      }}
                    >
                      Loaded Files ({uploadedFiles.length})
                    </div>
                    <button
                      onClick={() => setUploadedFiles([])}
                      style={{
                        background: "none",
                        border: "none",
                        color: "rgba(255, 77, 77, 0.8)",
                        fontSize: "9px",
                        fontFamily: "var(--font-mono), monospace",
                        textTransform: "uppercase",
                        letterSpacing: "0.08em",
                        cursor: "pointer",
                        padding: "2px 6px",
                        borderRadius: "4px",
                        transition: "all 0.15s ease",
                      }}
                      onMouseEnter={e => {
                        e.currentTarget.style.color = "#ff4d4d";
                        e.currentTarget.style.background = "rgba(255, 77, 77, 0.08)";
                      }}
                      onMouseLeave={e => {
                        e.currentTarget.style.color = "rgba(255, 77, 77, 0.8)";
                        e.currentTarget.style.background = "none";
                      }}
                    >
                      Clear All
                    </button>
                  </div>
                  <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                    {uploadedFiles.map((f) => (
                      <div
                        key={f.label}
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: "8px",
                          padding: "7px 12px",
                          borderRadius: "8px",
                          background: "rgba(255,122,0,0.07)",
                          border: "1px solid rgba(255,122,0,0.2)",
                          fontSize: "12px",
                          fontFamily: "var(--font-mono), monospace",
                        }}
                      >
                        <FileText style={{ width: 12, height: 12, color: "#FF7A00", flexShrink: 0 }} />
                         <div style={{ flex: 1, minWidth: 0, display: "flex", alignItems: "center", gap: "6px" }}>
                          <span style={{ color: "#FF7A00", fontWeight: 700, flexShrink: 0 }}>{f.label}</span>
                          <span
                            style={{
                              color: "#8E8E93",
                              fontSize: "10px",
                              overflow: "hidden",
                              textOverflow: "ellipsis",
                              whiteSpace: "nowrap",
                            }}
                            title={f.file.name}
                          >
                            {f.file.name}
                          </span>
                        </div>
                        <div style={{ display: "flex", alignItems: "center", gap: "8px", flexShrink: 0 }}>
                          {f.pageCount > 0 && (
                            <span style={{ color: "#8E8E93", fontSize: "10px" }}>
                              {f.pageCount}p
                            </span>
                          )}
                          <button
                            onClick={() => removeFile(f.label)}
                            style={{
                              background: "none",
                              border: "none",
                              padding: "2px",
                              cursor: "pointer",
                              color: "#8E8E93",
                              display: "flex",
                              alignItems: "center",
                              transition: "color 0.15s ease",
                            }}
                            onMouseEnter={e => e.currentTarget.style.color = "#ff4d4d"}
                            onMouseLeave={e => e.currentTarget.style.color = "#8E8E93"}
                          >
                            <X style={{ width: 12, height: 12 }} />
                          </button>
                        </div>
                      </div>
                    ))}
                    <button
                      id="ai-add-files"
                      onClick={() => fileInputRef.current?.click()}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        gap: "6px",
                        padding: "8px 12px",
                        borderRadius: "8px",
                        background: "transparent",
                        border: "1px dashed rgba(255,255,255,0.12)",
                        fontSize: "11px",
                        fontFamily: "var(--font-mono), monospace",
                        color: "#8E8E93",
                        cursor: "pointer",
                      }}
                    >
                      <Upload style={{ width: 11, height: 11 }} />
                      Add More PDFs
                    </button>
                  </div>
                </div>
              ) : (
                <div
                  id="ai-file-drop-zone"
                  onDrop={handleDrop}
                  onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
                  onDragLeave={() => setIsDragging(false)}
                  onClick={() => fileInputRef.current?.click()}
                  style={{
                    border: isDragging
                      ? "2px dashed rgba(255,122,0,0.6)"
                      : "2px dashed rgba(255,255,255,0.08)",
                    borderRadius: "12px",
                    padding: "32px 16px",
                    textAlign: "center",
                    cursor: "pointer",
                    background: isDragging
                      ? "rgba(255,122,0,0.04)"
                      : "rgba(255,255,255,0.01)",
                    transition: "all 0.2s ease",
                  }}
                >
                  <div
                    style={{
                      width: "40px",
                      height: "40px",
                      borderRadius: "10px",
                      background: "rgba(255,122,0,0.1)",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      margin: "0 auto 12px",
                    }}
                  >
                    <Upload style={{ width: 18, height: 18, color: "#FF7A00" }} />
                  </div>
                  <div
                    style={{
                      fontSize: "12px",
                      fontWeight: 600,
                      color: "#fff",
                      fontFamily: "var(--font-mono), monospace",
                      marginBottom: "6px",
                    }}
                  >
                    Drop PDF files here
                  </div>
                  <div
                    style={{
                      fontSize: "10px",
                      color: "#8E8E93",
                      fontFamily: "var(--font-mono), monospace",
                    }}
                  >
                    or click to browse · supports multiple files
                  </div>
                </div>
              )}
              <input
                ref={fileInputRef}
                type="file"
                accept="application/pdf"
                multiple
                style={{ display: "none" }}
                onChange={handleFileInput}
              />
            </div>

            {/* Bottom Actions Area */}
            <div
              style={{
                marginTop: "16px",
                paddingTop: "16px",
                borderTop: "1px solid rgba(255, 255, 255, 0.06)",
                display: "flex",
                flexDirection: "column",
                gap: "10px",
                flexShrink: 0,
              }}
            >
              {/* Cache controls (only shown for WebLLM backend) */}
              {effectiveBackend === "webllm" && (
                <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                  <div style={{ fontSize: "10px", color: "#8E8E93", fontFamily: "var(--font-mono), monospace", textTransform: "uppercase", letterSpacing: "0.08em" }}>
                    In-Browser AI Cache
                  </div>
                  
                  {downloadProgress && (() => {
                    const isSuccess = downloadProgress.toLowerCase().includes("success");
                    return (
                      <div style={{
                        fontSize: "10px",
                        fontFamily: "var(--font-mono), monospace",
                        color: isSuccess ? "#4ade80" : "#818cf8",
                        padding: "8px",
                        background: isSuccess ? "rgba(34, 197, 94, 0.08)" : "rgba(99, 102, 241, 0.08)",
                        border: isSuccess ? "1px solid rgba(34, 197, 94, 0.25)" : "1px solid rgba(99, 102, 241, 0.2)",
                        borderRadius: "6px",
                        lineHeight: 1.4,
                        wordBreak: "break-all",
                        transition: "all 0.3s ease",
                      }}>
                        {downloadProgress}
                      </div>
                    );
                  })()}

                  <div style={{ display: "flex", gap: "8px" }}>
                    <button
                      onClick={handleDownloadCache}
                      disabled={isModelCached === true || isDownloadingCache}
                      style={{
                        flex: 1,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        gap: "6px",
                        padding: "10px",
                        borderRadius: "8px",
                        background: isModelCached === true 
                          ? "rgba(255, 255, 255, 0.02)" 
                          : "linear-gradient(135deg, #FF7A00, #FF9A00)",
                        border: isModelCached === true
                          ? "1px solid rgba(255, 255, 255, 0.08)"
                          : "none",
                        color: isModelCached === true ? "#8E8E93" : "#000",
                        fontSize: "11px",
                        fontWeight: 700,
                        fontFamily: "var(--font-mono), monospace",
                        cursor: (isModelCached === true || isDownloadingCache) ? "not-allowed" : "pointer",
                        boxShadow: isModelCached === true ? "none" : "0 4px 12px rgba(255, 122, 0, 0.2)",
                        transition: "all 0.15s ease",
                      }}
                    >
                      <Download style={{ width: 12, height: 12 }} />
                      <span>{isModelCached === true ? "Model Cached" : isDownloadingCache ? "Downloading..." : "Pre-download Model"}</span>
                    </button>

                    {isModelCached === true && (
                      <button
                        onClick={handleDeleteCache}
                        style={{
                          padding: "10px 12px",
                          borderRadius: "8px",
                          background: "rgba(255, 77, 77, 0.06)",
                          border: "1px solid rgba(255, 77, 77, 0.2)",
                          color: "#ff4d4d",
                          fontSize: "11px",
                          fontWeight: 700,
                          fontFamily: "var(--font-mono), monospace",
                          cursor: "pointer",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          transition: "all 0.15s ease",
                        }}
                        onMouseEnter={e => {
                          e.currentTarget.style.background = "rgba(255, 77, 77, 0.12)";
                          e.currentTarget.style.borderColor = "rgba(255, 77, 77, 0.35)";
                        }}
                        onMouseLeave={e => {
                          e.currentTarget.style.background = "rgba(255, 77, 77, 0.06)";
                          e.currentTarget.style.borderColor = "rgba(255, 77, 77, 0.2)";
                        }}
                        title="Delete Cached Model"
                      >
                        <Trash2 style={{ width: 12, height: 12 }} />
                      </button>
                    )}
                  </div>
                </div>
              )}

              {/* Clear and Start New Chat Button */}
              <button
                onClick={handleClearChat}
                style={{
                  width: "100%",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: "8px",
                  padding: "11px",
                  borderRadius: "10px",
                  background: confirmClear 
                    ? "rgba(255, 77, 77, 0.15)"
                    : "rgba(255, 255, 255, 0.03)",
                  border: confirmClear
                    ? "1px solid rgba(255, 77, 77, 0.35)"
                    : "1px solid rgba(255, 255, 255, 0.06)",
                  color: confirmClear ? "#ff4d4d" : "#8E8E93",
                  fontSize: "11px",
                  fontWeight: 700,
                  fontFamily: "var(--font-mono), monospace",
                  cursor: "pointer",
                  transition: "all 0.2s ease",
                }}
                onMouseEnter={e => {
                  if (!confirmClear) {
                    e.currentTarget.style.background = "rgba(255, 255, 255, 0.06)";
                    e.currentTarget.style.borderColor = "rgba(255, 255, 255, 0.12)";
                    e.currentTarget.style.color = "#fff";
                  }
                }}
                onMouseLeave={e => {
                  if (!confirmClear) {
                    e.currentTarget.style.background = "rgba(255, 255, 255, 0.03)";
                    e.currentTarget.style.borderColor = "rgba(255, 255, 255, 0.06)";
                    e.currentTarget.style.color = "#8E8E93";
                  }
                }}
              >
                <RotateCcw style={{ width: 12, height: 12 }} />
                <span>{confirmClear ? "Click again to confirm clear" : "Clear and Start New Chat"}</span>
              </button>
            </div>
          </div>

          {/* Right Column: Chat area */}
          <div className="ai-right-column">
            {/* WebGPU Warning & switcher link */}
            {showWebGPUWarning && !dismissedWebGPUInfo && (
              <div
                style={{
                  padding: "10px 36px 10px 14px",
                  borderRadius: "8px",
                  background: "rgba(99,102,241,0.08)",
                  border: "1px solid rgba(99,102,241,0.2)",
                  marginBottom: "14px",
                  fontSize: "11px",
                  color: "#818cf8",
                  fontFamily: "var(--font-mono), monospace",
                  display: "flex",
                  flexDirection: "column",
                  gap: "6px",
                  flexShrink: 0,
                  position: "relative",
                }}
              >
                <button
                  onClick={() => setDismissedWebGPUInfo(true)}
                  style={{
                    position: "absolute",
                    top: "8px",
                    right: "8px",
                    background: "none",
                    border: "none",
                    color: "#ff4d4d",
                    cursor: "pointer",
                    padding: "4px",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    borderRadius: "6px",
                    transition: "all 0.15s ease",
                  }}
                  onMouseEnter={e => {
                    e.currentTarget.style.color = "#ff1a1a";
                    e.currentTarget.style.background = "rgba(255, 77, 77, 0.15)";
                  }}
                  onMouseLeave={e => {
                    e.currentTarget.style.color = "#ff4d4d";
                    e.currentTarget.style.background = "none";
                  }}
                >
                  <X style={{ width: 12, height: 12 }} />
                </button>
                <div style={{ display: "flex", gap: "8px", alignItems: "flex-start" }}>
                  <Info style={{ width: 13, height: 13, flexShrink: 0, marginTop: "1px" }} />
                  <span>
                    Using in-browser AI (WebLLM). First-time model download is ~1.8 GB and will be cached. Requires Chrome/Edge 113+.
                    {webLLMProgress && <><br /><strong>{webLLMProgress}</strong></>}
                  </span>
                </div>
                <div style={{ paddingLeft: "21px", borderTop: "1px solid rgba(99,102,241,0.15)", paddingTop: "6px", marginTop: "2px" }}>
                  Want 10x faster speed and better model quality?{" "}
                  <button
                    onClick={() => {
                      setBackendChoice("ollama");
                      setForceWebLLM(false);
                      setBackend("none");
                    }}
                    style={{
                      background: "none",
                      border: "none",
                      padding: 0,
                      color: "#FF7A00",
                      textDecoration: "underline",
                      cursor: "pointer",
                      fontFamily: "inherit",
                      fontSize: "inherit",
                      fontWeight: "bold",
                    }}
                  >
                    Set up Ollama locally
                  </button>
                </div>
              </div>
            )}

            {/* Chat Thread */}
            <div
              style={{
                flex: 1,
                overflowY: "auto",
                marginBottom: "16px",
                display: "flex",
                flexDirection: "column",
                gap: "16px",
                minHeight: 0,
              }}
            >
              {messages.length === 0 && (
                <div
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    justifyContent: "center",
                    height: "100%",
                    gap: "20px",
                    padding: "32px 0",
                  }}
                >
                  <div
                    style={{
                      width: "60px",
                      height: "60px",
                      borderRadius: "18px",
                      background: "linear-gradient(135deg, rgba(255,122,0,0.15), rgba(201,79,255,0.15))",
                      border: "1px solid rgba(255,122,0,0.2)",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    <Sparkles style={{ width: 28, height: 28, color: "#FF7A00" }} />
                  </div>
                  <div style={{ textAlign: "center" }}>
                    <div
                      style={{
                        fontSize: "15px",
                        fontWeight: 700,
                        color: "#fff",
                        fontFamily: "var(--font-mono), monospace",
                        marginBottom: "8px",
                      }}
                    >
                      Upload PDFs and start chatting
                    </div>
                    <div
                      style={{
                        fontSize: "12px",
                        color: "#8E8E93",
                        fontFamily: "var(--font-mono), monospace",
                        maxWidth: "380px",
                        lineHeight: 1.6,
                      }}
                    >
                      Describe what you want to do in plain English. I'll build a step-by-step plan and execute it locally.
                    </div>
                  </div>
                  {/* Example prompts */}
                  <div style={{ display: "flex", flexWrap: "wrap", gap: "8px", justifyContent: "center", maxWidth: "560px" }}>
                    {[
                      "Merge all uploaded PDFs",
                      "Remove pages 4, 5, 6 from PDF 2",
                      "Extract pages 1–5 from PDF 1 and merge with PDF 3",
                      "Add watermark 'DRAFT' to PDF 1",
                      "Rotate PDF 2 by 90 degrees",
                    ].map((prompt) => (
                      <button
                        key={prompt}
                        onClick={() => setInput(prompt)}
                        style={{
                          padding: "7px 14px",
                          borderRadius: "20px",
                          background: "rgba(255,255,255,0.03)",
                          border: "1px solid rgba(255,255,255,0.08)",
                          color: "#8E8E93",
                          fontSize: "11px",
                          fontFamily: "var(--font-mono), monospace",
                          cursor: "pointer",
                          transition: "all 0.15s ease",
                        }}
                        onMouseEnter={(e) => {
                          (e.target as HTMLElement).style.color = "#fff";
                          (e.target as HTMLElement).style.borderColor = "rgba(255,122,0,0.3)";
                          (e.target as HTMLElement).style.background = "rgba(255,122,0,0.06)";
                        }}
                        onMouseLeave={(e) => {
                          (e.target as HTMLElement).style.color = "#8E8E93";
                          (e.target as HTMLElement).style.borderColor = "rgba(255,255,255,0.08)";
                          (e.target as HTMLElement).style.background = "rgba(255,255,255,0.03)";
                        }}
                      >
                        {prompt}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {messages.map((msg) => (
                <div
                  key={msg.id}
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    alignItems: msg.role === "user" ? "flex-end" : "flex-start",
                    gap: "8px",
                  }}
                >
                  {/* User bubble */}
                  {msg.role === "user" && (
                    <div
                      style={{
                        maxWidth: "75%",
                        padding: "12px 16px",
                        borderRadius: "14px 14px 4px 14px",
                        background: "linear-gradient(135deg, rgba(255,122,0,0.18), rgba(255,154,0,0.1))",
                        border: "1px solid rgba(255,122,0,0.25)",
                        fontSize: "13px",
                        color: "#fff",
                        fontFamily: "var(--font-mono), monospace",
                        lineHeight: 1.6,
                        wordBreak: "break-word",
                      }}
                    >
                      {msg.content}
                    </div>
                  )}

                  {/* System notice */}
                  {msg.role === "system" && (
                    <div
                      style={{
                        padding: "8px 14px",
                        borderRadius: "8px",
                        background: "rgba(239,68,68,0.08)",
                        border: "1px solid rgba(239,68,68,0.15)",
                        fontSize: "12px",
                        color: "#f87171",
                        fontFamily: "var(--font-mono), monospace",
                        display: "flex",
                        alignItems: "center",
                        gap: "8px",
                      }}
                    >
                      <AlertCircle style={{ width: 13, height: 13, flexShrink: 0 }} />
                      {msg.content}
                    </div>
                  )}

                  {/* AI response */}
                  {msg.role === "assistant" && (
                    <div style={{ width: "100%", maxWidth: "100%" }}>
                      {/* AI label */}
                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: "7px",
                          marginBottom: "8px",
                        }}
                      >
                        <div
                          style={{
                            width: "22px",
                            height: "22px",
                            borderRadius: "6px",
                            background: "linear-gradient(135deg, #FF7A00, #c94fff)",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                          }}
                        >
                          <Sparkles style={{ width: 11, height: 11, color: "#fff" }} />
                        </div>
                        <span
                          style={{
                            fontSize: "11px",
                            fontWeight: 700,
                            color: "#FF7A00",
                            fontFamily: "var(--font-mono), monospace",
                            letterSpacing: "0.05em",
                            textTransform: "uppercase",
                          }}
                        >
                          Maverick AI
                        </span>
                      </div>

                      {/* Planning spinner */}
                      {msg.isPlanning && (
                        <div
                          style={{
                            display: "flex",
                            alignItems: "center",
                            gap: "10px",
                            padding: "14px 16px",
                            borderRadius: "12px",
                            background: "rgba(255,122,0,0.05)",
                            border: "1px solid rgba(255,122,0,0.12)",
                          }}
                        >
                          <Loader2
                            style={{
                              width: 16,
                              height: 16,
                              color: "#FF7A00",
                              animation: "spin 1s linear infinite",
                              flexShrink: 0,
                            }}
                          />
                          <span
                            style={{
                              fontSize: "12px",
                              color: "#8E8E93",
                              fontFamily: "var(--font-mono), monospace",
                            }}
                          >
                            {webLLMProgress ?? "Analyzing your request…"}
                          </span>
                        </div>
                      )}

                      {/* Error */}
                      {msg.error && !msg.isPlanning && (
                        <div
                          style={{
                            padding: "14px 16px",
                            borderRadius: "12px",
                            background: "rgba(239,68,68,0.07)",
                            border: "1px solid rgba(239,68,68,0.2)",
                            fontSize: "12px",
                            color: "#f87171",
                            fontFamily: "var(--font-mono), monospace",
                            display: "flex",
                            gap: "10px",
                            alignItems: "flex-start",
                          }}
                        >
                          <AlertCircle style={{ width: 14, height: 14, flexShrink: 0, marginTop: "1px" }} />
                          {msg.error}
                        </div>
                      )}

                      {/* Action plan */}
                      {msg.actions && !msg.isPlanning && !msg.error && (
                        <div
                          style={{
                            padding: "16px",
                            borderRadius: "14px",
                            background: "rgba(17,17,19,0.7)",
                            border: "1px solid rgba(255,255,255,0.07)",
                            backdropFilter: "blur(8px)",
                          }}
                        >
                          {msg.content && (
                            <div
                              style={{
                                fontSize: "13px",
                                color: "#fff",
                                fontFamily: "var(--font-mono), monospace",
                                marginBottom: "14px",
                                fontWeight: 600,
                              }}
                            >
                              {msg.content}
                            </div>
                          )}

                          {/* Steps */}
                          <div style={{ display: "flex", flexDirection: "column", gap: "8px", marginBottom: "14px" }}>
                            {msg.actions.map((action, i) => (
                              <ActionStepCard
                                key={i}
                                action={action}
                                status={msg.stepStatuses?.[i]}
                                index={i}
                              />
                            ))}
                          </div>

                          {/* Execute / Edit Plan buttons (before execution) */}
                          {!msg.isExecuting && !msg.outputs && (
                            <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                              <div style={{ display: "flex", gap: "8px" }}>
                                <button
                                  id={`ai-execute-${msg.id}`}
                                  onClick={() => handleExecutePlan(msg.id)}
                                  disabled={isProcessing}
                                  style={{
                                    display: "flex",
                                    alignItems: "center",
                                    gap: "7px",
                                    padding: "10px 20px",
                                    borderRadius: "8px",
                                    background: isProcessing
                                      ? "rgba(255,122,0,0.3)"
                                      : "linear-gradient(135deg, #FF7A00, #FF9A00)",
                                    border: "none",
                                    color: "#000",
                                    fontSize: "12px",
                                    fontWeight: 700,
                                    fontFamily: "var(--font-mono), monospace",
                                    cursor: isProcessing ? "not-allowed" : "pointer",
                                    transition: "all 0.15s ease",
                                  }}
                                >
                                  <Play style={{ width: 12, height: 12 }} />
                                  Execute Plan
                                </button>

                                <button
                                  id={`ai-edit-plan-${msg.id}`}
                                  onClick={() => updateMessage(msg.id, { isRevising: !msg.isRevising })}
                                  disabled={isProcessing}
                                  style={{
                                    display: "flex",
                                    alignItems: "center",
                                    gap: "7px",
                                    padding: "10px 14px",
                                    borderRadius: "8px",
                                    background: msg.isRevising
                                      ? "rgba(99,102,241,0.12)"
                                      : "rgba(255,255,255,0.05)",
                                    border: msg.isRevising
                                      ? "1px solid rgba(99,102,241,0.4)"
                                      : "1px solid rgba(255,255,255,0.08)",
                                    color: msg.isRevising ? "#818cf8" : "#8E8E93",
                                    fontSize: "12px",
                                    fontWeight: 600,
                                    fontFamily: "var(--font-mono), monospace",
                                    cursor: isProcessing ? "not-allowed" : "pointer",
                                    transition: "all 0.15s ease",
                                  }}
                                >
                                  <Pencil style={{ width: 11, height: 11 }} />
                                  {msg.isRevising ? "Cancel Edit" : "Edit Plan"}
                                </button>
                              </div>

                              {/* Inline revision prompt */}
                              {msg.isRevising && (
                                <div
                                  style={{
                                    padding: "12px",
                                    borderRadius: "10px",
                                    background: "rgba(99,102,241,0.05)",
                                    border: "1px solid rgba(99,102,241,0.2)",
                                    display: "flex",
                                    flexDirection: "column",
                                    gap: "8px",
                                  }}
                                >
                                  <div style={{ fontSize: "10px", color: "#818cf8", fontFamily: "var(--font-mono), monospace", textTransform: "uppercase", letterSpacing: "0.08em" }}>
                                    Describe your correction
                                  </div>
                                  <textarea
                                    placeholder="e.g. Actually also rotate PDF 3 by 90 degrees…"
                                    value={msg.revisionInput ?? ""}
                                    onChange={(e) => updateMessage(msg.id, { revisionInput: e.target.value })}
                                    onKeyDown={(e) => {
                                      if (e.key === "Enter" && !e.shiftKey) {
                                        e.preventDefault();
                                        handleRevisePlan(msg.id);
                                      }
                                    }}
                                    rows={2}
                                    style={{
                                      width: "100%",
                                      background: "rgba(255,255,255,0.03)",
                                      border: "1px solid rgba(99,102,241,0.25)",
                                      borderRadius: "7px",
                                      padding: "8px 10px",
                                      color: "#fff",
                                      fontSize: "12px",
                                      fontFamily: "var(--font-mono), monospace",
                                      resize: "none",
                                      outline: "none",
                                      lineHeight: 1.5,
                                      boxSizing: "border-box",
                                    }}
                                  />
                                  <button
                                    onClick={() => handleRevisePlan(msg.id)}
                                    disabled={isProcessing || !msg.revisionInput?.trim()}
                                    style={{
                                      alignSelf: "flex-end",
                                      display: "flex",
                                      alignItems: "center",
                                      gap: "6px",
                                      padding: "8px 16px",
                                      borderRadius: "7px",
                                      background: (isProcessing || !msg.revisionInput?.trim())
                                        ? "rgba(99,102,241,0.25)"
                                        : "rgba(99,102,241,0.85)",
                                      border: "none",
                                      color: "#fff",
                                      fontSize: "11px",
                                      fontWeight: 700,
                                      fontFamily: "var(--font-mono), monospace",
                                      cursor: (isProcessing || !msg.revisionInput?.trim()) ? "not-allowed" : "pointer",
                                      transition: "all 0.15s ease",
                                    }}
                                  >
                                    <RotateCcw style={{ width: 11, height: 11 }} />
                                    Revise Plan
                                  </button>
                                </div>
                              )}
                            </div>
                          )}

                          {/* Progress during execution */}
                          {msg.isExecuting && (
                            <div
                              style={{
                                padding: "10px 14px",
                                borderRadius: "8px",
                                background: "rgba(255,122,0,0.06)",
                                border: "1px solid rgba(255,122,0,0.15)",
                                fontSize: "11px",
                                color: "#FF7A00",
                                fontFamily: "var(--font-mono), monospace",
                                display: "flex",
                                alignItems: "center",
                                gap: "8px",
                              }}
                            >
                              <Loader2 style={{ width: 12, height: 12, animation: "spin 1s linear infinite" }} />
                              Executing plan…
                            </div>
                          )}

                          {/* Output downloads */}
                          {msg.outputs && msg.outputs.length > 0 && (
                            <div>
                              <div
                                style={{
                                  fontSize: "11px",
                                  color: "#4ade80",
                                  fontFamily: "var(--font-mono), monospace",
                                  fontWeight: 700,
                                  textTransform: "uppercase",
                                  letterSpacing: "0.06em",
                                  marginBottom: "10px",
                                  display: "flex",
                                  alignItems: "center",
                                  gap: "6px",
                                }}
                              >
                                <CheckCircle2 style={{ width: 13, height: 13 }} />
                                Done · {msg.outputs.length} file{msg.outputs.length !== 1 ? "s" : ""} ready
                              </div>
                              <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
                                {msg.outputs.map((out, i) => (
                                  <button
                                    key={i}
                                    id={`ai-download-${msg.id}-${i}`}
                                    onClick={() => handleDownload(out)}
                                    style={{
                                      display: "flex",
                                      alignItems: "center",
                                      gap: "8px",
                                      padding: "10px 16px",
                                      borderRadius: "8px",
                                      background: "rgba(34,197,94,0.08)",
                                      border: "1px solid rgba(34,197,94,0.25)",
                                      color: "#4ade80",
                                      fontSize: "12px",
                                      fontFamily: "var(--font-mono), monospace",
                                      cursor: "pointer",
                                      transition: "all 0.15s ease",
                                    }}
                                  >
                                    <Download style={{ width: 13, height: 13 }} />
                                    {out.name.length > 30 ? out.name.slice(0, 28) + "…" : out.name}
                                  </button>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              ))}
              <div ref={chatEndRef} />
            </div>

            {/* Input Bar */}
            <div
              style={{
                flexShrink: 0,
                padding: "12px 14px",
                borderRadius: "14px",
                background: "rgba(23,23,26,0.9)",
                border: "1px solid rgba(255,255,255,0.08)",
                display: "flex",
                gap: "10px",
                alignItems: "center",
                backdropFilter: "blur(8px)",
                boxShadow: "0 -4px 24px rgba(0,0,0,0.3)",
              }}
            >
              <div style={{ flex: 1, position: "relative", minHeight: "20px", display: "flex", overflow: "hidden" }}>
                {/* Backdrop containing highlighted text */}
                <div
                  ref={backdropRef}
                  className="no-scrollbar"
                  style={{
                    position: "absolute",
                    top: 0,
                    left: 0,
                    right: 0,
                    bottom: 0,
                    pointerEvents: "none",
                    color: "#fff",
                    fontSize: "13px",
                    fontFamily: "var(--font-mono), monospace",
                    lineHeight: "1.6",
                    padding: "0",
                    margin: "0",
                    whiteSpace: "pre-wrap",
                    wordBreak: "break-word",
                    overflowY: "auto",
                    overflowX: "hidden",
                    opacity: input ? 1 : 0,
                    zIndex: 1,
                  }}
                >
                  {highlightText(input)}
                </div>

                {/* Actual interactive textarea */}
                <textarea
                  ref={textareaRef}
                  id="ai-chat-input"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={handleKeyDown}
                  onScroll={(e) => {
                    if (backdropRef.current) {
                      backdropRef.current.scrollTop = e.currentTarget.scrollTop;
                    }
                  }}
                  className="no-scrollbar"
                  placeholder={
                    uploadedFiles.length === 0
                      ? "Upload PDFs first, then describe what to do…"
                      : "e.g. Remove pages 4, 5, 6 from PDF 2 then merge all PDFs…"
                  }
                  disabled={isProcessing}
                  rows={1}
                  style={{
                    width: "100%",
                    background: "transparent",
                    border: "none",
                    outline: "none",
                    color: input ? "transparent" : "#fff",
                    caretColor: "#fff",
                    fontSize: "13px",
                    fontFamily: "var(--font-mono), monospace",
                    resize: "none",
                    lineHeight: "1.6",
                    padding: "0",
                    margin: "0",
                    maxHeight: "120px",
                    overflowY: "auto",
                    opacity: isProcessing ? 0.5 : 1,
                    position: "relative",
                    zIndex: 2,
                  }}
                  onInput={(e) => {
                    const el = e.target as HTMLTextAreaElement;
                    el.style.height = "auto";
                    const newHeight = Math.min(el.scrollHeight, 120);
                    el.style.height = newHeight + "px";
                  }}
                />
              </div>
              <button
                id="ai-send-btn"
                onClick={handleSend}
                disabled={!input.trim() || isProcessing || effectiveBackend === "none"}
                style={{
                  width: "36px",
                  height: "36px",
                  borderRadius: "10px",
                  background:
                    input.trim() && !isProcessing && effectiveBackend !== "none"
                      ? "linear-gradient(135deg, #FF7A00, #FF9A00)"
                      : "rgba(255,255,255,0.05)",
                  border: "none",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  cursor:
                    input.trim() && !isProcessing && effectiveBackend !== "none"
                      ? "pointer"
                      : "not-allowed",
                  transition: "all 0.15s ease",
                  flexShrink: 0,
                }}
              >
                {isProcessing ? (
                  <Loader2 style={{ width: 15, height: 15, color: "#FF7A00", animation: "spin 1s linear infinite" }} />
                ) : (
                  <Send
                    style={{
                      width: 15,
                      height: 15,
                      color: input.trim() && effectiveBackend !== "none" ? "#000" : "#555",
                    }}
                  />
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {mounted && typeof document !== "undefined" && createPortal(
        <AnimatePresence>
          {toast && (
            <motion.div
              initial={{ opacity: 0, x: 40, scale: 0.98 }}
              animate={{ opacity: 1, x: 0, scale: 1 }}
              exit={{ opacity: 0, x: 20, scale: 0.98 }}
              transition={{ type: "spring", stiffness: 300, damping: 28 }}
              style={{
                position: "fixed",
                bottom: "32px",
                right: "32px",
                zIndex: 99999,
                display: "flex",
                alignItems: "center",
                gap: "12px",
                padding: "16px 20px",
                borderRadius: "14px",
                background: "rgba(23, 23, 26, 0.92)",
                backdropFilter: "blur(12px)",
                border: "1px solid rgba(255, 122, 0, 0.3)",
                boxShadow: "0 10px 30px rgba(255, 122, 0, 0.08), 0 0 20px rgba(0, 0, 0, 0.5)",
                color: "#fff",
                fontFamily: "var(--font-mono), monospace",
                fontSize: "11px",
                maxWidth: "380px",
              }}
            >
              <div style={{
                width: "28px",
                height: "28px",
                borderRadius: "8px",
                background: "rgba(255, 122, 0, 0.15)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                flexShrink: 0,
              }}>
                <AlertCircle style={{ width: 14, height: 14, color: "#FF7A00" }} />
              </div>
              <div style={{ flex: 1, lineHeight: 1.4 }}>
                {toast.message}
              </div>
              <button
                onClick={() => setToast(null)}
                style={{
                  background: "none",
                  border: "none",
                  color: "#8E8E93",
                  cursor: "pointer",
                  padding: "4px",
                  fontSize: "14px",
                  lineHeight: 1,
                }}
                onMouseEnter={e => e.currentTarget.style.color = "#fff"}
                onMouseLeave={e => e.currentTarget.style.color = "#8E8E93"}
              >
                ✕
              </button>
            </motion.div>
          )}
        </AnimatePresence>,
        document.body
      )}

      <style>{`
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
        #ai-chat-input:focus {
          outline: none !important;
          box-shadow: none !important;
        }
        .no-scrollbar::-webkit-scrollbar {
          display: none;
        }
        .no-scrollbar {
          -ms-overflow-style: none;
          scrollbar-width: none;
        }
      `}</style>
    </div>
  );
};

const highlightText = (text: string) => {
  if (!text) return "";
  const regex = /(pdf\s+\d+|pdf\s+\w+)/gi;
  const parts = text.split(regex);
  return parts.map((part, i) => {
    if (part.match(regex)) {
      return (
        <span
          key={i}
          style={{
            background: "rgba(255, 122, 0, 0.22)",
            borderRadius: "3px",
            padding: "0 2px",
            color: "#FF7A00",
            fontWeight: "bold",
          }}
        >
          {part}
        </span>
      );
    }
    return part;
  });
};
