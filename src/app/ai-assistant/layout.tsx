import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Maverick AI — Natural Language PDF Assistant",
  description:
    "Tell Maverick AI what to do with your PDFs in plain English. Merge, split, remove pages, watermark and more — all processed locally, zero uploads.",
};

export default function AiAssistantLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
