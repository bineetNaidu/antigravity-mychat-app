"use client";

import { Check, X } from "lucide-react";

interface ToastProps {
  message: string;
  type: "success" | "error";
}

export default function Toast({ message, type }: ToastProps) {
  return (
    <div className="absolute top-6 left-1/2 -translate-x-1/2 z-[100] glass-panel px-5 py-3 rounded-2xl border border-white/10 shadow-2xl flex items-center gap-3 animate-bounce">
      {type === "success" ? (
        <Check className="w-4 h-4 text-emerald-400" />
      ) : (
        <X className="w-4 h-4 text-rose-400" />
      )}
      <span className="text-xs font-semibold text-slate-200">{message}</span>
    </div>
  );
}
