/**
 * aiBackend.ts
 * Handles AI model detection and inference routing.
 * Tries Ollama (local server) first; falls back to WebLLM (in-browser WebGPU).
 */

export type BackendType = "ollama" | "webllm" | "none";

export interface FileContext {
  label: string;      // "PDF 1", "PDF 2", etc.
  filename: string;   // original filename
  pageCount: number;
}

export interface AiAction {
  operation:
    | "merge"
    | "split"
    | "removePages"
    | "extractPages"
    | "rotate"
    | "addPageNumbers"
    | "addWatermark"
    | "cropPDF";
  target: string | string[];
  params: Record<string, unknown>;
}

const OLLAMA_BASE = "http://localhost:11434";
const OLLAMA_MODEL = "llama3.2:3b";

/** Check if Ollama is running by hitting its tags endpoint */
export async function detectOllama(): Promise<boolean> {
  try {
    const res = await fetch(`${OLLAMA_BASE}/api/tags`, {
      signal: AbortSignal.timeout(2000),
    });
    return res.ok;
  } catch {
    return false;
  }
}

/** Check if WebGPU is available in the current browser */
export function detectWebGPU(): boolean {
  return typeof navigator !== "undefined" && "gpu" in navigator;
}

/** Full backend detection: returns best available backend */
export async function detectBackend(): Promise<BackendType> {
  if (await detectOllama()) return "ollama";
  if (detectWebGPU()) return "webllm";
  return "none";
}

/** Build the system prompt from uploaded file context */
function buildSystemPrompt(files: FileContext[]): string {
  const fileList = files
    .map((f) => `- ${f.label}: "${f.filename}" (${f.pageCount} pages)`)
    .join("\n");

  return `You are a PDF operations assistant named Maverick AI.
The user has the following PDF files loaded:
${fileList}

IMPORTANT: You must respond ONLY with a valid JSON array. No explanation, no markdown, no text before or after the JSON.
Each element is an action object with this exact shape:
  { "operation": string, "target": string | string[], "params": object }

Supported operations and their params:
- merge        → target: array of PDF labels e.g. ["PDF 1","PDF 2"], params: {}
- split        → target: single label e.g. "PDF 1", params: { ranges: "1-3, 5, 7-9" }
- removePages  → target: single label, params: { pages: "4,5,6" }
- extractPages → target: single label, params: { pages: "1,3,5" }
- rotate       → target: single label, params: { angle: 90, pages: "all" }
- addPageNumbers → target: single label, params: { position: "bottom-center", startNumber: 1 }
- addWatermark → target: single label, params: { text: "DRAFT", opacity: 0.3 }
- cropPDF      → target: single label, params: { top: 10, bottom: 10, left: 10, right: 10 }

Rules:
- Pages are 1-indexed.
- If a step modifies a file, subsequent steps using the same label operate on the modified version.
- For merge, list all target PDF labels in the desired order in the target array.
- SPLIT COVERAGE RULE: When splitting, ranges MUST cover every single page from 1 to the file's total page count. Never stop early. If a file has 6 pages and the user wants 2-page parts, ranges must be "1-2, 3-4, 5-6" — NOT "1-2, 3-4".
- Output ONLY the JSON array. Do not wrap in markdown code blocks.

Example output for "Remove pages 4,5,6 from PDF 3 then merge PDF 1, PDF 2, and PDF 3":
[
  { "operation": "removePages", "target": "PDF 3", "params": { "pages": "4,5,6" } },
  { "operation": "merge", "target": ["PDF 1", "PDF 2", "PDF 3"], "params": {} }
]

Split example — splitting a 6-page PDF into 2-page parts:
[
  { "operation": "split", "target": "PDF 1", "params": { "ranges": "1-2, 3-4, 5-6" } }
]`;
}

/** Run inference via Ollama API (proxied through our Next.js API route) */
async function runOllamaInference(
  userMessage: string,
  files: FileContext[]
): Promise<AiAction[]> {
  const res = await fetch("/api/ai/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ userMessage, fileContext: files }),
  });

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`Ollama bridge error: ${err}`);
  }

  const data = await res.json();
  return data.actions as AiAction[];
}

/** Run inference via WebLLM (in-browser) */
async function runWebLLMInference(
  userMessage: string,
  files: FileContext[],
  onProgress?: (progress: string) => void
): Promise<AiAction[]> {
  const { CreateMLCEngine } = await import("@mlc-ai/web-llm");

  const modelId = "Llama-3.2-3B-Instruct-q4f16_1-MLC";

  const engine = await CreateMLCEngine(modelId, {
    initProgressCallback: (info) => {
      onProgress?.(info.text);
    },
  });

  const systemPrompt = buildSystemPrompt(files);

  const reply = await engine.chat.completions.create({
    messages: [
      { role: "system", content: systemPrompt },
      { role: "user", content: userMessage },
    ],
    temperature: 0.1,
    max_tokens: 1024,
  });

  const content = reply.choices[0].message.content ?? "[]";

  // Extract JSON from response (model might add extra text despite instructions)
  const jsonMatch = content.match(/\[[\s\S]*\]/);
  if (!jsonMatch) throw new Error("Model did not return a valid JSON array.");

  return JSON.parse(jsonMatch[0]) as AiAction[];
}

/** Main inference entry point */
export async function runInference(
  userMessage: string,
  files: FileContext[],
  backend: BackendType,
  onWebLLMProgress?: (progress: string) => void
): Promise<AiAction[]> {
  if (backend === "ollama") {
    return runOllamaInference(userMessage, files);
  } else if (backend === "webllm") {
    return runWebLLMInference(userMessage, files, onWebLLMProgress);
  }
  throw new Error("No AI backend available.");
}

/** Direct text generation inference via Ollama or WebLLM */
export async function runDirectInference(
  systemPrompt: string,
  userMessage: string,
  backend: BackendType,
  onWebLLMProgress?: (progress: string) => void
): Promise<string> {
  if (backend === "ollama") {
    const res = await fetch(`${OLLAMA_BASE}/api/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model: OLLAMA_MODEL,
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userMessage },
        ],
        stream: false,
        options: {
          temperature: 0.2,
        },
      }),
    });

    if (!res.ok) {
      const err = await res.text();
      throw new Error(`Ollama responded with error: ${err}`);
    }

    const data = await res.json();
    return data.message.content;
  } else if (backend === "webllm") {
    const { CreateMLCEngine } = await import("@mlc-ai/web-llm");
    const modelId = "Llama-3.2-3B-Instruct-q4f16_1-MLC";

    const engine = await CreateMLCEngine(modelId, {
      initProgressCallback: (info) => {
        onWebLLMProgress?.(info.text);
      },
    });

    const reply = await engine.chat.completions.create({
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userMessage },
      ],
      temperature: 0.2,
      max_tokens: 2048,
    });

    return reply.choices[0].message.content ?? "";
  }
  throw new Error("No AI backend available.");
}

export { buildSystemPrompt };
