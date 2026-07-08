import "./globals.css";

export const metadata = {
  title: "InvoiceFlow",
  description: "Create, send, and track polished invoices in minutes."
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
