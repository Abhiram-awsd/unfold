import type { Metadata } from "next";
import { ClerkShell } from "@/app/components/ClerkShell";
import "./editor.css";

export const metadata: Metadata = { title: "Edit on page", robots: { index: false } };

export default function EditorLayout({ children }: LayoutProps<"/editor">) {
  // Clerk keeps the session renewed while editing (saves are server actions that need it).
  return <ClerkShell>{children}</ClerkShell>;
}
