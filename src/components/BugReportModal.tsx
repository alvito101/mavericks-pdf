"use client";

import React, { useState, FormEvent, useEffect } from "react";
import { X, Bug, CheckCircle, AlertTriangle } from "lucide-react";

interface BugReportModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function BugReportModal({ isOpen, onClose }: BugReportModalProps) {
  const [result, setResult] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [statusType, setStatusType] = useState<"idle" | "loading" | "success" | "error">("idle");

  useEffect(() => {
    if (isOpen) {
      setResult("");
      setStatusType("idle");
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsSubmitting(true);
    setResult("Sending....");
    setStatusType("loading");

    try {
      const form = event.currentTarget;
      const formData = new FormData(form);
      formData.append("access_key", "72ea2c24-278a-445e-8331-94b37cdf406b");

      const response = await fetch("https://api.web3forms.com/submit", {
        method: "POST",
        body: formData
      });

      const data = await response.json();
      if (data.success) {
        setResult("Thank you for reporting this bug, I will get back to fixing it soon!");
        setStatusType("success");
        form.reset();
      } else {
        setResult("Error");
        setStatusType("error");
      }
    } catch {
      setResult("Error");
      setStatusType("error");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
      {/* Backdrop click handler */}
      <div className="absolute inset-0 cursor-default" onClick={onClose} />
      
      {/* Modal Container */}
      <div className="glass-panel relative w-full max-w-md rounded-2xl bg-surface/90 border border-white/10 shadow-2xl p-6 md:p-8 z-10 font-mono">
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-1.5 rounded-lg text-text-secondary hover:text-white hover:bg-white/5 transition-all cursor-pointer"
          title="Close Modal"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Header */}
        <div className="flex items-center gap-3 mb-6">
          <div className="w-9 h-9 rounded-lg bg-accent/10 border border-accent/20 flex items-center justify-center text-accent">
            <Bug className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-white uppercase tracking-wider">Report a Bug</h3>
            <p className="text-[10px] text-text-secondary mt-0.5">Help us improve the local toolkit</p>
          </div>
        </div>

        {/* Form */}
        <form onSubmit={onSubmit} className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="bug-name" className="text-[10px] uppercase text-text-secondary tracking-wider font-semibold">Your Name</label>
            <input
              id="bug-name"
              type="text"
              name="name"
              required
              placeholder="Enter your name"
              disabled={isSubmitting}
              className="w-full text-xs bg-black/30 border border-white/10 rounded-lg px-3.5 py-2.5 text-white placeholder-white/30 focus:border-accent/50 focus:shadow-md focus:shadow-accent/10 transition-all font-mono"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="bug-email" className="text-[10px] uppercase text-text-secondary tracking-wider font-semibold">Email Address</label>
            <input
              id="bug-email"
              type="email"
              name="email"
              required
              placeholder="Enter your email address"
              disabled={isSubmitting}
              className="w-full text-xs bg-black/30 border border-white/10 rounded-lg px-3.5 py-2.5 text-white placeholder-white/30 focus:border-accent/50 focus:shadow-md focus:shadow-accent/10 transition-all font-mono"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="bug-message" className="text-[10px] uppercase text-text-secondary tracking-wider font-semibold">Bug Details / Message</label>
            <textarea
              id="bug-message"
              name="message"
              required
              placeholder="Please describe the issue in detail..."
              disabled={isSubmitting}
              rows={4}
              className="w-full text-xs bg-black/30 border border-white/10 rounded-lg px-3.5 py-2.5 text-white placeholder-white/30 focus:border-accent/50 focus:shadow-md focus:shadow-accent/10 transition-all resize-none font-mono"
            />
          </div>

          {/* Result / Status Message */}
          {statusType !== "idle" && (
            <div className={`flex items-start gap-2.5 p-3 rounded-lg border text-xs leading-normal ${
              statusType === "loading" 
                ? "bg-white/5 border-white/10 text-white/80"
                : statusType === "success"
                ? "bg-emerald-500/10 border-emerald-500/20 text-emerald-400"
                : "bg-rose-500/10 border-rose-500/20 text-rose-400"
            }`}>
              {statusType === "loading" && (
                <div className="w-4 h-4 rounded-full border-2 border-white/20 border-t-white animate-spin shrink-0 mt-0.5" />
              )}
              {statusType === "success" && (
                <CheckCircle className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              )}
              {statusType === "error" && (
                <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
              )}
              <span className="font-mono">{result}</span>
            </div>
          )}

          {/* Submit Button */}
          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full mt-2 bg-gradient-to-r from-accent to-amber-500 text-black font-bold uppercase tracking-wider text-xs py-3 rounded-lg shadow-lg shadow-accent/15 hover:scale-[1.01] hover:shadow-accent/25 active:scale-[0.99] disabled:opacity-50 disabled:scale-100 disabled:cursor-not-allowed transition-all duration-150 cursor-pointer"
          >
            {isSubmitting ? "Submitting..." : "Submit Form"}
          </button>
        </form>
      </div>
    </div>
  );
}
