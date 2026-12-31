"use client";

import React from "react";
import { ActionPlanItem, Locale } from "@/lib/types";
import { UI_COPY } from "@/lib/i18n";
import { Check, Clock, ArrowRight } from "lucide-react";

interface ActionPlanBoardProps {
  locale: Locale;
  currentScore: number;
  items: ActionPlanItem[];
  completedIds: Set<string>;
  onToggle: (id: string) => void;
}

export function ActionPlanBoard({
  locale,
  currentScore,
  items,
  completedIds,
  onToggle,
}: ActionPlanBoardProps) {
  const t = UI_COPY[locale];
  const recoveredEur = items
    .filter((i) => completedIds.has(i.id))
    .reduce((sum, i) => sum + i.estimatedMonthlyRecoveryEur, 0);
  const totalEur = items.reduce((sum, i) => sum + i.estimatedMonthlyRecoveryEur, 0) || 1;
  const pct = Math.round((completedIds.size / Math.max(1, items.length)) * 100);
  const maxGain = Math.max(0, 98 - currentScore);
  const projectedScore = Math.min(98, currentScore + Math.round((maxGain * pct) / 100));

  const fmt = (n: number) => n.toLocaleString(locale === "es" ? "es-ES" : "en-US");

  return (
    <div className="space-y-4">
      <div className="bg-[#111114] border border-white/[0.08] p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex-1">
          <div className="flex items-center justify-between text-xs mb-1.5">
            <span className="text-[#A1A1AA] font-medium">
              {completedIds.size}/{items.length} {t.completedLabel} ({pct}%)
            </span>
            <span className="font-mono text-emerald-400 tabular-nums">
              +€{fmt(recoveredEur)} / €{fmt(totalEur)} {locale === "es" ? "recuperado/mes" : "recovered/mo"}
            </span>
          </div>
          <div className="h-1.5 bg-white/[0.06] overflow-hidden">
            <div
              className="h-full bg-emerald-500 transition-all duration-300"
              style={{ width: `${pct}%` }}
            />
          </div>
        </div>

        <div className="flex items-center gap-3 px-3.5 py-2 bg-[#09090B] border border-white/[0.08] shrink-0">
          <div className="text-[10px] uppercase tracking-[0.08em] text-[#71717A]">
            {locale === "es" ? "Score Proyectado" : "Projected Score"}
          </div>
          <div className="flex items-center gap-1.5 font-mono text-sm font-semibold tabular-nums">
            <span className="text-[#A1A1AA]">{currentScore}</span>
            <ArrowRight className="w-3.5 h-3.5 text-emerald-400" />
            <span className="text-emerald-400">{projectedScore}</span>
          </div>
        </div>
      </div>

      <div className="space-y-2.5">
        {items.map((item) => {
          const done = completedIds.has(item.id);
          const steps = locale === "es" ? item.stepsEs : item.stepsEn;
          const title = locale === "es" ? item.titleEs : item.titleEn;

          return (
            <div
              key={item.id}
              onClick={() => onToggle(item.id)}
              className={`cursor-pointer border p-4 transition-colors duration-150 ${
                done
                  ? "bg-[#111114]/60 border-emerald-500/30"
                  : "bg-[#111114] border-white/[0.08] hover:border-white/[0.16] hover:bg-[#151519]"
              }`}
            >
              <div className="flex items-start gap-3.5">
                <button
                  type="button"
                  aria-label="Toggle task"
                  className={`mt-0.5 w-4 h-4 shrink-0 border flex items-center justify-center transition-colors ${
                    done
                      ? "bg-emerald-500 border-emerald-500 text-[#09090B]"
                      : "border-white/25 bg-transparent"
                  }`}
                >
                  {done && <Check className="w-3 h-3 stroke-[3]" />}
                </button>

                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2 mb-1">
                    <span className="font-mono text-[10px] uppercase tracking-[0.08em] px-1.5 py-0.5 bg-white/[0.06] text-[#A1A1AA]">
                      {t.weekLabel} {item.week}
                    </span>
                    <span
                      className={`font-mono text-[10px] px-1.5 py-0.5 border ${
                        item.priority === "P0"
                          ? "bg-red-500/10 text-red-400 border-red-500/20"
                          : item.priority === "P1"
                            ? "bg-amber-500/10 text-amber-400 border-amber-500/20"
                            : "bg-white/[0.04] text-[#A1A1AA] border-white/[0.08]"
                      }`}
                    >
                      {item.priority}
                    </span>
                    <span className="font-mono text-[11px] text-[#71717A] flex items-center gap-1 tabular-nums">
                      <Clock className="w-3 h-3" /> {item.effortMinutes}m
                    </span>
                    <span className="ml-auto font-mono text-xs text-emerald-400 tabular-nums">
                      +€{fmt(item.estimatedMonthlyRecoveryEur)}/mo
                    </span>
                  </div>

                  <h4
                    className={`text-sm font-medium ${
                      done ? "line-through text-[#71717A]" : "text-[#F4F4F5]"
                    }`}
                  >
                    {title}
                  </h4>

                  <ul className="mt-2 space-y-1">
                    {steps.map((s, idx) => (
                      <li key={idx} className="text-xs text-[#A1A1AA] flex items-start gap-2">
                        <span className="text-[#52525B] font-mono select-none">→</span>
                        <span>{s}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
