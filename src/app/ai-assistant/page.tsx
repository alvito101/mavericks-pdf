"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { AiAssistant } from "@/components/AiAssistant";
import { Footer } from "@/components/Footer";

export default function AiAssistantPage() {
  const [showChatUI, setShowChatUI] = useState(false);

  return (
    <div
      className={`relative min-h-screen flex flex-col select-none ${
        showChatUI ? "lg:h-screen lg:overflow-hidden" : ""
      }`}
      style={{ background: "#111113" }}
    >
      {/* Ambient grid background */}
      <div
        style={{
          position: "fixed",
          inset: 0,
          backgroundImage:
            "linear-gradient(to right, rgba(255,122,0,0.025) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,122,0,0.025) 1px, transparent 1px)",
          backgroundSize: "40px 40px",
          pointerEvents: "none",
          zIndex: 0,
        }}
      />
      {/* Orange glow blob */}
      <div
        style={{
          position: "fixed",
          width: "600px",
          height: "600px",
          borderRadius: "50%",
          background: "radial-gradient(circle, rgba(255,122,0,0.1), transparent 70%)",
          top: "-180px",
          right: "-120px",
          filter: "blur(80px)",
          pointerEvents: "none",
          zIndex: 0,
        }}
      />
      {/* Purple glow blob */}
      <div
        style={{
          position: "fixed",
          width: "700px",
          height: "700px",
          borderRadius: "50%",
          background: "radial-gradient(circle, rgba(168,85,247,0.08), transparent 70%)",
          bottom: "-200px",
          left: "-200px",
          filter: "blur(100px)",
          pointerEvents: "none",
          zIndex: 0,
        }}
      />

      {/* Header navigation / Back button */}
      {showChatUI ? (
        <div style={{ position: "absolute", top: "16px", right: "24px", zIndex: 100 }}>
          <Link
            href="/"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#1e1e22]/90 border border-white/10 text-white font-mono text-xs font-semibold hover:bg-white/5 hover:border-white/20 hover:text-accent transition-all duration-150 cursor-pointer shadow-lg shadow-black/20"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Home</span>
          </Link>
        </div>
      ) : (
        <div style={{ position: "relative", zIndex: 10 }}>
          <Navbar />
        </div>
      )}

      {/* Chat workspace — grows to fill remaining space */}
      <main
        className={`flex-grow min-h-0 relative z-1 flex flex-col ${
          showChatUI ? "lg:overflow-hidden" : ""
        }`}
        style={{
          padding: "20px 0 24px",
        }}
      >
        <AiAssistant onChatUIChange={setShowChatUI} />
      </main>

      {/* Footer is only displayed when chat UI is not active (i.e. model selection / Ollama setup steps) */}
      {!showChatUI && <Footer />}
    </div>
  );
}
