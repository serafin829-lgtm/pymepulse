import * as cheerio from "cheerio";
import { fetchPublicPage } from "./safe-fetch";
import crypto from "crypto";
import { VERTICAL_BENCHMARKS } from "./i18n";
import { generateCodePatches } from "./patch-generator";
import {
  ActionPlanItem,
  AuditReport,
  AuditSignal,
  CompetitorComparison,
  ExtractedSiteMeta,
  SmbVertical,
} from "./types";

const PRIVATE_HOST_PATTERNS = [
  /^localhost$/i,
  /^127\./,
  /^10\./,
  /^192\.168\./,
  /^169\.254\./,
  /^172\.(1[6-9]|2\d|3[0-1])\./,
  /^::1$/,
  /^fc00:/i,
  /^fe80:/i,
  /\.local$/i,
  /\.internal$/i,
];

export function normalizeAndValidateUrl(rawUrl: string): URL {
  const trimmed = rawUrl.trim();
  if (!trimmed) throw new Error("Please enter a website URL.");
  const withProtocol = /^https?:\/\//i.test(trimmed) ? trimmed : "https://" + trimmed;
  let parsed: URL;
  try {
    parsed = new URL(withProtocol);
  } catch {
    throw new Error("Invalid URL format. Example: https://example.com");
  }
  if (!["http:", "https:"].includes(parsed.protocol)) {
    throw new Error("Only http:// and https:// URLs are supported.");
  }
  if (!parsed.hostname.includes(".")) {
    throw new Error("Please enter a public domain name with a valid TLD (e.g. .com, .es).");
  }
  for (const rx of PRIVATE_HOST_PATTERNS) {
    if (rx.test(parsed.hostname)) {
      throw new Error("Private network and localhost URLs are blocked for security.");
    }
  }
  return parsed;
}

export function extractMetaFromHtml(
  html: string,
  finalUrl: string,
  httpStatus: number,
  ttfbMs: number,
  headers: Headers
): ExtractedSiteMeta {
  const $ = cheerio.load(html);
  const title = $("title").first().text().trim();
  const description = $('meta[name="description"]').attr("content")?.trim() || "";
  const h1Els = $("h1");
  const h1Text = h1Els.first().text().replace(/\s+/g, " ").trim();
  const bodyText = $("body").text().replace(/\s+/g, " ").trim();
  const wordCount = bodyText ? bodyText.split(" ").length : 0;

  const imgs = $("img");
  let imagesWithoutAlt = 0;
  imgs.each((_, el) => {
    const alt = $(el).attr("alt");
    if (!alt || !alt.trim()) imagesWithoutAlt += 1;
  });

  const hasViewport = Boolean($('meta[name="viewport"]').attr("content"));
  const hasHttps = finalUrl.startsWith("https://");
  const hasCanonical = Boolean($('link[rel="canonical"]').attr("href"));
  const hasOpenGraph = Boolean($('meta[property="og:title"]').attr("content"));

  const schemaTypes: string[] = [];
  $('script[type="application/ld+json"]').each((_, el) => {
    try {
      const parsed = JSON.parse($(el).text() || "{}");
      const items = Array.isArray(parsed)
        ? parsed
        : parsed["@graph"] && Array.isArray(parsed["@graph"])
          ? parsed["@graph"]
          : [parsed];
      for (const item of items) {
        if (item && item["@type"]) {
          const types = Array.isArray(item["@type"]) ? item["@type"] : [item["@type"]];
          schemaTypes.push(...types.map(String));
        }
      }
    } catch {
      // Ignore malformed JSON-LD blocks
    }
  });

  const localBusinessTypes = [
    "LocalBusiness",
    "Organization",
    "MedicalClinic",
    "Dentist",
    "Restaurant",
    "HomeAndConstructionBusiness",
    "ProfessionalService",
    "Store",
  ];
  const hasLocalBusinessSchema = schemaTypes.some((t) =>
    localBusinessTypes.some((lb) => t.toLowerCase().includes(lb.toLowerCase()))
  );

  const allHrefs = $("a")
    .map((_, el) => ($(el).attr("href") || "").toLowerCase())
    .get();
  const allLinkTexts = $("a")
    .map((_, el) => $(el).text().toLowerCase())
    .get()
    .join(" ");
  const fullTextLower = (bodyText + " " + allLinkTexts + " " + allHrefs.join(" ")).toLowerCase();

  const hasPhoneLink = allHrefs.some((h) => h.startsWith("tel:"));
  const hasWhatsAppLink = allHrefs.some(
    (h) => h.includes("wa.me") || h.includes("whatsapp.com") || h.startsWith("sms:") || h.includes("api.whatsapp.com")
  );
  const hasForm = $("form").length > 0;

  const hasLegalNotice = /aviso[-\s]?legal|legal[-\s]?notice|imprint|impressum|condiciones/i.test(fullTextLower);
  const hasPrivacyPolicy = /privacidad|privacy[-\s]?policy|rgpd|gdpr|protecci[oó]n de datos/i.test(fullTextLower);
  const hasCookieNotice = /cookies?|consentimiento|cookiebot|complianz|onetrust/i.test(fullTextLower);

  const phoneMatches = [...new Set((bodyText.match(/(?:\+34|0034)?[\s.-]?[6789]\d{2}[\s.-]?\d{3}[\s.-]?\d{3}/g) || []).map((p) => p.trim()))].slice(0, 3);
  const emailMatches = [...new Set((bodyText.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g) || []).map((e) => e.toLowerCase()))].slice(0, 3);

  return {
    title,
    description,
    h1Count: h1Els.length,
    h1Text,
    wordCount,
    imageCount: imgs.length,
    imagesWithoutAlt,
    hasViewport,
    hasHttps,
    hasCanonical,
    hasOpenGraph,
    hasLocalBusinessSchema,
    schemaTypes: [...new Set(schemaTypes)],
    hasPhoneLink,
    hasWhatsAppLink,
    hasForm,
    hasLegalNotice,
    hasPrivacyPolicy,
    hasCookieNotice,
    securityHeaders: {
      hsts: Boolean(headers.get("strict-transport-security")),
      xFrameOptions: Boolean(headers.get("x-frame-options")),
      contentTypeOptions: Boolean(headers.get("x-content-type-options")),
      csp: Boolean(headers.get("content-security-policy")),
    },
    httpStatus,
    ttfbMs: Math.round(ttfbMs),
    htmlSizeKb: Math.round((Buffer.byteLength(html, "utf8") / 1024) * 10) / 10,
    detectedPhones: phoneMatches,
    detectedEmails: emailMatches,
  };
}

function evaluateSignals(meta: ExtractedSiteMeta): {
  signals: AuditSignal[];
  scores: { overall: number; performance: number; seo: number; conversion: number; compliance: number };
} {
  const signals: AuditSignal[] = [];

  let perf = 100;
  if (!meta.hasHttps) {
    perf -= 35;
    signals.push({
      id: "perf-https",
      pillar: "performance",
      severity: "critical",
      titleEn: "No HTTPS encryption detected",
      titleEs: "Web sin cifrado HTTPS",
      evidence: "Protocol is plain HTTP",
      impactEn: "Browsers mark the site 'Not Secure', causing immediate bounce on mobile.",
      impactEs: "Los navegadores muestran 'No seguro', provocando abandono inmediato.",
      conversionPenaltyPct: 18,
    });
  } else {
    signals.push({
      id: "perf-https",
      pillar: "performance",
      severity: "pass",
      titleEn: "HTTPS TLS encryption active",
      titleEs: "Cifrado HTTPS TLS activo",
      evidence: "HTTP " + meta.httpStatus + " over TLS",
      impactEn: "Builds baseline visitor trust and helps search engines confirm the site is secure.",
      impactEs: "Transmite confianza básica y cumple requisitos de posicionamiento.",
      conversionPenaltyPct: 0,
    });
  }

  if (meta.ttfbMs > 1200) {
    perf -= 28;
    signals.push({
      id: "perf-ttfb",
      pillar: "performance",
      severity: "critical",
      titleEn: "Slow server response time (TTFB > 1.2s)",
      titleEs: "Respuesta de servidor lenta (TTFB > 1,2 s)",
      evidence: meta.ttfbMs + " ms TTFB",
      impactEn: "Slow loading makes mobile visitors wait and can cause them to leave before contacting the business.",
      impactEs: "Una carga lenta hace esperar a los visitantes móviles y puede hacer que se vayan antes de contactar con el negocio.",
      conversionPenaltyPct: 12,
    });
  } else if (meta.ttfbMs > 600) {
    perf -= 12;
    signals.push({
      id: "perf-ttfb",
      pillar: "performance",
      severity: "warning",
      titleEn: "Moderate server latency (TTFB 600–1200ms)",
      titleEs: "Latencia moderada del servidor (600–1200 ms)",
      evidence: meta.ttfbMs + " ms TTFB",
      impactEn: "Edge caching on AWS Amplify CDN can cut TTFB under 200ms.",
      impactEs: "El caché Edge de AWS Amplify CDN puede bajar el TTFB por debajo de 200 ms.",
      conversionPenaltyPct: 4,
    });
  } else {
    signals.push({
      id: "perf-ttfb",
      pillar: "performance",
      severity: "pass",
      titleEn: "Fast server Time-to-First-Byte",
      titleEs: "Tiempo de respuesta rápido (TTFB)",
      evidence: meta.ttfbMs + " ms TTFB · " + meta.htmlSizeKb + " KB HTML",
      impactEn: "Fast initial response keeps mobile bounce rate low.",
      impactEs: "La respuesta inicial rápida reduce la tasa de rebote móvil.",
      conversionPenaltyPct: 0,
    });
  }

  const secCount = Object.values(meta.securityHeaders).filter(Boolean).length;
  if (secCount < 2) {
    perf -= 18;
    signals.push({
      id: "perf-security",
      pillar: "performance",
      severity: "warning",
      titleEn: "Missing HTTP security hardening headers",
      titleEs: "Faltan cabeceras HTTP de seguridad",
      evidence: secCount + "/4 headers present (HSTS, X-Frame, X-Content-Type, CSP)",
      impactEn: "Leaves the site exposed to clickjacking and lowers technical trust scores.",
      impactEs: "Expone la web a clickjacking y reduce la puntuación técnica de seguridad.",
      conversionPenaltyPct: 2,
    });
  } else {
    signals.push({
      id: "perf-security",
      pillar: "performance",
      severity: "pass",
      titleEn: "HTTP security headers configured",
      titleEs: "Cabeceras HTTP de seguridad configuradas",
      evidence: secCount + "/4 hardening headers active",
      impactEn: "Protects visitors against framing and MIME-type attacks.",
      impactEs: "Protege a los visitantes frente a clickjacking y ataques MIME.",
      conversionPenaltyPct: 0,
    });
  }

  let seo = 100;
  if (!meta.title || meta.title.length < 15 || meta.title.length > 68) {
    seo -= 18;
    signals.push({
      id: "seo-title",
      pillar: "seo",
      severity: meta.title ? "warning" : "critical",
      titleEn: meta.title ? "Title tag length outside optimal 15–68 char window" : "Missing <title> tag",
      titleEs: meta.title ? "Etiqueta <title> fuera del rango óptimo (15–68 caracteres)" : "Falta la etiqueta <title>",
      evidence: meta.title ? '"' + meta.title.slice(0, 60) + '" (' + meta.title.length + " chars)" : "Empty title",
      impactEn: "Weak or truncated titles lose clicks in local search engine results.",
      impactEs: "Títulos débiles o cortados pierden clics en los resultados de búsqueda locales.",
      conversionPenaltyPct: 5,
    });
  } else {
    signals.push({
      id: "seo-title",
      pillar: "seo",
      severity: "pass",
      titleEn: "Well-sized SEO title tag",
      titleEs: "Etiqueta <title> bien dimensionada",
      evidence: '"' + meta.title + '" (' + meta.title.length + " chars)",
      impactEn: "Displays cleanly in search engine results without truncation.",
      impactEs: "Se muestra limpia en los buscadores sin recortes.",
      conversionPenaltyPct: 0,
    });
  }

  if (!meta.description || meta.description.length < 50) {
    seo -= 18;
    signals.push({
      id: "seo-desc",
      pillar: "seo",
      severity: "critical",
      titleEn: "Missing or weak meta description",
      titleEs: "Meta descripción ausente o demasiado corta",
      evidence: meta.description ? meta.description.length + " chars" : "No meta description tag",
      impactEn: "Search engines auto-generate random snippets, hurting click-through rate from local searchers.",
      impactEs: "Los buscadores generan fragmentos aleatorios, reduciendo el CTR desde búsquedas locales.",
      conversionPenaltyPct: 6,
    });
  } else {
    signals.push({
      id: "seo-desc",
      pillar: "seo",
      severity: "pass",
      titleEn: "Meta description configured",
      titleEs: "Meta descripción configurada",
      evidence: meta.description.length + " chars",
      impactEn: "Controls how the business value proposition appears in search results.",
      impactEs: "Controla cómo aparece la propuesta de valor del negocio en los buscadores.",
      conversionPenaltyPct: 0,
    });
  }

  if (!meta.hasLocalBusinessSchema) {
    seo -= 26;
    signals.push({
      id: "seo-schema",
      pillar: "seo",
      severity: "critical",
      titleEn: "Missing LocalBusiness JSON-LD structured data",
      titleEs: "Sin datos estructurados LocalBusiness (JSON-LD)",
      evidence: meta.schemaTypes.length ? "Found only: " + meta.schemaTypes.join(", ") : "0 JSON-LD schemas found",
      impactEn: "Search engines and AI search assistants cannot verify hours, service area, or phone directly.",
      impactEs: "Los buscadores y asistentes de búsqueda con IA no pueden verificar horarios, zona de servicio ni teléfono.",
      conversionPenaltyPct: 9,
    });
  } else {
    signals.push({
      id: "seo-schema",
      pillar: "seo",
      severity: "pass",
      titleEn: "LocalBusiness structured data detected",
      titleEs: "Datos estructurados LocalBusiness detectados",
      evidence: "Schemas: " + meta.schemaTypes.slice(0, 3).join(", "),
      impactEn: "Eligible for rich local search features and AI citation.",
      impactEs: "Apto para resultados locales enriquecidos y citación en IA.",
      conversionPenaltyPct: 0,
    });
  }

  if (!meta.hasOpenGraph) {
    seo -= 12;
    signals.push({
      id: "seo-og",
      pillar: "seo",
      severity: "warning",
      titleEn: "Missing Open Graph social preview tags",
      titleEs: "Faltan etiquetas Open Graph (apps de mensajería y redes sociales)",
      evidence: "No og:title tag found",
      impactEn: "Links shared in messaging apps look bare, reducing referral trust.",
      impactEs: "Al compartir el enlace por una app de mensajería aparece sin tarjeta visual, restando confianza.",
      conversionPenaltyPct: 3,
    });
  }

  if (!meta.hasViewport) {
    seo -= 20;
    signals.push({
      id: "seo-viewport",
      pillar: "seo",
      severity: "critical",
      titleEn: "Missing mobile viewport meta tag",
      titleEs: "Falta la meta etiqueta viewport móvil",
      evidence: "No <meta name='viewport'>",
      impactEn: "Renders as zoomed-out desktop page on phones, destroying mobile usability.",
      impactEs: "Se ve como versión escritorio diminuta en móviles, hundiendo la usabilidad.",
      conversionPenaltyPct: 15,
    });
  }

  if (meta.imagesWithoutAlt > 0) {
    seo -= Math.min(12, meta.imagesWithoutAlt * 3);
    signals.push({
      id: "seo-alt",
      pillar: "seo",
      severity: "warning",
      titleEn: "Images missing accessibility alt attributes",
      titleEs: "Imágenes sin texto alternativo (alt)",
      evidence: meta.imagesWithoutAlt + " of " + meta.imageCount + " images lack alt text",
      impactEn: "Hurts WCAG accessibility and local image search visibility.",
      impactEs: "Perjudica la accesibilidad WCAG y la aparición en la búsqueda de imágenes.",
      conversionPenaltyPct: 2,
    });
  }

  let conv = 100;
  if (!meta.hasPhoneLink) {
    conv -= 28;
    signals.push({
      id: "conv-phone",
      pillar: "conversion",
      severity: "critical",
      titleEn: "No clickable one-tap phone link (tel:)",
      titleEs: "Sin enlace directo de llamada móvil (tel:)",
      evidence: meta.detectedPhones.length ? "Phone found as plain text (" + meta.detectedPhones[0] + ") but not clickable" : "No tel: CTA detected",
      impactEn: "Mobile users must copy the number manually, which adds friction and can cause them to leave without calling.",
      impactEs: "En móvil hay que copiar el número manualmente, lo que añade dificultad y puede hacer que se vayan sin llamar.",
      conversionPenaltyPct: 11,
    });
  } else {
    signals.push({
      id: "conv-phone",
      pillar: "conversion",
      severity: "pass",
      titleEn: "One-tap click-to-call CTA active",
      titleEs: "Botón directo de llamada (tel:) activo",
      evidence: "Clickable tel: link present",
      impactEn: "Captures high-intent local mobile leads with zero friction.",
      impactEs: "Capta clientes locales con alta intención de compra en un toque.",
      conversionPenaltyPct: 0,
    });
  }

  if (!meta.hasWhatsAppLink) {
    conv -= 26;
    signals.push({
      id: "conv-whatsapp",
      pillar: "conversion",
      severity: "critical",
      titleEn: "No instant messaging app CTA detected",
      titleEs: "Sin botón de contacto rápido por app de mensajería",
      evidence: "No messaging app link found",
      impactEn: "Without a one-tap messaging option, visitors who prefer to write instead of call can leave without making contact, especially after hours.",
      impactEs: "Sin una opción de mensajería en un toque, quien prefiere escribir en vez de llamar puede irse sin contactar, sobre todo fuera de horario.",
      conversionPenaltyPct: 10,
    });
  } else {
    signals.push({
      id: "conv-whatsapp",
      pillar: "conversion",
      severity: "pass",
      titleEn: "Direct messaging app CTA active",
      titleEs: "Botón directo de app de mensajería activo",
      evidence: "Messaging app link detected in DOM",
      impactEn: "Captures warm inquiries 24/7 with minimal friction.",
      impactEs: "Capta consultas cualificadas 24/7 con fricción mínima.",
      conversionPenaltyPct: 0,
    });
  }

  if (!meta.hasForm) {
    conv -= 22;
    signals.push({
      id: "conv-form",
      pillar: "conversion",
      severity: "warning",
      titleEn: "No lead-capture or quote form on landing page",
      titleEs: "Sin formulario de presupuesto en la portada",
      evidence: "0 <form> elements found",
      impactEn: "Visitors who prefer async quote requests have no structured way to convert.",
      impactEs: "Quienes prefieren pedir presupuesto por escrito no tienen vía estructurada.",
      conversionPenaltyPct: 6,
    });
  } else {
    signals.push({
      id: "conv-form",
      pillar: "conversion",
      severity: "pass",
      titleEn: "Lead capture form detected",
      titleEs: "Formulario de captación detectado",
      evidence: "Interactive <form> present",
      impactEn: "Supports asynchronous quote and callback requests.",
      impactEs: "Permite recoger solicitudes de presupuesto las 24 horas.",
      conversionPenaltyPct: 0,
    });
  }

  if (meta.h1Count !== 1) {
    conv -= 12;
    signals.push({
      id: "conv-h1",
      pillar: "conversion",
      severity: "warning",
      titleEn: meta.h1Count === 0 ? "Missing primary H1 value proposition" : "Multiple H1 headlines dilute message",
      titleEs: meta.h1Count === 0 ? "Falta un titular H1 principal" : "Múltiples H1 diluyen el mensaje principal",
      evidence: meta.h1Count + " <h1> elements detected",
      impactEn: "Visitors decide in 5 seconds if you solve their problem; one sharp H1 anchors clarity.",
      impactEs: "El visitante decide en 5 segundos si resuelves su necesidad; un único H1 aporta claridad.",
      conversionPenaltyPct: 4,
    });
  }

  let comp = 100;
  if (!meta.hasLegalNotice) {
    comp -= 38;
    signals.push({
      id: "comp-legal",
      pillar: "compliance",
      severity: "critical",
      titleEn: "Missing LSSI-CE Legal Notice (Aviso Legal)",
      titleEs: "Falta el Aviso Legal obligatorio (LSSI-CE)",
      evidence: "No link matching Aviso Legal / Legal Notice",
      impactEn: "Mandatory for Spanish commercial websites under Law 34/2002 (AEPD sanctions apply).",
      impactEs: "Obligatorio en España según Ley 34/2002 LSSI-CE (riesgo de sanción AEPD).",
      conversionPenaltyPct: 3,
    });
  } else {
    signals.push({
      id: "comp-legal",
      pillar: "compliance",
      severity: "pass",
      titleEn: "Legal Notice link present",
      titleEs: "Enlace de Aviso Legal presente",
      evidence: "Legal notice reference detected",
      impactEn: "Meets baseline commercial transparency requirements.",
      impactEs: "Cumple el requisito básico de transparencia mercantil.",
      conversionPenaltyPct: 0,
    });
  }

  if (!meta.hasPrivacyPolicy) {
    comp -= 35;
    signals.push({
      id: "comp-privacy",
      pillar: "compliance",
      severity: "critical",
      titleEn: "Missing GDPR Privacy Policy disclosure",
      titleEs: "Falta la Política de Privacidad (RGPD)",
      evidence: "No Privacy Policy / RGPD link found",
      impactEn: "Required before collecting any phone, email, or form inquiry in the EU.",
      impactEs: "Obligatoria antes de recoger cualquier teléfono, email o formulario en la UE.",
      conversionPenaltyPct: 4,
    });
  } else {
    signals.push({
      id: "comp-privacy",
      pillar: "compliance",
      severity: "pass",
      titleEn: "GDPR Privacy Policy detected",
      titleEs: "Política de Privacidad RGPD detectada",
      evidence: "Privacy policy link found",
      impactEn: "Supports lawful lead capture under EU GDPR.",
      impactEs: "Respalda la captación legal de leads bajo el RGPD europeo.",
      conversionPenaltyPct: 0,
    });
  }

  if (!meta.hasCookieNotice) {
    comp -= 22;
    signals.push({
      id: "comp-cookies",
      pillar: "compliance",
      severity: "warning",
      titleEn: "No Cookie Policy / consent notice detected",
      titleEs: "Sin Política de Cookies / aviso de consentimiento",
      evidence: "No cookie notice reference in DOM",
      impactEn: "Required if analytics, Meta Pixel, or third-party embeds are loaded.",
      impactEs: "Obligatoria si se usan analíticas, píxeles publicitarios o mapas incrustados.",
      conversionPenaltyPct: 1,
    });
  } else {
    signals.push({
      id: "comp-cookies",
      pillar: "compliance",
      severity: "pass",
      titleEn: "Cookie disclosure detected",
      titleEs: "Aviso / Política de Cookies detectada",
      evidence: "Cookie reference present",
      impactEn: "Aligns with EU ePrivacy and AEPD cookie guidelines.",
      impactEs: "Alineado con la guía de cookies de la AEPD y ePrivacy.",
      conversionPenaltyPct: 0,
    });
  }

  const clamp = (n: number) => Math.max(8, Math.min(100, Math.round(n)));
  const p = clamp(perf);
  const s = clamp(seo);
  const c = clamp(conv);
  const co = clamp(comp);
  const overall = Math.round(p * 0.25 + s * 0.25 + c * 0.35 + co * 0.15);

  return {
    signals,
    scores: { overall, performance: p, seo: s, conversion: c, compliance: co },
  };
}

function buildActionPlan(signals: AuditSignal[], monthlyLeakEur: number): ActionPlanItem[] {
  const failing = signals.filter((s) => s.severity !== "pass");
  const totalPenalty = failing.reduce((sum, s) => sum + Math.max(1, s.conversionPenaltyPct), 0) || 1;
  const plan: ActionPlanItem[] = [];

  const shareEur = (penalty: number) =>
    Math.max(40, Math.round((monthlyLeakEur * Math.max(1, penalty)) / totalPenalty));

  const mapById: Record<string, Omit<ActionPlanItem, "id" | "estimatedMonthlyRecoveryEur">> = {
    "conv-phone": {
      week: 1,
      pillar: "conversion",
      priority: "P0",
      effortMinutes: 15,
      titleEn: "Add one-tap click-to-call (tel:) CTA in header & mobile bar",
      titleEs: "Añadir botón de llamada directa (tel:) en cabecera y barra móvil",
      stepsEn: [
        "Wrap every visible phone number in <a href='tel:+34...'>.",
        "Pin a compact mobile action bar so visitors can call without scrolling.",
      ],
      stepsEs: [
        "Envuelve cada teléfono visible con <a href='tel:+34...'>.",
        "Fija una barra móvil compacta para llamar sin hacer scroll.",
      ],
    },
    "conv-whatsapp": {
      week: 1,
      pillar: "conversion",
      priority: "P0",
      effortMinutes: 15,
      titleEn: "Deploy zero-JS messaging app quick-quote button",
      titleEs: "Desplegar botón directo de app de mensajería sin scripts pesados",
      stepsEn: [
        "Paste the generated messaging button snippet with a pre-filled inquiry message.",
        "Configure an automatic greeting in your messaging app for after-hours leads.",
      ],
      stepsEs: [
        "Pega el botón de mensajería generado con mensaje pre-rellenado.",
        "Configura un mensaje de bienvenida en tu app de mensajería fuera de horario.",
      ],
    },
    "seo-schema": {
      week: 2,
      pillar: "seo",
      priority: "P0",
      effortMinutes: 20,
      titleEn: "Inject LocalBusiness JSON-LD structured data",
      titleEs: "Inyectar Schema JSON-LD de Negocio Local",
      stepsEn: [
        "Copy the generated JSON-LD block into <head>.",
        "Validate with a structured data validator and link it from your local business listing.",
      ],
      stepsEs: [
        "Copia el bloque JSON-LD generado dentro de <head>.",
        "Valídalo con un validador de datos estructurados y enlázalo desde tu ficha de negocio local.",
      ],
    },
    "seo-desc": {
      week: 2,
      pillar: "seo",
      priority: "P1",
      effortMinutes: 20,
      titleEn: "Rewrite meta title & description with local city + value hook",
      titleEs: "Reescribir título y meta descripción con ciudad + gancho comercial",
      stepsEn: [
        "Keep title under 60 chars: [Service] in [City] | [Brand].",
        "Write a 145-char description including a direct benefit and CTA.",
      ],
      stepsEs: [
        "Mantén el título bajo 60 caracteres: [Servicio] en [Ciudad] | [Marca].",
        "Redacta 145 caracteres con beneficio claro y llamada a la acción.",
      ],
    },
    "comp-legal": {
      week: 2,
      pillar: "compliance",
      priority: "P0",
      effortMinutes: 30,
      titleEn: "Publish LSSI-CE Legal Notice & GDPR Privacy footer",
      titleEs: "Publicar Aviso Legal (LSSI-CE) y Política de Privacidad (RGPD)",
      stepsEn: [
        "Add NIF/CIF, registered address, and contact email on /aviso-legal.",
        "Link Legal Notice, Privacy Policy, and Cookies in the global footer.",
      ],
      stepsEs: [
        "Incluye NIF/CIF, domicilio y correo de contacto en /aviso-legal.",
        "Enlaza Aviso Legal, Privacidad y Cookies en el pie global.",
      ],
    },
    "perf-ttfb": {
      week: 3,
      pillar: "performance",
      priority: "P1",
      effortMinutes: 45,
      titleEn: "Migrate frontend to AWS Amplify Edge CDN for <200ms TTFB",
      titleEs: "Servir el frontend en AWS Amplify Edge CDN para TTFB <200 ms",
      stepsEn: [
        "Enable static generation / ISR caching for landing pages.",
        "Compress hero images to WebP/AVIF under 120 KB.",
      ],
      stepsEs: [
        "Activa generación estática / caché ISR en las páginas principales.",
        "Comprime las imágenes hero a WebP/AVIF por debajo de 120 KB.",
      ],
    },
    "perf-security": {
      week: 3,
      pillar: "performance",
      priority: "P2",
      effortMinutes: 15,
      titleEn: "Apply HSTS, X-Frame-Options & X-Content-Type-Options headers",
      titleEs: "Aplicar cabeceras HSTS, X-Frame-Options y X-Content-Type-Options",
      stepsEn: [
        "Add the generated headers() rules to next.config.ts.",
        "Re-run PymePulse to confirm 4/4 hardening headers active.",
      ],
      stepsEs: [
        "Añade las reglas headers() generadas a next.config.ts.",
        "Vuelve a ejecutar PymePulse para verificar 4/4 cabeceras activas.",
      ],
    },
    "conv-form": {
      week: 4,
      pillar: "conversion",
      priority: "P1",
      effortMinutes: 40,
      titleEn: "Add a 3-field high-converting quote request form above the fold",
      titleEs: "Añadir formulario de presupuesto de 3 campos en la portada",
      stepsEn: [
        "Ask only Name, Phone or messaging contact, and Service Needed to maximize completion.",
        "Add a GDPR checkbox linking directly to /politica-de-privacidad.",
      ],
      stepsEs: [
        "Pide solo Nombre, Teléfono o contacto de mensajería, y Servicio para maximizar envíos.",
        "Incluye casilla RGPD enlazada a /politica-de-privacidad.",
      ],
    },
  };

  for (const sig of failing) {
    const tpl = mapById[sig.id];
    if (tpl) {
      plan.push({
        id: "act-" + sig.id,
        ...tpl,
        estimatedMonthlyRecoveryEur: shareEur(sig.conversionPenaltyPct),
      });
    }
  }

  plan.push({
    id: "act-week4-monitor",
    week: 4,
    pillar: "seo",
    priority: "P2",
    effortMinutes: 20,
    estimatedMonthlyRecoveryEur: Math.max(75, Math.round(monthlyLeakEur * 0.12)),
    titleEn: "Schedule monthly Competitor Diff & local business listing review",
    titleEs: "Programar comparativa mensual frente a competidores y revisión de la ficha de negocio local",
    stepsEn: [
      "Run PymePulse Competitor Diff against your top 2 local rivals on online maps.",
      "Track score improvements and monthly lead recovery over time.",
    ],
    stepsEs: [
      "Ejecuta la Comparativa de PymePulse contra tus 2 rivales locales en los mapas online.",
      "Mide la evolución de puntuación y leads recuperados mes a mes.",
    ],
  });

  return plan.sort((a, b) => a.week - b.week || b.estimatedMonthlyRecoveryEur - a.estimatedMonthlyRecoveryEur);
}

export async function runSiteAudit(
  rawUrl: string,
  vertical: SmbVertical,
  customVisitors?: number,
  customTicketEur?: number
): Promise<AuditReport> {
  const parsed = normalizeAndValidateUrl(rawUrl);
  if ([DEMO_COMPETITOR_HOST, "www." + DEMO_COMPETITOR_HOST].includes(parsed.hostname.toLowerCase())) {
    return runDemoCompetitorAudit(parsed, vertical, customVisitors, customTicketEur);
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 9000);
  let meta: ExtractedSiteMeta;
  const scanMode = "live" as const;
  const scanNote: string | undefined = undefined;
  try {
    const page = await fetchPublicPage(parsed, controller.signal);
    meta = extractMetaFromHtml(page.html, page.url, page.status, page.ttfbMs, page.headers);
  } catch (err) {
    const reason = controller.signal.aborted
      ? "The website took too long to respond."
      : err instanceof Error ? err.message : "Network error.";
    throw new Error("Could not audit this website. " + reason);
  } finally {
    clearTimeout(timeout);
  }

  return buildReport(parsed, vertical, meta, scanMode, scanNote, customVisitors, customTicketEur);
}

export const DEMO_COMPETITOR_HOST = "competitor.example";

// competitor.example is a reserved name (RFC 2606) that never resolves.
// PymePulse scores a built-in sample page for it and labels the result as a demo sample.
const DEMO_COMPETITOR_HTML = `<!doctype html>
<html lang="es">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Reformas Demo Rival | Reformas integrales en Madrid</title>
  <meta name="description" content="Reformas integrales de cocinas y baños en Madrid. Presupuesto cerrado en 48 horas, garantía por escrito y visita gratuita." />
  <link rel="canonical" href="https://competitor.example/" />
  <meta property="og:title" content="Reformas Demo Rival" />
  <meta property="og:description" content="Reformas integrales en Madrid con presupuesto cerrado." />
  <script type="application/ld+json">{"@context":"https://schema.org","@type":"HomeAndConstructionBusiness","name":"Reformas Demo Rival","url":"https://competitor.example/","telephone":"+34 910 000 000","areaServed":"Madrid"}</script>
</head>
<body>
  <header><a href="tel:+34910000000">910 000 000</a> <a href="sms:+34910000000">Escríbenos</a></header>
  <main>
    <h1>Reformas integrales en Madrid</h1>
    <p>Cocinas, baños y viviendas completas con presupuesto cerrado, plazos por escrito y garantía de dos años. Nuestro equipo visita tu casa sin coste y te entrega un plan de obra detallado antes de empezar.</p>
    <p>Trabajamos con materiales de primeras marcas, protegemos la vivienda durante la obra y limpiamos al terminar. Pide tu visita gratuita hoy mismo y compara nuestro presupuesto con total tranquilidad.</p>
    <img src="/cocina.jpg" alt="Cocina reformada con isla central" />
    <img src="/bano.jpg" alt="Baño reformado con ducha a ras de suelo" />
    <form action="/presupuesto" method="post"><label>Nombre <input name="nombre" /></label><label>Teléfono <input name="telefono" /></label><button>Pedir presupuesto</button></form>
  </main>
  <footer><a href="/aviso-legal">Aviso Legal</a> <a href="/politica-de-privacidad">Política de Privacidad</a> <a href="/politica-de-cookies">Política de Cookies</a></footer>
</body>
</html>`;

function runDemoCompetitorAudit(
  parsed: URL,
  vertical: SmbVertical,
  customVisitors?: number,
  customTicketEur?: number
): AuditReport {
  const headers = new Headers({
    "content-type": "text/html; charset=utf-8",
    "strict-transport-security": "max-age=63072000; includeSubDomains",
    "x-content-type-options": "nosniff",
    "x-frame-options": "SAMEORIGIN",
  });
  const meta = extractMetaFromHtml(DEMO_COMPETITOR_HTML, "https://competitor.example/", 200, 180, headers);
  const note =
    "Demo sample: competitor.example is a reserved name that does not exist on the internet. Scores come from a built-in sample page of a well-optimized local business.";
  return buildReport(parsed, vertical, meta, "snapshot", note, customVisitors, customTicketEur);
}

function buildReport(
  parsed: URL,
  vertical: SmbVertical,
  meta: ExtractedSiteMeta,
  scanMode: "live" | "snapshot",
  scanNote: string | undefined,
  customVisitors?: number,
  customTicketEur?: number
): AuditReport {
  const benchmark = VERTICAL_BENCHMARKS[vertical] || VERTICAL_BENCHMARKS.home_services;
  const { signals, scores } = evaluateSignals(meta);

  const monthlyVisitors = customVisitors && customVisitors > 0 ? customVisitors : benchmark.avgMonthlyVisitors;
  const avgTicketEur = customTicketEur && customTicketEur > 0 ? customTicketEur : benchmark.avgTicketEur;

  const rawPenaltyPct = signals.reduce((acc, s) => acc + s.conversionPenaltyPct, 0);
  const estimatedLeakPct = Math.min(58, rawPenaltyPct);
  const potentialMonthlyLeads = monthlyVisitors * benchmark.baselineConversionRate;
  const estimatedMonthlyLostLeads = Math.max(1, Math.round(potentialMonthlyLeads * (estimatedLeakPct / 100)));
  const estimatedMonthlyLeakEur = Math.round(estimatedMonthlyLostLeads * avgTicketEur * 0.35);
  const estimatedAnnualLeakEur = estimatedMonthlyLeakEur * 12;

  const actionPlan = buildActionPlan(signals, estimatedMonthlyLeakEur);
  const patches = generateCodePatches(parsed.toString(), parsed.hostname, vertical, meta, signals);

  const criticalCount = signals.filter((s) => s.severity === "critical").length;
  const executiveSummaryEn =
    criticalCount === 0
      ? parsed.hostname + " scores " + scores.overall + "/100 with zero critical blockers. Focus on Week 3–4 optimizations to stay ahead of local competitors."
      : parsed.hostname + " scores " + scores.overall + "/100 with " + criticalCount + " critical conversion or compliance blockers, leaking an estimated €" + estimatedMonthlyLeakEur.toLocaleString("en-US") + "/month (" + estimatedMonthlyLostLeads + " lost local leads). Applying Week 1–2 copy-paste fixes recovers the majority of this leakage in under 2 hours.";

  const executiveSummaryEs =
    criticalCount === 0
      ? parsed.hostname + " obtiene " + scores.overall + "/100 sin bloqueos críticos. Céntrate en las mejoras de las semanas 3 y 4 para liderar frente a tu competencia local."
      : parsed.hostname + " obtiene " + scores.overall + "/100 con " + criticalCount + " bloqueos críticos de captación o cumplimiento, generando una fuga estimada de " + estimatedMonthlyLeakEur.toLocaleString("es-ES") + " €/mes (" + estimatedMonthlyLostLeads + " leads locales perdidos). Aplicar los parches de las semanas 1 y 2 recupera gran parte en menos de 2 horas.";

  return {
    id: crypto.randomUUID(),
    url: parsed.toString(),
    hostname: parsed.hostname,
    vertical,
    createdAt: new Date().toISOString(),
    scanMode,
    scanNote,
    aiEngine: "deterministic-heuristic",
    scores,
    revenue: {
      monthlyVisitors,
      avgTicketEur,
      baselineConversionRate: benchmark.baselineConversionRate,
      estimatedLeakPct,
      estimatedMonthlyLostLeads,
      estimatedMonthlyLeakEur,
      estimatedAnnualLeakEur,
    },
    meta,
    signals,
    actionPlan,
    patches,
    executiveSummaryEn,
    executiveSummaryEs,
  };
}

export async function compareWithCompetitor(
  primaryUrl: string,
  competitorUrl: string,
  vertical: SmbVertical
): Promise<CompetitorComparison> {
  const [primary, competitor] = await Promise.all([
    runSiteAudit(primaryUrl, vertical),
    runSiteAudit(competitorUrl, vertical),
  ]);

  const pillarDeltas = {
    performance: primary.scores.performance - competitor.scores.performance,
    seo: primary.scores.seo - competitor.scores.seo,
    conversion: primary.scores.conversion - competitor.scores.conversion,
    compliance: primary.scores.compliance - competitor.scores.compliance,
  };

  const winningAdvantagesEn: string[] = [];
  const winningAdvantagesEs: string[] = [];
  const gapsToCloseEn: string[] = [];
  const gapsToCloseEs: string[] = [];

  if (primary.meta.ttfbMs < competitor.meta.ttfbMs) {
    winningAdvantagesEn.push("Faster server response (" + primary.meta.ttfbMs + "ms vs " + competitor.meta.ttfbMs + "ms)");
    winningAdvantagesEs.push("Servidor más rápido (" + primary.meta.ttfbMs + " ms frente a " + competitor.meta.ttfbMs + " ms)");
  } else {
    gapsToCloseEn.push("Competitor responds faster (" + competitor.meta.ttfbMs + "ms vs your " + primary.meta.ttfbMs + "ms)");
    gapsToCloseEs.push("El competidor responde antes (" + competitor.meta.ttfbMs + " ms frente a tus " + primary.meta.ttfbMs + " ms)");
  }

  if (primary.meta.hasLocalBusinessSchema && !competitor.meta.hasLocalBusinessSchema) {
    winningAdvantagesEn.push("You have LocalBusiness JSON-LD schema while competitor does not");
    winningAdvantagesEs.push("Tienes Schema LocalBusiness y tu competidor no");
  } else if (!primary.meta.hasLocalBusinessSchema && competitor.meta.hasLocalBusinessSchema) {
    gapsToCloseEn.push("Competitor uses LocalBusiness JSON-LD structured data for local search visibility");
    gapsToCloseEs.push("El competidor usa datos estructurados LocalBusiness para ganar visibilidad en búsquedas locales");
  }

  if (primary.meta.hasWhatsAppLink && !competitor.meta.hasWhatsAppLink) {
    winningAdvantagesEn.push("Direct messaging lead capture beats competitor's slower contact flow");
    winningAdvantagesEs.push("Tu botón directo de mensajería supera el contacto más lento del competidor");
  } else if (!primary.meta.hasWhatsAppLink && competitor.meta.hasWhatsAppLink) {
    gapsToCloseEn.push("Competitor offers 1-tap messaging chat; add the generated messaging bar immediately");
    gapsToCloseEs.push("El competidor ofrece mensajería en 1 toque; instala el parche generado hoy mismo");
  }

  if (pillarDeltas.compliance > 0) {
    winningAdvantagesEn.push("Stronger EU GDPR/LSSI compliance (+" + pillarDeltas.compliance + " pts)");
    winningAdvantagesEs.push("Mayor cumplimiento RGPD/LSSI-CE (+" + pillarDeltas.compliance + " pts)");
  } else if (pillarDeltas.compliance < 0) {
    gapsToCloseEn.push("Behind on EU GDPR/LSSI legal disclosures (" + pillarDeltas.compliance + " pts)");
    gapsToCloseEs.push("Por detrás en cumplimiento legal RGPD/LSSI-CE (" + pillarDeltas.compliance + " pts)");
  }

  return {
    primary,
    competitor,
    scoreDelta: primary.scores.overall - competitor.scores.overall,
    pillarDeltas,
    winningAdvantagesEn,
    winningAdvantagesEs,
    gapsToCloseEn,
    gapsToCloseEs,
  };
}
