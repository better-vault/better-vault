import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

/** A compact status label using the app's semantic colour tokens. */
export function Badge({ variant = "muted", className, ...props }: ComponentProps<"span"> & {
  variant?: "success" | "warning" | "destructive" | "muted";
}) {
  const tone = {
    success: "bg-success/12 text-success",
    warning: "bg-warning/12 text-warning",
    destructive: "bg-destructive/12 text-destructive",
    muted: "bg-muted text-muted-foreground",
  }[variant];
  return <span className={cn("inline-flex rounded-lg px-2 py-0.5 text-xs font-medium", tone, className)} {...props} />;
}
