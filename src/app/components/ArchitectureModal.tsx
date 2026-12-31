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
                ? "Despliegue en 1 comando · Plan Basic Gratuito ($0/mes)"
                : "One-command deploy · Amplify Free Basic Plan ($0/month)"}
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
              title: "Next.js 15 SSR + Edge CDN",
              desc: "Server-side HTTP/DOM inspection route handlers (/api/audit, /api/compare) with protection against requests to private networks.",
            },
            {
              icon: Database,
              title: "Managed PostgreSQL 17 + RLS",
              desc: "SQL migrations and a private Data API accessed by signed server requests. Local development uses a JSON file.",
            },
            {
              icon: Shield,
              title: "Managed Better Auth",
              desc: "Email and password authentication is provisioned in amplify.jsonc. Audits are available without signing in.",
            },
            {
              icon: Layers,
              title: "Zero-Cost Monthly Profile",
              desc: "$0/month on the Amplify Basic plan, within its monthly allowances. No third-party paid APIs.",
            },
          ].map((card) => (
            <div key={card.title} className="bg-[#09090B] border border-white/[0.08] p-3.5">
              <card.icon className="w-4 h-4 text-emerald-400 mb-2" />
              <div className="text-xs font-medium text-[#F4F4F5]">{card.title}</div>
              <p className="text-[11px] text-[#A1A1AA] mt-1 leading-relaxed">{card.desc}</p>
            </div>
          ))}
        </div>

        <div className="bg-[#09090B] border border-white/[0.08] p-3.5 font-mono text-[11px] text-[#D4D4D8]">
          <div className="text-[#71717A] mb-1.5"># Deploy via AWS Agent Toolkit + Amplify Skill</div>
          <div>$ aws agent-toolkit add-skill --skill-name aws-amplify</div>
          <div>$ aws amplifygen3 deploy</div>
          <div>$ aws amplifygen3 deploy --env production</div>
        </div>
      </div>
    </div>
  );
}
