import React from "react";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { ToolWorkspace } from "@/components/ToolWorkspace";
import { toolsRegistry } from "@/utils/toolsRegistry";
import { notFound } from "next/navigation";
import { Metadata } from "next";

interface PageProps {
  params: Promise<{
    toolId: string;
  }>;
}

// Dynamic SEO metadata generation
export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const resolvedParams = await params;
  const tool = toolsRegistry.find((t) => t.id === resolvedParams.toolId);
  
  if (!tool) {
    return {
      title: "Tool Not Found | Maverick PDF",
    };
  }

  return {
    title: `${tool.name} | 100% Private, Browser PDF Tool`,
    description: `${tool.description} Process your files entirely on your local device. No uploads, absolute security.`,
  };
}

// Generate static routes at build-time for all 30 tools
export async function generateStaticParams() {
  return toolsRegistry.map((tool) => ({
    toolId: tool.id,
  }));
}

export default async function ToolPage({ params }: PageProps) {
  const resolvedParams = await params;
  const tool = toolsRegistry.find((t) => t.id === resolvedParams.toolId);

  if (!tool) {
    notFound();
  }

  return (
    <div className="relative min-h-screen flex flex-col dot-grid subtle-mesh select-none">
      {/* Sticky header navigation */}
      <Navbar />

      <main className="flex-grow pt-8 pb-16">
        {/* Render tool execution workspace */}
        <ToolWorkspace tool={tool} />
      </main>

      {/* Footer */}
      <Footer />
    </div>
  );
}
