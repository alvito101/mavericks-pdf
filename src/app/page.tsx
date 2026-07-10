import React from "react";
import { Navbar } from "@/components/Navbar";
import { Hero } from "@/components/Hero";
import { ToolGrid } from "@/components/ToolGrid";
import { LocalVsCloud } from "@/components/LocalVsCloud";
import { FAQ } from "@/components/FAQ";
import { Footer } from "@/components/Footer";

export default function Home() {
  return (
    <div className="relative min-h-screen flex flex-col dot-grid select-none overflow-x-hidden">
      {/* 3D isometric squared grid background */}
      <div className="grid-3d-container">
        <div className="grid-3d"></div>
      </div>
      
      {/* Blurred gradient floating circles in the background */}
      <div className="bg-circle-orange"></div>
      <div className="bg-circle-purple"></div>
      
      {/* Sticky header navigation */}
      <Navbar />

      <main className="flex-grow">
        {/* Marketing Hero panel */}
        <Hero />

        {/* Categorised interactive tools list */}
        <ToolGrid />

        {/* Local vs Cloud comparison diagram panel */}
        <LocalVsCloud />

        {/* FAQ accordion section */}
        <FAQ />
      </main>

      {/* Footer */}
      <Footer />
    </div>
  );
}
