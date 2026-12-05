import { createHash, timingSafeEqual } from "node:crypto";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Context = { params: Promise<{ recipient: string }> };
type Gift = { unlock: string; code: string; name: string };

const copyScript = `{
  const button = document.getElementById("copy-code");
  const code = document.getElementById("gift-code");
  const status = document.getElementById("copy-status");
  if (button && code && status) {
    button.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(code.textContent.trim());
        button.textContent = "Gekopieerd!";
        status.textContent = "Je kunt de code nu plakken op Roblox.";
      } catch {
        const range = document.createRange();
        range.selectNodeContents(code);
        const selection = window.getSelection();
        selection?.removeAllRanges();
        selection?.addRange(range);
        status.textContent = "Houd de code ingedrukt en kies Kopieer.";
      }
    });
    button.hidden = false;
  }
}`;
const copyHash = createHash("sha256").update(copyScript).digest("base64");

const surpriseScript = `{
  const dialog = document.getElementById("piet-surprise");
  if (dialog && typeof dialog.showModal === "function") dialog.showModal();
}`;
const surpriseHash = createHash("sha256").update(surpriseScript).digest("base64");
const surpriseMarkup = `<dialog id="piet-surprise" class="surprise" aria-labelledby="piet-title">
<h2 id="piet-title">Oei… wie heeft dat gedaan?</h2>
<img src="https://i.imgur.com/m839b9U_d.webp?maxwidth=760&amp;fidelity=grand" width="760" height="1013" referrerpolicy="no-referrer" alt="Piet staat trots met gekruiste armen naast de kerstboom, die scheef tegen het raam leunt.">
<form method="dialog"><button autofocus>Ga verder naar mijn pakje</button></form>
</dialog><script>${surpriseScript}</script>`;

const slugPattern = /^[a-z][a-z0-9-]{0,39}$/;
const unlockPattern = /^[a-zA-Z0-9-]{12,64}$/;

function findGift(recipient: string): Gift | undefined {
  const suffix = recipient.toUpperCase().replace(/-/g, "_");
  const code = process.env[`ROBUX_CODE_${suffix}`]?.trim();
  const unlock = process.env[`ROBUX_GIFT_KEY_${suffix}`]?.trim() ?? process.env.ROBUX_GIFT_KEY?.trim();
  if (!code || code.length > 128 || !unlock || !unlockPattern.test(unlock)) return;
  const name = process.env[`ROBUX_NAME_${suffix}`]?.trim().slice(0, 60)
    || recipient.replace(/(^|-)([a-z])/g, (_, space: string, char: string) => (space ? " " : "") + char.toUpperCase());
  return { unlock, code, name };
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

function stationery(recipient = "") {
  const variant = [...recipient].reduce((sum, char) => sum + char.charCodeAt(0), 0) % 2;
  return variant ? {
    theme: "carmine",
    heading: "Een pakje uit mijn grote boek",
    story: "Er gleed een klein pakje tussen de bladzijden van mijn grote boek. Ik heb het dichtgemaakt met mijn mooiste zegel en op deze plek verstopt. Goed gevonden!",
  } : {
    theme: "midnight",
    heading: "Een pakje van de daken",
    story: "Vannacht tikte mijn paard drie keer met zijn hoef. Dat was mijn teken dat er nog één pakje mee moest over de daken. Kijk eens aan: jij hebt het gevonden!",
  };
}

function page(body: string, status = 200, theme = "midnight", surprise = false) {
  return new Response(`<!doctype html>
<html lang="nl-BE"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Geheime post van de Sint</title>
<style>
*{box-sizing:border-box}
:root{color-scheme:light}
body{--night:#162635;--deep:#0f1b28;--ink:#291c17;--seal:#7a252e;--gold:#a2652e;--edge:#b9854a;margin:0;min-height:100vh;min-height:100svh;display:grid;place-items:center;padding:clamp(.65rem,3vw,2.1rem);color:var(--ink);font:1rem/1.53 system-ui,sans-serif;background:radial-gradient(ellipse at 79% 4%,#455466 0%,var(--night) 46%,var(--deep) 100%)}
body.carmine{--night:#492429;--deep:#27131c;--seal:#792631;background:radial-gradient(ellipse at 79% 4%,#78424b 0%,var(--night) 46%,var(--deep) 100%)}
.sheet{position:relative;max-width:62rem;width:100%;margin:auto;background:#fbf0d7;border:1px solid #d5aa62;padding:clamp(.42rem,1.3vw,.78rem);box-shadow:0 24px 70px #08080bb3}
.frame{display:grid;grid-template-columns:minmax(0, .9fr) minmax(0,1.1fr);border:1px solid #aa7a46;background:radial-gradient(ellipse at 12% 0%,#fff8e6 0%,#fbefd8 68%,#f2dfbd 100%)}
figure{min-width:0;margin:0;padding:clamp(.75rem,2.1vw,1.45rem);border-right:1px solid #aa7a4670;display:grid;align-content:center;gap:.45rem;background:#ab74470e}
.picture{position:relative;overflow:hidden;border:1px solid #9c6834;background:#e8c799}
.picture img{display:block;width:100%;height:auto;aspect-ratio:1.04;object-fit:cover;object-position:center 45%}
figcaption{font-size:.72rem;color:#614434;text-align:center;line-height:1.35}
figcaption a{color:inherit;text-underline-offset:.14em}
.letter{min-width:0;padding:clamp(1rem,3.8vw,2.8rem)}
.eyebrow{margin:0;color:#6b3b29;font-size:.73rem;letter-spacing:.15em;text-transform:uppercase;font-weight:800}
h1{font:700 clamp(2.07rem,5vw,3.65rem)/.99 Georgia,serif;margin:.56rem 0 1.06rem;text-wrap:balance;color:#352019}
p{margin:.65rem 0}
.greeting{font:700 1.44rem/1.16 Georgia,serif;color:#682a28}
.story{max-width:33ch}
.sign{font:italic 1.23rem/1.28 Georgia,serif;color:#783237}
.seal{float:right;display:grid;place-items:center;width:3.05rem;height:3.05rem;margin:.11rem 0 .45rem .65rem;background:var(--seal);border:2px solid #cd9a62;outline:1px solid #67212b;border-radius:49% 45% 48% 44%;color:#ffe7b2;box-shadow:2px 3px 4px #4c231b43;transform:rotate(-10deg)}
.seal svg{width:1.76rem;height:1.76rem}
.form-area{clear:both;border-top:1px solid #ad79466b;margin-top:1rem;padding-top:.83rem}
form{display:grid;gap:.58rem;margin:.72rem 0 0}
label{font-weight:750;color:#482925}
input,button,.button{font:inherit;border-radius:.32rem;padding:.65rem .83rem;min-height:46px}
input{width:100%;min-width:0;border:1px solid #805c50;background:#fffcf4;color:#2c1614}
button,.button{display:inline-grid;place-items:center;border:1px solid #652026;background:var(--seal);color:#fff7e6;text-decoration:none;font-weight:770;cursor:pointer}
:focus-visible{outline:3px solid #21604f;outline-offset:3px}
.copy-area{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:.45rem;align-items:stretch;margin:.85rem 0 .4rem}.copy-area [hidden]{display:none}.copy-area button{padding:.49rem .65rem;font-size:.92rem}.copy-status{font-size:.87rem;color:#663a27;margin:.38rem 0}.copy-status:empty{display:none}
code{display:block;background:#f2dfb7;border:1px dashed #9a5c35;border-radius:.3rem;margin:0;padding:.75rem;font-size:1.09rem;overflow-wrap:anywhere;user-select:all}
.error{color:#84212a;font-weight:720}
.surprise{width:min(94vw,30rem);max-height:calc(100vh - 1rem);max-height:calc(100dvh - 1rem);overflow:auto;padding:clamp(.65rem,2.4vw,1.15rem);border:1px solid #aa7a46;border-radius:.65rem;background:#fff2d6;color:var(--ink);text-align:center;box-shadow:0 12px 45px #11070a99}
.surprise::backdrop{background:#15101bd9}
.surprise h2{margin:0 0 .45rem;font:700 clamp(1.3rem,5vw,1.8rem)/1.14 Georgia,serif;color:#682a28}
.surprise img{display:block;width:auto;max-width:100%;height:auto;max-height:calc(100vh - 9rem);max-height:calc(100dvh - 9rem);margin:auto;object-fit:contain;border-radius:.25rem}
.surprise form{margin:.5rem 0 0}
html:has(.surprise[open]){overflow:hidden}
@media(max-width:680px){.frame{grid-template-columns:minmax(0,1fr)}figure{border-right:0;border-bottom:1px solid #aa7a4670;padding:.64rem;gap:.35rem}.picture img{aspect-ratio:2.25;object-position:center 41%}.letter{padding:1.05rem 1rem 1.22rem}h1{font-size:clamp(1.95rem,9vw,2.8rem);margin:.42rem 0 .76rem}}
</style></head>
<body class="${theme}"><main class="sheet"><div class="frame"><figure>
<div class="picture"><img src="/gift/sint-print.webp" width="720" height="677" alt="Oude prent van Sinterklaas te paard"></div>
<figcaption><a href="https://commons.wikimedia.org/wiki/File:Sint_Nicolaas_te_paard_gezeten,_Laat_alle_goede_kindren_weten,_RP-P-OB-203.246.jpg" rel="noreferrer">Prent: Rijksmuseum, 19e eeuw</a></figcaption>
</figure><article class="letter">${body}</article></div></main>${surprise ? surpriseMarkup : ""}</body></html>`, {
    status,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "private, no-store, max-age=0",
      "X-Robots-Tag": "noindex, nofollow, noarchive",
      "Referrer-Policy": "no-referrer",
      "X-Content-Type-Options": "nosniff",
      "X-Frame-Options": "DENY",
      "Content-Security-Policy": "default-src 'none'; img-src 'self'" + (surprise ? " https://i.imgur.com/m839b9U_d.webp" : "") + "; style-src 'unsafe-inline'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'; script-src 'sha256-" + copyHash + "'" + (surprise ? " 'sha256-" + surpriseHash + "'" : ""),
    },
  });
}

function letter(recipient: string, name: string, contents: string, status = 200, surprise = false) {
  const { theme, heading, story } = stationery(recipient);
  return page(`<span class="seal" aria-hidden="true"><svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M8 28 20 9c3-5-3-8-6-4-1 2 0 4 2 4"/><path d="m9 8 1.5 2.5L13 12l-2.5 1.5L9 16l-1.5-2.5L5 12l2.5-1.5ZM24 16v5m-2.5-2.5h5"/></svg></span>
<p class="eyebrow">Geheime post uit Spanje</p><h1>${heading}</h1>
<p class="greeting">Lieve ${escapeHtml(name)},</p>
<p class="story">${story}</p>
<p class="sign">Een dikke groet,<br>Sinterklaas</p>
<div class="form-area">${contents}</div>`, status, theme, surprise);
}

function locked(recipient: string, name: string, failed = false, surprise = false) {
  return letter(recipient, name, `<p>Vraag papa om de geheime sleutel. Dan kunnen jullie het pakje samen openmaken.</p>
${failed ? '<p class="error" role="alert">Die sleutel past niet. Probeer het nog eens samen.</p>' : ''}
<form method="post" action="/code/${recipient}">
<label for="unlock">Geheime sleutel</label>
<input id="unlock" name="unlock" type="password" maxlength="64" autocomplete="off" required>
<button type="submit">Maak mijn pakje open</button>
</form>`, failed ? 403 : 200, surprise);
}

const unavailable = () => page('<p class="eyebrow">Geheime post uit Spanje</p><h1>Nog even geduld</h1><p>Dit pakje staat nog niet klaar. Vraag het even aan papa.</p>', 404);

export async function GET(_request: Request, { params }: Context) {
  const { recipient } = await params;
  if (!slugPattern.test(recipient)) return unavailable();
  const gift = findGift(recipient);
  return gift ? locked(recipient, gift.name, false, recipient === "astrid" || recipient === "gabriel") : unavailable();
}

export async function POST(request: Request, { params }: Context) {
  const { recipient } = await params;
  if (!slugPattern.test(recipient)) return unavailable();
  const gift = findGift(recipient);
  if (!gift) return unavailable();
  const denied = () => locked(recipient, gift.name, true);
  if (request.headers.get("content-type")?.split(";", 1)[0].trim() !== "application/x-www-form-urlencoded") return denied();
  if (Number(request.headers.get("content-length")) > 256) return denied();
  const body = await request.text();
  if (body.length > 256) return denied();
  const fields = new URLSearchParams(body);
  const unlock = fields.get("unlock") ?? "";
  if (fields.getAll("unlock").length !== 1 || !unlockPattern.test(unlock) || !sameSecret(unlock, gift.unlock)) return denied();

  return letter(recipient, gift.name, `<p><strong>Verrassing! €10 Roblox-tegoed voor jou.</strong></p>
<div class="copy-area"><code id="gift-code">${escapeHtml(gift.code)}</code><button type="button" id="copy-code" hidden>Kopieer code</button></div>
<p id="copy-status" class="copy-status" role="status" aria-live="polite"></p>
<script>${copyScript}</script>
<p>Wissel je code samen met papa in op het juiste Roblox-account.</p>
<a class="button" rel="noreferrer" href="https://www.roblox.com/redeem">Naar Roblox</a>`);
}
