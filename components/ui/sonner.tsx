"use client";

import { Toaster as Sonner } from "sonner";

type ToasterProps = React.ComponentProps<typeof Sonner>;

const Toaster = ({ ...props }: ToasterProps) => {
  return (
    <Sonner
      theme="dark"
      className="toaster group"
      toastOptions={{
        classNames: {
          toast:
            "group toast group-[.toaster]:bg-[var(--hb-surface)] group-[.toaster]:text-[var(--hb-ink)] group-[.toaster]:border-[var(--hb-line)] group-[.toaster]:shadow-lg",
          description: "group-[.toast]:text-[var(--hb-muted)]",
          actionButton:
            "group-[.toast]:bg-[var(--hb-accent)] group-[.toast]:text-[var(--hb-bg)]",
          cancelButton:
            "group-[.toast]:bg-white/10 group-[.toast]:text-[var(--hb-ink)]",
        },
      }}
      {...props}
    />
  );
};

export { Toaster };
