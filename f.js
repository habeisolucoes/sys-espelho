/* Página pública do formulário (sys.habeis.net/f.html?f=ID&o=canal). Sem login e sem o código do sistema.
   Tudo entra na tela por textContent (nunca HTML). Quem decide o que pode ser gravado são as regras do banco (firestore.rules). */
(() => {
  "use strict";
  const P = "projects/orcamentos-c3c6a/databases/(default)/documents", API = "https://firestore.googleapis.com/v1/" + P, CH = "?key=AIzaSyCa4RNeXdBZxxDWoMlRzd29_zCkv-fNP-4";
  const q = new URLSearchParams(location.search), id = q.get("f") || "", origem = (q.get("o") || "").replace(/[^a-z]/gi, "").slice(0, 20), ind = (q.get("i") || "").replace(/[^a-z0-9]/g, "").slice(0, 8), ped = /^[a-z0-9]{16}$/.test(q.get("c") || "") ? q.get("c") : "", cx = document.getElementById("cx");
  if (window.top !== window.self) document.body.classList.add("dentro");
  const el = (t, o, ...f) => { const e = document.createElement(t); for (const k in o || {}) k in e && k !== "list" ? e[k] = o[k] : e.setAttribute(k, o[k]); f.forEach(x => x && e.append(x)); return e; };
  const aviso = (t, x) => cx.replaceChildren(el("div", { className: "fim" }, el("h1", { textContent: t, tabIndex: -1 }), x ? el("p", { textContent: x }) : null));
  const dig = v => v.replace(/\D/g, "");
  const cpf = c => { if (/^(\d)\1+$/.test(c)) return false; for (const t of [9, 10]) { let s = 0; for (let i = 0; i < t; i++) s += +c[i] * (t + 1 - i); if (s * 10 % 11 % 10 !== +c[t]) return false; } return true; };
  const cnpj = c => { if (/^(\d)\1+$/.test(c)) return false; const dv = n => { let s = 0, p = n - 7; for (let i = 0; i < n; i++) { s += +c[i] * p--; if (p < 2) p = 9; } const r = s % 11; return r < 2 ? 0 : 11 - r; }; return dv(12) === +c[12] && dv(13) === +c[13]; };
  // CNPJ novo pode ter letras: o cálculo usa o código do caractere menos 48 (nos números dá o próprio número)
  const lim = v => v.toUpperCase().replace(/[^0-9A-Z]/g, ""), docOk = v => { const n = lim(v); if (/^\d{11}$/.test(n)) return cpf(n); if (!/^[0-9A-Z]{12}\d{2}$/.test(n) || /^(.)\1+$/.test(n)) return false; return cnpj([...n].map(x => x.charCodeAt(0) - 48)); };
  // dinheiro: "1500", "1.500" e "1500,5" viram "1.500,00". O que não é número fica como está, para a pessoa corrigir
  const DIN = /^(\d{1,3}(\.\d{3})+|\d+)(,\d{1,2})?$|^\d+\.\d{1,2}$/, din = v => { const s = String(v).replace(/R\$|\s/g, ""); if (!DIN.test(s)) return s && String(v).trim(); const n = +(s.includes(",") ? s.replace(/\./g, "").replace(",", ".") : /^\d{1,3}(\.\d{3})+$/.test(s) ? s.replace(/\./g, "") : s); return n.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }); };
  const MASC = {
    doc: v => { const n = lim(v); return n.length === 11 && !/\D/.test(n) ? n.replace(/(...)(...)(...)(..)/, "$1.$2.$3-$4") : n.length === 14 ? n.replace(/(..)(...)(...)(....)(..)/, "$1.$2.$3/$4-$5") : v; },
    cep: v => dig(v).length === 8 ? dig(v).replace(/(.{5})/, "$1-") : v,
    tel: v => { const n = dig(v); return n.length === 10 || n.length === 11 ? "(" + n.slice(0, 2) + ") " + n.slice(2, -4) + "-" + n.slice(-4) : v; }
  }; MASC.cpf = MASC.doc;
  // só no cadastro do cliente: dados públicos do CNPJ e endereço pelo CEP. Preenche apenas o que está vazio.
  const pega = async u => { try { const c = new AbortController(), t = setTimeout(() => c.abort(), 9000), r = await fetch(u, { signal: c.signal, referrerPolicy: "no-referrer" }); clearTimeout(t); return r.ok ? await r.json() : null; } catch (e) { return null; } };
  const socio = l => l.length === 1 ? { repNome: l[0][0], repCargo: l[0][1] } : {};      // com mais de um sócio não dá para saber quem assina
  async function buscaCnpj(n) {
    const d = await pega("https://publica.cnpj.ws/cnpj/" + n);
    if (d && d.estabelecimento) {
      const e = d.estabelecimento, uf = (e.estado || {}).sigla, ie = (e.inscricoes_estaduais || []).find(i => i.ativo && (i.estado || {}).sigla === uf), a = e.atividade_principal, s = d.simples || {};
      return { nome: d.razao_social, fantasia: e.nome_fantasia, cep: e.cep, uf, end: [e.tipo_logradouro, e.logradouro].filter(Boolean).join(" "), num: e.numero, comp: e.complemento, bairro: e.bairro, cidade: (e.cidade || {}).nome, ie: ie && ie.inscricao_estadual, icms: ie && "Contribuinte (tem inscrição estadual)", cnae: a && a.subclasse + " - " + a.descricao, regime: s.mei === "Sim" ? "MEI" : s.simples === "Sim" ? "Simples Nacional" : "", ...socio((d.socios || []).map(x => [x.nome, (x.qualificacao_socio || {}).descricao])) };
    }
    const b = await pega("https://brasilapi.com.br/api/cnpj/v1/" + n);
    return b && { nome: b.razao_social, fantasia: b.nome_fantasia, cep: b.cep, uf: b.uf, end: [b.descricao_tipo_de_logradouro, b.logradouro].filter(Boolean).join(" "), num: b.numero, comp: b.complemento, bairro: b.bairro, cidade: b.municipio, cnae: b.cnae_fiscal && b.cnae_fiscal + " - " + (b.cnae_fiscal_descricao || ""), regime: b.opcao_pelo_mei ? "MEI" : b.opcao_pelo_simples ? "Simples Nacional" : "", ...socio((b.qsa || []).map(x => [x.nome_socio, x.qualificacao_socio])) };
  }
  async function buscaCep(n) {
    const v = await pega("https://viacep.com.br/ws/" + n + "/json/"); if (v && !v.erro) return { end: v.logradouro, bairro: v.bairro, cidade: v.localidade, uf: v.uf };
    const b = await pega("https://brasilapi.com.br/api/cep/v2/" + n); return b && { end: b.street, bairro: b.neighborhood, cidade: b.city, uf: b.state };
  }
  // lê o formulário e o contador do dia; readTime é a hora do servidor (o relógio do celular pode estar errado)
  async function ler() {
    const r = await fetch(API + ":batchGet" + CH, { method: "POST", body: JSON.stringify({ documents: [P + "/formularios/" + id, P + "/formularios/" + id + "/conta/dia"] }) });
    if (!r.ok) { const e = new Error("leitura " + r.status); e.negado = r.status === 403 || r.status === 404; throw e; }
    const l = await r.json(), a = l.find(x => (x.found || {}).name === P + "/formularios/" + id), c = l.find(x => /\/conta\/dia$/.test((x.found || {}).name || ""));
    return { form: a && a.found.fields, conta: c && c.found.fields, agora: l[0].readTime };
  }
  /* cofre do certificado (só no link do contador): tudo é criptografado AQUI, com a chave pública da empresa, antes de sair do aparelho.
     Nem o banco nem quem intercepta consegue ler; só o administrador da empresa abre. Nada disto vai para o txt da resposta. */
  const b64 = u => { const b = new Uint8Array(u); let s = ""; for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192)); return btoa(s); }, de64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
  async function lerVaga() {
    if (!ped || window.top !== window.self || !window.isSecureContext || !crypto.subtle) return null;
    try { const r = await fetch(API + "/cofre/" + ped + CH); if (!r.ok) return null; const x = (await r.json()).fields; return x.st.stringValue === "aberto" ? { pk: x.pk.stringValue, tid: x.tid.stringValue } : null; } catch (e) { return null; }
  }
  async function lacra(vaga, h, p12) {
    const cab = new TextEncoder().encode(JSON.stringify({ ...h, n: p12.length })), tam = Math.ceil((4 + cab.length + p12.length) / 4096) * 4096, b = new Uint8Array(tam);      // tamanho redondo: não revela o comprimento da senha
    new DataView(b.buffer).setUint32(0, cab.length); b.set(cab, 4); b.set(p12, 4 + cab.length);
    const pk = await crypto.subtle.importKey("spki", de64(vaga.pk), { name: "RSA-OAEP", hash: "SHA-256" }, false, ["encrypt"]), raw = crypto.getRandomValues(new Uint8Array(32)), iv = crypto.getRandomValues(new Uint8Array(12));
    const k = await crypto.subtle.importKey("raw", raw, "AES-GCM", false, ["encrypt"]), ct = await crypto.subtle.encrypt({ name: "AES-GCM", iv, additionalData: new TextEncoder().encode(["hbcofre1", vaga.tid, ped].join("|")) }, k, b);
    const dado = JSON.stringify({ v: 1, ek: b64(await crypto.subtle.encrypt({ name: "RSA-OAEP" }, pk, raw)), iv: b64(iv), ct: b64(ct) }); raw.fill(0); b.fill(0); return dado;
  }
  // confere se a senha abre o .pfx (código de autenticação do PKCS#12). true, false, ou null quando o arquivo usa um formato que não dá para conferir aqui
  async function senhaAbre(b, senha) {
    try {
      const tlv = i => { const t = b[i]; let n = b[i + 1], p = i + 2; if (n === 128) throw 0; if (n > 128) { let q = n & 127; if (q > 3) throw 0; n = 0; while (q--) n = n * 256 + b[p++]; } if (p + n > b.length) throw 0; return { t, p, f: p + n }; }, filhos = x => { const l = []; let i = x.p; while (i < x.f) { const y = tlv(i); l.push(y); i = y.f; } return l; }, crus = x => b.slice(x.p, x.f);
      const [, seguro, mac] = filhos(tlv(0)); if (!mac) return null; const oct = filhos(filhos(seguro)[1])[0]; if (oct.t !== 4) return null;
      const [info, sal, it] = filhos(mac), [alg, dig] = filhos(info), oid = Array.from(crus(filhos(alg)[0]), x => x.toString(16).padStart(2, "0")).join(""), H = { "2b0e03021a": ["SHA-1", 64], "608648016503040201": ["SHA-256", 64], "608648016503040202": ["SHA-384", 128], "608648016503040203": ["SHA-512", 128] }[oid]; if (!H) return null;
      const n = it ? crus(it).reduce((a, x) => a * 256 + x, 0) : 1; if (n > 60000) return null;
      const bmp = new Uint8Array(senha.length * 2 + 2); for (let i = 0; i < senha.length; i++) { bmp[2 * i] = senha.charCodeAt(i) >> 8; bmp[2 * i + 1] = senha.charCodeAt(i) & 255; }
      const enche = x => { const r = new Uint8Array(H[1] * Math.ceil(x.length / H[1])); for (let i = 0; i < r.length; i++) r[i] = x[i % x.length]; return r; }, s = enche(crus(sal)), p = enche(bmp), ent = new Uint8Array(H[1] + s.length + p.length).fill(3, 0, H[1]); ent.set(s, H[1]); ent.set(p, H[1] + s.length);
      let a = ent; for (let i = 0; i < n; i++) a = await crypto.subtle.digest(H[0], a);
      const k = await crypto.subtle.importKey("raw", a, { name: "HMAC", hash: H[0] }, false, ["verify"]); return await crypto.subtle.verify("HMAC", k, crus(dig), crus(oct));
    } catch (e) { return null; }
  }
  async function enviar(txt, lacre) {
    const rid = Array.from(crypto.getRandomValues(new Uint8Array(12)), b => b.toString(16).padStart(2, "0")).join("");
    for (let i = 0; i < 5; i++) {
      const { form, conta, agora } = await ler(); if (!form) throw Object.assign(new Error("fechado"), { negado: true });
      const n = conta && conta.quando.timestampValue.slice(0, 10) === agora.slice(0, 10) ? +conta.n.integerValue + 1 : 1;
      if (n > 100) throw Object.assign(new Error("limite"), { limite: true });
      const hora = [{ fieldPath: "quando", setToServerValue: "REQUEST_TIME" }], base = P + "/formularios/" + id;
      const r = await fetch(API + ":commit" + CH, { method: "POST", body: JSON.stringify({ writes: [
        { update: { name: base + "/respostas/" + rid, fields: { txt: { stringValue: txt } } }, updateTransforms: hora, currentDocument: { exists: false } },
        { update: { name: base + "/conta/dia", fields: { n: { integerValue: String(n) }, ult: { stringValue: rid } } }, updateTransforms: hora },
        ...(lacre ? [{ update: { name: P + "/cofre/" + ped, fields: { st: { stringValue: "cheio" }, dado: { stringValue: lacre } } }, updateMask: { fieldPaths: ["st", "dado"] }, updateTransforms: [{ fieldPath: "em", setToServerValue: "REQUEST_TIME" }], currentDocument: { exists: true } }] : [])] }) });
      if (r.ok || r.status === 409 && i) return;
      if (r.status !== 403 && r.status !== 409) throw new Error("envio " + r.status);
      await new Promise(f => setTimeout(f, 200 + Math.random() * 600));      // outra pessoa enviou no mesmo instante
    }
    throw new Error("ocupado");
  }
  // conferência: os números do mês vêm depois do # do link. Essa parte não é enviada a nenhum servidor ao abrir a página
  const lePre = () => { try { const b = atob(location.hash.slice(1).replace(/-/g, "+").replace(/_/g, "/")), o = JSON.parse(new TextDecoder().decode(Uint8Array.from(b, x => x.charCodeAt(0)))); return /^20\d\d-(0[1-9]|1[0-2])$/.test(o.m) && o.v && typeof o.v === "object" ? o : null; } catch (e) { return null; } };
  function monta(d, vaga) {
    const pre = d.tipo === "consulta" ? lePre() : null; if (pre) { d.titulo = "Confira o mês de " + new Date(pre.m + "-15T12:00").toLocaleDateString("pt-BR", { month: "long", year: "numeric" }); d.texto = "Já preenchemos o que temos. Corrija o que estiver diferente e complete o que souber. O que ficar em branco, vemos depois."; d.botao = "Confirmar e enviar"; d.obrigado = "Recebemos a sua conferência. Obrigado!"; }
    document.title = d.titulo; const cor = /^#[0-9a-f]{6}$/i.test(d.cor) ? d.cor : "#A625D6"; document.documentElement.style.setProperty("--cor", cor);
    const lum = [1, 3, 5].map(i => parseInt(cor.slice(i, i + 2), 16) / 255).map(v => v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); if (.2126 * lum[0] + .7152 * lum[1] + .0722 * lum[2] > .3) document.documentElement.style.setProperty("--txt", "#1c1826");
    const f = el("form", { noValidate: true }), itens = [], cad = d.tipo === "cadastro" || d.tipo === "contador", co = d.tipo === "consulta"; if (cad || co) document.body.classList.add("cad");
    const cl = c => "c" + (c.m ? " m" : "");
    d.campos.forEach((c, i) => {
      if (c.tipo === "secao") { f.append(el("div", { className: "sec" }, el("h2", { textContent: c.rot }), c.t ? el("p", { textContent: c.t }) : null)); return; }
      const nid = "p" + i, ob = c.obrig ? el("span", { className: "ob", textContent: " *", "aria-hidden": "true" }) : null, err = el("p", { className: "erro", id: nid + "e", hidden: true }); let bx, ler;
      if (c.tipo === "varias") {
        const ops = (c.ops || []).map(o => el("input", { type: "checkbox", value: o }));
        bx = el("fieldset", { className: "c" }, el("legend", {}, c.rot, ob), ...ops.map(o => el("label", { className: "op" }, o, el("span", { textContent: o.value }))), err);
        ler = () => ops.filter(o => o.checked).map(o => o.value); itens.push({ c, bx, ler, err, foco: ops[0], marca: ops }); f.append(bx); return;
      }
      if (c.tipo === "prods") {      // lista curta: nome, preço e quantidade
        const ls = Array.from({ length: c.n || 5 }, (_, j) => [["Nome", "text", ""], ["Preço (R$)", "text", "decimal"], ["Vende por mês", "text", "decimal"]].map(([p, t, im]) => { const x = el("input", { type: t, maxLength: p === "Nome" ? 80 : 16, placeholder: p, autocomplete: "off", "aria-label": p + ", item " + (j + 1) }); if (im) x.inputMode = im; return x; }));
        ls.forEach(l => l[1].addEventListener("blur", () => { l[1].value = din(l[1].value); }));
        bx = el("fieldset", { className: "c prods" }, el("legend", {}, c.rot, ob), ...ls.map(l => el("div", { className: "pl" }, ...l)), err);
        ler = () => ls.map(([a, b, q]) => ({ n: a.value.trim(), p: din(b.value), q: q.value.trim() })).filter(x => x.n || x.p || x.q); itens.push({ c, bx, ler, err, foco: ls[0][0], marca: ls.flat() }); f.append(bx); return;
      }
      if (c.tipo === "mes") { const h = new Date(); c.ms = pre ? [new Date(pre.m + "-15T12:00")] : [1, 2, 3, 4].map(k => new Date(h.getFullYear(), h.getMonth() - k, 15)); }
      const T = { valor: ["text", "decimal", "off"], tel: ["tel", "tel", "tel"], email: ["email", "email", "email"], numero: ["text", "decimal", "off"], data: ["date", "", "off"], doc: ["text", cad ? "" : "numeric", "off"], cpf: ["text", "numeric", "off"], cep: ["text", "numeric", "postal-code"] }[c.tipo] || ["text", "", c.liga === "nome" ? "organization" : c.liga === "contato" ? "name" : "off"];
      const e = c.tipo === "longo" ? el("textarea", { maxLength: 1500, rows: 4 }) : c.tipo === "opcao" ? el("select", {}, el("option", { value: "", textContent: "Escolha" }), ...(c.ops || []).map(o => el("option", { value: o, textContent: o }))) : c.ms ? el("select", {}, el("option", { value: "", textContent: "Escolha" }), ...c.ms.map(x => el("option", { value: x.getFullYear() + "-" + String(x.getMonth() + 1).padStart(2, "0"), textContent: x.toLocaleDateString("pt-BR", { month: "long", year: "numeric" }) }))) : el("input", { type: T[0], ...(c.tipo === "valor" ? { placeholder: "R$" } : {}), maxLength: c.tipo === "valor" ? 20 : 160, autocomplete: T[2] });
      if (T[1] && e.tagName === "INPUT") e.inputMode = T[1]; e.id = nid; e.required = !!c.obrig; e.setAttribute("aria-describedby", nid + "e");
      if (c.tipo === "valor") e.addEventListener("blur", () => { e.value = din(e.value); }); const pega = c.tipo === "valor" ? () => din(e.value) : () => e.value.trim();
      bx = el("div", { className: cl(c) }, el("label", { htmlFor: nid }, c.rot, ob), e, err); f.append(bx); itens.push({ c, bx, e, ler: pega, err, foco: e, marca: [e] });
    });
    const num = x => typeof x === "number" && isFinite(x) && x >= 0;
    if (pre) itens.forEach(({ c, e, marca }) => { if (c.id === "mes") e.value = pre.m; else if (c.tipo === "valor") { if (num(pre.v[c.id])) e.value = din(pre.v[c.id].toFixed(2)); else e.placeholder = "Falta informar"; } else if (c.id === "ped" && num(pre.ped)) e.value = pre.ped; else if (c.id === "dias" && num(pre.d)) e.value = pre.d;
      else if (c.tipo === "prods" && Array.isArray(pre.p)) pre.p.slice(0, c.n).forEach((p, j) => { marca[j * 3].value = String(p[0] || "").slice(0, 80); if (num(p[1]) && p[1]) marca[j * 3 + 1].value = din(p[1].toFixed(2)); if (num(p[2]) && p[2]) marca[j * 3 + 2].value = String(p[2]).replace(".", ","); }); });
    const isca = el("input", { type: "text", tabIndex: -1, autocomplete: "off", name: "hb_x" });
    const ac = el("input", { type: "checkbox", id: "ac" }), acE = el("p", { className: "erro", hidden: true }), pol = /^https:\/\/[^\s"'<>]+$/.test(d.politica || "") ? el("a", { href: d.politica, target: "_blank", rel: "noopener noreferrer", textContent: "política de privacidade" }) : null;
    const acT = el("span", {}, (d.aceite || "Concordo que " + (d.empresa || "a empresa") + " use estes dados para entrar em contato comigo") + (pol ? ", conforme a " : "."), pol, pol ? "." : null);
    const bt = el("button", { type: "submit", textContent: d.botao || "Enviar" }), st = el("p", { className: "erro", role: "alert", hidden: true });
    // anexo do certificado: aparece só quando a empresa abriu a vaga do cofre para este pedido
    let cofre = null;
    if (d.tipo === "contador") {
      const seca = [...f.querySelectorAll(".sec")].pop(), cp = (id, rot, e, dica) => { e.id = id; const er = el("p", { className: "erro", id: id + "e", hidden: true }); e.setAttribute("aria-describedby", id + "e"); const b = el("div", { className: "c" }, el("label", { htmlFor: id, textContent: rot }), e, dica ? el("p", { className: "dica", textContent: dica }) : null, er); seca.before(b); return { e, er }; };
      seca.before(el("div", { className: "sec" }, el("h2", { textContent: "Certificado e senha" }), el("p", { textContent: vaga ? "Estes dados são criptografados no seu aparelho antes de sair. Só o administrador da " + (d.empresa || "empresa") + " consegue abrir, e eles são apagados depois de instalados. Se preferir, deixe em branco e combinamos com você." : "Não envie a senha por aqui. Vamos combinar com você a instalação do certificado e do CSC." })));
      if (vaga) {
        const s = () => el("input", { type: "password", autocomplete: "new-password", maxLength: 200, spellcheck: false });
        cofre = { arq: cp("k1", "Certificado digital A1 (arquivo .pfx ou .p12)", el("input", { type: "file", accept: ".pfx,.p12" })), senha: cp("k2", "Senha do certificado", s()), csc: cp("k3", "Código CSC (token) da NFC-e", s(), "O código longo gerado na Sefaz, se a empresa emite NFC-e.") };
        const v = el("input", { type: "checkbox" }); v.addEventListener("change", () => { cofre.senha.e.type = cofre.csc.e.type = v.checked ? "text" : "password"; }); seca.before(el("div", { className: "c" }, el("label", { className: "op" }, v, el("span", { textContent: "Mostrar o que digitei" }))));
      }
    }
    const lerCofre = async () => {
      const { arq, senha, csc } = cofre, a = arq.e.files[0], s = senha.e.value, t = csc.e.value.trim(), er = (x, m) => { x.er.textContent = m; x.er.hidden = false; x.e.setAttribute("aria-invalid", "true"); x.e.focus(); return false; };
      [arq, senha, csc].forEach(x => { x.er.hidden = true; x.e.removeAttribute("aria-invalid"); }); if (!a && !s && !t) return null;
      if (s && !a) return er(arq, "Escolha o arquivo do certificado."); let b = new Uint8Array(), ok = false;
      if (a) {
        if (!/\.(pfx|p12)$/i.test(a.name) || a.size > 40000 || a.size < 200) return er(arq, "Escolha o arquivo do certificado A1, que termina em .pfx ou .p12.");
        b = new Uint8Array(await a.arrayBuffer()); if (b[0] !== 0x30) return er(arq, "Este arquivo não é um certificado válido."); if (!s) return er(senha, "Digite a senha do certificado.");
        const r = await senhaAbre(b, s); if (r === false) return er(senha, "Esta senha não abre o certificado. Confira letras maiúsculas e minúsculas."); ok = r === true;
      }
      return { h: { nome: a ? a.name.slice(-80) : "", senha: s, csc: t, cnpj: (itens.find(i => i.c.id === "cnpj") || { ler: () => "" }).ler(), ok }, b };
    };
    f.append(el("div", { className: "hb", "aria-hidden": "true" }, isca), el("div", { className: "c aceite" }, el("label", { className: "op", htmlFor: "ac" }, ac, acT), acE), st, bt, el("p", { className: "pe", textContent: vaga ? "Confira se o endereço desta página é sys.habeis.net. Não mande senha por WhatsApp nem por e-mail." : cad ? "Nunca informe senhas, código CSC, token ou dados de cartão neste formulário." : "Nunca informe senhas ou dados de cartão neste formulário." }));
    const falta = ({ c, bx }, v) => { if (bx.hidden) return ""; const vz = !v.length; if (vz) return c.obrig ? "Preencha este campo." : ""; if (c.tipo === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) return "Confira o e-mail. Exemplo: nome@empresa.com.br"; if (c.tipo === "tel") { const n = dig(v).length; if (n < 10 || n > 13) return "Informe o telefone com DDD."; }
      if (c.tipo === "doc") { if (!docOk(v)) return "Confira o CPF ou CNPJ."; } if (c.tipo === "cpf" && !cpf(dig(v))) return "Confira o CPF."; if (c.tipo === "cep" && dig(v).length !== 8) return "O CEP tem 8 números."; if (c.dg && !(/^\d+$/.test(v) && v.length <= c.dg)) return "Informe só números, até " + c.dg + "."; if (c.pas && !(v > "1900" && v < new Date().toISOString().slice(0, 10))) return "Confira a data."; if (c.tipo === "valor" && !DIN.test(v)) return "Escreva só o valor. Exemplo: 15.000,00."; if (c.id === "fat" && co && /^0,00$/.test(v)) return "Informe quanto vendeu no mês."; if (c.tipo === "prods") { const r = v.find(x => !x.n || x.p && !DIN.test(x.p) || x.q && !DIN.test(x.q)); return r ? !r.n ? "Escreva o nome do produto." : "Confira os números de " + r.n + "." : ""; } if (c.tipo === "numero" && !/^-?[\d.]*,?\d+$/.test(v)) return "Informe só números."; return ""; };
    const poe = (it, m) => { it.err.textContent = m; it.err.hidden = !m; it.marca.forEach(e => m ? e.setAttribute("aria-invalid", "true") : e.removeAttribute("aria-invalid")); };
    itens.forEach(it => it.marca.forEach(e => e.addEventListener("input", () => { if (!it.err.hidden) poe(it, falta(it, it.ler())); })));
    if (cad) {
      const por = Object.fromEntries(itens.map(it => [it.c.id, it])), av = el("p", { className: "dica", role: "status" }); let ult = "";
      itens.forEach(it => { if (it.c.oc) it.bx.hidden = true; }); f.classList.add("espera"); f.firstChild.classList.add("ini"); por.cnpj.bx.classList.add("ini"); const solta = () => f.classList.remove("espera");
      const limpa = ks => itens.forEach(it => { if (it.auto && (!ks || ks.includes(it.c.id))) { if (it.e.value === it.auto) it.e.value = ""; it.auto = ""; } });   // tira só o que a busca anterior preencheu
      const poeV = o => { let n = 0; for (const k in o || {}) { const it = por[k], v = o[k] && String(o[k]).replace(/\s+/g, " ").trim().slice(0, 160); if (!it || !it.e || !v || it.e.value.trim()) continue; it.e.value = MASC[it.c.tipo] ? MASC[it.c.tipo](v) : v; if (it.e.value) { n++; it.auto = it.e.value; if (!it.err.hidden) poe(it, falta(it, it.ler())); } } return n; };
      const tipo = () => { const pf = /^\d{11}$/.test(lim(por.cnpj.e.value)) && docOk(por.cnpj.e.value); itens.forEach(it => { if (it.c.pj) it.bx.hidden = pf; }); };
      const emite = () => { const l = por.emite ? por.emite.ler().join() : ""; itens.forEach(it => { if (it.c.se) it.bx.hidden = !l.includes("(" + it.c.se + ")"); }); };
      if (por.emite) { por.emite.marca.forEach(e => e.addEventListener("change", emite)); emite(); }
      por.cnpj.bx.append(av);
      por.cnpj.e.addEventListener("input", async () => {
        tipo(); const n = lim(por.cnpj.e.value); av.textContent = n.length === 14 && !docOk(n) ? "Confira os números do CNPJ." : n === ult ? av.textContent : "";
        if (n === ult || !docOk(n)) return; ult = n; limpa(); if (n.length === 11) return solta(); setTimeout(solta, 6000); av.textContent = "Buscando os dados públicos da empresa...";
        const r = await buscaCnpj(n); if (lim(por.cnpj.e.value) !== n) return; solta(); av.textContent = r ? (poeV(r) ? "Preenchemos o que é público. Confira cada campo." : "") : "Não achamos os dados agora. Preencha os campos abaixo.";
      });
      if (por.cep) por.cep.e.addEventListener("input", async () => { const n = dig(por.cep.e.value); if (n.length !== 8) return; limpa(["end", "bairro", "cidade", "uf"]); const r = await buscaCep(n); if (dig(por.cep.e.value) === n) poeV(r); });
      itens.forEach(it => { if (it.e && MASC[it.c.tipo]) it.e.addEventListener("blur", () => { it.e.value = MASC[it.c.tipo](it.e.value.trim()); }); });
    }
    f.addEventListener("submit", async ev => {
      ev.preventDefault(); if (bt.disabled) return; let prim = null; const v = {};
      itens.forEach(it => { const x = it.ler(), m = falta(it, x); poe(it, m); if (m && !prim) prim = it.foco; if (x.length && (!it.bx.hidden || it.c.oc)) v[it.c.id] = x; });
      acE.textContent = ac.checked ? "" : cad || co ? "Marque para podermos usar os seus dados." : "Marque para podermos entrar em contato."; acE.hidden = ac.checked; if (!ac.checked && !prim) prim = ac; if (prim) { prim.focus(); return; }
      const fim = () => { aviso("Enviado", d.obrigado); cx.querySelector("h1").focus(); }; if (isca.value) return fim();      // robô preencheu o campo escondido
      let seg = null; if (cofre) { bt.disabled = true; try { seg = await lerCofre(); } finally { bt.disabled = false; } if (seg === false) return; }
      const txt = JSON.stringify({ v, o: origem, i: ind, a: 1, ...((cad || co) && ped ? { c: ped } : {}), ...(seg ? { k: 1 } : {}), ...(pre ? { b: pre.v } : {}) }); st.hidden = true;
      if (txt.length > 8000) { st.textContent = "O texto ficou muito grande. Resuma as respostas."; st.hidden = false; return; }
      bt.disabled = true; bt.textContent = "Enviando...";
      try { await enviar(txt, seg ? await lacra(vaga, seg.h, seg.b) : ""); if (cofre) { cofre.senha.e.value = cofre.csc.e.value = cofre.arq.e.value = ""; } if (seg) seg.b.fill(0); fim(); }
      catch (e) { st.textContent = seg && !e.limite && !e.negado && /ocupado/.test(e.message) && !await lerVaga() ? "Este link não aceita mais certificado: ele já foi enviado ou o prazo acabou. Peça um link novo, ou apague os campos do certificado e envie o resto." : e.limite ? "Recebemos muitos contatos hoje. Tente de novo amanhã ou fale direto com a empresa." : e.negado ? "Este formulário não está mais disponível." : "Não foi possível enviar. Confira a internet e tente de novo; o que você escreveu continua aqui."; st.hidden = false; bt.disabled = false; bt.textContent = d.botao || "Enviar"; }
    });
    cx.replaceChildren(); if (/^data:image\/(png|jpeg|webp);base64,/.test(d.logo || "")) cx.append(el("img", { className: "logo", src: d.logo, alt: d.empresa || "" }));
    cx.append(el("h1", { textContent: d.titulo })); if (d.texto) cx.append(el("p", { className: "intro", textContent: d.texto })); cx.append(f);
  }
  (async () => {
    if (!/^[A-Za-z0-9_-]{10,40}$/.test(id)) return aviso("Link incompleto", "Confira o endereço ou peça o link de novo.");
    try { const { form } = await ler(); if (!form) throw Object.assign(new Error(), { negado: true }); const d = JSON.parse(form.def.stringValue); if (d.tipo === "consulta" && !ped) return aviso("Link incompleto", "Peça o link de novo para a pessoa que enviou."); monta(d, d.tipo === "contador" ? await lerVaga() : null); }
    catch (e) { e.negado ? aviso("Formulário não disponível", "Ele pode ter sido encerrado. Fale direto com a empresa.") : aviso("Não foi possível abrir", "Confira a internet e atualize a página."); }
  })();
})();
