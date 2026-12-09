import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Unmute1 Holiday Conversation",
  description:
    "Type or speak, hear the reply, watch fingerspelling animate, and cross the English–Spanish barrier live.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className="min-h-dvh bg-stone-50 text-stone-900 antialiased">
        {children}
      </body>
    </html>
  );
}
