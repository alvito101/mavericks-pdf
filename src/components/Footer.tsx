"use client";

import React from "react";
import Link from "next/link";
import { Terminal, Shield, Github, Linkedin, Instagram, Twitter, ArrowUpRight } from "lucide-react";
export const Footer = () => {
  return (
    <footer 
      id="footer" 
      className="border-t border-white/10 py-8 md:py-10 mt-auto relative z-10 overflow-hidden"
      style={{
        backgroundColor: "#161720",
        backgroundImage: `
          url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='120' height='120'%3E%3Cfilter id='noise'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.8' numOctaves='3' stitchTiles='stitch'/%3E%3CfeColorMatrix type='matrix' values='0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0.15 0'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noise)'/%3E%3C/svg%3E"),
          linear-gradient(135deg, #111218 0%, #1d1e2d 100%)
        `,
        backgroundBlendMode: "overlay"
      }}
    >
      {/* Glowing Divider Line */}
      <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-accent/35 to-transparent"></div>
      
      {/* Soft Ambient Glows */}
      <div className="absolute -bottom-20 -right-20 w-80 h-80 bg-accent/[0.04] rounded-full blur-[100px] pointer-events-none -z-10"></div>
      <div className="absolute -bottom-20 -left-20 w-80 h-80 bg-purple-500/[0.03] rounded-full blur-[100px] pointer-events-none -z-10"></div>

      <div className="max-w-[1280px] mx-auto px-4 md:px-8">
        <div className="flex flex-col md:flex-row md:items-start justify-start gap-8 md:gap-48">
          
          {/* Logo & Vision (Left Side - Wider) */}
          <div className="space-y-4 max-w-xl">
            <Link href="/" className="flex items-center space-x-2.5 group">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-accent to-amber-500 flex items-center justify-center shadow-lg shadow-accent/15 group-hover:scale-105 transition-transform duration-300">
                <Terminal className="w-4 h-4 text-black stroke-[2.5]" />
              </div>
              <div className="flex flex-col">
                <span className="font-mono text-base font-bold tracking-tight text-white group-hover:text-accent transition-colors">
                  MAVERICK
                </span>
                <span className="text-[10px] font-mono tracking-widest text-text-secondary mt-0.5 uppercase">
                  PDF TOOLKIT
                </span>
              </div>
            </Link>
            <p className="text-xs text-text-secondary leading-relaxed">
              Maverick PDF is a modern, privacy-first PDF utility suite. Every operation is processed locally within the browser context. Zero uploads. Perfect isolation.
            </p>
            <a
              href="https://www.alvinsonny.me"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center space-x-2 text-[10px] font-mono text-emerald-400 hover:text-emerald-300 transition-colors cursor-pointer"
            >
              <Shield className="w-3.5 h-3.5" />
              <span>Made By Alvin</span>
            </a>
          </div>

          {/* Links Containers (Right Side - Side by Side) */}
          <div className="flex flex-col sm:flex-row gap-8 md:gap-16 shrink-0">
            
            {/* Socials Link List */}
            <div className="space-y-3.5">
              <h4 className="font-mono text-xs font-bold text-white uppercase tracking-wider">
                Socials
              </h4>
              <div className="flex flex-col space-y-3 w-40">
                <a
                  href="https://www.linkedin.com/in/alvinsonny"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center text-xs font-mono text-text-secondary hover:text-amber-400 transition-colors group py-1.5 whitespace-nowrap cursor-pointer"
                >
                  <Linkedin className="w-3.5 h-3.5 text-text-secondary group-hover:text-sky-400 transition-colors shrink-0" />
                  <span className="mx-2 h-3.5 w-[1px] bg-white/30 shrink-0" />
                  <span className="text-white group-hover:text-amber-400 transition-colors">LinkedIn</span>
                  <ArrowUpRight className="w-3 h-3 ml-1 text-text-secondary group-hover:text-amber-400 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform duration-150 shrink-0" />
                </a>
                <a
                  href="https://www.instagram.com/_martin.max_/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center text-xs font-mono text-text-secondary hover:text-amber-400 transition-colors group py-1.5 whitespace-nowrap cursor-pointer"
                >
                  <Instagram className="w-3.5 h-3.5 text-text-secondary group-hover:text-pink-400 transition-colors shrink-0" />
                  <span className="mx-2 h-3.5 w-[1px] bg-white/30 shrink-0" />
                  <span className="text-white group-hover:text-amber-400 transition-colors">Instagram</span>
                  <ArrowUpRight className="w-3 h-3 ml-1 text-text-secondary group-hover:text-amber-400 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform duration-150 shrink-0" />
                </a>
                <a
                  href="https://x.com/martinxmathew"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center text-xs font-mono text-text-secondary hover:text-amber-400 transition-colors group py-1.5 whitespace-nowrap cursor-pointer"
                >
                  <Twitter className="w-3.5 h-3.5 text-text-secondary group-hover:text-white transition-colors shrink-0" />
                  <span className="mx-2 h-3.5 w-[1px] bg-white/30 shrink-0" />
                  <span className="text-white group-hover:text-amber-400 transition-colors">X (Twitter)</span>
                  <ArrowUpRight className="w-3 h-3 ml-1 text-text-secondary group-hover:text-amber-400 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform duration-150 shrink-0" />
                </a>
              </div>
            </div>

            {/* GitHub Integration */}
            <div className="space-y-3.5">
              <h4 className="font-mono text-xs font-bold text-white uppercase tracking-wider">
                GitHub
              </h4>
              <div className="flex flex-col space-y-3 w-40">
                <a
                  href="https://github.com/alvinxsonny/mavericks-pdf"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center text-xs font-mono text-text-secondary hover:text-amber-400 transition-colors group py-1.5 whitespace-nowrap cursor-pointer"
                >
                  <Github className="w-3.5 h-3.5 text-text-secondary group-hover:text-yellow-400 group-hover:fill-yellow-400 transition-colors shrink-0" />
                  <span className="mx-2 h-3.5 w-[1px] bg-white/30 shrink-0" />
                  <span className="text-white group-hover:text-amber-400 transition-colors">GitHub</span>
                  <ArrowUpRight className="w-3 h-3 ml-1 text-text-secondary group-hover:text-amber-400 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform duration-150 shrink-0" />
                </a>
              </div>
            </div>

          </div>

        </div>
      </div>
    </footer>
  );
};
