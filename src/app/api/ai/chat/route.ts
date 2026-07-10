/**
 * API Route: POST /api/ai/chat
 * Proxies user messages to a local Ollama instance and returns
 * a parsed JSON action plan array.
 *
 * File context (names + page counts) is injected into the system prompt
 * server-side. Actual PDF binary data NEVER leaves the browser.
 */

import { NextRequest, NextResponse } from "next/server";
import type { FileContext } from "@/utils/aiBackend";

const OLLAMA_BASE = "http://localhost:11434";
const OLLAMA_MODEL = "llama3.2:3b";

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

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const {
      userMessage,
      fileContext,
    }: { userMessage: string; fileContext: FileContext[] } = body;

    if (!userMessage || !fileContext?.length) {
      return NextResponse.json(
        { error: "userMessage and fileContext are required." },
        { status: 400 }
      );
    }

    const systemPrompt = buildSystemPrompt(fileContext);

    // Call Ollama
    const ollamaRes = await fetch(`${OLLAMA_BASE}/api/chat`, {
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
          temperature: 0.1,
          num_predict: 1024,
        },
      }),
      signal: AbortSignal.timeout(30000),
    });

    if (!ollamaRes.ok) {
      const err = await ollamaRes.text();
      return NextResponse.json(
        { error: `Ollama responded with error: ${err}` },
        { status: 502 }
      );
    }

    const ollamaData = await ollamaRes.json();
    const rawContent: string = ollamaData?.message?.content ?? "[]";

    // Robustly extract JSON array even if model adds surrounding text
    const jsonMatch = rawContent.match(/\[[\s\S]*\]/);
    if (!jsonMatch) {
      return NextResponse.json(
        {
          error: "Model response did not contain a valid JSON array.",
          raw: rawContent,
        },
        { status: 422 }
      );
    }

    let actions;
    try {
      actions = JSON.parse(jsonMatch[0]);
    } catch {
      return NextResponse.json(
        { error: "Failed to parse JSON from model response.", raw: rawContent },
        { status: 422 }
      );
    }

    return NextResponse.json({ actions });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
