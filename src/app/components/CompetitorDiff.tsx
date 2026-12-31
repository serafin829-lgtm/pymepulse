"use client";

import React, { useState } from "react";
import { CompetitorComparison, Locale, SmbVertical } from "@/lib/types";
import { UI_COPY } from "@/lib/i18n";
import { ArrowRightLeft, Loader2, ShieldCheck, AlertTriangle } from "lucide-react";

interface CompetitorDiffProps {
  locale: Locale;
  primaryUrl: string;
  vertical: SmbVertical;
}

export function CompetitorDiff({ locale, primaryUrl, vertical }: CompetitorDiffProps) {
  const t = UI_COPY[locale];
  const [compUrl, setCompUrl] = useState("https://competitor.example");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<CompetitorComparison | null>(null);

  const runDiff = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/compare", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ primaryUrl, competitorUrl: compUrl, vertical }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Comparison failed");
      setResult(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="bg-[#111114] border border-white/[0.08] p-5">
        <h3 className="text-sm font-medium text-[#F4F4F5] flex items-center gap-2">
          <ArrowRightLeft className="w-4 h-4 text-emerald-400" />
          {t.compareTitle}
        </h3>
        <p className="text-xs text-[#71717A] mt-0.5 mb-4">{t.compareSubtitle}</p>

        <form onSubmit={runDiff} className="flex flex-col sm:flex-row gap-2.5">
          <input
            type="text"
            value={compUrl}
            onChange={(e) => setCompUrl(e.target.value)}
            placeholder={t.competitorPlaceholder}
            className="flex-1 bg-[#09090B] border border-white/[0.12] px-3 py-2 text-sm font-mono text-[#F4F4F5] placeholder:text-[#52525B] focus:outline-none focus:border-emerald-500/60"
          />
          <button
            type="submit"
            disabled={loading}
            className="px-4 py-2 text-xs font-medium bg-[#F4F4F5] text-[#09090B] hover:bg-emerald-400 transition-colors disabled:opacity-50 inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            {loading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            {loading ? t.comparingBtn : t.compareBtn}
          </button>
        </form>
        {error && <p className="text-xs text-red-400 mt-2">{error}</p>}
      </div>

      {result && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {[
              { label: locale === "es" ? "Tu Web" : "Your Site", data: result.primary },
              { label: locale === "es" ? "Competidor" : "Competitor", data: result.competitor },
            ].map((side) => (
              <div key={side.label} className="bg-[#111114] border border-white/[0.08] p-4">
                <div className="flex items-center justify-between mb-3">
                  <div>
                    <div className="text-[10px] uppercase tracking-[0.1em] text-[#71717A]">{side.label}</div>
                    <div className="font-mono text-sm text-[#F4F4F5]">{side.data.hostname}</div>
                  </div>
                  <div className="font-mono text-2xl font-semibold tabular-nums text-[#F4F4F5]">
                    {side.data.scores.overall}
                    <span className="text-xs text-[#71717A]">/100</span>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2 text-xs font-mono tabular-nums pt-3 border-t border-white/[0.08]">
                  <div className="flex justify-between"><span className="text-[#71717A]">Perf</span><span>{side.data.scores.performance}</span></div>
                  <div className="flex justify-between"><span className="text-[#71717A]">SEO</span><span>{side.data.scores.seo}</span></div>
                  <div className="flex justify-between"><span className="text-[#71717A]">Conv</span><span>{side.data.scores.conversion}</span></div>
                  <div className="flex justify-between"><span className="text-[#71717A]">GDPR</span><span>{side.data.scores.compliance}</span></div>
                </div>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-[#111114] border border-white/[0.08] p-4">
              <div className="text-xs font-medium text-emerald-400 flex items-center gap-1.5 mb-2.5">
                <ShieldCheck className="w-4 h-4" />
                {locale === "es" ? "Tus Ventajas" : "Your Advantages"}
              </div>
              <ul className="space-y-1.5 text-xs text-[#D4D4D8]">
                {(locale === "es" ? result.winningAdvantagesEs : result.winningAdvantagesEn).map((adv, i) => (
                  <li key={i} className="flex gap-2"><span className="text-emerald-400">+</span>{adv}</li>
                ))}
                {result.winningAdvantagesEn.length === 0 && (
                  <li className="text-[#71717A]">{locale === "es" ? "Sin ventajas claras aún." : "No clear lead yet."}</li>
                )}
              </ul>
            </div>

            <div className="bg-[#111114] border border-white/[0.08] p-4">
              <div className="text-xs font-medium text-amber-400 flex items-center gap-1.5 mb-2.5">
                <AlertTriangle className="w-4 h-4" />
                {locale === "es" ? "Brechas a Cerrar" : "Gaps to Close"}
              </div>
              <ul className="space-y-1.5 text-xs text-[#D4D4D8]">
                {(locale === "es" ? result.gapsToCloseEs : result.gapsToCloseEn).map((gap, i) => (
                  <li key={i} className="flex gap-2"><span className="text-amber-400">!</span>{gap}</li>
                ))}
                {result.gapsToCloseEn.length === 0 && (
                  <li className="text-[#71717A]">{locale === "es" ? "Superas al competidor en todos los bloques clave." : "You lead this competitor across all key signals."}</li>
                )}
              </ul>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
