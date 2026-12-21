// GET /chart-preview.jpg?p=<stem and branch of hour, day, month, year, one
// hexadecimal digit each>&l=en|ru[&u=1 for an unknown hour]
import { joinPicture } from "./_chart_preview.js";

export async function onRequestGet({ request, env }) {
  const url = new URL(request.url);
  const signs = url.searchParams.get("p") || "";
  const lang = url.searchParams.get("l") === "ru" ? "ru" : "en";
  if (!/^([0-9][0-9ab]){4}$/.test(signs)) {
    return new Response("Bad request", { status: 400 });
  }
  const pack = await env.ASSETS.fetch(new URL(`/chart-preview/${lang}.bin`, url));
  if (!pack.ok) return new Response("Not found", { status: 404 });
  const picture = joinPicture(
    await pack.arrayBuffer(), signs, url.searchParams.get("u") === "1");
  return new Response(picture, {
    headers: {
      "Content-Type": "image/jpeg",
      "Cache-Control": "public, max-age=86400",
      "X-Robots-Tag": "noindex",
    },
  });
}
