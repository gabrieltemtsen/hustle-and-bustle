"use client";

import { ConvexProvider, ConvexReactClient } from "convex/react";
import { ReactNode, useMemo } from "react";

export function ConvexClientProvider({ children }: { children: ReactNode }) {
  const url = process.env.NEXT_PUBLIC_CONVEX_URL;
  const client = useMemo(() => {
    if (!url) return null;
    return new ConvexReactClient(url);
  }, [url]);

  if (!client) {
    return (
      <>
        <div className="border-b border-[var(--hb-warning)]/40 bg-[var(--hb-warning)]/10 px-4 py-2 text-center text-xs text-[var(--hb-warning)]">
          Convex is not configured. Set NEXT_PUBLIC_CONVEX_URL in .env.local
          (run `npx convex dev`).
        </div>
        {children}
      </>
    );
  }

  return <ConvexProvider client={client}>{children}</ConvexProvider>;
}
