/* Botão do chat de suporte para o site da empresa. Uso: <script src="https://sys.habeis.net/chat-site.js" data-canal="CANAL" defer></script>
   Opções: data-lado="esquerda", data-altura="24" (distância de baixo, em pixels), data-cor="#A625D6", data-texto="Suporte".
   O chat roda dentro de um quadro (iframe) do sistema: esta página não lê a conversa. */
(() => {
  "use strict";
  const s = document.currentScript, canal = s && s.dataset.canal; if (!canal || !/^[A-Za-z0-9_-]{16,40}$/.test(canal) || window.hbSac) return; window.hbSac = true;
  const org = new URL(s.src).origin, url = org + "/s.html#" + canal, K = "hb_sac_ativa", esq = s.dataset.lado === "esquerda", alt = Math.min(400, Math.max(0, +s.dataset.altura || 24)), cor = /^#[0-9a-f]{6}$/i.test(s.dataset.cor || "") ? s.dataset.cor : "#A625D6";
  const cl = [1, 3, 5].map(i => parseInt(cor.slice(i, i + 2), 16) / 255).map(v => v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4), txt = .2126 * cl[0] + .7152 * cl[1] + .0722 * cl[2] > .3 ? "#1c1826" : "#fff";
  const cx = document.createElement("div"), r = cx.attachShadow({ mode: "open" }), st = document.createElement("style"), bt = document.createElement("button"), nm = document.createElement("span"), pn = document.createElement("div"); let fr = null, on = false;
  st.textContent = ":host{all:initial}button{position:fixed;" + (esq ? "left" : "right") + ":20px;bottom:" + alt + "px;z-index:2147483000;display:flex;align-items:center;gap:8px;min-height:48px;padding:0 20px;border:0;border-radius:24px;background:" + cor + ";color:" + txt + ";font:600 16px/1 system-ui,-apple-system,'Segoe UI',Roboto,sans-serif;cursor:pointer;box-shadow:0 2px 10px rgba(28,24,38,.28)}button:focus-visible{outline:3px solid " + cor + ";outline-offset:3px}span{min-width:20px;padding:3px 5px;border-radius:10px;background:#b3261e;color:#fff;font-size:13px;text-align:center}[hidden]{display:none!important}" +
    "div{position:fixed;" + (esq ? "left" : "right") + ":20px;bottom:20px;z-index:2147483001;width:380px;height:min(640px,calc(100dvh - 40px));background:#fff;border:1px solid #dcd8e3;border-radius:12px;overflow:hidden;box-shadow:0 8px 30px rgba(28,24,38,.22)}iframe{display:block;width:100%;height:100%;border:0}@media(max-width:520px){div{inset:0;width:100%;height:100dvh;border:0;border-radius:0}}@media print{button,div{display:none!important}}";
  bt.type = "button"; bt.append(document.createTextNode((s.dataset.texto || "Suporte").slice(0, 30)), nm); nm.hidden = true; bt.setAttribute("aria-haspopup", "dialog"); pn.hidden = true; pn.setAttribute("role", "dialog"); pn.setAttribute("aria-label", "Chat de suporte"); r.append(st, bt, pn); document.body.append(cx);
  const avisa = () => fr && fr.contentWindow && fr.contentWindow.postMessage({ hb: "sac", aberto: on }, org);
  const carrega = () => { if (fr) return; fr = document.createElement("iframe"); fr.src = url; fr.title = "Chat de suporte"; fr.allow = "clipboard-write; web-share"; pn.append(fr); };
  const mostra = v => { on = v; carrega(); pn.hidden = !v; bt.hidden = v; avisa(); if (v) fr.focus(); else bt.focus(); };
  bt.onclick = () => mostra(true); r.addEventListener("keydown", e => { if (e.key === "Escape" && on) mostra(false); });
  addEventListener("message", e => {
    if (!fr || e.source !== fr.contentWindow || e.origin !== org || !e.data || e.data.hb !== "sac") return; const d = e.data; if (d.pronto) avisa(); if (d.fecha) mostra(false);
    if ("novas" in d) { const n = on ? 0 : Math.min(99, +d.novas || 0); nm.hidden = !n; nm.textContent = n || ""; bt.setAttribute("aria-label", bt.firstChild.textContent + (n ? ", " + n + " mensagem(ns) nova(s)" : "")); }
    if ("ativa" in d) try { d.ativa ? localStorage.setItem(K, "1") : localStorage.removeItem(K); } catch (x) { }
  });
  // conversa em andamento: já carrega escondido para avisar quando a equipe responder
  try { if (localStorage.getItem(K)) carrega(); } catch (x) { }
})();
