"use client";

import React, { useEffect } from "react";
import { Locale } from "@/lib/types";
import { X, Layers, Database, Shield, Zap } from "lucide-react";

interface ArchitectureModalProps {
  open: boolean;
  locale: Locale;
  onClose: () => void;
}

export function ArchitectureModal({ open, locale, onClose }: ArchitectureModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4" onClick={onClose}>
      <div
        className="bg-[#111114] border border-white/[0.14] max-w-2xl w-full p-6 max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between pb-4 border-b border-white/[0.08]">
          <div>
            <h2 className="text-base font-semibold text-[#F4F4F5]">
              {locale === "es" ? "Arquitectura Nativa AWS Amplify (Gen 3)" : "Native AWS Amplify (Gen 3) Architecture"}
            </h2>
            <p className="text-xs text-[#71717A] mt-0.5">
              {locale === "es"
                ? "Despliegue desde Git · Plan Basic Gratuito ($0/mes, dentro de sus límites)"
                : "Git-based deploy · Amplify Free Basic Plan ($0/month within allowances)"}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={locale === "es" ? "Cerrar" : "Close"}
            className="p-1.5 text-[#71717A] hover:text-[#F4F4F5] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 my-5">
          {[
            {
              icon: Zap,
              status: locale === "es" ? "En producción" : "Live",
              live: true,
              title: "Next.js 15 SSR on AWS Amplify",
              desc: "Server-side HTTP/DOM inspection route handlers (/api/audit, /api/compare) with protection against requests to private networks.",
            },
            {
              icon: Layers,
              status: locale === "es" ? "En producción" : "Live",
              live: true,
              title: "Private per-visitor history",
              desc: "An HttpOnly, Secure, SameSite cookie separates each visitor's audit history and saved 30-day plan progress.",
            },
            {
              icon: Database,
              status: locale === "es" ? "Planificado · sin conectar" : "Planned · not connected",
              live: false,
              title: locale === "es" ? "PostgreSQL 17 gestionado + RLS — PLANIFICADO" : "Managed PostgreSQL 17 + RLS — PLANNED",
              desc: locale === "es" ? "Planificado, sin conectar. La app publicada guarda los datos en el archivo JSON local." : "Planned, not connected. The live app stores data with the local JSON fallback.",
            },
            {
              icon: Shield,
              status: locale === "es" ? "Planificado · sin conectar" : "Planned · not connected",
              live: false,
              title: locale === "es" ? "Autenticación gestionada — PLANIFICADO" : "Managed authentication — PLANNED",
              desc: "Email and password sign-in is declared in amplify.jsonc for saved accounts. Audits work today without signing in.",
            },
          ].map((card) => (
            <div key={card.title} className={card.live ? "bg-[#09090B] border border-white/[0.08] p-3.5" : "bg-[#09090B] border border-amber-500/30 border-dashed p-3.5"}>
              <div className="flex items-center justify-between mb-2">
                <card.icon className={card.live ? "w-4 h-4 text-emerald-400" : "w-4 h-4 text-amber-400"} />
                <span
                  className={`font-mono text-[9px] uppercase tracking-[0.1em] px-1.5 py-0.5 border ${
                    card.live
                      ? "text-emerald-400 border-emerald-500/30 bg-emerald-500/10"
                      : "text-amber-400 border-amber-500/30 bg-amber-500/10"
                  }`}
                >
                  {card.status}
                </span>
              </div>
              <div className="text-xs font-medium text-[#F4F4F5]">{card.title}</div>
              <p className="text-[11px] text-[#A1A1AA] mt-1 leading-relaxed">{card.desc}</p>
            </div>
          ))}
        </div>

        <div className="bg-[#09090B] border border-white/[0.08] p-3.5 font-mono text-[11px] text-[#D4D4D8]">
          <div className="text-[#71717A] mb-1.5"># Deploy on AWS Amplify (Git push to main, or CLI)</div>
          <div>$ aws agent-toolkit add-skill --skill-name aws-amplify</div>
          <div>$ aws amplifygen3 deploy</div>
          <div>$ aws amplifygen3 deploy --env production</div>
        </div>
      </div>
    </div>
  );
}
