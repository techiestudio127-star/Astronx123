"use client";

/**
 * Segment-level error boundary: catches runtime errors inside the app while
 * keeping the root layout. Offers the same branded recovery actions.
 */

import React from "react";
import ErrorRecoveryCard from "@/components/krishimitra/error-recovery";

export default function AppError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div
      style={{
        minHeight: "60vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "1rem",
      }}
    >
      <ErrorRecoveryCard error={error} reset={reset} />
    </div>
  );
}
