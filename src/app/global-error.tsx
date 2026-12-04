"use client";

/**
 * Root-level error boundary. When a client-side exception escapes the app
 * (the raw "Application error" page), this branded recovery screen renders
 * instead, offering a reload and a cache-purge recovery path.
 */

import React from "react";
import ErrorRecoveryCard from "@/components/krishimitra/error-recovery";

export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="kn">
      <body
        style={{
          fontFamily: "system-ui, -apple-system, sans-serif",
          margin: 0,
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "linear-gradient(180deg,#0c3b2e 0%,#12503a 55%,#3f6212 100%)",
          padding: "1rem",
        }}
      >
        <ErrorRecoveryCard error={error} reset={reset} />
      </body>
    </html>
  );
}
