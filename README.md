# 🛠️ Maverick PDF Toolkit

Maverick PDF Toolkit is a modern, premium, **privacy-first local PDF utility suite**. It allows you to perform advanced operations like merging, splitting, compressing, converting, and protecting PDFs without uploading a single file to any external server. Every operation runs **100% client-side** inside your web browser tab using WebAssembly and client-side JavaScript, ensuring total document isolation and data privacy.

Additionally, Maverick PDF features **Maverick AI**, a natural-language PDF assistant that runs completely offline on your device (via local Ollama or in-browser WebGPU) to help you manipulate your documents using plain English commands.

---

## ✨ Features

- **🔒 100% Privacy-First Architecture**: Your documents never leave your computer. Every operation occurs locally in your browser's RAM sandbox.
- **⚡ Offline Capability**: Once cached, all core operations work completely offline. No Wi-Fi or internet connection is required.
- **📄 Core PDF Utilities**:
  - **Merge PDFs**: Combine multiple documents in any sequence.
  - **Split PDF**: Extract specific pages or split them into multiple files.
  - **Compress PDF**: Optimize and reduce document size locally.
  - **Protect & Unlock**: Secure documents with client-side passwords or remove restrictions.
  - **PDF ⇆ Images**: Convert PDF pages to high-quality PNG images or compile images into a single PDF.
- **🤖 Maverick AI (Natural Language Assistant)**:
  - Command your PDFs using conversational inputs like _"Merge the first two files"_ or _"Remove page 3 from document 1"_.
  - **Dual Backend Support**:
    - **Ollama Backend**: Connects to a locally running Ollama server on your machine for maximum model quality and speed.
    - **In-Browser WebLLM**: Runs a language model directly in your browser tab using WebGPU.

## 🛠️ Technology Stack

- **Framework**: [Next.js](https://nextjs.org/) (App Router, Client & Server Components)
- **Library**: [React 19](https://react.dev/)
- **Styling**: [Tailwind CSS v4](https://tailwindcss.com/) & Vanilla CSS variables
- **Animations**: [Framer Motion](https://www.framer.com/motion/)
- **PDF Manipulation**: [pdf-lib](https://pdf-lib.js.org/) & [pdfjs-dist](https://mozilla.github.io/pdf.js/)
- **In-Browser AI**: [@mlc-ai/web-llm](https://webllm.mlc.ai/)

---

<p align="center">
  ⚡ <strong>Maverick PDF Toolkit</strong> • Built with absolute privacy and 100% local execution at its core.
</p>
