"use client";

import React from "react";
import { ArrowRight, ShieldCheck, Zap, Sparkles } from "lucide-react";

export const Hero = () => {
  return (
    <section className="relative overflow-hidden min-h-[calc(100vh-4rem)] flex items-center border-b border-border-subtle bg-transparent py-16 md:py-24">
      <div className="max-w-[1280px] mx-auto px-4 md:px-8 relative z-10 w-full">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-8 items-center">
          
          {/* Left Column: Text & CTAs (Wider, Balanced spacing) */}
          <div className="lg:col-span-7 flex flex-col justify-center space-y-6 md:space-y-8">
            
            {/* Main title heading */}
            <h1 className="font-mono font-bold tracking-tight text-2xl sm:text-3xl md:text-4xl lg:text-5xl text-white leading-[1.18] w-full max-w-none">
              Powerful PDF tools. <br />
              Everything stays on <br />
              <span className="text-accent">
                your device.
              </span>
            </h1>

            {/* Subheading description */}
            <p className="text-[#8E8E93] text-xs md:text-xs leading-relaxed max-w-2xl font-mono">
              Merge, split, convert and organize PDFs without uploading a single file. Every operation runs directly in your browser.
            </p>

            {/* Buttons Row */}
            <div className="flex flex-row items-center space-x-4 w-full sm:w-auto">
              <a
                href="#tools-section"
                className="inline-flex items-center justify-center px-6 py-3.5 rounded-lg bg-accent text-black font-bold text-xs hover:bg-[#E06B00] hover:scale-[1.01] transition-all duration-150 cursor-pointer group"
              >
                <span>Browse All Tools</span>
                <ArrowRight className="w-3.5 h-3.5 ml-2 group-hover:translate-x-0.5 transition-transform" />
              </a>
              <a
                href="#why-local"
                className="inline-flex items-center justify-center px-6 py-3.5 rounded-lg bg-transparent border border-white/10 text-white font-medium text-xs hover:bg-white/5 hover:border-white/20 transition-all duration-150 cursor-pointer"
              >
                Learn More
              </a>
            </div>

            {/* AI Assistant CTA */}
            <a
              href="/ai-assistant"
              id="hero-ai-cta"
              className="self-start inline-flex items-center gap-2.5 px-5 py-3 rounded-lg text-xs font-mono font-semibold transition-all duration-200 cursor-pointer group/ai"
              style={{
                background: "linear-gradient(135deg, rgba(255,122,0,0.08), rgba(201,79,255,0.08))",
                border: "1px solid rgba(255,122,0,0.3)",
                color: "#fff",
                textDecoration: "none",
                animation: "hero-ai-glow 3s ease-in-out infinite",
              }}
            >
              <span
                style={{
                  width: "22px",
                  height: "22px",
                  borderRadius: "6px",
                  background: "linear-gradient(135deg, #FF7A00, #c94fff)",
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  flexShrink: 0,
                }}
              >
                <Sparkles style={{ width: "12px", height: "12px", color: "#fff" }} />
              </span>
              <span>
                Try{" "}
                <span style={{ background: "linear-gradient(90deg, #FF7A00, #c94fff)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent", backgroundClip: "text", fontWeight: 800 }}>
                  Maverick AI
                </span>
                {" "}— control PDFs with natural language
              </span>
              <ArrowRight className="w-3 h-3 opacity-60 group-hover/ai:translate-x-0.5 group-hover/ai:opacity-100 transition-all" />
            </a>
            <style>{`
              @keyframes hero-ai-glow {
                0%, 100% { box-shadow: 0 0 0 0 rgba(255,122,0,0.0); border-color: rgba(255,122,0,0.3); }
                50% { box-shadow: 0 0 18px 2px rgba(255,122,0,0.12); border-color: rgba(255,122,0,0.55); }
              }
            `}</style>

            {/* Privacy Check Badges Footer (Colored) */}
            <div className="flex items-center space-x-6 pt-6 md:pt-8 text-xs font-mono border-t border-white/5 w-full">
              <div className="flex items-center space-x-2 text-blue-400">
                <ShieldCheck className="w-4 h-4" />
                <span>No Servers</span>
              </div>
              <div className="flex items-center space-x-2 text-emerald-400">
                <Zap className="w-4 h-4" />
                <span>100% Private</span>
              </div>
            </div>

          </div>

          {/* Right Column: Hero Mockup Illustration (from hero.png - Balanced Size) */}
          <div className="lg:col-span-5 flex items-center justify-center relative">
            <div className="relative w-full max-w-[480px] flex items-center justify-center select-none">
              <img
                src="/hero.png?v=2"
                alt="Maverick PDF local processing illustration"
                width={480}
                height={480}
                className="object-contain w-full h-auto drop-shadow-2xl animate-fade-in"
              />
            </div>
          </div>

        </div>
      </div>
    </section>
  );
};
