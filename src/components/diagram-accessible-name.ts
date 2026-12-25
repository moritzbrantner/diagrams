import type * as React from "react";

/** The label itself when it is plain text, otherwise the fallback. */
export function getReactNodeAccessibleName(value: React.ReactNode, fallback: string) {
  return typeof value === "string" || typeof value === "number" ? String(value) : fallback;
}
