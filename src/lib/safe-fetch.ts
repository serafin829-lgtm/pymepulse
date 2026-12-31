import dns from "node:dns";
import http from "node:http";
import https from "node:https";
import net from "node:net";
import zlib from "node:zlib";
import { Readable } from "node:stream";

const blocked = new net.BlockList();
const v4: [string, number][] = [
  ["0.0.0.0", 8], ["10.0.0.0", 8], ["100.64.0.0", 10], ["127.0.0.0", 8],
  ["169.254.0.0", 16], ["172.16.0.0", 12], ["192.0.0.0", 24], ["192.0.2.0", 24],
  ["192.88.99.0", 24], ["192.168.0.0", 16], ["198.18.0.0", 15],
  ["198.51.100.0", 24], ["203.0.113.0", 24], ["224.0.0.0", 4], ["240.0.0.0", 4],
];
for (const [ip, prefix] of v4) blocked.addSubnet(ip, prefix, "ipv4");

const globalV6 = new net.BlockList();
globalV6.addSubnet("2000::", 3, "ipv6");
const blockedV6 = new net.BlockList();
blockedV6.addSubnet("2001::", 23, "ipv6");
blockedV6.addSubnet("2001:db8::", 32, "ipv6");
blockedV6.addSubnet("2002::", 16, "ipv6");

export function isPublicAddress(address: string): boolean {
  const family = net.isIP(address);
  if (family === 4) return !blocked.check(address, "ipv4");
  if (family === 6) return globalV6.check(address, "ipv6") && !blockedV6.check(address, "ipv6");
  return false;
}

const MAX_BYTES = 2 * 1024 * 1024;

function abortable<T>(promise: Promise<T>, signal: AbortSignal): Promise<T> {
  if (signal.aborted) return Promise.reject(new Error("The website took too long to respond."));
  return new Promise<T>((resolve, reject) => {
    const onAbort = () => reject(new Error("The website took too long to respond."));
    signal.addEventListener("abort", onAbort, { once: true });
    promise.then(resolve, reject).finally(() => signal.removeEventListener("abort", onAbort));
  });
}

export interface PublicPage {
  html: string;
  url: string;
  status: number;
  ttfbMs: number;
  headers: Headers;
}

export async function fetchPublicPage(initial: URL, signal: AbortSignal): Promise<PublicPage> {
  const startedAt = performance.now();
  let current = new URL(initial.toString());

  for (let hop = 0; hop <= 5; hop++) {
    if (!["http:", "https:"].includes(current.protocol)) {
      throw new Error("Only http:// and https:// URLs are supported.");
    }
    if (current.username || current.password) {
      throw new Error("URLs containing credentials are not supported.");
    }
    if (current.port && current.port !== "80" && current.port !== "443") {
      throw new Error("Only standard web ports (80 and 443) are supported.");
    }

    const host = current.hostname.replace(/^\[|\]$/g, "");
    const literal = net.isIP(host);
    const addresses = literal
      ? [{ address: host, family: literal }]
      : await abortable(dns.promises.lookup(host, { all: true, verbatim: true }), signal);
    if (!addresses.length || addresses.some((a) => !isPublicAddress(a.address))) {
      throw new Error("Private network and localhost URLs are blocked for security.");
    }
    const chosen = addresses.find((a) => a.family === 4) ?? addresses[0];

    const result = await new Promise<PublicPage | { redirect: string }>((resolve, reject) => {
      const transport = current.protocol === "https:" ? https : http;
      // Connect to the exact address that was checked above, preventing DNS rebinding.
      const req = transport.request(current, {
        method: "GET",
        agent: false,
        signal,
        lookup: (_hostname, options, callback) => {
          if (options.all) {
            callback(null, [{ address: chosen.address, family: chosen.family }]);
          } else {
            callback(null, chosen.address, chosen.family);
          }
        },
        headers: {
          "User-Agent": "PymePulseBot/2.0 (+https://builder.aws.com; SMB Website Auditor)",
          Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
          "Accept-Language": "es-ES,es;q=0.9,en;q=0.8",
          "Accept-Encoding": "gzip, deflate, br",
        },
      }, (res) => {
        const status = res.statusCode ?? 0;
        const ttfbMs = performance.now() - startedAt;
        if ([301, 302, 303, 307, 308].includes(status) && res.headers.location) {
          res.destroy();
          resolve({ redirect: res.headers.location });
          return;
        }
        if (status < 200 || status >= 300) {
          res.destroy();
          reject(new Error("The website returned HTTP " + status + ". No audit was created."));
          return;
        }
        const contentType = String(res.headers["content-type"] ?? "").toLowerCase();
        if (contentType && !/text\/html|application\/xhtml\+xml/.test(contentType)) {
          res.destroy();
          reject(new Error("The URL did not return an HTML page."));
          return;
        }

        let stream: Readable = res;
        const encoding = String(res.headers["content-encoding"] ?? "").toLowerCase();
        if (encoding === "gzip") stream = res.pipe(zlib.createGunzip());
        else if (encoding === "deflate") stream = res.pipe(zlib.createInflate());
        else if (encoding === "br") stream = res.pipe(zlib.createBrotliDecompress());
        else if (encoding && encoding !== "identity") {
          res.destroy();
          reject(new Error("Unsupported content encoding."));
          return;
        }

        const chunks: Buffer[] = [];
        let size = 0;
        res.on("error", reject);
        stream.on("data", (chunk: Buffer) => {
          size += chunk.length;
          if (size > MAX_BYTES) {
            reject(new Error("The page is larger than the 2 MB audit limit."));
            res.destroy();
            if (stream !== res) stream.destroy();
            return;
          }
          chunks.push(chunk);
        });
        stream.on("error", reject);
        stream.on("end", () => {
          const headers = new Headers();
          for (const [key, value] of Object.entries(res.headers)) {
            if (Array.isArray(value)) headers.set(key, value.join(", "));
            else if (value !== undefined) headers.set(key, value);
          }
          const html = Buffer.concat(chunks).toString("utf8");
          if (html.length < 80) {
            reject(new Error("The website returned an empty page. No audit was created."));
            return;
          }
          resolve({ html, url: current.toString(), status, ttfbMs, headers });
        });
      });
      req.on("error", reject);
      req.end();
    });

    if ("redirect" in result) {
      current = new URL(result.redirect, current);
      continue;
    }
    return result;
  }
  throw new Error("The website redirected too many times.");
}
