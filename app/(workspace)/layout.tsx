"use client";

import Shell from "@/components/Shell";

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <Shell>{children}</Shell>;
}
