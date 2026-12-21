// Standalone share page for /b/<code> and /ru/b/<code>. Its first response
// is the same for people and crawlers, with only this chart's metadata.
// A browser opens the existing calculator; no HTTP redirect loses the card.
import { chartInfo } from "./_chart_preview.js";

function escapeHtml(text) {
  return text.replaceAll("&", "&amp;").replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;").replaceAll('"', "&quot;");
}

export function sharedChart({ request, params }, lang) {
  const headers = {
    "Content-Type": "text/html; charset=utf-8",
    "X-Robots-Tag": "noindex",
    "Cache-Control": "private, no-store",
    "Referrer-Policy": "no-referrer",
  };
  const ru = lang === "ru";
  const base = ru ? "/ru" : "";
  const code = params.code;
  // Only the calculator's unpadded base64url alphabet may enter the path
  // and script. Never interpolate the submitted name into JavaScript.
  const info = typeof code === "string" && /^[A-Za-z0-9_-]{16,1000}$/.test(code)
    ? chartInfo(request, lang, code)
    : null;
  const head = request.method === "HEAD";
  if (!info) {
    const message = ru ? "Ссылка на карту повреждена" : "Invalid chart link";
    const open = ru ? "Открыть калькулятор" : "Open calculator";
    const page = `<!doctype html><html lang="${lang}"><meta charset="utf-8">
<title>${message}</title><p>${message}</p><a href="${base}/calculator">${open}</a></html>`;
    return new Response(head ? null : page, { status: 404, headers });
  }

  const address = escapeHtml(`${info.origin}${base}/b/${code}`);
  const title = escapeHtml(info.title);
  const description = escapeHtml(info.summary);
  const image = escapeHtml(info.image);
  const target = `${base}/calculator?c=${code}`;
  const page = `<!doctype html>
<html lang="${lang}">
<head>
<meta charset="utf-8">
<title>${title}</title>
<meta name="description" content="${description}">
<link rel="canonical" href="${address}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Secrets of Wisdom · NZ">
<meta property="og:title" content="${title}">
<meta property="og:description" content="${description}">
<meta property="og:url" content="${address}">
<meta property="og:image" content="${image}">
<meta property="og:image:type" content="image/jpeg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${description}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${title}">
<meta name="twitter:description" content="${description}">
<meta name="twitter:image" content="${image}">
<meta name="viewport" content="width=device-width,initial-scale=1">
<script>location.replace("${target}" + location.hash)</script>
</head>
<body>
<a href="${target}">${ru ? "Открыть карту БаЦзы" : "Open BaZi chart"}</a>
<noscript><p>${title}</p><img src="${image}" width="1200" height="630" style="max-width:100%;height:auto" alt="${description}"></noscript>
</body>
</html>`;
  return new Response(head ? null : page, { headers });
}
