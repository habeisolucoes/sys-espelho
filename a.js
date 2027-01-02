/* Página de quem assina (sys.habeis.net/a.html#ID) e de conferência (a.html#v=CÓDIGO). Sem login e sem o código do sistema.
   O ID vai depois do # para não ficar gravado em servidor nenhum. Tudo entra na tela por textContent (nunca HTML).
   O documento só abre com o código de acesso. Quem decide o que pode ser lido e gravado são as regras do banco (firestore.rules, assinar). */
(() => {
  "use strict";
  const P = "projects/orcamentos-c3c6a/databases/(default)/documents", API = "https://firestore.googleapis.com/v1/" + P, CH = "?key=AIzaSyCa4RNeXdBZxxDWoMlRzd29_zCkv-fNP-4";
  const id = location.hash.slice(1), base = P + "/assinar/" + id, cx = document.getElementById("cx"); let D = null, chave = "", pdf = null, sujo = false, abriu = null;
  if (window.top !== window.self) { cx.textContent = ""; return; }                     // não abre dentro de outro site
  const el = (t, o, ...f) => { const e = document.createElement(t); for (const k in o || {}) k in e ? e[k] = o[k] : e.setAttribute(k, o[k]); f.forEach(x => x && e.append(x)); return e; };
  const aviso = (t, x) => cx.replaceChildren(el("div", { className: "fim" }, el("h1", { textContent: t }), el("p", { textContent: x })));
  const nota = (t, c) => el("p", { className: "nota " + (c || ""), textContent: t, role: "status" });
  const hex = async b => Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", b)), x => x.toString(16).padStart(2, "0")).join(""), resumo = t => hex(new TextEncoder().encode(t));
  const dig = v => v.replace(/\D/g, ""), data = v => /^\d{4}-\d\d-\d\d$/.test(v || "") ? v.split("-").reverse().join("/") : "", hora = v => { const d = new Date(v); return isNaN(d) ? "" : d.toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo", dateStyle: "short", timeStyle: "medium" }); };
  const cpfOk = c => { if (c.length !== 11 || /^(\d)\1+$/.test(c)) return false; for (const t of [9, 10]) { let s = 0; for (let i = 0; i < t; i++) s += +c[i] * (t + 1 - i); if (s * 10 % 11 % 10 !== +c[t]) return false; } return true; };
  async function ler(docs) {
    const r = await fetch(API + ":batchGet" + CH, { method: "POST", body: JSON.stringify({ documents: docs }) });
    if (!r.ok) throw Object.assign(new Error("leitura " + r.status), { negado: r.status === 403 || r.status === 404 });
    const l = await r.json(); return docs.map(n => { const a = l.find(x => (x.found || {}).name === n); return a ? a.found.fields : null; });
  }
  const erroRede = "Não foi possível concluir. Confira a internet e tente de novo.";
  // cada ato (abriu, assinou, recusou) só pode ser gravado uma vez; a hora é a do servidor
  async function grava(tipo, o) {
    const r = await fetch(API + ":commit" + CH, { method: "POST", body: JSON.stringify({ writes: [{ update: { name: base + "/atos/" + tipo, fields: { txt: { stringValue: JSON.stringify(o) }, h: { stringValue: D.h }, chave: { stringValue: chave } } }, updateTransforms: [{ fieldPath: "quando", setToServerValue: "REQUEST_TIME" }], currentDocument: { exists: false } }] }) });
    if (!r.ok) throw Object.assign(new Error("envio " + r.status), { negado: r.status === 403 || r.status === 409 || r.status === 400 });
  }
  const aparelho = () => ({ ua: navigator.userAgent.slice(0, 220), tela: screen.width + "x" + screen.height, fuso: Intl.DateTimeFormat().resolvedOptions().timeZone || "", qd: new Date().toISOString() });
  const jaFiz = v => { try { if (v) localStorage.setItem("hb_as_" + id, v); return localStorage.getItem("hb_as_" + id) || ""; } catch (e) { return ""; } };
  async function arquivo(pre, n, h) {
    const l = []; for (let i = 0; i < n; i++) { const [f] = await ler([P + "/assinar_arq/" + D.arq + "/partes/" + pre + "_" + i]); if (!f) throw new Error("parte"); l.push(Uint8Array.from(atob(f.d.stringValue), c => c.charCodeAt(0))); }
    const u = new Uint8Array(l.reduce((a, x) => a + x.length, 0)); let p = 0; l.forEach(x => { u.set(x, p); p += x.length; });
    if (await hex(u) !== h) throw Object.assign(new Error("hash"), { alterado: true }); return u;
  }
  const baixa = (u, n) => { const a = el("a", { href: URL.createObjectURL(new Blob([u], { type: "application/pdf" })), download: n }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); };
  const nomeArq = s => D.nome.replace(/\.pdf$/i, "").replace(/[^\w\-. À-ÿ]/g, "_") + (s || "") + ".pdf";
  function cabeca(tit, sub) {
    cx.replaceChildren(); if (/^data:image\/(png|jpeg|webp);base64,/.test(D.logo || "")) cx.append(el("img", { className: "logo", src: D.logo, alt: D.emp })); else cx.append(el("p", { className: "emp", textContent: D.emp }));
    cx.append(el("h1", { textContent: tit, tabIndex: -1 }), el("p", { className: "res", textContent: sub }));
  }
  const pessoas = () => el("ul", { className: "quem" }, ...D.partes.map(p => el("li", {}, el("span", {}, p.n, el("small", { textContent: p.p })), el("span", { className: p.st === "assinou" ? "ok" : "", textContent: p.st === "assinou" ? "Assinou" : p.st === "recusou" ? "Recusou" : "Pendente" }))));
  const falar = () => /^\d{12,13}$/.test(D.zap || "") ? el("a", { className: "sec", href: "https://wa.me/" + D.zap, target: "_blank", rel: "noopener noreferrer", textContent: "Falar com a empresa" }) : null;

  function pedeCodigo() {
    const i = el("input", { id: "cod", maxLength: 7, autocomplete: "one-time-code", required: true }), er = el("p", { className: "erro", role: "alert", hidden: true }), b = el("button", { type: "submit", textContent: "Abrir documento" }); i.setAttribute("autocapitalize", "characters"); i.spellcheck = false; let err = 0;
    const f = el("form", { className: "cod", noValidate: true }, el("div", { className: "c" }, el("label", { htmlFor: "cod", textContent: "Código de acesso" }), i, er), b), diz = t => { er.textContent = t; er.hidden = !t; };
    f.addEventListener("submit", async ev => {
      ev.preventDefault(); if (b.disabled) return; const c = i.value.toUpperCase().replace(/[^A-Z0-9]/g, ""); if (c.length !== 6) { diz("O código tem 6 letras e números."); i.focus(); return; } b.disabled = true; diz("");
      try { if (await entra(c)) return; err++; diz("Código incorreto. Confira a mensagem que você recebeu."); i.select(); if (err >= 5) { diz("Muitas tentativas. Aguarde 30 segundos."); await new Promise(r => setTimeout(r, 30000)); err = 3; diz(""); } }
      catch (e) { if (e.negado) return fechado(); diz(erroRede); } b.disabled = false;
    });
    cx.replaceChildren(el("h1", { textContent: "Documento para assinar" }), el("p", { className: "intro", textContent: "Digite o código que você recebeu em outra mensagem, separada do link." }), f, el("p", { className: "pe", textContent: "Não recebeu o código? Peça a quem enviou o link. Nunca pedimos senhas por aqui." })); i.focus();
  }
  const fechado = () => aviso("Documento não disponível", "O link pode ter sido trocado, cancelado ou encerrado. Fale com a empresa que enviou.");
  async function entra(c) {
    const k = await resumo(id + ":" + c), [a, b] = await ler([base, base + "/acesso/" + k]); if (!a) throw Object.assign(new Error("fechado"), { negado: true }); if (!b) return false;
    chave = k; D = JSON.parse(b.def.stringValue); D.venceu = Date.parse(a.prazo.timestampValue) < Date.now(); if (D.h !== a.h.stringValue) throw new Error("hash");
    try { sessionStorage.setItem("hb_ac_" + id, c); } catch (e) { } const fez = jaFiz();
    if (D.st === "assinou" || fez === "assinou") pronto(); else if (D.st === "recusou" || fez === "recusou") recusado(); else if (D.est !== "enviado") fechado(); else tela(); return true;
  }
  async function mostraPdf(bx) {
    try {
      pdf = await arquivo("o", D.np, D.h); if (!abriu) abriu = grava("abriu", aparelho()).catch(e => { if (!e.negado) abriu = null; });
      try {
        const lib = await import("./lib/pdf.min.mjs"); lib.GlobalWorkerOptions.workerSrc = new URL("lib/pdf.worker.min.mjs", location.href).href; const d = await lib.getDocument({ isEvalSupported: false, enableXfa: false, data: pdf.slice() }).promise; bx.replaceChildren();
        for (let n = 1; n <= d.numPages; n++) { const p = await d.getPage(n), v = p.getViewport({ scale: Math.min(2, 1500 / p.getViewport({ scale: 1 }).width) }), c = el("canvas", { width: v.width, height: v.height, role: "img", "aria-label": "Página " + n + " de " + d.numPages }); bx.append(c); await p.render({ canvasContext: c.getContext("2d"), viewport: v }).promise; }
      } catch (e) { bx.replaceChildren(el("p", { textContent: "Este navegador não mostra o documento aqui. Use o botão Baixar documento para ler antes de assinar." })); }
      return true;
    } catch (e) { bx.replaceChildren(el("p", { className: "erro", textContent: e.alterado ? "O documento não confere com o original. Não assine e avise a empresa." : "Não foi possível carregar o documento. Atualize a página." })); return false; }
  }
  // quadro para desenhar com o dedo ou o mouse; guarda só os traços
  function quadro() {
    const c = el("canvas", { width: 1000, height: 360, role: "img", "aria-label": "Quadro para desenhar a assinatura" }), g = c.getContext("2d"), bx = el("div", { className: "pad" }, c); let tr = [], l = null, n = 0; g.lineWidth = 5; g.lineCap = g.lineJoin = "round"; g.strokeStyle = "#1c1826";
    const pt = e => { const r = c.getBoundingClientRect(), f = (a, m) => Math.max(0, Math.min(m, Math.round(a * m))); return [f((e.clientX - r.left) / r.width, 1000), f((e.clientY - r.top) / r.height, 360)]; };
    c.onpointerdown = e => { e.preventDefault(); if (n > 2600 || tr.length > 70) return; try { c.setPointerCapture(e.pointerId); } catch (x) { } l = pt(e); tr.push(l); n++; bx.classList.remove("ruimB"); sujo = true; };
    c.onpointermove = e => { if (!l || n > 2800) return; const [x, y] = pt(e), a = l[l.length - 2], b = l[l.length - 1]; if (Math.hypot(x - a, y - b) < 5) return; g.beginPath(); g.moveTo(a, b); g.lineTo(x, y); g.stroke(); l.push(x, y); n++; }; c.onpointerup = c.onpointercancel = () => l = null;
    return { bx, ler: () => tr, limpa: () => { tr = []; n = 0; l = null; g.clearRect(0, 0, 1000, 360); }, vazio: () => n < 6 };
  }
  function tela() {
    document.title = D.tit; cabeca(D.tit, D.emp + (D.cnpj ? ", CNPJ " + D.cnpj : "") + ". Assine até " + data(D.prazo) + "."); if (D.msg) cx.append(nota(D.msg)); if (D.venceu) cx.append(nota("O prazo para assinar acabou. Fale com a empresa para liberar de novo.", "ruim")); else if (D.ant) cx.append(nota("Quem assina antes de você: " + D.ant + ". Você já pode ler o documento. Assim que essa pessoa assinar, a sua assinatura é liberada."));
    const bx = el("div", { className: "doc", tabIndex: 0, role: "region", "aria-label": "Documento" }, el("p", { textContent: "Carregando o documento..." })), bd = el("button", { type: "button", className: "sec", textContent: "Baixar documento", disabled: true }); bd.onclick = () => baixa(pdf, nomeArq());
    cx.append(el("h2", { textContent: "1. Leia o documento" }), bx, el("div", { className: "acoes" }, bd)); if (D.venceu) { mostraPdf(bx).then(k => bd.disabled = !k); cx.append(el("div", { className: "acoes" }, falar())); return; }
    const nome = el("input", { id: "nome", value: D.n, maxLength: 120, autocomplete: "name" }), cpf = el("input", { id: "cpf", maxLength: 14, inputMode: "numeric", autocomplete: "off" }), eN = el("p", { className: "erro", hidden: true, id: "eN" }), eC = el("p", { className: "erro", hidden: true, id: "eC" }), eA = el("p", { className: "erro", hidden: true }), eT = el("p", { className: "erro", hidden: true }), st = el("p", { className: "erro", role: "alert", hidden: true });
    nome.setAttribute("aria-describedby", "eN"); cpf.setAttribute("aria-describedby", "eC"); cpf.oninput = () => { const d = dig(cpf.value).slice(0, 11); cpf.value = d.replace(/(\d{3})(\d)/, "$1.$2").replace(/(\d{3})\.(\d{3})(\d)/, "$1.$2.$3").replace(/\.(\d{3})(\d)/, ".$1-$2"); };
    const q = quadro(), esc = el("div", { className: "pad escrita", hidden: true }), m1 = el("button", { type: "button", textContent: "Desenhar", "aria-pressed": "true" }), m2 = el("button", { type: "button", textContent: "Usar meu nome escrito", "aria-pressed": "false" }), li = el("button", { type: "button", className: "sec limpa", textContent: "Limpar" }); let escrito = false;
    const modo = v => { escrito = v; m1.setAttribute("aria-pressed", String(!v)); m2.setAttribute("aria-pressed", String(v)); q.bx.hidden = li.hidden = v; esc.hidden = !v; esc.textContent = nome.value.trim(); eT.hidden = true; }; m1.onclick = () => modo(false); m2.onclick = () => modo(true); li.onclick = q.limpa; nome.oninput = () => { esc.textContent = nome.value.trim(); };
    const ac = el("input", { type: "checkbox", id: "ac" }), bt = el("button", { type: "submit", textContent: "Assinar documento", disabled: true }), rc = el("button", { type: "button", className: "sec", textContent: "Não vou assinar" });
    const f = el("form", { noValidate: true }, el("div", { className: "g2" }, el("div", { className: "c" }, el("label", { htmlFor: "nome", textContent: "Nome completo" }), nome, eN), el("div", { className: "c" }, el("label", { htmlFor: "cpf", textContent: "CPF" }), cpf, eC)),
      el("fieldset", { className: "c" }, el("legend", { textContent: "Assinatura" }), el("div", { className: "modo" }, m1, m2), q.bx, esc, li, eT), el("div", { className: "c aceite" }, el("label", { className: "op", htmlFor: "ac" }, ac, el("span", { textContent: "Li o documento, concordo com ele e aceito assinar por este meio eletrônico, sem certificado digital (art. 10, § 2º, da Medida Provisória nº 2.200-2/2001)." })), eA), st, el("div", { className: "acoes" }, bt, rc),
      el("p", { className: "pe", textContent: "Para comprovar a assinatura, registramos seu nome, CPF, o desenho da assinatura, a data e hora e o modelo do aparelho. Esses dados ficam com " + D.emp + "." }));
    const poe = (e, t, c) => { e.textContent = t; e.hidden = !t; if (c) t ? c.setAttribute("aria-invalid", "true") : c.removeAttribute("aria-invalid"); return t; };
    const naoFoi = e => e.negado ? "A assinatura não foi aceita. Pode não ser a sua vez, o prazo pode ter acabado ou você já respondeu. Atualize a página ou fale com a empresa." : erroRede;
    f.addEventListener("submit", async ev => {
      ev.preventDefault(); if (bt.disabled) return; const n = nome.value.trim().replace(/\s+/g, " "), c = dig(cpf.value); let foco = null;
      if (poe(eN, /\S+\s+\S+/.test(n) ? "" : "Informe nome e sobrenome.", nome)) foco = nome; const mc = cpfOk(c) ? "" : "Confira o CPF."; if (poe(eC, mc, cpf) && !foco) foco = cpf;
      if (poe(eT, escrito || !q.vazio() ? "" : "Desenhe a sua assinatura no quadro.")) { q.bx.classList.add("ruimB"); foco = foco || m1; } if (poe(eA, ac.checked ? "" : "Marque para assinar.") && !foco) foco = ac; if (foco) { foco.focus(); return; }
      const o = { nome: n, cpf: c, aceite: 1, tr: escrito ? [] : q.ler(), ...aparelho() }; if (JSON.stringify(o).length > 30000) { poe(st, "O desenho ficou grande demais. Limpe e assine de novo."); return; }
      bt.disabled = rc.disabled = true; bt.textContent = "Assinando..."; poe(st, "");
      try { if (!abriu) abriu = grava("abriu", aparelho()).catch(e => { if (!e.negado) abriu = null; }); await abriu; await grava("assinou", o); sujo = false; jaFiz("assinou"); const eu = D.partes.find(p => p.n === D.n && !p.st); if (eu) eu.st = "assinou"; pronto(); }
      catch (e) { poe(st, naoFoi(e)); bt.disabled = rc.disabled = false; bt.textContent = "Assinar documento"; }
    });
    rc.onclick = () => {
      const t = el("textarea", { id: "mot", rows: 3, maxLength: 500 }), e1 = el("p", { className: "erro", role: "alert", hidden: true }), b1 = el("button", { type: "button", textContent: "Confirmar recusa" }), b2 = el("button", { type: "button", className: "sec", textContent: "Voltar" }), bxr = el("div", { className: "nota" }, el("label", { htmlFor: "mot", textContent: "Por que não vai assinar? A empresa recebe esta resposta e o documento é encerrado." }), t, e1, el("div", { className: "acoes" }, b1, b2)); f.hidden = true; f.after(bxr); t.focus(); b2.onclick = () => { bxr.remove(); f.hidden = false; };
      b1.onclick = async () => { b1.disabled = true; try { await abriu; await grava("recusou", { motivo: t.value.trim(), ...aparelho() }); sujo = false; jaFiz("recusou"); recusado(); } catch (e) { poe(e1, naoFoi(e)); b1.disabled = false; } };
    };
    cx.append(el("h2", { textContent: "2. Assine" }), f, el("h2", { textContent: "Quem assina" }), pessoas()); const fa = falar(); if (fa) cx.append(el("div", { className: "acoes" }, fa)); mostraPdf(bx).then(k => bt.disabled = bd.disabled = !k);
  }
  function pronto() {
    cabeca(D.fim ? "Documento assinado por todos" : "Sua assinatura foi registrada", D.tit); const ac = el("div", { className: "acoes" }), er = el("p", { className: "erro", role: "alert", hidden: true });
    const bt = (t, c, pre, n, h, s) => { const b = el("button", { type: "button", className: c, textContent: t }); b.onclick = async () => { b.disabled = true; b.textContent = "Preparando..."; er.hidden = true; try { baixa(await arquivo(pre, n, h), nomeArq(s)); } catch (e) { er.textContent = erroRede; er.hidden = false; } b.disabled = false; b.textContent = t; }; ac.append(b); };
    if (D.fim) { cx.append(nota(D.fim.sep ? "Baixe e guarde os dois arquivos: o documento e o comprovante de assinaturas." : "Baixe e guarde o arquivo. As assinaturas e o comprovante estão nele.", "boa")); bt(D.fim.sep ? "Baixar comprovante" : "Baixar documento assinado", "", D.fim.pre, D.fim.n, D.fim.h, D.fim.sep ? "_comprovante" : "_assinado"); } else cx.append(nota("Guarde este link e o código. Quando todas as pessoas assinarem, o documento pronto fica disponível aqui.", "boa"));
    if (!D.fim || D.fim.sep) bt("Baixar documento", "sec", "o", D.np, D.h); const fa = falar(); if (fa) ac.append(fa); cx.append(ac, er, el("h2", { textContent: "Quem assina" }), pessoas()); cx.querySelector("h1").focus(); scrollTo(0, 0);
  }
  function recusado() { cabeca("Você não assinou", D.tit); cx.append(nota("Avisamos a empresa. Se foi engano, peça um novo envio.")); const fa = falar(); if (fa) cx.append(el("div", { className: "acoes" }, fa)); cx.querySelector("h1").focus(); }

  async function confere(cod) {
    if (!/^[a-z0-9]{16}$/.test(cod)) return aviso("Código incompleto", "Confira o endereço que está no comprovante.");
    try {
      const [f] = await ler([P + "/assinar_ver/" + cod]); if (!f) return aviso("Código não encontrado", "Nenhum documento assinado tem este código. Desconfie de um arquivo com código que não existe."); const v = JSON.parse(f.txt.stringValue), i = el("input", { type: "file", accept: "application/pdf,.pdf", id: "arq" }), r = el("div");
      i.onchange = async () => { const a = i.files[0]; if (!a) return; const h = await hex(await a.arrayBuffer()); r.replaceChildren(h === v.hf ? nota("O arquivo é autêntico: é o documento assinado, sem nenhuma alteração.", "boa") : h === v.h ? nota("Este é o documento original, antes das assinaturas. O assinado é outro arquivo.") : nota("Este arquivo não confere. Ele foi alterado ou não é o documento assinado.", "ruim")); };
      document.title = "Conferir documento"; cx.replaceChildren(el("p", { className: "emp", textContent: v.emp }), el("h1", { textContent: v.tit }), el("p", { className: "res", textContent: "Documento nº " + v.num + ", registrado em " + hora(f.quando.timestampValue) + "." }), el("h2", { textContent: "Quem assinou" }), el("ul", { className: "quem" }, ...v.sigs.map(s => el("li", {}, el("span", {}, s.n, el("small", { textContent: s.p })), el("span", { textContent: hora(s.em) })))),
        el("h2", { textContent: "Conferir o arquivo" }), el("p", { className: "res", textContent: "Escolha o PDF que você tem. A conferência é feita no seu aparelho e o arquivo não é enviado." }), el("div", { className: "c" }, el("label", { htmlFor: "arq", textContent: "Arquivo PDF" }), i), r, el("h2", { textContent: "Código do arquivo assinado (SHA-256)" }), el("p", { className: "hash", textContent: v.hf }));
    } catch (e) { aviso("Não foi possível abrir", "Confira a internet e atualize a página."); }
  }
  addEventListener("beforeunload", e => { if (sujo) e.preventDefault(); });
  addEventListener("hashchange", () => location.reload());
  (async () => {
    if (id.startsWith("v=")) return confere(id.slice(2)); if (!/^[A-Za-z0-9_-]{16,40}$/.test(id)) return aviso("Link incompleto", "Confira o endereço ou peça o link de novo.");
    let c = ""; try { c = sessionStorage.getItem("hb_ac_" + id) || ""; } catch (e) { } if (c) { try { if (await entra(c)) return; } catch (e) { if (e.negado) return fechado(); } } pedeCodigo();
  })();
})();
