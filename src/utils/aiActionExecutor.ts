/**
 * aiActionExecutor.ts
 * Takes an AI-generated action plan (array of AiAction) and executes each step
 * in sequence using the existing pdfTools.ts functions.
 *
 * Virtual File Registry:
 *   - Starts with the original uploaded File objects.
 *   - When a step modifies "PDF 2", the registry updates "PDF 2" to hold the
 *     new Uint8Array result wrapped as a File-like object.
 *   - Subsequent steps referencing "PDF 2" automatically use the modified version.
 *   This enables full multi-step chaining (e.g., removePages → merge).
 */

import {
  mergePDFs,
  splitPDF,
  removePages,
  extractPages,
  rotatePDF,
  addPageNumbers,
  addWatermark,
  cropPDF,
} from "./pdfTools";
import type { AiAction } from "./aiBackend";

export interface ExecutionResult {
  name: string;
  bytes: Uint8Array;
}

export interface ProgressEvent {
  step: number;
  total: number;
  message: string;
  status: "running" | "done" | "error";
}

/** Convert a Uint8Array back to a File object for reuse */
function bytesToFile(bytes: Uint8Array, name: string): File {
  // Copy into a guaranteed plain ArrayBuffer so File/Blob accepts it
  const plainBuf = new Uint8Array(bytes).buffer as ArrayBuffer;
  return new File([plainBuf], name, { type: "application/pdf" });
}

/** Resolve "PDF 1", "PDF 2" etc. from the registry — throws if not found */
function resolveFile(label: string, registry: Map<string, File>): File {
  const file = registry.get(label);
  if (!file) throw new Error(`File "${label}" not found in registry.`);
  return file;
}

/**
 * Execute a full AI action plan sequentially.
 *
 * @param actions     Array of AiAction objects from the AI response
 * @param fileMap     Map of "PDF 1" → File, etc. (initial upload state)
 * @param onProgress  Callback fired before/after each step
 * @returns           Array of output files for download
 */
export async function executeAiPlan(
  actions: AiAction[],
  fileMap: Map<string, File>,
  onProgress: (event: ProgressEvent) => void
): Promise<ExecutionResult[]> {
  // Clone the registry so we don't mutate the caller's map
  const registry = new Map<string, File>(fileMap);

  // Pre-calculate which steps produce final outputs.
  // A step produces a final output if its target label is not used as a source/target in any subsequent action.
  const finalIndices = new Set<number>();
  for (let i = 0; i < actions.length; i++) {
    const action = actions[i];
    const outputLabel = Array.isArray(action.target)
      ? action.target[action.target.length - 1]
      : action.target;

    let isUsedLater = false;
    for (let j = i + 1; j < actions.length; j++) {
      const nextAction = actions[j];
      const nextTargets = Array.isArray(nextAction.target)
        ? nextAction.target
        : [nextAction.target];
      if (nextTargets.includes(outputLabel)) {
        isUsedLater = true;
        break;
      }
    }
    if (!isUsedLater) {
      finalIndices.add(i);
    }
  }

  const allOutputs: ExecutionResult[] = [];
  const total = actions.length;

  for (let i = 0; i < actions.length; i++) {
    const action = actions[i];
    const stepNum = i + 1;

    onProgress({
      step: stepNum,
      total,
      message: describeAction(action),
      status: "running",
    });

    try {
      const result = await executeStep(action, registry);

      // Update registry with result for chaining
      if (result.length === 1) {
        // Single output: update the target label in the registry
        const targetLabel = Array.isArray(action.target)
          ? action.target[action.target.length - 1]
          : action.target;
        registry.set(targetLabel, bytesToFile(result[0].bytes, result[0].name));
      }

      // If this step is a final output of the plan, collect its output files
      if (finalIndices.has(i)) {
        allOutputs.push(...result);
      }

      onProgress({
        step: stepNum,
        total,
        message: describeAction(action),
        status: "done",
      });
    } catch (err) {
      onProgress({
        step: stepNum,
        total,
        message: `Error: ${(err as Error).message}`,
        status: "error",
      });
      throw err;
    }
  }

  return allOutputs;
}

/** Execute a single action step and return output file(s) */
async function executeStep(
  action: AiAction,
  registry: Map<string, File>
): Promise<ExecutionResult[]> {
  const { operation, target, params } = action;

  switch (operation) {
    case "merge": {
      const labels = Array.isArray(target) ? target : [target];
      const files = labels.map((l) => resolveFile(l, registry));
      const bytes = await mergePDFs(files);
      const name = `merged_${labels.map((l) => l.replace("PDF ", "")).join("_")}.pdf`;
      return [{ name, bytes }];
    }

    case "split": {
      const file = resolveFile(target as string, registry);
      const rawRanges = String(params.ranges ?? "1");

      // Safety net: if the model stopped short of the last page (e.g. gave
      // "1-2, 3-4" for a 6-page file), read the actual page count and
      // extend the ranges to cover every remaining page automatically.
      const ranges = await (async () => {
        try {
          const { PDFDocument } = await import("pdf-lib");
          const buf = await file.arrayBuffer();
          const pdfDoc = await PDFDocument.load(buf, { ignoreEncryption: true });
          const totalPages = pdfDoc.getPageCount();

          // Parse the ranges the model gave us
          const parsedRanges: Array<[number, number]> = rawRanges
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean)
            .map((r) => {
              const m = r.match(/^(\d+)(?:-(\d+))?$/);
              if (!m) return null;
              const start = parseInt(m[1], 10);
              const end = m[2] ? parseInt(m[2], 10) : start;
              return [start, end] as [number, number];
            })
            .filter(Boolean) as Array<[number, number]>;

          if (parsedRanges.length === 0) return rawRanges;

          const lastEnd = parsedRanges[parsedRanges.length - 1][1];
          if (lastEnd >= totalPages) return rawRanges; // already covers everything

          // Infer chunk size from the first range and fill in missing chunks
          const chunkSize = parsedRanges[0][1] - parsedRanges[0][0] + 1;
          const extended = [...parsedRanges];
          let nextStart = lastEnd + 1;
          while (nextStart <= totalPages) {
            const nextEnd = Math.min(nextStart + chunkSize - 1, totalPages);
            extended.push([nextStart, nextEnd]);
            nextStart = nextEnd + 1;
          }

          return extended
            .map(([s, e]) => (s === e ? `${s}` : `${s}-${e}`))
            .join(", ");
        } catch {
          return rawRanges; // fall back silently on any parse error
        }
      })();

      const parts = await splitPDF(file, ranges);
      return parts.map((p) => ({ name: p.name, bytes: p.bytes }));
    }

    case "removePages": {
      const file = resolveFile(target as string, registry);
      const pages = String(params.pages ?? "");
      const bytes = await removePages(file, pages);
      const label = target as string;
      const baseName = file.name.replace(/\.[^/.]+$/, "");
      return [{ name: `${baseName}_removed.pdf`, bytes }];
    }

    case "extractPages": {
      const file = resolveFile(target as string, registry);
      const pages = String(params.pages ?? "");
      const bytes = await extractPages(file, pages);
      const baseName = file.name.replace(/\.[^/.]+$/, "");
      return [{ name: `${baseName}_extracted.pdf`, bytes }];
    }

    case "rotate": {
      const file = resolveFile(target as string, registry);
      const angle = Number(params.angle ?? 90);
      const pages = String(params.pages ?? "all");
      const bytes = await rotatePDF(file, angle, pages);
      const baseName = file.name.replace(/\.[^/.]+$/, "");
      return [{ name: `${baseName}_rotated.pdf`, bytes }];
    }

    case "addPageNumbers": {
      const file = resolveFile(target as string, registry);
      const position = String(params.position ?? "bottom-center");
      const startNumber = Number(params.startNumber ?? 1);
      const bytes = await addPageNumbers(file, position, startNumber);
      const baseName = file.name.replace(/\.[^/.]+$/, "");
      return [{ name: `${baseName}_numbered.pdf`, bytes }];
    }

    case "addWatermark": {
      const file = resolveFile(target as string, registry);
      const text = String(params.text ?? "CONFIDENTIAL");
      const opacity = Number(params.opacity ?? 0.3);
      const rotationAngle = Number(params.rotationAngle ?? 45);
      const colorHex = String(params.colorHex ?? "#FF8A00");
      const bytes = await addWatermark(file, text, opacity, rotationAngle, colorHex);
      const baseName = file.name.replace(/\.[^/.]+$/, "");
      return [{ name: `${baseName}_watermarked.pdf`, bytes }];
    }

    case "cropPDF": {
      const file = resolveFile(target as string, registry);
      const top = Number(params.top ?? 0);
      const bottom = Number(params.bottom ?? 0);
      const left = Number(params.left ?? 0);
      const right = Number(params.right ?? 0);
      const bytes = await cropPDF(file, top, bottom, left, right);
      const baseName = file.name.replace(/\.[^/.]+$/, "");
      return [{ name: `${baseName}_cropped.pdf`, bytes }];
    }

    default:
      throw new Error(`Unknown operation: ${operation}`);
  }
}

/** Human-readable description of an action for progress display */
export function describeAction(action: AiAction): string {
  const { operation, target, params } = action;
  const targetStr = Array.isArray(target) ? target.join(", ") : target;

  switch (operation) {
    case "merge":
      return `Merging ${targetStr}`;
    case "split":
      return `Splitting ${targetStr} into ranges: ${params.ranges}`;
    case "removePages":
      return `Removing pages ${params.pages} from ${targetStr}`;
    case "extractPages":
      return `Extracting pages ${params.pages} from ${targetStr}`;
    case "rotate":
      return `Rotating ${targetStr} by ${params.angle}°`;
    case "addPageNumbers":
      return `Adding page numbers to ${targetStr}`;
    case "addWatermark":
      return `Adding watermark "${params.text}" to ${targetStr}`;
    case "cropPDF":
      return `Cropping margins of ${targetStr}`;
    default:
      return `Running ${operation} on ${targetStr}`;
  }
}

/** Returns an icon character for each operation (used in UI step cards) */
export function operationIcon(operation: string): string {
  const icons: Record<string, string> = {
    merge: "🔗",
    split: "✂️",
    removePages: "🗑️",
    extractPages: "📤",
    rotate: "🔄",
    addPageNumbers: "🔢",
    addWatermark: "🔏",
    cropPDF: "✂️",
  };
  return icons[operation] ?? "⚙️";
}
