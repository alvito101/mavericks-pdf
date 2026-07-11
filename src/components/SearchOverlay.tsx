"use client";

import React, { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { Search, X, CornerDownLeft } from "lucide-react";
import { toolsRegistry, CATEGORIES, Tool } from "@/utils/toolsRegistry";
import { DynamicIcon } from "./DynamicIcon";

interface SearchOverlayProps {
  isOpen: boolean;
  onClose: () => void;
}

export const SearchOverlay = ({ isOpen, onClose }: SearchOverlayProps) => {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Tool[]>([]);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const overlayRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = "hidden";
      setTimeout(() => inputRef.current?.focus(), 100);
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [isOpen]);

  useEffect(() => {
    if (!query.trim()) {
      setResults(toolsRegistry.slice(0, 5)); // Show first 5 tools when empty
      return;
    }

    const filtered = toolsRegistry.filter(
      (tool) =>
        tool.name.toLowerCase().includes(query.toLowerCase()) ||
        tool.category.toLowerCase().includes(query.toLowerCase()) ||
        tool.description.toLowerCase().includes(query.toLowerCase())
    );
    setResults(filtered);
    setSelectedIndex(0);
  }, [query]);

  // Handle keyboard navigation
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!isOpen) return;

      if (e.key === "Escape") {
        onClose();
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        setSelectedIndex((prev) => (prev + 1) % Math.max(results.length, 1));
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        setSelectedIndex((prev) => (prev - 1 + results.length) % Math.max(results.length, 1));
      } else if (e.key === "Enter") {
        e.preventDefault();
        if (results[selectedIndex]) {
          handleSelect(results[selectedIndex].path);
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, results, selectedIndex]);

  const handleSelect = (path: string) => {
    onClose();
    router.push(path);
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-[15vh] px-4 bg-background/80 backdrop-blur-md transition-opacity"
      onClick={onClose}
    >
      <div
        ref={overlayRef}
        className="w-full max-w-2xl overflow-hidden rounded-2xl glass-panel shadow-2xl bg-card/90 border border-white/10"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Search Input Bar */}
        <div className="flex items-center px-4 border-b border-white/5">
          <Search className="w-5 h-5 text-text-secondary mr-3" />
          <input
            ref={inputRef}
            type="text"
            placeholder="Search tools (e.g. merge, edit, protect...)"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="w-full py-4 text-lg bg-transparent text-white placeholder-text-secondary border-none outline-none focus:ring-0"
          />
          <button
            onClick={onClose}
            className="p-1 rounded-md text-text-secondary hover:text-white hover:bg-white/5 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Results List */}
        <div className="max-h-[350px] overflow-y-auto p-2 scrollbar">
          {results.length > 0 ? (
            <div className="space-y-1">
              <div className="px-3 py-1.5 text-xs font-mono uppercase text-accent tracking-wider font-semibold">
                {query ? `Search Results (${results.length})` : "Popular Tools"}
              </div>
              {results.map((tool, idx) => {
                const isSelected = idx === selectedIndex;
                return (
                  <div
                    key={tool.id}
                    onClick={() => {
                      if (tool.isComingSoon) return;
                      handleSelect(tool.path);
                    }}
                    onMouseEnter={() => setSelectedIndex(idx)}
                    className={`flex items-center justify-between px-4 py-3.5 rounded-xl transition-all duration-200 ${
                      tool.isComingSoon ? "opacity-60 cursor-not-allowed" : "cursor-pointer"
                    } ${
                      isSelected && !tool.isComingSoon
                        ? "bg-accent/10 border-l-2 border-accent pl-3 text-white"
                        : isSelected && tool.isComingSoon
                        ? tool.category === CATEGORIES.INTELLIGENCE
                          ? "bg-amber-500/5 border-l-2 border-amber-500 pl-3 text-white"
                          : "bg-blue-500/5 border-l-2 border-blue-500 pl-3 text-white"
                        : "text-text-secondary hover:bg-white/5 hover:text-white"
                    }`}
                  >
                    <div className="flex items-center space-x-3">
                      <div
                        className={`p-2 rounded-lg transition-colors ${
                          isSelected
                            ? tool.isComingSoon
                              ? tool.category === CATEGORIES.INTELLIGENCE
                                ? "bg-amber-500 text-black"
                                : "bg-blue-500 text-white"
                              : "bg-accent text-white"
                            : "bg-white/5 text-text-secondary"
                        }`}
                      >
                        <DynamicIcon name={tool.iconName} size={18} />
                      </div>
                      <div>
                        <h4 className="font-medium text-sm text-white">{tool.name}</h4>
                        <p className="text-xs text-text-secondary line-clamp-1 mt-0.5">
                          {tool.description}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center space-x-2">
                      {tool.isComingSoon ? (
                        <span className={`text-[9px] font-mono px-2 py-0.5 rounded border uppercase font-semibold ${
                          tool.category === CATEGORIES.INTELLIGENCE
                            ? "bg-amber-500/10 border-amber-500/30 text-amber-400"
                            : "bg-white/5 border-white/20 text-white"
                        }`}>
                          Coming Soon
                        </span>
                      ) : (
                        <>
                          <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-white/5 text-text-secondary">
                            {tool.category}
                          </span>
                          {isSelected && (
                            <span className="flex items-center text-[10px] text-accent font-mono">
                              Go <CornerDownLeft className="w-3 h-3 ml-1" />
                            </span>
                          )}
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="py-12 text-center text-text-secondary">
              <p className="text-sm">No tools found matching &quot;{query}&quot;</p>
              <p className="text-xs mt-1">Try searching for other keywords like merge, pdf, lock, protect.</p>
            </div>
          )}
        </div>

        {/* Footer info */}
        <div className="flex items-center justify-between px-4 py-2 bg-black/30 border-t border-white/5 text-[10px] text-text-secondary font-mono">
          <div className="flex items-center space-x-3">
            <span>
              <kbd className="px-1.5 py-0.5 rounded bg-white/10 text-white font-sans">↑↓</kbd> Navigate
            </span>
            <span>
              <kbd className="px-1.5 py-0.5 rounded bg-white/10 text-white font-sans">Enter</kbd> Select
            </span>
            <span>
              <kbd className="px-1.5 py-0.5 rounded bg-white/10 text-white font-sans">Esc</kbd> Close
            </span>
          </div>
          <div>100% Private Sandbox</div>
        </div>
      </div>
    </div>
  );
};
