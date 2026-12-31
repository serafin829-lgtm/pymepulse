"use client";

import React from "react";
import { Locale } from "@/lib/types";
import { UI_COPY } from "@/lib/i18n";
import { TrendingDown, ArrowUpRight } from "lucide-react";

interface RevenueSimulatorProps {
  locale: Locale;
  visitors: number;
  ticketEur: number;
  baselineConversionRate: number;
  leakPct: number;
  onVisitorsChange: (v: number) => void;
  onTicketChange: (v: number) => void;
}

export function RevenueSimulator({
  locale,
  visitors,
  ticketEur,
  baselineConversionRate,
  leakPct,
  onVisitorsChange,
  onTicketChange,
}: RevenueSimulatorProps) {
  const t = UI_COPY[locale];
  const potentialLeads = visitors * baselineConversionRate;
  const lostLeads = Math.max(1, Math.round(potentialLeads * (leakPct / 100)));
  const monthlyLeak = Math.round(lostLeads * ticketEur * 0.35);
  const annualLeak = monthlyLeak * 12;

  const fmt = (n: number) =>
    n.toLocaleString(locale === "es" ? "es-ES" : "en-US");

  return (
    <div className="bg-[#111114] border border-white/[0.08] p-5">
      <div className="flex items-start justify-between gap-4 mb-4">
        <div>
          <h3 className="text-sm font-medium text-[#F4F4F5] flex items-center gap-2">
            <TrendingDown className="w-4 h-4 text-amber-400" />
            {t.simTitle}
          </h3>
          <p className="text-xs text-[#71717A] mt-0.5">{t.simSubtitle}</p>
        </div>
        <span className="font-mono text-xs px-2 py-0.5 bg-red-500/10 text-red-400 border border-red-500/20 tabular-nums">
          -{leakPct}% conv.
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mb-5">
        <div>
          <div className="flex justify-between text-xs mb-2">
            <span className="text-[#A1A1AA]">{t.visitorsLabel}</span>
            <span className="font-mono text-[#F4F4F5] tabular-nums">{fmt(visitors)} / mo</span>
          </div>
          <input
            type="range"
            min={200}
            max={15000}
            step={100}
            value={visitors}
            onChange={(e) => onVisitorsChange(Number(e.target.value))}
            className="w-full"
          />
        </div>
        <div>
          <div className="flex justify-between text-xs mb-2">
            <span className="text-[#A1A1AA]">{t.ticketLabel}</span>
            <span className="font-mono text-[#F4F4F5] tabular-nums">€{fmt(ticketEur)}</span>
          </div>
          <input
            type="range"
            min={25}
            max={5000}
            step={25}
            value={ticketEur}
            onChange={(e) => onTicketChange(Number(e.target.value))}
            className="w-full"
          />
        </div>
      </div>

      <div className="grid grid-cols-3 gap-3 pt-4 border-t border-white/[0.08]">
        <div>
          <div className="text-[11px] uppercase tracking-[0.06em] text-[#71717A]">{t.lostLeads}</div>
          <div className="font-mono text-lg font-semibold text-[#F4F4F5] tabular-nums mt-0.5">
            {fmt(lostLeads)}
          </div>
        </div>
        <div>
          <div className="text-[11px] uppercase tracking-[0.06em] text-[#71717A]">{t.monthlyLeak}</div>
          <div className="font-mono text-lg font-semibold text-red-400 tabular-nums mt-0.5">
            €{fmt(monthlyLeak)}
          </div>
        </div>
        <div>
          <div className="text-[11px] uppercase tracking-[0.06em] text-[#71717A]">{t.annualLeak}</div>
          <div className="font-mono text-lg font-semibold text-amber-400 tabular-nums mt-0.5 flex items-center gap-1">
            €{fmt(annualLeak)}
            <ArrowUpRight className="w-3.5 h-3.5 text-amber-400/70" />
          </div>
        </div>
      </div>
    </div>
  );
}
