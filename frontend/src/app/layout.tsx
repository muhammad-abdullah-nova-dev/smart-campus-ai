import type { Metadata } from "next";
import React from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: "Smart Campus — AI Decision Support & Operations",
  description: "Refined campus operations and explainable AI decision-support workspace.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="tabular-nums">
        {children}
      </body>
    </html>
  );
}
