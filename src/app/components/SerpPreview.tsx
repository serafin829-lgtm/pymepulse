"use client";

import React from "react";
import { AuditReport, Locale } from "@/lib/types";
import { Globe, Sparkles } from "lucide-react";

interface SerpPreviewProps {
  report: AuditReport;
  locale: Locale;
}

export function SerpPreview({ report, locale }: SerpPreviewProps) {
  const brandName = (report.meta.title || report.hostname).split(/[|\-–—]/)[0].trim() || report.hostname;
  const currentTitle = report.meta.title || (locale === "es" ? "(Sin etiqueta <title>)" : "(Missing <title> tag)");
  const currentDesc =
    report.meta.description ||
    (locale === "es"
      ? "Sin meta descripción configurada. Google mostrará texto aleatorio de tu web, reduciendo los clics locales."
      : "No meta description configured. Google auto-generates random text snippets, reducing local click-through rate.");

  const improvedTitle =
    locale === "es"
      ? `${brandName} | Especialistas Locales · Presupuesto Gratis`
      : `${brandName} | Local Specialists · Free Quote`;
  const improvedDesc =
    locale === "es"
      ? `${brandName}: atención rápida en tu zona, precios transparentes y contacto directo por WhatsApp o teléfono. Solicita presupuesto sin compromiso.`
      : `${brandName}: trusted local service with fast response, transparent pricing, and 1-tap WhatsApp or phone booking. Request your free quote today.`;

  return (
    <div className="bg-[#111114] border border-white/[0.08] p-5">
      <div className="flex items-center justify-between gap-2 mb-4">
        <h3 className="text-sm font-medium text-[#F4F4F5] flex items-center gap-2">
          <Globe className="w-4 h-4 text-[#A1A1AA]" />
          {locale === "es" ? "Vista previa en buscadores: Actual vs Optimizada" : "Search Snippet Preview: Live vs Optimized"}
        </h3>
        <span className="font-mono text-[10px] uppercase tracking-[0.08em] text-[#71717A]">
          SERP · CTR IMPACT
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-[#09090B] border border-white/[0.08] p-4">
          <div className="font-mono text-[10px] uppercase tracking-[0.08em] text-[#71717A] mb-2">
            {locale === "es" ? "Ahora (Detectado en vivo)" : "Current (Live DOM)"}
          </div>
          <div className="text-[11px] text-[#71717A] font-mono truncate">{report.url}</div>
          <div className="text-sm font-medium text-blue-400 mt-1 line-clamp-1">{currentTitle}</div>
          <p className="text-xs text-[#A1A1AA] mt-1 line-clamp-2 leading-relaxed">{currentDesc}</p>
        </div>

        <div className="bg-[#09090B] border border-emerald-500/25 p-4">
          <div className="font-mono text-[10px] uppercase tracking-[0.08em] text-emerald-400 mb-2 flex items-center gap-1.5">
            <Sparkles className="w-3 h-3" />
            {locale === "es" ? "Con Parche PymePulse (+18–30% CTR)" : "With PymePulse Patch (+18–30% CTR)"}
          </div>
          <div className="text-[11px] text-[#71717A] font-mono truncate">
            {report.url} › {locale === "es" ? "presupuesto" : "quote"}
          </div>
          <div className="text-sm font-medium text-blue-300 mt-1 line-clamp-1">{improvedTitle}</div>
          <p className="text-xs text-[#D4D4D8] mt-1 line-clamp-2 leading-relaxed">{improvedDesc}</p>
          <div className="mt-2 flex flex-wrap gap-2 text-[10px] font-mono text-emerald-400/90">
            <span>★ LocalBusiness JSON-LD</span>
            <span>·</span>
            <span>tel: & WhatsApp</span>
          </div>
        </div>
      </div>
    </div>
  );
}
