/* Página do cliente na implantação (sys.habeis.net/c.html#ID). Sem login e sem o código do sistema.
   O ID vai depois do # para não ficar gravado em servidor nenhum. Tudo entra na tela por textContent (nunca HTML).
   Quem decide o que pode ser lido e gravado são as regras do banco (firestore.rules, acompanhamentos). */
(() => {
  "use strict";
  const P = "projects/orcamentos-c3c6a/databases/(default)/documents", API = "https://firestore.googleapis.com/v1/" + P, CH = "?key=AIzaSyCa4RNeXdBZxxDWoMlRzd29_zCkv-fNP-4", LIM = 40;
  const id = location.hash.slice(1), base = P + "/acompanhamentos/" + id, cx = document.getElementById("cx"); let D = null, sujo = false;
  if (window.top !== window.self) { cx.textContent = ""; return; }                     // não abre dentro de outro site
  const el = (t, o, ...f) => { const e = document.createElement(t); for (const k in o || {}) k in e ? e[k] = o[k] : e.setAttribute(k, o[k]); f.forEach(x => x && e.append(x)); return e; };
  const aviso = (t, x) => cx.replaceChildren(el("div", { className: "fim" }, el("h1", { textContent: t }), el("p", { textContent: x })));
  const dig = v => v.replace(/\D/g, ""), data = v => /^\d{4}-\d\d-\d\d$/.test(v || "") ? v.slice(8) + "/" + v.slice(5, 7) : "", dataA = v => data(v) && data(v) + "/" + v.slice(0, 4);
  const hoje = () => { const d = new Date(); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 10); };
  const cpf = c => { if (/^(\d)\1+$/.test(c)) return false; for (const t of [9, 10]) { let s = 0; for (let i = 0; i < t; i++) s += +c[i] * (t + 1 - i); if (s * 10 % 11 % 10 !== +c[t]) return false; } return true; };
  const cnpj = c => { if (/^(\d)\1+$/.test(c)) return false; const dv = n => { let s = 0, p = n - 7; for (let i = 0; i < n; i++) { s += +c[i] * p--; if (p < 2) p = 9; } const r = s % 11; return r < 2 ? 0 : 11 - r; }; return dv(12) === +c[12] && dv(13) === +c[13]; };
  // o que já foi enviado neste aparelho e a equipe ainda não recebeu
  const env = () => { try { return JSON.parse(localStorage.getItem("hb_im_" + id)) || {}; } catch (e) { return {}; } }, marca = t => { const o = env(); o[t] = Date.now(); try { localStorage.setItem("hb_im_" + id, JSON.stringify(o)); } catch (e) { } D.env[t] = 1; };
  async function ler() {
    const r = await fetch(API + ":batchGet" + CH, { method: "POST", body: JSON.stringify({ documents: [base, base + "/conta/dia"] }) });
    if (!r.ok) throw Object.assign(new Error("leitura " + r.status), { negado: r.status === 403 || r.status === 404 });
    const l = await r.json(), a = l.find(x => (x.found || {}).name === base), c = l.find(x => /\/conta\/dia$/.test((x.found || {}).name || ""));
    if (!a) throw Object.assign(new Error("fechado"), { negado: true }); return { doc: a.found.fields, conta: c && c.found.fields, agora: l[0].readTime };
  }
  async function enviar(txt) {
    const rid = Array.from(crypto.getRandomValues(new Uint8Array(12)), b => b.toString(16).padStart(2, "0")).join("");
    for (let i = 0; i < 5; i++) {
      const { conta, agora } = await ler(), n = conta && conta.quando.timestampValue.slice(0, 10) === agora.slice(0, 10) ? +conta.n.integerValue + 1 : 1;
      if (n > LIM) throw Object.assign(new Error("limite"), { limite: true });
      const hora = [{ fieldPath: "quando", setToServerValue: "REQUEST_TIME" }];
      const r = await fetch(API + ":commit" + CH, { method: "POST", body: JSON.stringify({ writes: [
        { update: { name: base + "/respostas/" + rid, fields: { txt: { stringValue: txt } } }, updateTransforms: hora, currentDocument: { exists: false } },
        { update: { name: base + "/conta/dia", fields: { n: { integerValue: String(n) }, ult: { stringValue: rid } } }, updateTransforms: hora }] }) });
      if (r.ok || r.status === 409 && i) return;
      if (r.status !== 403 && r.status !== 409) throw new Error("envio " + r.status);
      await new Promise(f => setTimeout(f, 200 + Math.random() * 600));
    }
    throw new Error("ocupado");
  }
  const erroTxt = e => e.limite ? "O limite de envios de hoje foi atingido. Tente amanhã ou fale com a nossa equipe." : e.negado ? "Este link não está mais disponível. Peça um novo à nossa equipe." : "Não foi possível enviar. Confira a internet e tente de novo; o que você escreveu continua aqui.";
  function campo(c, i) {
    const nid = "p" + i, ob = c.obrig ? el("span", { className: "ob", textContent: " *", "aria-hidden": "true" }) : null, err = el("p", { className: "erro", id: nid + "e", hidden: true });
    if (c.tipo === "varias") {
      const ops = (c.ops || []).map(o => el("input", { type: "checkbox", value: o }));
      return { c, err, foco: ops[0], marca: ops, ler: () => ops.filter(o => o.checked).map(o => o.value), bx: el("fieldset", { className: "c" }, el("legend", {}, c.rot, ob), ...ops.map(o => el("label", { className: "op" }, o, el("span", { textContent: o.value }))), err) };
    }
    if (c.tipo === "tabela") {
      const cols = c.ops || [], cont = el("div"), linhas = [], b = el("button", { type: "button", className: "sec mais", textContent: "+ Adicionar outro" });
      const nova = foco => { const ins = cols.map(() => el("input", { type: "text", maxLength: 200, autocomplete: "off" })), l = { ins }, x = el("button", { type: "button", className: "sec", textContent: "Remover" }); l.bx = el("div", { className: "linha" }, ...cols.map((n, k) => el("label", {}, n, ins[k])), x);
        x.onclick = () => { linhas.splice(linhas.indexOf(l), 1); l.bx.remove(); if (!linhas.length) nova(); b.hidden = false; }; linhas.push(l); cont.append(l.bx); b.hidden = linhas.length >= 40; if (foco) ins[0].focus(); };
      b.onclick = () => nova(true); nova();
      return { c, err, foco: linhas[0].ins[0], marca: [linhas[0].ins[0]], ler: () => linhas.map(l => l.ins.map(e => e.value.trim())).filter(l => l.some(Boolean)), bx: el("fieldset", { className: "c" }, el("legend", {}, c.rot, ob), cont, b, err) };
    }
    const T = { tel: ["tel", "tel"], email: ["email", "email"], numero: ["text", "decimal"], data: ["date", ""], doc: ["text", "numeric"] }[c.tipo] || ["text", ""];
    const e = c.tipo === "longo" ? el("textarea", { maxLength: 1500, rows: 4 }) : c.tipo === "opcao" ? el("select", {}, el("option", { value: "", textContent: "Escolha" }), ...(c.ops || []).map(o => el("option", { value: o, textContent: o }))) : el("input", { type: T[0], maxLength: 200, autocomplete: "off" });
    if (T[1] && e.tagName === "INPUT") e.inputMode = T[1]; e.id = nid; e.required = !!c.obrig; e.setAttribute("aria-describedby", nid + "e");
    return { c, err, foco: e, marca: [e], ler: () => e.value.trim(), bx: el("div", { className: "c" }, el("label", { htmlFor: nid }, c.rot, ob), e, err) };
  }
  const falta = ({ c }, v) => { if (!v.length) return c.obrig ? "Preencha este campo." : ""; if (c.tipo === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) return "Confira o e-mail. Exemplo: nome@empresa.com.br"; if (c.tipo === "tel") { const n = dig(v).length; if (n < 10 || n > 13) return "Informe o telefone com DDD."; }
    if (c.tipo === "doc") { const n = dig(v); if (!(n.length === 11 ? cpf(n) : n.length === 14 && cnpj(n))) return "Confira o CPF ou CNPJ."; } if (c.tipo === "numero" && !/^-?[\d.]*,?\d+$/.test(v)) return "Informe só números."; return ""; };
  function quest(t) {
    const q = D.quests.find(x => x.id === t.q); if (!q) return; const itens = q.campos.map(campo), volta = el("button", { type: "button", className: "sec volta", textContent: "Voltar ao cronograma" });
    volta.onclick = () => { if (!sujo || confirm("Sair sem enviar? O que você escreveu se perde.")) { sujo = false; tela(); } };
    const st = el("p", { className: "erro", role: "alert", hidden: true }), bt = el("button", { type: "submit", textContent: "Enviar respostas" }), f = el("form", { noValidate: true }, ...itens.map(i => i.bx), st, bt, el("p", { className: "pe", textContent: "Usamos estes dados só para a implantação. Nunca informe senhas, senha do certificado nem dados de cartão." }));
    const poe = (it, m) => { it.err.textContent = m; it.err.hidden = !m; it.marca.forEach(e => m ? e.setAttribute("aria-invalid", "true") : e.removeAttribute("aria-invalid")); };
    f.addEventListener("input", ev => { sujo = true; itens.forEach(it => { if (!it.err.hidden && it.bx.contains(ev.target)) poe(it, falta(it, it.ler())); }); });
    f.addEventListener("submit", async ev => {
      ev.preventDefault(); if (bt.disabled) return; let prim = null; const v = {}; itens.forEach(it => { const x = it.ler(), m = falta(it, x); poe(it, m); if (m && !prim) prim = it.foco; if (x.length) v[it.c.id] = x; });
      if (prim) { prim.focus(); return; } if (!Object.keys(v).length) { st.textContent = "Responda pelo menos uma pergunta."; st.hidden = false; return; }
      const txt = JSON.stringify({ t: t.id, v }); st.hidden = true; if (txt.length > 12000) { st.textContent = "O texto ficou muito grande. Resuma as respostas."; st.hidden = false; return; }
      bt.disabled = true; bt.textContent = "Enviando..."; try { await enviar(txt); sujo = false; marca(t.id); tela("Respostas enviadas. Obrigado!"); } catch (e) { st.textContent = erroTxt(e); st.hidden = false; bt.disabled = false; bt.textContent = "Enviar respostas"; }
    });
    cx.replaceChildren(volta, el("h1", { textContent: q.tit, tabIndex: -1 }), q.texto ? el("p", { className: "intro", textContent: q.texto }) : "", f); cx.querySelector("h1").focus(); scrollTo(0, 0);
  }
  function tela(msg) {
    document.title = "Implantação – " + D.cli; const todas = D.fases.flatMap(f => f.t), ok = todas.filter(t => t.ok).length, h = hoje(), perto = new Date(Date.now() + 10 * 864e5).toISOString().slice(0, 10), pend = todas.filter(t => t.c && !t.ok && !t.x && (t.q || t.p <= perto)).sort((a, b) => a.p < b.p ? -1 : 1), prim = pend.find(t => t.q && !D.env[t.id]), px = D.st === "andamento" && todas.filter(t => !t.ok && !t.c).sort((a, b) => a.p < b.p ? -1 : 1)[0];
    cx.replaceChildren(); if (/^data:image\/(png|jpeg|webp);base64,/.test(D.logo || "")) cx.append(el("img", { className: "logo", src: D.logo, alt: D.emp })); else cx.append(el("p", { className: "emp", textContent: D.emp }));
    cx.append(el("h1", { textContent: D.cli, tabIndex: -1 }), el("p", { className: "res", textContent: "Implantação do seu sistema" + (D.tec ? ". Técnico responsável: " + D.tec : "") + "." }));
    if (msg) cx.append(el("p", { className: "nota", role: "status", textContent: msg }));
    if (D.st === "pausada") cx.append(el("p", { className: "nota", textContent: "A implantação está pausada. As datas serão combinadas de novo com você." }));
    const bar = el("i"); bar.style.width = Math.round(ok / Math.max(1, todas.length) * 100) + "%"; cx.append(el("div", { className: "pg", "aria-hidden": "true" }, bar), el("p", { className: "res", textContent: D.st === "concluida" ? "Implantação concluída. Conte com a gente no dia a dia." : ok + " de " + todas.length + " tarefas concluídas. Entrega prevista para " + dataA(D.fim) + "." + (px ? " Próximo passo da nossa equipe: " + px.t + ", em " + data(px.p) + (px.h ? " às " + px.h : "") + "." : "") }));
    if (pend.length && D.st !== "concluida" || pend.some(t => t.q)) {
      const bx = el("div", { className: "voce" }); pend.forEach(t => {
        const at = t.p < h, info = el("div", {}, el("b", { textContent: t.t }), t.d ? el("small", { textContent: t.d + " " }) : null, el("small", { className: at ? "at" : "", textContent: (at ? "Era para " : "Até ") + data(t.p) })); let a;
        if (D.env[t.id]) a = el("span", { className: "env", textContent: "Enviado" });
        else if (t.q) { a = el("button", { type: "button", className: t === prim ? "" : "sec", textContent: "Responder", "aria-label": "Responder: " + t.t }); a.onclick = () => quest(t); }
        else { a = el("button", { type: "button", className: "sec", textContent: "Já fiz", "aria-label": "Já fiz: " + t.t }); a.onclick = async () => { if (!confirm("Confirmar que está feito?\n\n" + t.t)) return; a.disabled = true; try { await enviar(JSON.stringify({ t: t.id })); marca(t.id); tela("Avisamos a equipe. Obrigado!"); } catch (e) { a.disabled = false; alert(erroTxt(e)); } }; }
        bx.append(el("div", {}, info, a)); });
      cx.append(el("h2", { className: "voceT", textContent: "O que precisamos de você" }), bx);
    }
    cx.append(el("h2", { textContent: "Cronograma" }));
    D.fases.forEach(f => { const ds = f.t.map(t => t.p).filter(Boolean).sort(); cx.append(el("section", { className: "fase" }, el("h3", {}, f.n, el("span", { textContent: ds.length ? data(ds[0]) + (ds[ds.length - 1] !== ds[0] ? " a " + data(ds[ds.length - 1]) : "") : "" })), f.d ? el("p", { textContent: f.d }) : null,
      el("ul", {}, ...f.t.map(t => el("li", { className: t.ok ? "f" : "" }, el("span", { className: "m", role: "img", "aria-label": t.ok ? "Feito" : "Previsto" }), el("span", { className: "t" }, t.t, t.c && !t.ok ? el("small", { textContent: "Com você" }) : null), el("span", { className: "d", textContent: t.ok ? "Feito" : data(t.p) + (t.h ? " às " + t.h : "") })))))); });
    const ac = el("div", { className: "acoes" }); if (/^\d{12,13}$/.test(D.zap || "")) ac.append(el("a", { className: "bt", href: "https://wa.me/" + D.zap, target: "_blank", rel: "noopener noreferrer", textContent: "Falar com a equipe" }));
    const im = el("button", { type: "button", className: "sec", textContent: "Imprimir cronograma" }); im.onclick = () => print(); ac.append(im); cx.append(ac, el("p", { className: "pe", textContent: "Este link é só da sua empresa. Nossa equipe nunca pede senhas por aqui." }));
    if (msg) { cx.querySelector("h1").focus(); scrollTo(0, 0); }
  }
  addEventListener("beforeunload", e => { if (sujo) e.preventDefault(); });
  addEventListener("hashchange", () => location.reload());
  (async () => {
    if (!/^[A-Za-z0-9_-]{16,40}$/.test(id)) return aviso("Link incompleto", "Confira o endereço ou peça o link de novo.");
    try { const { doc } = await ler(), o = env(); D = JSON.parse(doc.def.stringValue); D.env = {}; const q = Date.parse(doc.quando.stringValue) || 0; for (const t in o) if (o[t] > q || Date.now() - o[t] < 864e5) D.env[t] = 1; tela(); }
    catch (e) { e.negado ? aviso("Página não disponível", "O link pode ter sido trocado ou encerrado. Fale com a nossa equipe.") : aviso("Não foi possível abrir", "Confira a internet e atualize a página."); }
  })();
})();
