import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Racer Expense Flow - Reimbursement Portal",
  description:
    "Receipt uploads, remittance addresses, Wispr Flow voice dictation, and Brevo mail/SMS alerts.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
