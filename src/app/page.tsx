"use client";

import dynamic from "next/dynamic";

const AppRoot = dynamic(() => import("@/components/krishimitra/app-root"), {
  ssr: false,
  loading: () => (
    <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-background">
      <div className="h-10 w-10 animate-spin rounded-full border-4 border-primary border-t-transparent" aria-hidden />
      <p className="text-sm text-muted-foreground">KrishiMitra AI</p>
    </div>
  ),
});

export default function Page() {
  return <AppRoot />;
}
