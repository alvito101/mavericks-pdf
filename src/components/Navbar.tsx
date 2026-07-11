"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { ChevronDown, Terminal, Star, Sparkles, HelpCircle, Bug } from "lucide-react";
import { toolsRegistry, CATEGORIES } from "@/utils/toolsRegistry";
import BugReportModal from "./BugReportModal";

export const Navbar = () => {
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [isBugFormOpen, setIsBugFormOpen] = useState(false);
  const [starredIds, setStarredIds] = useState<string[]>([]);

  useEffect(() => {
    const updateStarred = () => {
      if (typeof window !== "undefined") {
        try {
          const stored = localStorage.getItem("starred-tools");
          setStarredIds(stored ? JSON.parse(stored) : []);
        } catch {
          setStarredIds([]);
        }
      }
    };
    updateStarred();
    window.addEventListener("starred-tools-changed", updateStarred);
    return () => window.removeEventListener("starred-tools-changed", updateStarred);
  }, []);

  const starredTools = starredIds
    .map(id => toolsRegistry.find(t => t.id === id))
    .filter(Boolean) as typeof toolsRegistry;

  return (
    <>
      <header className="sticky top-0 z-40 w-full border-b border-border-subtle bg-background/80 backdrop-blur-md relative">
        <div 
          className="max-w-[1280px] mx-auto px-4 md:px-8 h-16 flex items-center justify-between"
          onMouseLeave={() => setIsDropdownOpen(false)}
        >
          
          {/* Logo (Left side) */}
          <Link href="/" className="flex items-center space-x-2.5 group shrink-0">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-accent to-amber-500 flex items-center justify-center shadow-lg shadow-accent/15 group-hover:scale-105 transition-transform duration-300">
              <Terminal className="w-4 h-4 text-black stroke-[2.5]" />
            </div>
            <div className="flex flex-col select-none">
              <span className="font-mono text-sm font-bold tracking-wider text-white uppercase group-hover:text-accent transition-colors duration-200">
                MAVERICK
              </span>
              <span className="text-[9px] font-mono tracking-widest text-text-secondary mt-0.5 uppercase">
                PDF TOOLKIT
              </span>
            </div>
          </Link>

          {/* Navigation Links (Centered properly) */}
          <nav className="absolute left-1/2 -translate-x-1/2 hidden md:flex items-center space-x-6 h-full">
            {starredTools.length === 0 ? (
              <div 
                onMouseEnter={() => setIsDropdownOpen(true)}
                className="flex items-center space-x-1.5 text-xs font-mono text-white hover:text-accent transition-colors duration-150 h-full cursor-pointer py-4"
              >
                <span>All Tools</span>
                <ChevronDown className={`w-3.5 h-3.5 transition-transform duration-200 ${isDropdownOpen ? "rotate-180" : ""}`} />
              </div>
            ) : (
              starredTools.map(tool => (
                <Link
                  key={tool.id}
                  href={tool.path}
                  className="flex items-center space-x-1 text-xs font-mono text-white hover:text-accent transition-colors duration-150 h-full py-4"
                >
                  <Star className="w-2.5 h-2.5 text-accent fill-accent shrink-0" />
                  <span>{tool.name}</span>
                </Link>
              ))
            )}
          </nav>

          {/* Right navigation: Why Local, FAQ & Tools if starred present */}
          <div className="flex items-center space-x-8 h-full">
            {starredTools.length > 0 && (
              <div 
                onMouseEnter={() => setIsDropdownOpen(true)}
                className="flex items-center space-x-1.5 text-xs font-mono text-white hover:text-accent transition-colors duration-150 h-full cursor-pointer py-4"
              >
                <span>All Tools</span>
                <ChevronDown className={`w-3.5 h-3.5 transition-transform duration-200 ${isDropdownOpen ? "rotate-180" : ""}`} />
              </div>
            )}
            {/* AI Assistant nav link */}
            <Link
              href="/ai-assistant"
              id="nav-ai-assistant"
              className="flex items-center gap-1.5 text-xs font-mono font-semibold transition-all duration-150 relative group/ainav"
              style={{ color: "#fff" }}
            >
              <span
                style={{
                  width: "20px",
                  height: "20px",
                  borderRadius: "6px",
                  background: "linear-gradient(135deg, #FF7A00, #c94fff)",
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  flexShrink: 0,
                  boxShadow: "0 0 8px rgba(255,122,0,0.4)",
                }}
              >
                <Sparkles style={{ width: "10px", height: "10px", color: "#fff" }} />
              </span>
              <span className="group-hover/ainav:text-accent transition-colors">AI</span>
              {/* Pulsing dot */}
              <span
                style={{
                  width: "5px",
                  height: "5px",
                  borderRadius: "50%",
                  background: "#FF7A00",
                  position: "absolute",
                  top: "-2px",
                  right: "-6px",
                  animation: "nav-dot-pulse 2s ease-in-out infinite",
                }}
              />
              <style>{`
                @keyframes nav-dot-pulse {
                  0%, 100% { opacity: 1; transform: scale(1); }
                  50% { opacity: 0.4; transform: scale(0.7); }
                }
              `}</style>
            </Link>

            <div className="flex items-center space-x-3">
              <Link 
                href="/#faq" 
                className="text-white hover:text-accent transition-colors duration-150 flex items-center justify-center p-1.5 hover:bg-white/5 rounded-lg transition-all"
                title="FAQ"
              >
                <HelpCircle className="w-4.5 h-4.5" />
              </Link>
              <button
                onClick={() => setIsBugFormOpen(true)}
                className="text-white hover:text-accent transition-colors duration-150 flex items-center justify-center p-1.5 hover:bg-white/5 rounded-lg transition-all cursor-pointer bg-transparent border-0"
                title="Report Bug"
              >
                <Bug className="w-4.5 h-4.5" />
              </button>
            </div>
          </div>

          {/* Hover mega-dropdown box - Full Browser Width (98% opacity) */}
          {isDropdownOpen && (
            <div 
              onMouseEnter={() => setIsDropdownOpen(true)}
              className="absolute top-16 left-0 right-0 w-full bg-[#17171a]/98 border-b border-white/10 shadow-2xl z-50 backdrop-blur-md animate-fade-in"
            >
              <div className="w-full px-6 md:px-12 lg:px-16 py-8 md:py-10 grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-y-8 gap-x-6 xl:gap-x-10">
                {Object.entries(CATEGORIES).map(([key, catName], index) => {
                  const categoryTools = toolsRegistry.filter(t => t.category === catName);
                  return (
                    <div 
                      key={key} 
                      className={`space-y-4 px-2.5 xl:px-4.5 ${
                        index % 2 === 0 ? "border-l-0" : "border-l border-white/5"
                      } ${
                        index % 3 === 0 ? "md:border-l-0" : "md:border-l md:border-white/5"
                      } ${
                        index === 0 ? "lg:border-l-0" : "lg:border-l lg:border-white/5"
                      }`}
                    >
                      <h5 className="text-[10.5px] font-mono font-bold text-accent uppercase tracking-wider pb-2 border-b border-white/5">
                        {catName}
                      </h5>
                      <ul className="space-y-2">
                        {categoryTools.map(tool => (
                          <li key={tool.id}>
                            <Link 
                              href={tool.isComingSoon ? "#" : tool.path}
                              onClick={(e) => {
                                if (tool.isComingSoon) {
                                  e.preventDefault();
                                  return;
                                }
                                setIsDropdownOpen(false);
                              }}
                              className={`text-[11px] font-mono transition-all py-0.5 w-full flex items-center justify-between group/item ${
                                tool.category === CATEGORIES.INTELLIGENCE
                                  ? "text-amber-400/90 hover:text-amber-300"
                                  : tool.isComingSoon
                                  ? "text-text-secondary/45 cursor-not-allowed"
                                  : "text-text-secondary hover:text-white"
                              }`}
                              title={tool.name}
                            >
                              <span className="flex items-center">
                                <span className="w-2.5 mr-1 shrink-0 text-accent font-bold font-sans text-[9px] opacity-0 group-hover/item:opacity-100">
                                  {!tool.isComingSoon ? ">" : ""}
                                </span>
                                <span>{tool.name}</span>
                              </span>
                              {tool.isComingSoon && (
                                <span className={`ml-2 px-1.5 py-[1px] rounded-full border text-[7px] font-bold uppercase shrink-0 ${
                                  tool.category === CATEGORIES.INTELLIGENCE
                                    ? "bg-amber-500/10 border-amber-500/30 text-amber-400"
                                    : "bg-white/5 border-white/20 text-white"
                                }`}>
                                  Soon
                                </span>
                              )}
                            </Link>
                          </li>
                        ))}
                      </ul>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

        </div>
      </header>
      <BugReportModal isOpen={isBugFormOpen} onClose={() => setIsBugFormOpen(false)} />
    </>
  );
};
