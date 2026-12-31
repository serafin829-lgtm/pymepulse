"use client";

import React, { useState } from "react";
import { CodePatch, Locale } from "@/lib/types";
import { UI_COPY } from "@/lib/i18n";
import { Check, Copy, Code2 } from "lucide-react";

interface CodePatchPanelProps {
  locale: Locale;
  patches: CodePatch[];
}

export function CodePatchPanel({ locale, patches }: CodePatchPanelProps) {
  const t = UI_COPY[locale];
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const handleCopy = async (patch: CodePatch) => {
    try {
      await navigator.clipboard.writeText(patch.code);
      setCopiedId(patch.id);
      setTimeout(() => setCopiedId(null), 1800);
    } catch {
      // Fallback ignored
    }
  };

  if (patches.length === 0) {
    return (
      <div className="bg-[#111114] border border-white/[0.08] p-8 text-center text-sm text-[#A1A1AA]">
        {locale === "es"
          ? "No se necesitan parches críticos: tu web ya supera todos los controles técnicos clave."
          : "No critical code patches needed—your site passes all core technical & compliance checks."}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {patches.map((patch) => (
        <div key={patch.id} className="bg-[#111114] border border-white/[0.08]">
          <div className="px-4 py-3 border-b border-white/[0.08] flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <Code2 className="w-4 h-4 text-emerald-400" />
                <h4 className="text-sm font-medium text-[#F4F4F5]">
                  {locale === "es" ? patch.titleEs : patch.titleEn}
                </h4>
                <span className="font-mono text-[10px] px-1.5 py-0.5 bg-white/[0.06] text-[#A1A1AA]">
                  {patch.targetFile}
                </span>
              </div>
              <p className="text-xs text-[#71717A] mt-0.5">
                {locale === "es" ? patch.reasonEs : patch.reasonEn}
              </p>
            </div>
            <button
              type="button"
              onClick={() => handleCopy(patch)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-[#18181C] hover:bg-[#222228] border border-white/[0.12] text-[#F4F4F5] transition-colors cursor-pointer"
            >
              {copiedId === patch.id ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                  <span className="text-emerald-400">{t.copied}</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5 text-[#A1A1AA]" />
                  <span>{t.copyCode}</span>
                </>
              )}
            </button>
          </div>
          <pre className="p-4 overflow-x-auto text-xs font-mono leading-relaxed text-[#D4D4D8] bg-[#0C0C0E]">
            <code>{patch.code}</code>
          </pre>
        </div>
      ))}
    </div>
  );
}
