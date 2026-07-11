"use client";
import React, { useState, useMemo, useEffect } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { Search, ArrowRight, Grid, LayoutGrid, Star } from "lucide-react";
import { toolsRegistry, CATEGORIES, Tool } from "@/utils/toolsRegistry";
import { DynamicIcon } from "./DynamicIcon";
import { motion, AnimatePresence } from "framer-motion";

export const ToolGrid = () => {
  const [searchQuery, setSearchQuery] = useState("");
  const [activeCategory, setActiveCategory] = useState<string>("All");
  const [toast, setToast] = useState<{ message: string; type: string } | null>(null);
  const [mounted, setMounted] = useState(false);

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

  const categoriesList = useMemo(() => {
    return ["All", ...Object.values(CATEGORIES)];
  }, []);

  const filteredTools = useMemo(() => {
    return toolsRegistry.filter((tool) => {
      const matchesSearch =
        tool.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        tool.description.toLowerCase().includes(searchQuery.toLowerCase());
      
      const matchesCategory =
        activeCategory === "All" || tool.category === activeCategory;

      return matchesSearch && matchesCategory;
    });
  }, [searchQuery, activeCategory]);

  // Group tools by category when in "All" view
  const groupedTools = useMemo(() => {
    const groups: Record<string, Tool[]> = {};
    
    // Initialize groups in the correct order
    Object.values(CATEGORIES).forEach((cat) => {
      groups[cat] = [];
    });

    filteredTools.forEach((tool) => {
      if (!groups[tool.category]) {
        groups[tool.category] = [];
      }
      groups[tool.category].push(tool);
    });

    return groups;
  }, [filteredTools]);

  return (
    <section id="tools-section" className="py-20 bg-transparent relative z-10">
      <div className="max-w-[1280px] mx-auto px-4 md:px-8">
        
        {/* Header Area */}
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-12 space-y-6 md:space-y-0">
          <div>
            <h2 className="font-mono text-lg md:text-xl font-bold text-white mb-2">
              CLIENT-SIDE PDF ENGINE
            </h2>
            <p className="text-text-secondary text-xs max-w-xl">
              Choose from my curated sandbox tools. All computation runs inside your local browser tab.
            </p>
          </div>

          {/* Quick Search */}
          <div className="relative w-full md:w-80">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-text-secondary" />
            <input
              type="text"
              placeholder="Quick filter tools..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2 rounded-xl bg-card border border-white/5 text-xs text-white placeholder-text-secondary transition-all"
            />
          </div>
        </div>

        {/* Category Pills Navigation (Centered, larger) */}
        <div className="flex items-center justify-center flex-wrap gap-2.5 pb-4 mb-10">
          {categoriesList.map((category) => (
            <button
              key={category}
              onClick={() => setActiveCategory(category)}
              className={`px-5 py-2.5 rounded-xl text-xs font-mono whitespace-nowrap transition-all border cursor-pointer ${
                activeCategory === category
                  ? "bg-accent/15 border-accent text-accent font-bold"
                  : "bg-card/40 border-white/5 text-text-secondary hover:border-white/10 hover:text-white"
              }`}
            >
              {category === "All" ? `All Tools (${toolsRegistry.length})` : category}
            </button>
          ))}
        </div>

        {/* Tools Display */}
        <AnimatePresence mode="wait">
          {activeCategory === "All" ? (
            // Grouped Category View
            <motion.div
              key="grouped"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="space-y-14"
            >
              {/* Render Organize PDF, Edit PDF, PDF Security, PDF Intelligence in standard grids */}
              {[CATEGORIES.ORGANIZE, CATEGORIES.EDIT, CATEGORIES.SECURITY, CATEGORIES.INTELLIGENCE].map((catName) => {
                const tools = groupedTools[catName] || [];
                if (tools.length === 0) return null;
                return (
                  <div key={catName}>
                    {/* Category Title Banner */}
                    <div className="flex items-center space-x-3 mb-6 pb-2 border-b border-white/5">
                      <LayoutGrid className="w-4 h-4 text-accent" />
                      <h3 className="font-mono text-sm font-bold text-white uppercase tracking-wider">
                        {catName}
                      </h3>
                      <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-white/5 text-text-secondary">
                        {tools.length}
                      </span>
                    </div>

                    {/* Tool Cards Grid */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
                      {tools.map((tool) => (
                        <ToolCard key={tool.id} tool={tool} />
                      ))}
                    </div>
                  </div>
                );
              })}

              {/* Render Convert from PDF & Convert to PDF side by side as a table */}
              {(() => {
                const fromTools = groupedTools[CATEGORIES.CONVERT_FROM] || [];
                const toTools = groupedTools[CATEGORIES.CONVERT_TO] || [];
                
                if (fromTools.length === 0 && toTools.length === 0) return null;
                
                const maxRows = Math.max(fromTools.length, toTools.length);

                return (
                  <div className="space-y-6">
                    {/* Double Category Title Banner */}
                    <div className="flex items-center space-x-3 pb-2 border-b border-white/5">
                      <LayoutGrid className="w-4 h-4 text-accent" />
                      <h3 className="font-mono text-sm font-bold text-white uppercase tracking-wider">
                        Document Conversion Suite
                      </h3>
                      <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-white/5 text-text-secondary">
                        {fromTools.length + toTools.length} tools
                      </span>
                    </div>

                    {/* Table Container */}
                    <div className="w-full relative border border-white/5 rounded-2xl bg-card/10 p-6 shadow-xl backdrop-blur-md overflow-hidden">
                      {/* Decorative ambient glows */}
                      <div className="absolute -top-40 -left-40 w-80 h-80 bg-accent/[0.02] rounded-full blur-[100px] pointer-events-none"></div>
                      <div className="absolute -bottom-40 -right-40 w-80 h-80 bg-purple-500/[0.01] rounded-full blur-[100px] pointer-events-none"></div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 relative">
                        {/* Middle Vertical Separator Line */}
                        <div className="hidden md:block absolute left-1/2 top-0 bottom-0 w-px bg-gradient-to-b from-white/10 via-white/5 to-transparent -translate-x-1/2" />

                        {/* Left Column: Convert From */}
                        <div className="space-y-4">
                          <div className="font-mono text-xs font-bold text-accent uppercase tracking-wider pb-3 border-b border-white/5 flex items-center justify-between">
                            <span className="flex items-center space-x-2">
                              <DynamicIcon name="FileDown" size={16} className="text-accent" />
                              <span>Convert from PDF</span>
                            </span>
                            <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-white/5 text-text-secondary normal-case font-normal">
                              {fromTools.length} tools
                            </span>
                          </div>
                          <div className="space-y-4">
                            {fromTools.length > 0 ? (
                              fromTools.map((tool) => (
                                <TableCellTool key={tool.id} tool={tool} />
                              ))
                            ) : (
                              <div className="py-8 text-center text-text-secondary/30 text-[10px] font-mono">
                                No tools matching search
                              </div>
                            )}
                          </div>
                        </div>

                        {/* Right Column: Convert To */}
                        <div className="space-y-4">
                          <div className="font-mono text-xs font-bold text-accent uppercase tracking-wider pb-3 border-b border-white/5 flex items-center justify-between">
                            <span className="flex items-center space-x-2">
                              <DynamicIcon name="FileUp" size={16} className="text-accent" />
                              <span>Convert to PDF</span>
                            </span>
                            <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-white/5 text-text-secondary normal-case font-normal">
                              {toTools.length} tools
                            </span>
                          </div>
                          <div className="space-y-4">
                            {toTools.length > 0 ? (
                              toTools.map((tool) => (
                                <TableCellTool key={tool.id} tool={tool} />
                              ))
                            ) : (
                              <div className="py-8 text-center text-text-secondary/30 text-[10px] font-mono">
                                No tools matching search
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })()}
            </motion.div>
          ) : (
            // Flat List View
            <motion.div
              key="flat"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
            >
              {filteredTools.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
                  {filteredTools.map((tool) => (
                    <ToolCard key={tool.id} tool={tool} />
                  ))}
                </div>
              ) : (
                <div className="py-20 text-center glass-panel rounded-2xl border border-white/5 bg-card/10">
                  <p className="text-text-secondary text-sm">No tools matching your search criteria.</p>
                  <button
                    onClick={() => {
                      setSearchQuery("");
                      setActiveCategory("All");
                    }}
                    className="mt-4 px-4 py-2 rounded-xl bg-accent text-black font-semibold text-xs hover:bg-amber-500 transition-colors"
                  >
                    Reset Filters
                  </button>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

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
                <Star style={{ width: 14, height: 14, color: "#FF7A00", fill: "#FF7A00" }} />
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
    </section>
  );
};

interface ToolCardProps {
  tool: Tool;
}

const ToolCard = ({ tool }: ToolCardProps) => {
  const [isStarred, setIsStarred] = useState(false);

  useEffect(() => {
    const checkStarred = () => {
      if (typeof window !== "undefined") {
        try {
          const stored = localStorage.getItem("starred-tools");
          const starredList = stored ? JSON.parse(stored) : [];
          setIsStarred(starredList.includes(tool.id));
        } catch {
          setIsStarred(false);
        }
      }
    };
    checkStarred();
    window.addEventListener("starred-tools-changed", checkStarred);
    return () => window.removeEventListener("starred-tools-changed", checkStarred);
  }, [tool.id]);

  const handleStarClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    
    if (typeof window !== "undefined") {
      try {
        const stored = localStorage.getItem("starred-tools");
        const starred = stored ? JSON.parse(stored) : [];
        const idx = starred.indexOf(tool.id);
        if (idx >= 0) {
          starred.splice(idx, 1);
          localStorage.setItem("starred-tools", JSON.stringify(starred));
          window.dispatchEvent(new Event("starred-tools-changed"));
        } else {
          if (starred.length >= 3) {
            window.dispatchEvent(
              new CustomEvent("show-toast", {
                detail: {
                  message: "Maximum of 3 starred tools allowed to keep on the header row.",
                  type: "warning",
                },
              })
            );
            return;
          }
          starred.push(tool.id);
          localStorage.setItem("starred-tools", JSON.stringify(starred));
          window.dispatchEvent(new Event("starred-tools-changed"));
        }
      } catch (err) {
        console.error(err);
      }
    }
  };

  const isIntelligence = tool.category === CATEGORIES.INTELLIGENCE;

  const cardContent = (
    <div className={`h-full p-5 rounded-2xl bg-card shadow-md flex flex-col justify-between relative overflow-hidden transition-all duration-300 ${
      isIntelligence
        ? `border border-amber-500/40 shadow-[0_0_15px_rgba(245,158,11,0.06)] hover:border-amber-500/85 hover:shadow-[0_0_25px_rgba(245,158,11,0.18)] ${!tool.isComingSoon ? "hover:-translate-y-1" : ""}`
        : `border border-white/5 ${!tool.isComingSoon ? "hover:border-accent/40 hover:-translate-y-1 hover:shadow-lg hover:shadow-accent/[0.02]" : ""}`
    }`}>
      {/* Subtle orange or golden ambient glow on hover */}
      {isIntelligence ? (
        <div className="absolute top-0 right-0 w-24 h-24 bg-amber-500/10 rounded-full blur-2xl pointer-events-none group-hover:bg-amber-500/20 transition-colors duration-300"></div>
      ) : (
        !tool.isComingSoon && (
          <div className="absolute top-0 right-0 w-24 h-24 bg-accent/5 rounded-full blur-2xl group-hover:bg-accent/10 transition-colors pointer-events-none"></div>
        )
      )}

      {/* Star Button */}
      {!tool.isComingSoon && (
        <button
          onClick={handleStarClick}
          className="absolute top-4 right-4 z-20 p-1.5 rounded-lg bg-white/5 border border-white/5 text-text-secondary hover:text-accent hover:bg-white/10 hover:border-accent/20 transition-all cursor-pointer"
          title={isStarred ? "Unstar tool" : "Star tool (max 3)"}
        >
          <Star className={`w-3.5 h-3.5 ${isStarred ? "fill-accent text-accent" : ""}`} />
        </button>
      )}

      <div>
        {/* Card Icon Header */}
        <div className="flex items-center justify-between mb-4">
          <div className={`p-2.5 rounded-xl bg-white/5 text-text-secondary transition-colors duration-300 ${
            isIntelligence
              ? "group-hover:bg-amber-500/15 group-hover:text-amber-400"
              : !tool.isComingSoon
              ? "group-hover:bg-accent/15 group-hover:text-accent"
              : ""
          }`}>
            <DynamicIcon name={tool.iconName} size={20} />
          </div>
        </div>

        {/* Name & Description */}
        <h4 className={`font-mono text-xs font-bold text-white mb-1.5 tracking-tight transition-colors duration-200 pr-6 ${
          isIntelligence
            ? "group-hover:text-amber-400"
            : !tool.isComingSoon
            ? "group-hover:text-accent"
            : ""
        }`}>
          {tool.name}
        </h4>
        <p className="text-[10px] text-text-secondary leading-relaxed line-clamp-2">
          {tool.description}
        </p>
      </div>

      {/* Footer Actions */}
      <div className={`flex items-center justify-between mt-5 pt-3 border-t border-white/5 text-[9px] font-mono text-text-secondary transition-colors duration-300 ${
        isIntelligence
          ? "group-hover:text-white"
          : !tool.isComingSoon
          ? "group-hover:text-white"
          : ""
      }`}>
        <span>{tool.category.toUpperCase()}</span>
        {!tool.isComingSoon && (
          <ArrowRight className="w-3.5 h-3.5 transform -translate-x-1 group-hover:translate-x-0 transition-transform duration-300 text-text-secondary group-hover:text-accent" />
        )}
      </div>

      {/* Translucent White/Golden "Coming Soon" Overlay */}
      {tool.isComingSoon && (
        <div className={`absolute inset-0 border rounded-2xl flex items-center justify-center z-30 backdrop-blur-[2px] ${
          isIntelligence
            ? "bg-[#0d0d0f]/60 border-amber-500/25 shadow-[0_0_15px_rgba(245,158,11,0.08)]"
            : "bg-[#0d0d0f]/60 border-white/10"
        }`}>
          <span className={`px-3.5 py-1.5 rounded-full border text-mono text-[9px] font-bold uppercase tracking-wider select-none ${
            isIntelligence
              ? "bg-amber-500/10 border-amber-500/30 text-amber-400 shadow-[0_2px_8px_rgba(245,158,11,0.15)]"
              : "bg-white/5 border-white/20 text-white shadow-[0_4px_12px_rgba(255,255,255,0.03)]"
          }`}>
            Coming Soon
          </span>
        </div>
      )}
    </div>
  );

  if (tool.isComingSoon) {
    return (
      <div className="block relative w-full h-full select-none">
        {cardContent}
      </div>
    );
  }

  return (
    <Link href={tool.path} className="block group relative">
      {cardContent}
    </Link>
  );
};



const TableCellTool = ({ tool }: { tool: Tool }) => {
  const [isStarred, setIsStarred] = useState(false);

  useEffect(() => {
    const checkStarred = () => {
      if (typeof window !== "undefined") {
        try {
          const stored = localStorage.getItem("starred-tools");
          const starredList = stored ? JSON.parse(stored) : [];
          setIsStarred(starredList.includes(tool.id));
        } catch {
          setIsStarred(false);
        }
      }
    };
    checkStarred();
    window.addEventListener("starred-tools-changed", checkStarred);
    return () => window.removeEventListener("starred-tools-changed", checkStarred);
  }, [tool.id]);

  const handleStarClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    
    if (typeof window !== "undefined") {
      try {
        const stored = localStorage.getItem("starred-tools");
        const starred = stored ? JSON.parse(stored) : [];
        const idx = starred.indexOf(tool.id);
        if (idx >= 0) {
          starred.splice(idx, 1);
          localStorage.setItem("starred-tools", JSON.stringify(starred));
          window.dispatchEvent(new Event("starred-tools-changed"));
        } else {
          if (starred.length >= 3) {
            window.dispatchEvent(
              new CustomEvent("show-toast", {
                detail: {
                  message: "Maximum of 3 starred tools allowed to keep on the header row.",
                  type: "warning",
                },
              })
            );
            return;
          }
          starred.push(tool.id);
          localStorage.setItem("starred-tools", JSON.stringify(starred));
          window.dispatchEvent(new Event("starred-tools-changed"));
        }
      } catch (err) {
        console.error(err);
      }
    }
  };

  const isIntelligence = tool.category === CATEGORIES.INTELLIGENCE;

  const cellContent = (
    <div className={`h-full p-4 rounded-2xl bg-card shadow-md flex flex-col justify-between relative overflow-hidden transition-all duration-300 ${
      isIntelligence
        ? "border border-amber-500/20 hover:border-amber-500/40 shadow-[0_0_12px_rgba(245,158,11,0.04)]"
        : "border border-white/5 hover:border-accent/40 hover:shadow-accent/[0.02]"
    }`}>
      {/* Subtle orange ambient glow on hover */}
      {isIntelligence ? (
        <div className="absolute top-0 right-0 w-24 h-24 bg-amber-500/5 rounded-full blur-2xl pointer-events-none"></div>
      ) : (
        !tool.isComingSoon && (
          <div className="absolute top-0 right-0 w-24 h-24 bg-accent/5 rounded-full blur-2xl group-hover:bg-accent/10 transition-colors pointer-events-none"></div>
        )
      )}

      {/* Right Action Icons Column (Star & Navigation Arrow) */}
      {!tool.isComingSoon && (
        <div className="absolute right-4 top-4 bottom-4 flex flex-col justify-between items-center z-20">
          <button
            onClick={handleStarClick}
            className="p-1 rounded-lg bg-white/5 border border-white/5 text-text-secondary hover:text-accent hover:bg-white/10 hover:border-accent/20 transition-all cursor-pointer"
            title={isStarred ? "Unstar tool" : "Star tool (max 5)"}
          >
            <Star className={`w-3.5 h-3.5 ${isStarred ? "fill-accent text-accent" : ""}`} />
          </button>
          <ArrowRight className="w-3.5 h-3.5 transform -translate-x-1 group-hover:translate-x-0 transition-transform duration-300 text-text-secondary group-hover:text-accent" />
        </div>
      )}

      {/* Content Column */}
      <div className="pr-10">
        {/* Header Area: Logo and Title side by side */}
        <div className="flex items-center space-x-3 mb-2.5">
          <div className={`p-2 rounded-xl bg-white/5 text-text-secondary transition-colors duration-300 shrink-0 ${
            isIntelligence
              ? "group-hover:bg-amber-500/15 group-hover:text-amber-400"
              : !tool.isComingSoon
              ? "group-hover:bg-accent/15 group-hover:text-accent"
              : ""
          }`}>
            <DynamicIcon name={tool.iconName} size={18} />
          </div>
          <h4 className={`font-mono text-xs font-bold text-white tracking-tight transition-colors duration-200 truncate pr-2 ${
            isIntelligence
              ? "group-hover:text-amber-400"
              : !tool.isComingSoon
              ? "group-hover:text-accent"
              : ""
          }`}>
            {tool.name}
          </h4>
        </div>

        {/* Description */}
        <p className="text-[10px] text-text-secondary leading-relaxed line-clamp-1">
          {tool.description}
        </p>
      </div>

      {/* Translucent White/Golden "Coming Soon" Overlay */}
      {tool.isComingSoon && (
        <div className={`absolute inset-0 border rounded-2xl flex items-center justify-center z-30 backdrop-blur-[2px] ${
          isIntelligence
            ? "bg-[#0d0d0f]/60 border-amber-500/25 shadow-[0_0_15px_rgba(245,158,11,0.08)]"
            : "bg-[#0d0d0f]/60 border-white/10"
        }`}>
          <span className={`px-3.5 py-1.5 rounded-full border text-mono text-[9px] font-bold uppercase tracking-wider select-none ${
            isIntelligence
              ? "bg-amber-500/10 border-amber-500/30 text-amber-400 shadow-[0_2px_8px_rgba(245,158,11,0.15)]"
              : "bg-white/5 border-white/20 text-white shadow-[0_4px_12px_rgba(255,255,255,0.03)]"
          }`}>
            Coming Soon
          </span>
        </div>
      )}
    </div>
  );

  if (tool.isComingSoon) {
    return (
      <div className="block relative w-full h-full select-none">
        {cellContent}
      </div>
    );
  }

  return (
    <Link href={tool.path} className="block group relative w-full h-full">
      {cellContent}
    </Link>
  );
};


