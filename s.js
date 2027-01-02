/* Chat de suporte do site (sys.habeis.net/s.html#CANAL). Sem login e sem o código do sistema.
   Tudo entra na tela por textContent (nunca HTML). Quem decide o que pode ser lido e gravado são as regras do banco (firestore.rules, sac).
   A conversa tem um id sorteado neste aparelho, que é a chave dela: fica no localStorage. Só sai daqui se a pessoa pedir o link para voltar (s.html#CANAL.ID); ao abrir, o id some do endereço na hora. */
(() => {
  "use strict";
  const P = "projects/orcamentos-c3c6a/databases/(default)/documents", API = "https://firestore.googleapis.com/v1/" + P, CH = "?key=AIzaSyCa4RNeXdBZxxDWoMlRzd29_zCkv-fNP-4", MAX = 99, PARTE = 900000, TAM = 2600000, EXT = /\.(pdf|xml|txt|log|csv|xlsx|docx)$/i;
  const [canal, volto, chave] = location.hash.slice(1).split("."), base = P + "/sac/" + canal, cx = document.getElementById("cx"), dentro = window.top !== window.self, K = "hb_sac_" + canal;
  const NADA = () => ({ l: [], st: "", num: "", pq: "", fim: false, at: "", fila: false, pos: 0 }), lidos = new Map();
  let D = null, E = null, V = NADA(), anexos = [], faixa = null, tm = 0, visto = true, ativo = Date.now(), rol = null, campo = null, est = null, pe = null;
  if (dentro) document.body.classList.add("dentro");
  const el = (t, o, ...f) => { const e = document.createElement(t); for (const k in o || {}) k in e ? e[k] = o[k] : e.setAttribute(k, o[k]); f.forEach(x => x && e.append(x)); return e; };
  const dig = v => v.replace(/\D/g, ""), espera = ms => new Promise(f => setTimeout(f, ms));
  // para a página que mostra o botão: só avisa que há mensagem nova ou que é para fechar, nunca o conteúdo
  const conta = o => { if (dentro) parent.postMessage({ hb: "sac", ...o }, "*"); };
  const guarda = () => { try { E ? localStorage.setItem(K, JSON.stringify(E)) : localStorage.removeItem(K); } catch (e) { } };
  const hora = q => { const d = new Date(q); return isNaN(d) ? "" : (d.toDateString() === new Date().toDateString() ? "" : d.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" }) + " ") + d.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }); };
  const fecha = (t, x, ...b) => cx.replaceChildren(el("div", { className: "fecha" }, el("h1", { textContent: t }), el("p", { textContent: x }), ...b));
  async function ler(...docs) {
    const r = await fetch(API + ":batchGet" + CH, { method: "POST", body: JSON.stringify({ documents: docs }) });
    if (!r.ok) throw Object.assign(new Error("leitura " + r.status), { negado: r.status === 403 || r.status === 404 });
    const l = await r.json(); return { agora: l[0].readTime, d: docs.map(n => { const a = l.find(x => (x.found || {}).name === n); return a ? a.found.fields || {} : null; }) };
  }
  const grava = w => fetch(API + ":commit" + CH, { method: "POST", body: JSON.stringify({ writes: w }) });
  const servidor = k => [{ fieldPath: k, setToServerValue: "REQUEST_TIME" }], int = n => ({ integerValue: String(n) });
  // contador do dia: o banco soma sozinho. Ninguém consegue ler, porque ele guarda o id da conversa (e o id é a chave dela)
  const soma = (tipo, agora, q, campos) => ({ update: { name: base + "/conta/" + tipo + "-" + agora.slice(0, 10).split("-").map(Number).join("-"), fields: campos }, updateMask: { fieldPaths: Object.keys(campos) }, updateTransforms: [...servidor("quando"), { fieldPath: "n", increment: int(q) }] });
  const entrada = (c, n, txt) => ({ update: { name: base + "/entrada/" + c + "_" + n, fields: { txt: { stringValue: txt } } }, updateTransforms: servidor("quando"), currentDocument: { exists: false } });
  // primeira mensagem: abre a conversa e conta no limite do dia, tudo junto ou nada
  async function abre(txt) {
    const c = Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2, "0")).join("");
    for (let i = 0; i < 6; i++) {
      const { agora } = await ler(base);
      const r = await grava([entrada(c, 0, txt), { update: { name: base + "/conversas/" + c, fields: { n: int(0) } }, updateTransforms: servidor("ult"), currentDocument: { exists: false } }, soma("dia", agora, 1, { ult: { stringValue: c } })]);
      if (r.ok || r.status === 409 && i) return c;
      if (r.status !== 403 && r.status !== 409) throw new Error("envio " + r.status);
      await espera(200 + Math.random() * 700);
    }
    throw Object.assign(new Error("limite"), { limite: true });
  }
  // arq = { n, i, s, b }: vai em partes, na mesma gravação da mensagem e do contador de anexos do dia
  async function manda(o, arq) {
    const pt = []; if (arq) { for (let i = 0; i < arq.b.length; i += PARTE) pt.push(arq.b.slice(i, i + PARTE)); o = { ...o, f: { n: arq.n, p: pt.length, i: arq.i ? 1 : 0 } }; } const txt = JSON.stringify(o);
    for (let i = 0; i < 6; i++) {
      const { agora, d: [c] } = await ler(base + "/conversas/" + E.c); if (!c || c.fim && c.fim.timestampValue) throw Object.assign(new Error("fechada"), { fechada: true });
      const n = +c.n.integerValue + 1; if (n > MAX) throw Object.assign(new Error("cheia"), { cheia: true });
      const id = E.c + "_" + n;
      const r = await grava([...pt.map((d, k) => ({ update: { name: base + "/arquivos/" + id + "_" + k, fields: { c: { stringValue: E.c }, dado: { stringValue: d } } }, updateTransforms: servidor("quando"), currentDocument: { exists: false } })),
        ...(arq ? [soma("arq", agora, pt.length, { q: int(pt.length), ult: { stringValue: id } })] : []), entrada(E.c, n, txt), { update: { name: base + "/conversas/" + E.c, fields: { n: int(n) } }, updateMask: { fieldPaths: ["n"] }, updateTransforms: servidor("ult"), currentDocument: { exists: true } }]);
      if (r.ok) return n;
      if (r.status !== 403 && r.status !== 409) throw new Error("envio " + r.status);
      await espera(2100);                                                    // as regras pedem um intervalo entre uma mensagem e outra
    }
    throw Object.assign(new Error("ocupado"), arq ? { anexos: true } : { negado: true });
  }
  const erro = e => e.anexos ? "Não deu para enviar o anexo. O chat pode ter atingido o limite de anexos de hoje. Você pode continuar escrevendo." : e.limite ? "O chat não pode abrir novas conversas agora ou atingiu o limite de hoje. " + outro() : e.fechada ? "Esta conversa foi encerrada. Comece uma nova." : e.cheia ? "Esta conversa ficou muito longa. " + outro() : e.negado ? "O chat não está disponível agora. " + outro() : "Não foi possível enviar. Confira a internet e tente de novo; o que você escreveu continua aqui.";
  const outro = () => D && D.zap ? "Fale com a gente pelo WhatsApp." : "Tente de novo mais tarde.";
  function aberto() {
    const p = Object.fromEntries(new Intl.DateTimeFormat("en-US", { timeZone: "America/Sao_Paulo", weekday: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(new Date()).map(x => [x.type, x.value])), h = D.h || {}, a = p.hour + ":" + p.minute;
    return (h.d || []).includes(["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(p.weekday)) && a >= h.i && a < h.f;
  }
  // quando o atendimento volta, no horário de Brasília
  function retorno() {
    const h = D.h || {}, sem = ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"], p = Object.fromEntries(new Intl.DateTimeFormat("en-US", { timeZone: "America/Sao_Paulo", weekday: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(new Date()).map(x => [x.type, x.value])), w = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(p.weekday);
    for (let i = 0; i < 8; i++) if ((h.d || []).includes((w + i) % 7) && (i || p.hour + ":" + p.minute < h.i)) return (i ? i === 1 ? "amanhã" : sem[(w + i) % 7] : "hoje") + ", às " + h.i;
    return "";
  }
  const zap = (t, cls) => /^\d{12,13}$/.test(D.zap || "") ? el("a", { className: cls || "", href: "https://wa.me/" + D.zap, target: "_blank", rel: "noopener noreferrer", textContent: t }) : null;
  function topo(sub) {
    const x = dentro ? el("button", { type: "button", className: "x", textContent: "×", "aria-label": "Fechar o chat" }) : null; if (x) x.onclick = () => conta({ fecha: true });
    est = el("p", { textContent: sub, role: "status" });
    return el("header", {}, /^data:image\/(png|jpeg|webp);base64,/.test(D.logo || "") ? el("img", { src: D.logo, alt: D.empresa }) : null, el("div", {}, el("h1", { textContent: D.titulo }), est), x);
  }
  /* ---------- anexos ---------- */
  const leArq = f => new Promise((ok, no) => { const r = new FileReader(); r.onerror = () => no(new Error("Não foi possível ler " + f.name + ".")); r.onload = () => ok(String(r.result)); r.readAsDataURL(f); });
  const nomeArq = n => String(n || "arquivo").replace(/[^\p{L}\p{N}._ -]/gu, "_").replace(/^\.+/, "").slice(-100) || "arquivo", tam = s => s >= 1048576 ? (s / 1048576).toFixed(1).replace(".", ",") + " MB" : Math.max(1, Math.round(s / 1024)) + " KB";
  // imagem vai sempre refeita como JPEG menor: ocupa pouco e não leva localização nem outros dados da câmera
  async function preparar(f) {
    const n = nomeArq(f.name);
    if (/\.(pfx|p12)$/i.test(n)) throw new Error("Por segurança, não envie certificado digital por aqui.");
    if (/^image\//.test(f.type || "")) {
      const im = new Image(), u = await leArq(f); await new Promise((ok, no) => { im.onload = ok; im.onerror = () => no(new Error("Não foi possível abrir a imagem " + n + ".")); im.src = u; });
      for (let m = 1600; ; m = Math.round(m * .75)) { const k = Math.min(1, m / Math.max(im.width, im.height)), c = document.createElement("canvas"); c.width = Math.max(1, Math.round(im.width * k)); c.height = Math.max(1, Math.round(im.height * k)); const g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); g.drawImage(im, 0, 0, c.width, c.height); const d = c.toDataURL("image/jpeg", .7); if (d.length < 300000 || m < 400) return { n: n.replace(/\.\w+$/, "") + ".jpg", i: true, s: Math.round(d.length * .75), b: d.split(",")[1] }; }
    }
    if (!EXT.test(n)) throw new Error("Tipo de arquivo não aceito: " + n + ". Envie imagem, PDF, XML, TXT, CSV, XLSX ou DOCX.");
    if (f.size > TAM) throw new Error(n + " passa de 2,5 MB."); if (!f.size) throw new Error(n + " está vazio.");
    return { n, i: false, s: f.size, b: (await leArq(f)).split(",")[1] || "" };
  }
  function junta(a) { const k = E.c + "_" + a.b; if (!lidos.has(k)) { const p = ler(...Array.from({ length: Math.min(4, +a.p || 0) }, (_, i) => base + "/arquivos/" + k + "_" + i)).then(({ d }) => { if (!d.length || d.some(x => !x)) throw new Error("incompleto"); return d.map(x => x.dado.stringValue).join(""); }); p.catch(() => lidos.delete(k)); lidos.set(k, p); } return lidos.get(k); }
  function amplia(src) { const f = el("button", { type: "button", className: "zoom", "aria-label": "Fechar a imagem" }, el("img", { src, alt: "" })), de = document.activeElement; f.onclick = () => { f.remove(); if (de) de.focus(); }; f.onkeydown = e => { if (e.key === "Escape") { e.stopPropagation(); f.click(); } }; document.body.append(f); f.focus(); }
  function anexo(a) {
    if (/^image\/(png|jpeg|webp)$/.test(a.t || "")) {
      const b = el("button", { type: "button", className: "img", textContent: "Carregando imagem..." }), poe = () => junta(a).then(d => { const src = "data:" + a.t + ";base64," + d, im = el("img", { src, alt: "Imagem: " + a.n }); im.onload = () => { if (rol && rol._fim) rol.scrollTop = rol.scrollHeight; }; b.replaceChildren(im); b.onclick = () => amplia(src); }).catch(() => { b.textContent = "Mostrar imagem"; b.onclick = poe; }); poe(); return b;
    }
    const b = el("button", { type: "button", className: "arq" }, el("span", { textContent: a.n || "arquivo" }), el("small", { textContent: tam(+a.s || 0) + " · baixar" }));
    b.onclick = async () => { b.disabled = true; try { const d = atob(await junta(a)), u = new Uint8Array(d.length); for (let i = 0; i < d.length; i++) u[i] = d.charCodeAt(i); const x = el("a", { href: URL.createObjectURL(new Blob([u], { type: "application/octet-stream" })), download: nomeArq(a.n) }); x.click(); setTimeout(() => URL.revokeObjectURL(x.href), 5000); } catch (e) { b.lastChild.textContent = "Não foi possível baixar. Tente de novo."; } b.disabled = false; };
    return b;
  }
  /* ---------- "Ficou resolvido?": uma resposta por pergunta. Só dá para gravar com a chave sorteada, e as regras do banco não deixam mudar depois ---------- */
  async function pergunta(pq, cx, ja) {
    const [t, k] = pq.split("."), nome = P + "/licencas/" + t + "/pesquisas/" + k, obg = r => cx.replaceChildren(el("p", { className: "sis", role: "status", textContent: r === "nao" ? "Obrigado por contar. A nossa equipe volta a falar com você." : "Obrigado pela resposta! Conte sempre com a gente." }));
    let d = null; try { d = (await ler(nome)).d[0]; } catch (e) { console.warn("pesquisa", e); } if (!cx.isConnected && !ja) return null;
    if (!d) return null; if (d.st.stringValue !== "aberta") { obg(d.r && d.r.stringValue); return d; } if (Date.parse(d.ate.timestampValue) < Date.now()) return null;
    let r = ""; const tx = el("textarea", { rows: 3, maxLength: 1000 }), rot = el("span", {}), st = el("p", { className: "erro", role: "alert", hidden: true }), ok = el("button", { type: "button", className: "p", textContent: "Enviar resposta" }), mais = el("div", { hidden: true }, el("label", {}, rot, tx), st, ok);
    const bs = [["sim", "Sim, resolveu"], ["nao", "Ainda não"]].map(([v, n]) => { const b = el("button", { type: "button", className: "ax", textContent: n, "aria-pressed": "false" }); b.onclick = () => { if (ok.disabled) return; r = v; bs.forEach(x => x.setAttribute("aria-pressed", x === b)); rot.textContent = v === "nao" ? "O que faltou? (opcional)" : "Quer contar como foi? (opcional)"; mais.hidden = false; }; return b; });
    ok.onclick = async () => {
      if (ok.disabled || !r) return; ok.disabled = true; ok.textContent = "Enviando..."; st.hidden = true;
      try {
        const q = await grava([{ update: { name: nome, fields: { st: { stringValue: "respondida" }, r: { stringValue: r }, t: { stringValue: tx.value.trim() } } }, updateMask: { fieldPaths: ["st", "r", "t"] }, updateTransforms: servidor("em"), currentDocument: { exists: true } }]);
        if (!q.ok) { const v = (await ler(nome)).d[0]; if (!v || v.st.stringValue === "aberta") throw new Error("resposta " + q.status); } obg(r);
      } catch (e) { console.warn("pesquisa", e); st.textContent = "Não foi possível enviar. Confira a internet e tente de novo."; st.hidden = false; ok.disabled = false; ok.textContent = "Enviar resposta"; }
    };
    cx.replaceChildren(el("section", { className: "pq", "aria-labelledby": "pq_t" }, el("h2", { id: "pq_t", textContent: "Ficou resolvido?" }), el("div", { className: "pqB" }, ...bs), mais, el("p", { className: "pe", textContent: "Se ainda não ficou resolvido, a nossa equipe volta a falar com você." }))); return d;
  }
  // link enviado depois de um atendimento por telefone ou WhatsApp: s.html#pesquisa.EMPRESA.CHAVE
  async function soPergunta() {
    if (!/^[A-Za-z0-9_-]{1,60}$/.test(volto || "") || !/^[a-f0-9]{32}$/.test(chave || "")) return fecha("Link incompleto", "Confira o endereço ou peça o link de novo.");
    const a = el("div", { className: "rol" }), d = await pergunta(volto + "." + chave, a, true); if (!d) return fecha("Esta pergunta não está mais aberta", "Se precisar de ajuda, fale com a nossa equipe. Será um prazer atender você.");
    tinge(d.cor.stringValue); const emp = d.emp.stringValue; document.title = emp; cx.replaceChildren(el("header", {}, el("div", {}, el("h1", { textContent: emp }), el("p", { textContent: "Atendimento nº " + d.num.stringValue }))), a);
  }
  function tinge(c) {
    const cor = /^#[0-9a-f]{6}$/i.test(c) ? c : "#A625D6", s = document.documentElement.style; s.setProperty("--cor", cor);
    const lum = [1, 3, 5].map(i => parseInt(cor.slice(i, i + 2), 16) / 255).map(v => v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); if (.2126 * lum[0] + .7152 * lum[1] + .0722 * lum[2] > .3) s.setProperty("--txt", "#1c1826");
  }
  const fora = () => aberto() ? null : el("p", { className: "nota", textContent: D.fora });
  function inicio() {
    V = NADA(); anexos = []; lidos.clear(); rol = null; clearTimeout(tm); solta(); const cs = {}, itens = [];
    const c = (k, rot, o, ob) => { const e = el(o.rows ? "textarea" : "input", { name: k, required: !!ob, ...o }), er = el("span", { className: "erro", id: "e_" + k, hidden: true }); e.setAttribute("aria-describedby", "e_" + k); cs[k] = e; const l = el("label", {}, rot, ob ? null : el("small", { textContent: " (opcional)" }), e, er); itens.push({ k, e, er, ob }); return l; };
    const falta = i => { const v = i.e.value.trim(), n = dig(v).length; return !v ? i.ob ? "Preencha este campo." : "" : i.k === "tel" && (n < 10 || n > 13) ? "Informe o telefone com DDD." : i.k === "doc" && n !== 11 && n !== 14 ? "Confira o CPF ou CNPJ." : ""; }, poe = (i, m) => { i.er.textContent = m; i.er.hidden = !m; m ? i.e.setAttribute("aria-invalid", "true") : i.e.removeAttribute("aria-invalid"); };
    const st = el("p", { className: "erro", role: "alert", hidden: true }), b = el("button", { type: "submit", className: "p", textContent: "Iniciar conversa" });
    const f = el("form", { noValidate: true }, c("nome", "Seu nome", { maxLength: 80, autocomplete: "name" }, true), c("emp", "Empresa", { maxLength: 120, autocomplete: "organization" }), c("tel", "WhatsApp ou telefone", { type: "tel", maxLength: 20, autocomplete: "tel", placeholder: "(33) 99999-0000" }, true), c("doc", "CPF ou CNPJ", { maxLength: 20, inputMode: "numeric" }), c("t", "Como podemos ajudar?", { rows: 4, maxLength: 1500 }, true), st, b);
    f.addEventListener("input", ev => itens.forEach(i => { if (i.e === ev.target && !i.er.hidden) poe(i, falta(i)); }));
    f.addEventListener("submit", async ev => {
      ev.preventDefault(); if (b.disabled) return; let prim = null; itens.forEach(i => { const m = falta(i); poe(i, m); if (m && !prim) prim = i.e; }); if (prim) return prim.focus();
      const v = {}; itens.forEach(i => { if (i.e.value.trim()) v[i.k] = i.e.value.trim(); }); st.hidden = true; b.disabled = true; b.textContent = "Enviando...";
      try { const id = await abre(JSON.stringify(v)); E = { c: id, m: [{ n: 0, t: v.t, q: new Date().toISOString() }], v: 0 }; guarda(); ativo = Date.now(); conversa(); campo.focus(); }
      catch (e) { st.textContent = erro(e); st.hidden = false; b.disabled = false; b.textContent = "Iniciar conversa"; }
    });
    const pol = /^https:\/\//.test(D.politica || "") ? el("a", { href: D.politica, target: "_blank", rel: "noopener noreferrer", textContent: "Política de privacidade" }) : null;
    cx.replaceChildren(topo(D.empresa), el("div", { className: "rol" }, fora(), el("p", { className: "intro", textContent: D.texto }), f, el("p", { className: "pe" }, "Usamos estes dados só para atender você. Nunca informe senhas nem dados de cartão. ", pol), zap("Prefiro falar pelo WhatsApp")));
  }
  function conversa() {
    rol = el("div", { className: "rol", role: "log", "aria-live": "polite", tabIndex: 0, "aria-label": "Mensagens" }); pe = el("div", { className: "env" }); faixa = el("div", { className: "faixa", hidden: true }); cx.replaceChildren(topo(""), faixa, rol, pe); rol._k = pe._k = faixa._k = null; rol.onscroll = () => { rol._fim = rol.scrollHeight - rol.scrollTop - rol.clientHeight < 120; }; pinta(); agenda(1500); liga();
  }
  function caixa() {
    const st = el("p", { className: "erro", role: "alert", hidden: true }), b = el("button", { type: "submit", className: "p", textContent: "Enviar" }), li = el("div", { className: "sel" }), inp = el("input", { type: "file", multiple: true, accept: "image/*,.pdf,.xml,.txt,.log,.csv,.xlsx,.docx", hidden: true, tabIndex: -1, "aria-hidden": "true" }), bx = el("button", { type: "button", className: "ax", textContent: "Anexar" }), f = el("form", {}, campo = el("textarea", { rows: 2, maxLength: 1500, placeholder: "Escreva sua mensagem", "aria-label": "Sua mensagem" }), el("div", { className: "ac" }, bx, inp, b));
    const mostra = () => li.replaceChildren(...anexos.map((a, i) => { const t = el("button", { type: "button", textContent: "×", "aria-label": "Tirar " + a.n }); t.onclick = () => { if (b.disabled) return; anexos.splice(i, 1); mostra(); campo.focus(); }; return el("span", {}, a.n + " (" + tam(a.s) + ")", t); }));
    const junta1 = async l => { st.hidden = true; for (const x of l) { if (anexos.length >= 5) { st.textContent = "Até 5 anexos por vez."; st.hidden = false; break; } try { anexos.push(await preparar(x)); } catch (e) { st.textContent = e.message; st.hidden = false; } } mostra(); campo.focus(); };
    bx.onclick = () => inp.click(); inp.onchange = () => { const l = [...inp.files]; inp.value = ""; junta1(l); }; mostra();
    campo.addEventListener("paste", e => { const l = [...(e.clipboardData && e.clipboardData.files || [])]; if (l.length) { e.preventDefault(); junta1(l); } });
    cx.ondragover = e => e.preventDefault(); cx.ondrop = e => { e.preventDefault(); if (pe.contains(f) && !b.disabled) junta1([...e.dataTransfer.files]); };
    campo.addEventListener("keydown", e => { if (e.key === "Enter" && !e.shiftKey && !e.isComposing && matchMedia("(pointer:fine)").matches) { e.preventDefault(); f.requestSubmit(); } });
    f.addEventListener("submit", async ev => {
      ev.preventDefault(); let t = campo.value.trim(); if (!t && !anexos.length || b.disabled) return; b.disabled = bx.disabled = campo.readOnly = true; b.textContent = "Enviando..."; st.hidden = true;
      try {
        // um anexo por mensagem: o que já foi sai da lista, então uma falha no meio não repete nada
        do { const a = anexos[0], n = await manda(t ? { t } : {}, a); E.m.push({ n, t, q: new Date().toISOString(), ...(a ? { f: [{ b: String(n), n: a.n, t: a.i ? "image/jpeg" : "", s: a.s, p: Math.ceil(a.b.length / PARTE) }] } : {}) }); if (a) { lidos.set(E.c + "_" + n, Promise.resolve(a.b)); anexos.shift(); mostra(); } t = ""; guarda(); campo.value = ""; ativo = Date.now(); rol._fim = true; pinta(); } while (anexos.length);
        agenda(4000);
      }
      catch (e) { if (e.fechada) { await olha().catch(() => { }); if (V.fim) return; } st.textContent = erro(e); st.hidden = false; }
      finally { b.disabled = bx.disabled = campo.readOnly = false; b.textContent = "Enviar"; if (campo.isConnected) campo.focus(); }
    });
    // para voltar à mesma conversa depois, aqui ou em outro aparelho
    const lk = el("button", { type: "button", className: "l", textContent: "Guardar o link para voltar depois" }), lt = el("p", { className: "pe", role: "status", hidden: true }), url = location.origin + location.pathname + "#" + canal + "." + E.c, diz = (...x) => { lt.replaceChildren(...x); lt.hidden = false; };
    lk.onclick = async () => { const av = "Quem tiver o link vê esta conversa: guarde só com você."; try { if (navigator.share && matchMedia("(pointer:coarse)").matches) { await navigator.share({ title: document.title, url }); return diz(av); } await navigator.clipboard.writeText(url); diz("Link copiado. " + av); } catch (e) { if (e.name === "AbortError") return; const i = el("input", { readOnly: true, value: url, "aria-label": "Link da conversa" }); diz("Copie o link abaixo. " + av, i); i.select(); } };
    pe.replaceChildren(st, li, f, el("p", { className: "pe" }, "Nunca informe senhas nem dados de cartão. ", lk), lt);
  }
  // situação e a saída: desistir da fila ou encerrar, sempre com uma segunda confirmação (a página que hospeda pode bloquear confirm)
  function pintaFaixa() {
    const re = !V.fim && (V.fila || !V.num) && !aberto() && retorno(), f = V.fim ? "" : re ? (V.pos ? "Você é o " + V.pos + "º da fila." : "Seu chamado está guardado.") + " O atendimento volta " + re + "." : V.fila ? V.pos === 1 ? "Você é o próximo a ser atendido." : V.pos ? "Você é o " + V.pos + "º da fila. " + (V.pos === 2 ? "Há 1 pessoa" : "Há " + (V.pos - 1) + " pessoas") + " na sua frente." : "Você está na fila." : !V.num ? "Assim que a equipe receber, você entra na fila." : V.at ? V.at + " está com o seu atendimento." : "", esp = V.fila || !V.num, sai = esp || V.at && V.st !== "Com a equipe técnica", k = f + "|" + sai;
    if (faixa._k === k || f && faixa._e === esp && faixa.querySelector(".ax")) return; faixa._k = k; faixa._e = esp; faixa.hidden = !f; faixa.classList.toggle("fila", V.fila && !V.fim);   // a fila andar não desfaz a confirmação aberta if (!f) return;
    const nor = () => { const b = el("button", { type: "button", className: "l", textContent: esp ? "Desistir" : "Encerrar" }); b.onclick = perg; faixa.replaceChildren(el("span", { textContent: f, role: "status" }), sai ? b : ""); return b; };
    const perg = () => {
      const s = el("button", { type: "button", className: "ax", textContent: esp ? "Sim, desistir" : "Sim, encerrar" }), n = el("button", { type: "button", className: "ax", textContent: "Continuar" }), t = el("span", { textContent: esp ? "Desistir do atendimento? O chamado será cancelado." : "Encerrar esta conversa?" });
      n.onclick = () => { nor().focus(); faixa._k = ""; pintaFaixa(); }; s.onclick = async () => { s.disabled = n.disabled = true; t.textContent = "Enviando..."; try { await manda({ sair: 1 }); E.sair = esp ? 1 : 2; guarda(); V.fim = true; clearTimeout(tm); pinta(); } catch (e) { if (e.fechada) { await olha().catch(() => { }); return; } t.textContent = erro(e); s.disabled = n.disabled = false; } };
      faixa.replaceChildren(t, el("div", { className: "ac" }, s, n)); s.focus();
    }; nor();
  }
  function pinta() {
    if (E.sair) V.fim = true;
    const tem = new Set(V.l.map(x => x.i)); E.m = E.m.filter(m => !tem.has("c" + m.n));
    const l = V.l.concat(E.m.map(m => ({ i: "c" + m.n, t: m.t, q: m.q, f: m.f, p: 1 }))), k = JSON.stringify([l, V.fim]);
    est.textContent = E.sair === 1 ? "Você desistiu do atendimento" : V.fim ? "Conversa encerrada" : V.num ? "Chamado nº " + V.num + " · " + (V.fila ? V.pos ? V.pos + "º na fila" : "Na fila" : V.st) : "Mensagem recebida. Estamos abrindo o seu chamado.";
    pintaFaixa();
    if (rol._k !== k) {
      const novo = rol._k === null, perto = rol._fim || rol.scrollHeight - rol.scrollTop - rol.clientHeight < 120, ja = new Set([...rol.children].map(e => e.dataset.i)); rol._k = k;
      if (novo && !V.fim) { const n = fora(); if (n) { n.append(" Pode sair desta página: a conversa fica guardada neste aparelho. Para abrir em outro, guarde o link."); n.dataset.i = "fora"; rol.append(n); } }
      l.forEach(x => { if (ja.has(x.i)) { if (!x.p) { const s = [...rol.children].find(e => e.dataset.i === x.i).querySelector(":scope > small"); if (s) s.textContent = hora(x.q); } return; } if (x.s) { const e = el("p", { className: "sis", textContent: x.t }); e.dataset.i = x.i; return rol.append(e); } const e = el("div", { className: x.e ? "m" : "m eu" }, x.e ? el("b", { textContent: x.n || D.empresa }) : null, x.t ? el("span", { textContent: x.t }) : null, ...(Array.isArray(x.f) ? x.f.slice(0, 8).map(anexo) : []), el("small", { textContent: hora(x.q) + (x.p ? " · enviada" : "") })); e.dataset.i = x.i; rol.append(e); });
      if (novo || perto) { rol.scrollTop = rol.scrollHeight; rol._fim = true; }
    }
    const kp = V.fim + "|" + V.pq; if (pe._k !== kp) {
      pe._k = kp; if (!V.fim) caixa(); else {
        const pq = V.pq && !E.sair ? el("div", {}) : null;
        const b = el("button", { type: "button", className: pq ? "ax" : "p", textContent: "Iniciar nova conversa" }), s = el("button", { type: "button", className: "l", textContent: "Apagar deste aparelho" });
        b.onclick = s.onclick = () => { E = null; guarda(); conta({ novas: 0 }); inicio(); }; pe.replaceChildren(pq || "", el("p", { className: "sis", textContent: E.sair === 1 ? "Tudo bem, cancelamos o seu pedido. Se precisar, é só começar outra conversa." : "Esta conversa foi encerrada. Se precisar, comece outra: abrimos um novo chamado." }), el("div", { className: "fim" }, b, s)); if (pq) pergunta(V.pq, pq);
      }
    }
    const e = V.l.filter(x => x.e || x.s).length; if (visto && !document.hidden) { if (E.v !== e) E.v = e; } guarda(); conta({ novas: Math.max(0, e - E.v), ativa: !V.fim });
  }
  async function olha() {
    const de = E, { d: [c, fl] } = await ler(base + "/conversas/" + de.c, base + "/conta/fila"); if (E !== de) return;      // já é outra conversa
    aplica(!!c, c && c.pub && c.pub.stringValue, !!(c && c.fim && c.fim.timestampValue), (fl && fl.l && fl.l.arrayValue.values || []).map(v => v.stringValue));
  }
  function aplica(existe, pub, fim, nf) {
    if (!existe) { E = null; guarda(); return inicio(); }
    let p = {}; try { p = JSON.parse(pub || "{}"); } catch (e) { } const l = Array.isArray(p.l) ? p.l : [], num = String(p.num || ""), i = nf.indexOf(num), pos = i < 0 ? 0 : i - nf.lastIndexOf("|", i);   // "|" separa as filas: o lugar conta a partir do começo da fila dele
    if (l.length !== V.l.length || pos !== V.pos) ativo = Date.now();
    V = { l, st: String(p.st || ""), num, pq: /^[A-Za-z0-9_-]{1,60}\.[a-f0-9]{32}$/.test(p.pq || "") ? p.pq : "", at: String(p.at || ""), fila: p.fila === 1, pos, fim }; pinta(); if (V.fim) solta();
  }
  /* ---------- na hora: o banco avisa esta página a cada mudança da conversa e da fila. Se não der para ligar, agenda() continua conferindo ---------- */
  const SDK = [["firebase-app-compat.js", "sha384-AQ3POAMqIhwS81FrUH95ekxqBZHeP5tG2JfEL3+7GuTtfRLWnrRh32UxwzM+//A9"], ["firebase-firestore-compat.js", "sha384-qn4Jh88HhJA8dplNQyGjOh9OGI4izVhrfj/qIFgaKcdgOE06pXqIKGlsCILZcLAC"]]; let sdk = null, un = null, viva = false;
  const script = ([n, h]) => new Promise((ok, no) => { const s = el("script", { src: "https://www.gstatic.com/firebasejs/10.12.2/" + n, integrity: h, crossOrigin: "anonymous" }); s.onload = ok; s.onerror = () => no(new Error("sem " + n)); document.head.append(s); });
  const solta = () => { if (un) un(); un = null; viva = false; };
  async function liga() {
    if (un || !E || V.fim) return; const de = E; let morto = false, c = null, f = null; const us = []; un = () => { morto = true; us.forEach(u => u()); };
    try {
      await (sdk = sdk || script(SDK[0]).then(() => script(SDK[1])).then(() => firebase.initializeApp({ projectId: "orcamentos-c3c6a", apiKey: "AIzaSyCa4RNeXdBZxxDWoMlRzd29_zCkv-fNP-4" }).firestore())); if (morto || E !== de) return;
      const db = await sdk, sac = db.collection("sac").doc(canal), cai = e => { if (morto) return; console.warn("chat ao vivo", e); solta(); agenda(3000); };
      const ve = () => { if (morto || E !== de || !c || !f) return; const antes = viva; viva = !c.metadata.fromCache && !f.metadata.fromCache; if (viva) { const d = c.data() || {}; aplica(c.exists, d.pub, !!d.fim, (f.data() || {}).l || []); } if (antes !== viva) agenda(); };
      us.push(sac.collection("conversas").doc(de.c).onSnapshot({ includeMetadataChanges: true }, d => { c = d; ve(); }, cai), sac.collection("conta").doc("fila").onSnapshot({ includeMetadataChanges: true }, d => { f = d; ve(); }, cai));
    } catch (e) { console.warn("chat ao vivo", e); sdk = null; if (!morto) solta(); }
  }
  // confere mais vezes quando a conversa está andando e vai espaçando; escondido ou parado há meia hora, para
  const agenda = ms => { clearTimeout(tm); const par = Date.now() - ativo; if (!E || V.fim || par > 18e5 && !(visto && !document.hidden)) return; tm = setTimeout(async () => { try { await olha(); } catch (e) { console.warn("chat", e); } liga(); agenda(); }, ms || (viva ? 12e4 : !visto || document.hidden ? 45e3 : par < 12e4 ? 6e3 : par < 6e5 || V.fila ? 15e3 : 45e3)); };
  const volta = () => { if (E && rol && !document.hidden) { ativo = Date.now(); agenda(300); } };
  document.addEventListener("visibilitychange", volta); addEventListener("online", volta); addEventListener("hashchange", () => location.reload());
  addEventListener("message", e => { if (e.source !== parent || !e.data || e.data.hb !== "sac") return; visto = !!e.data.aberto; if (visto) { volta(); if (E && rol) pinta(); } });
  (async () => {
    if (canal === "pesquisa") return soPergunta();
    if (!/^[A-Za-z0-9_-]{16,40}$/.test(canal)) return fecha("Link incompleto", "Confira o endereço ou peça o link de novo.");
    try { E = JSON.parse(localStorage.getItem(K)); if (!E || !/^[a-f0-9]{32}$/.test(E.c) || !Array.isArray(E.m)) E = null; } catch (e) { E = null; }
    if (volto !== undefined) { history.replaceState(null, "", location.pathname + location.search + "#" + canal); if (/^[a-f0-9]{32}$/.test(volto) && !(E && E.c === volto)) { E = { c: volto, m: [], v: 0 }; guarda(); } }
    try {
      const { d: [c] } = await ler(base); if (!c) throw Object.assign(new Error("fechado"), { negado: true }); D = JSON.parse(c.def.stringValue); document.title = D.titulo + " – " + D.empresa;
      tinge(D.cor);
      if (E) { conversa(); await olha(); } else inicio(); conta({ pronto: true });
    } catch (e) { const b = el("button", { type: "button", className: "p", textContent: "Tentar de novo" }); b.onclick = () => location.reload(); e.negado ? fecha("Chat indisponível", "O atendimento por aqui não está disponível agora.") : fecha("Não foi possível abrir", "Confira a internet e tente de novo.", b); }
  })();
})();
