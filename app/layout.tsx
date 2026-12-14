import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Bilhatestudyright — AI Workspace",
  description:
    "Bilhatestudyright AI Workspace: satu ruang kerja chatbot untuk belajar, menulis, berpikir, dan membangun sesuatu.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" data-theme="dark" suppressHydrationWarning>
      <head>
        <meta name="theme-color" content="#080808" />
      </head>
      <body>{children}</body>
    </html>
  );
}
