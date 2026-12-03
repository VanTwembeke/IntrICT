import { createHash, timingSafeEqual } from "node:crypto";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Context = { params: Promise<{ recipient: string }> };
type Gift = { unlock: string; code: string };

const slugPattern = /^[a-z][a-z0-9-]{0,39}$/;
const unlockPattern = /^[a-zA-Z0-9-]{12,64}$/;

function findGift(recipient: string): Gift | undefined {
  try {
    const gifts: unknown = JSON.parse(process.env.PRIVATE_GIFT_CODES ?? "{}");
    if (typeof gifts !== "object" || gifts === null || !Object.hasOwn(gifts, recipient)) return;
    const gift = (gifts as Record<string, Partial<Gift> | null>)[recipient];
    if (
      gift && typeof gift.unlock === "string" && unlockPattern.test(gift.unlock) &&
      typeof gift.code === "string" && gift.code.length <= 128 && gift.code.trim()
    ) {
      return { unlock: gift.unlock, code: gift.code.trim() };
    }
  } catch {
    // Invalid configuration must never reveal its contents.
  }
}

function sameSecret(input: string, expected: string) {
  const digest = (value: string) => createHash("sha256").update(value).digest();
  return timingSafeEqual(digest(input), digest(expected));
}

function escapeHtml(text: string) {
  return text.replace(/[&<>"']/g, (char) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  })[char]!);
}

function page(body: string, status = 200) {
  return new Response(`<!doctype html>
<html lang="nl-BE"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Een pakje van de Sint</title>
<style>
*{box-sizing:border-box}
body{margin:0;display:grid;place-items:center;min-height:100vh;min-height:100svh;padding:1.2rem;background:#521920;color:#2c1614;font:1rem/1.55 system-ui,sans-serif}
main{width:min(100%,28rem);padding:clamp(1.25rem,6vw,2.4rem);text-align:center;background:#fff8e9;border-radius:1.1rem;border:3px solid #d5aa62;box-shadow:0 12px 40px #19090960}
.eyebrow{font-size:.77rem;letter-spacing:.14em;text-transform:uppercase;color:#683c29;font-weight:700}
h1{font-family:Georgia,serif;font-size:clamp(2rem,8vw,3rem);line-height:1.05;margin:.65rem 0 1rem}
p{margin:.75rem 0}
form{display:grid;gap:.66rem;margin-top:1.2rem}
label{font-weight:650;text-align:left}
input,button,.button{font:inherit;border-radius:.55rem;padding:.7rem .85rem}
input{width:100%;border:1px solid #805c50;background:#fff;color:#2c1614}
button,.button{display:inline-block;background:#8b2532;color:#fff;border:0;text-decoration:none;font-weight:700;cursor:pointer}
:focus-visible{outline:3px solid #23664f;outline-offset:3px}
code{display:block;color:#2c1614;background:#f2e3c9;border-radius:.55rem;margin:1.1rem 0;padding:.85rem;font-size:1.15rem;overflow-wrap:anywhere;user-select:all}
.error{color:#8b2532;font-weight:650}
</style></head>
<body><main><p class="eyebrow">Een bericht van Sinterklaas</p><h1>Een pakje voor jou!</h1>${body}</main></body></html>`, {
    status,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "private, no-store, max-age=0",
      "X-Robots-Tag": "noindex, nofollow, noarchive",
      "Referrer-Policy": "no-referrer",
      "X-Content-Type-Options": "nosniff",
      "X-Frame-Options": "DENY",
      "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'",
    },
  });
}

function locked(recipient: string, failed = false) {
  return page(`<p>De Sint heeft een Roblox-cadeau voor je verstopt. Vraag papa om de sleutel om het open te maken.</p>
${failed ? '<p class="error" role="alert">Met die sleutel gaat het pakje niet open. Probeer het nog eens samen.</p>' : ''}
<form method="post" action="/code/${recipient}">
<label for="unlock">Geheime sleutel</label>
<input id="unlock" name="unlock" type="password" maxlength="64" autocomplete="off" required>
<button type="submit">Maak mijn pakje open</button>
</form>`, failed ? 403 : 200);
}

const unavailable = () => page("<p>Dit pakje staat nog niet klaar. Vraag het even aan papa.</p>", 404);

export async function GET(_request: Request, { params }: Context) {
  const { recipient } = await params;
  if (!slugPattern.test(recipient) || !findGift(recipient)) return unavailable();
  return locked(recipient);
}

export async function POST(request: Request, { params }: Context) {
  const { recipient } = await params;
  if (!slugPattern.test(recipient)) return unavailable();
  const gift = findGift(recipient);
  if (!gift) return unavailable();
  if (request.headers.get("content-type")?.split(";", 1)[0].trim() !== "application/x-www-form-urlencoded") {
    return locked(recipient, true);
  }
  if (Number(request.headers.get("content-length")) > 256) return locked(recipient, true);
  const body = await request.text();
  if (body.length > 256) return locked(recipient, true);
  const fields = new URLSearchParams(body);
  const unlock = fields.get("unlock") ?? "";
  if (fields.getAll("unlock").length !== 1 || !unlockPattern.test(unlock) || !sameSecret(unlock, gift.unlock)) {
    return locked(recipient, true);
  }

  return page(`<p>Verrassing! Dit is je Roblox-cadeaucode.</p>
<code>${escapeHtml(gift.code)}</code>
<p>Wissel je code samen met papa in op het juiste Roblox-account.</p>
<a class="button" rel="noreferrer" href="https://www.roblox.com/redeem">Naar Roblox</a>`);
}
