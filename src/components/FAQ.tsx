"use client";

import React, { useState } from "react";
import { ChevronDown, HelpCircle } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

interface FAQItem {
  question: string;
  answer: string;
}

export const FAQ = () => {
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  const faqData: FAQItem[] = [
    {
      question: "Does Maverick PDF upload my files?",
      answer: "Absolutely not. Maverick PDF is built on a privacy-first sandbox architecture. All file readings, renderings, compressions, conversions, and modifications happen completely inside your web browser using client-side JavaScript. No file is ever sent to any external server."
    },
    {
      question: "Can anyone access my PDFs?",
      answer: "No. Since your documents never leave your computer, no one can access them. There is no cloud database storing your PDFs, meaning there is zero risk of data leaks, hack exposures, or server inspection."
    },
    {
      question: "Does the toolkit work offline?",
      answer: "Yes! Once you visit Maverick PDF, the required assets are cached in your browser. You can turn off your Wi-Fi, go completely offline, and all core features (merging, splitting, rotating, protecting) will continue to work perfectly."
    },
    {
      question: "What browsers are supported?",
      answer: "Any modern browser that supports HTML5, Canvas, and WebAssembly is supported. This includes Google Chrome, Apple Safari, Mozilla Firefox, Microsoft Edge, and modern mobile browsers."
    },
    {
      question: "Is there a file size limit?",
      answer: "I do not enforce any artificial file size limits because I do not pay for server processing power. The only limit is your machine's physical hardware memory (RAM). Most standard machines can comfortably process PDFs up to 100MB+ directly in the browser."
    },
    {
      question: "How secure is local browser processing?",
      answer: "It is the gold standard for document privacy. By executing code locally, you completely remove the server as a vector of vulnerability. It is ideal for medical records, financial statements, legal contracts, and personal identity documents."
    }
  ];

  const toggleFAQ = (index: number) => {
    setOpenIndex(openIndex === index ? null : index);
  };

  return (
    <section id="faq" className="py-24 bg-transparent relative z-10">
      <div className="max-w-[800px] mx-auto px-4 md:px-8">
        
        {/* Title */}
        <div className="text-center mb-16">
          <div className="w-10 h-10 rounded-lg bg-accent/10 flex items-center justify-center text-accent mx-auto mb-4">
            <HelpCircle className="w-5 h-5" />
          </div>
          <h2 className="font-mono text-lg md:text-xl font-bold text-white mb-2">
            FREQUENTLY ASKED QUESTIONS
          </h2>
          <p className="text-text-secondary text-xs">
            Everything you need to know about my browser-powered PDF tools.
          </p>
        </div>

        {/* FAQ Accordion */}
        <div className="space-y-4">
          {faqData.map((faq, index) => {
            const isOpen = openIndex === index;
            return (
              <div
                key={index}
                className="rounded-2xl bg-card border border-white/5 overflow-hidden transition-colors hover:border-white/10"
              >
                <button
                  onClick={() => toggleFAQ(index)}
                  className="w-full flex items-center justify-between p-5 text-left text-white font-mono text-sm font-bold uppercase tracking-wide cursor-pointer focus:outline-none"
                >
                  <span>{faq.question}</span>
                  <ChevronDown
                    className={`w-4 h-4 text-text-secondary transition-transform duration-300 ${
                      isOpen ? "rotate-180 text-accent" : ""
                    }`}
                  />
                </button>
                
                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.25, ease: "easeInOut" }}
                    >
                      <div className="px-5 pb-5 text-xs text-text-secondary leading-relaxed border-t border-white/5 pt-3 font-sans">
                        {faq.answer}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>

      </div>
    </section>
  );
};
