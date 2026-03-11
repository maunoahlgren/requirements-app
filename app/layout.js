import "./globals.css";

export const metadata = {
  title: "Requirements Studio",
  description: "AI-assisted software requirements drafting with Jira sync.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}

