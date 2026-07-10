"use client";

import React from "react";
import { UploadCloud, Server, ShieldAlert, Cpu, Lock, Wifi, RefreshCw } from "lucide-react";

export const LocalVsCloud = () => {
  return (
    <section id="why-local" className="py-24 bg-card/25 border-b border-border-subtle relative">
      <div className="max-w-[1280px] mx-auto px-4 md:px-8">
        
        {/* Section Title */}
        <div className="text-center max-w-2xl mx-auto mb-16 md:mb-20">
          <h2 className="font-mono text-lg md:text-xl font-bold text-white mb-3">
            WHY LOCAL-FIRST PDF PROCESSING?
          </h2>
          <p className="text-text-secondary text-xs leading-relaxed">
            Most online PDF tools upload your sensitive documents to remote servers. Here is how Maverick PDF redesigns the workflow to keep your files private.
          </p>
        </div>

        {/* Comparison Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 md:gap-16">
          
          {/* Traditional Cloud Route */}
          <div className="p-8 rounded-2xl bg-black/40 border border-red-500/10 flex flex-col justify-between relative group">
            {/* Header Badge */}
            <div className="absolute -top-3.5 left-8 px-3.5 py-1 rounded-full bg-[#1e1e22] border border-red-500/25 text-red-400 text-[10px] font-mono uppercase tracking-wider font-semibold">
              Traditional Cloud Tools
            </div>

            <div>
              <p className="text-xs text-text-secondary mb-8 leading-relaxed">
                Traditional PDF websites require you to send files over the network. They process documents on external servers, introducing data vulnerability points.
              </p>

              {/* Step Sequence */}
              <div className="space-y-6">
                <div className="flex items-start space-x-4">
                  <div className="w-8 h-8 rounded-lg bg-red-500/10 border border-red-500/20 flex items-center justify-center text-red-400 text-xs font-mono font-bold shrink-0">
                    1
                  </div>
                  <div>
                    <h4 className="font-mono text-xs font-bold text-white uppercase tracking-wide">
                      Upload to Server
                    </h4>
                    <p className="text-xs text-text-secondary mt-1">
                      Your document travels through public networks, exposing it to potential interception.
                    </p>
                  </div>
                </div>

                <div className="flex items-start space-x-4">
                  <div className="w-8 h-8 rounded-lg bg-red-500/10 border border-red-500/20 flex items-center justify-center text-red-400 text-xs font-mono font-bold shrink-0">
                    2
                  </div>
                  <div>
                    <h4 className="font-mono text-xs font-bold text-white uppercase tracking-wide">
                      Server Storage & Queue
                    </h4>
                    <p className="text-xs text-text-secondary mt-1">
                      The file is cached on a hard drive and queued alongside thousands of other documents.
                    </p>
                  </div>
                </div>

                <div className="flex items-start space-x-4">
                  <div className="w-8 h-8 rounded-lg bg-red-500/10 border border-red-500/20 flex items-center justify-center text-red-400 text-xs font-mono font-bold shrink-0">
                    3
                  </div>
                  <div>
                    <div className="flex items-center space-x-2">
                      <h4 className="font-mono text-xs font-bold text-white uppercase tracking-wide">
                        Third-Party Rendering
                      </h4>
                      <ShieldAlert className="w-3.5 h-3.5 text-red-400" />
                    </div>
                    <p className="text-xs text-text-secondary mt-1">
                      The file is processed on unknown servers. Data ownership is compromised during transmission.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Risk Indicator */}
            <div className="mt-8 pt-6 border-t border-white/5 flex items-center space-x-3 text-red-400/90 text-xs font-mono">
              <UploadCloud className="w-4 h-4 shrink-0" />
              <span>Potential leak vectors & storage risks.</span>
            </div>
          </div>

          {/* Maverick Local Route */}
          <div className="p-8 rounded-2xl bg-card border border-emerald-500/20 flex flex-col justify-between relative group shadow-lg shadow-emerald-500/[0.01] hover:border-emerald-500/35 transition-colors">
            {/* Header Badge */}
            <div className="absolute -top-3.5 left-8 px-3.5 py-1 rounded-full bg-[#1e1e22] border border-emerald-500/25 text-emerald-400 text-[10px] font-mono uppercase tracking-wider font-semibold">
              Maverick PDF Sandbox
            </div>

            <div>
              <p className="text-xs text-text-secondary mb-8 leading-relaxed">
                Maverick processes every document locally inside your browser tab using WebAssembly & JavaScript. Your documents never touch my servers.
              </p>

              {/* Step Sequence */}
              <div className="space-y-6">
                <div className="flex items-start space-x-4">
                  <div className="w-8 h-8 rounded-lg bg-emerald-500/15 border border-emerald-500/25 flex items-center justify-center text-emerald-400 text-xs font-mono font-bold shrink-0">
                    1
                  </div>
                  <div>
                    <h4 className="font-mono text-xs font-bold text-white uppercase tracking-wide">
                      Select Document
                    </h4>
                    <p className="text-xs text-text-secondary mt-1">
                      File remains strictly in your system memory. No networking request is generated.
                    </p>
                  </div>
                </div>

                <div className="flex items-start space-x-4">
                  <div className="w-8 h-8 rounded-lg bg-emerald-500/15 border border-emerald-500/25 flex items-center justify-center text-emerald-400 text-xs font-mono font-bold shrink-0">
                    2
                  </div>
                  <div>
                    <h4 className="font-mono text-xs font-bold text-white uppercase tracking-wide">
                      Client-side CPU Run
                    </h4>
                    <p className="text-xs text-text-secondary mt-1">
                      Your local machine performs the merging, splitting, converting, or password-removal in RAM.
                    </p>
                  </div>
                </div>

                <div className="flex items-start space-x-4">
                  <div className="w-8 h-8 rounded-lg bg-emerald-500/15 border border-emerald-500/25 flex items-center justify-center text-emerald-400 text-xs font-mono font-bold shrink-0">
                    3
                  </div>
                  <div>
                    <div className="flex items-center space-x-2">
                      <h4 className="font-mono text-xs font-bold text-white uppercase tracking-wide">
                        Instant Save
                      </h4>
                      <Lock className="w-3.5 h-3.5 text-emerald-400" />
                    </div>
                    <p className="text-xs text-text-secondary mt-1">
                      Your output is generated and saved directly to your local file system download directory.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Security Indicator */}
            <div className="mt-8 pt-6 border-t border-white/5 flex items-center space-x-3 text-emerald-400 text-xs font-mono">
              <Cpu className="w-4 h-4 shrink-0" />
              <span>100% private sandbox. No data ever leaves.</span>
            </div>
          </div>

        </div>

      </div>
    </section>
  );
};
