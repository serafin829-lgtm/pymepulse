import { AuditSignal, CodePatch, ExtractedSiteMeta, SmbVertical } from "./types";

const SCHEMA_TYPE_MAP: Record<SmbVertical, string> = {
  home_services: "HomeAndConstructionBusiness",
  clinic: "MedicalClinic",
  hospitality: "Restaurant",
  local_retail: "LocalBusiness",
  b2b_services: "ProfessionalService",
};

export function generateCodePatches(
  url: string,
  hostname: string,
  vertical: SmbVertical,
  meta: ExtractedSiteMeta,
  signals: AuditSignal[]
): CodePatch[] {
  const patches: CodePatch[] = [];
  const failedIds = new Set(signals.filter((s) => s.severity !== "pass").map((s) => s.id));
  const brandName = (meta.title || hostname).split(/[|\-–—]/)[0].trim() || hostname;
  const phone = meta.detectedPhones[0] || "+34 600 000 000";
  const cleanPhone = phone.replace(/[^\d+]/g, "");

  if (failedIds.has("seo-schema")) {
    const schemaObj = {
      "@context": "https://schema.org",
      "@type": SCHEMA_TYPE_MAP[vertical],
      name: brandName,
      url,
      telephone: phone,
      priceRange: "€€",
      areaServed: { "@type": "City", name: "Madrid" },
      openingHoursSpecification: [
        {
          "@type": "OpeningHoursSpecification",
          dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"],
          opens: "09:00",
          closes: "19:00",
        },
      ],
    };

    patches.push({
      id: "patch-jsonld",
      titleEn: "LocalBusiness JSON-LD Rich Schema",
      titleEs: "Schema JSON-LD de Negocio Local",
      targetFile: "index.html / app/layout.tsx <head>",
      language: "json",
      reasonEn: "Makes the business name, phone, service area and opening hours machine-readable for search engines and online maps.",
      reasonEs: "Hace que el nombre, teléfono, zona de servicio y horario sean legibles para buscadores y mapas online.",
      code: "<script type=\"application/ld+json\">\n" + JSON.stringify(schemaObj, null, 2) + "\n</script>",
    });
  }

  if (failedIds.has("seo-title") || failedIds.has("seo-desc") || failedIds.has("seo-og") || failedIds.has("seo-viewport")) {
    const suggestedTitle = brandName + " | Local Specialists · Free Quote";
    const suggestedDesc = brandName + ": trusted local service with fast response, transparent pricing, and direct messaging or phone booking. Request your free quote today.";
    patches.push({
      id: "patch-meta",
      titleEn: "High-CTR SEO, Viewport & Open Graph Head Tags",
      titleEs: "Etiquetas SEO, Viewport y Open Graph de Alto CTR",
      targetFile: "index.html <head>",
      language: "html",
      reasonEn: "Fixes mobile scaling, search snippet truncation, and link previews in messaging apps and social networks.",
      reasonEs: "Corrige el escalado móvil, el fragmento en buscadores y la vista previa al compartir en apps de mensajería.",
      code: [
        '<meta name="viewport" content="width=device-width, initial-scale=1" />',
        "<title>" + suggestedTitle + "</title>",
        '<meta name="description" content="' + suggestedDesc + '" />',
        '<link rel="canonical" href="' + url + '" />',
        '<meta property="og:type" content="website" />',
        '<meta property="og:url" content="' + url + '" />',
        '<meta property="og:title" content="' + suggestedTitle + '" />',
        '<meta property="og:description" content="' + suggestedDesc + '" />',
      ].join("\n"),
    });
  }

  if (failedIds.has("conv-whatsapp") || failedIds.has("conv-phone")) {
    const msg = encodeURIComponent("Hello, I would like to request information.");
    patches.push({
      id: "patch-cta",
      titleEn: "Zero-JS Sticky Mobile Call & Messaging Bar",
      titleEs: "Barra Móvil Fija de Llamada y Mensajería (0 JS)",
      targetFile: "footer.html / layout.tsx",
      language: "html",
      reasonEn: "One-tap call and messaging buttons keep the contact option visible on mobile, so visitors can reach the business without searching for it.",
      reasonEs: "Los botones de llamada y mensajería en un toque mantienen el contacto visible en el móvil, sin que el visitante tenga que buscarlo.",
      code: [
        '<div style="position:fixed;bottom:16px;right:16px;display:flex;gap:8px;z-index:9999;font-family:system-ui,sans-serif">',
        '  <a href="tel:' + cleanPhone + '" style="background:#111114;color:#fff;padding:10px 16px;border-radius:6px;text-decoration:none;font-weight:600;border:1px solid rgba(255,255,255,.15)">Call Now</a>',
        '  <a href="sms:' + cleanPhone + '?body=' + msg + '" style="background:#10B981;color:#052e16;padding:10px 16px;border-radius:6px;text-decoration:none;font-weight:700">Message</a>',
        '</div>',
      ].join("\n"),
    });
  }

  if (failedIds.has("perf-security")) {
    patches.push({
      id: "patch-headers",
      titleEn: "AWS Amplify / Next.js Security Headers",
      titleEs: "Cabeceras de Seguridad para AWS Amplify / Next.js",
      targetFile: "next.config.ts",
      language: "http",
      reasonEn: "Adds HSTS, clickjacking protection, and MIME sniffing guards with no extra client-side code.",
      reasonEs: "Añade HSTS, protección anti-clickjacking y bloqueo de MIME-sniffing sin código adicional en el navegador.",
      code: "// next.config.ts\nimport type { NextConfig } from \"next\";\n\nconst nextConfig: NextConfig = {\n  async headers() {\n    return [\n          {\n            source: \"/(.*)\",\n            headers: [\n              { key: \"Strict-Transport-Security\", value: \"max-age=63072000; includeSubDomains\" },\n              { key: \"X-Frame-Options\", value: \"SAMEORIGIN\" },\n              { key: \"X-Content-Type-Options\", value: \"nosniff\" },\n              { key: \"Referrer-Policy\", value: \"strict-origin-when-cross-origin\" },\n            ],\n          },\n        ];\n  },\n};\n\nexport default nextConfig;\n",
    });
  }

  if (failedIds.has("comp-legal") || failedIds.has("comp-privacy") || failedIds.has("comp-cookies")) {
    patches.push({
      id: "patch-legal",
      titleEn: "EU GDPR & Spain LSSI-CE Compliant Footer Links",
      titleEs: "Pie Legal Obligatorio RGPD y LSSI-CE (España/UE)",
      targetFile: "footer.html",
      language: "html",
      reasonEn: "Prevents AEPD fines (up to €30,000 for missing LSSI-CE legal notice or GDPR privacy disclosure).",
      reasonEs: "Evita sanciones de la AEPD por ausencia de Aviso Legal (LSSI-CE), Política de Privacidad o Cookies.",
      code: [
        '<footer aria-label="Legal" style="display:flex;flex-wrap:wrap;gap:16px;font-size:13px;color:#71717A;padding:20px 0;border-top:1px solid rgba(255,255,255,0.08)">',
        '  <a href="/aviso-legal" rel="nofollow">Aviso Legal (LSSI-CE)</a>',
        '  <a href="/politica-de-privacidad" rel="nofollow">Política de Privacidad (RGPD)</a>',
        '  <a href="/politica-de-cookies" rel="nofollow">Política de Cookies</a>',
        '</footer>',
      ].join("\n"),
    });
  }

  return patches;
}