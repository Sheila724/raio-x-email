/* Raio-X de um e-mail — leitura do cabeçalho e regras de verificação (sem acesso à página) */
/* ---------- leitura do cabeçalho ---------- */
function parseHeaders(raw) {
  const out = [];
  let ultimoFoiCabecalho = false;
  for (const l of raw.replace(/\r\n?/g, '\n').split('\n')) {
    if (!l.trim()) { if (out.some(h => h.kl === 'from' || h.kl === 'subject')) break; ultimoFoiCabecalho = false; continue; }
    if (/^[ \t]/.test(l) && ultimoFoiCabecalho) { out[out.length - 1].v += ' ' + l.trim(); continue; }
    const m = l.match(/^([!-9;-~]+):\s*(.*)$/);
    if (m) { out.push({ k: m[1], kl: m[1].toLowerCase(), v: m[2] }); ultimoFoiCabecalho = true; } else ultimoFoiCabecalho = false;
  }
  return out;
}
const get = (H, k) => H.filter(h => h.kl === k).map(h => h.v);
function mimeDec(s) {
  return String(s || '').replace(/=\?([^?]+)\?([BbQq])\?([^?]*)\?=\s*/g, (m, cs, enc, txt) => {
    try {
      const bin = enc.toUpperCase() === 'B' ? atob(txt) : txt.replace(/_/g, ' ').replace(/=([0-9A-Fa-f]{2})/g, (x, h) => String.fromCharCode(parseInt(h, 16)));
      return new TextDecoder(cs).decode(Uint8Array.from(bin, c => c.charCodeAt(0)));
    } catch { return m; }
  });
}
function addr(v) {
  if (!v) return null;
  const m = v.match(/<([^>]*)>/), a = (m ? m[1] : v).trim();
  const name = m ? v.slice(0, v.indexOf('<')).trim().replace(/^"|"$/g, '') : '';
  return { name, a, dom: (a.split('@')[1] || '').toLowerCase().trim() };
}
const SUF2 = new Set(['com.br', 'net.br', 'org.br', 'gov.br', 'edu.br', 'art.br', 'blog.br', 'ind.br', 'co.uk', 'org.uk', 'ac.uk', 'gov.uk', 'com.au', 'net.au', 'org.au', 'co.jp', 'com.mx', 'com.ar', 'co.nz', 'co.za', 'com.pt']);
function org(d) {
  if (!d) return '';
  const p = d.toLowerCase().replace(/^@/, '').split('.').filter(Boolean);
  if (p.length < 3) return p.join('.');
  return SUF2.has(p.slice(-2).join('.')) ? p.slice(-3).join('.') : p.slice(-2).join('.');
}
function parseDate(s) { if (!s) return null; const t = Date.parse(s.replace(/\([^)]*\)/g, '').trim()); return isNaN(t) ? null : t; }
const privado = ip => /^(10\.|127\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|::1$|fe80|f[cd][0-9a-f]{2}:)/i.test(ip || '');
function parseReceived(v) {
  const i = v.lastIndexOf(';'), body = i >= 0 ? v.slice(0, i) : v;
  const from = (body.match(/\bfrom\s+([^\s;()]+)/i) || [])[1] || '';
  const by = (body.match(/\bby\s+([^\s;()]+)/i) || [])[1] || '';
  const w = (body.match(/\bwith\s+([A-Za-z0-9-]+)/i) || [])[1] || '';
  const fp = body.split(/\bby\s/i)[0];
  const ip = (fp.match(/\[(?:IPv6:)?([0-9a-fA-F:.]+)\]/) || fp.match(/\b(\d{1,3}(?:\.\d{1,3}){3})\b/) || [])[1] || '';
  const tls = /^(ESMTPS|ESMTPSA|UTF8SMTPS|UTF8SMTPSA|LMTPS)$/i.test(w) || /\bTLS|cipher=/i.test(body);
  return { from, by, w, ip, tls, t: parseDate(i >= 0 ? v.slice(i + 1) : '') };
}
function parseAuth(H) {
  const ar = get(H, 'authentication-results')[0] || get(H, 'arc-authentication-results')[0] || '';
  const res = k => { const m = ar.match(new RegExp('(?:^|[;\\s])' + k + '=([a-z]+)', 'i')); return m ? m[1].toLowerCase() : null; };
  let spf = res('spf');
  if (!spf) { const r = get(H, 'received-spf')[0]; if (r) spf = r.trim().split(/[\s(]/)[0].toLowerCase(); }
  const dk = [...ar.matchAll(/\bdkim=([a-z]+)([^;]*)/gi)].map(m => ({ r: m[1].toLowerCase(), d: (m[2].match(/header\.(?:d|i)=@?([^\s;]+)/i) || [])[1] || '' }));
  const mf = (ar.match(/smtp\.mailfrom=([^\s;]+)/i) || [])[1] || '';
  return { spf, dk, dmarc: res('dmarc'), mailfrom: (mf.includes('@') ? mf.split('@')[1] : mf).toLowerCase(), serv: ar.split(';')[0].trim().split(/\s/)[0] };
}
function dur(ms) {
  if (ms == null) return '—';
  if (ms < -60000) return 'relógio divergente';
  const s = Math.max(0, Math.round(ms / 1000));
  if (s < 60) return s + ' s';
  if (s < 3600) return Math.floor(s / 60) + ' min' + (s % 60 ? ' ' + (s % 60) + ' s' : '');
  return Math.floor(s / 3600) + ' h ' + Math.floor(s % 3600 / 60) + ' min';
}
const hora = t => t == null ? '—' : new Date(t).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' });

/* ---------- análise ---------- */
function analisa(raw) {
  const H = parseHeaders(raw);
  const rec = get(H, 'received').map(parseReceived).reverse();
  const from = addr(mimeDec(get(H, 'from')[0])), rp = addr(get(H, 'return-path')[0]), rt = addr(mimeDec(get(H, 'reply-to')[0]));
  const au = parseAuth(H), dateH = parseDate(get(H, 'date')[0]);
  const sig = get(H, 'dkim-signature')[0] || '', sigD = (sig.match(/\bd=([^;\s]+)/) || [])[1] || '';
  const fo = org(from?.dom);
  const nodes = [], segs = [];
  if (rec.length) {
    nodes.push({ role: 'Origem', host: rec[0].from || 'remetente', ip: rec[0].ip });
    rec.forEach((r, k) => {
      const prev = k === 0 ? dateH : rec[k - 1].t;
      segs.push({ d: r.t != null && prev != null ? r.t - prev : null, tls: r.tls, interno: /^LMTP|^local/i.test(r.w) || privado(r.ip), w: r.w, t: r.t, k });
      const host = r.by || 'servidor';
      nodes.push({ role: k === rec.length - 1 ? 'Caixa de entrada' : 'Servidor ' + (k + 1), host, ip: rec[k + 1]?.ip || '', auth: !!au.serv && host.toLowerCase() === au.serv.toLowerCase() });
    });
  }
  const C = [], ck = (s, t, d) => C.push({ s, t, d });
  const fd = from?.dom || 'o remetente';
  // SPF
  const sp = au.spf;
  if (sp === 'pass') ck('ok', 'SPF aprovado', `O servidor que entregou está autorizado a enviar por ${au.mailfrom || 'domínio do envelope'}.`);
  else if (sp === 'fail') ck('bad', 'SPF reprovado', `O IP que entregou não está na lista autorizada de ${au.mailfrom || fd}. Forte sinal de falsificação.`);
  else if (sp === 'softfail') ck('warn', 'SPF suspeito (softfail)', `${au.mailfrom || fd} indica que esse IP provavelmente não é dele.`);
  else if (sp === 'neutral' || sp === 'none') ck('warn', sp === 'none' ? 'Sem SPF' : 'SPF neutro', `${au.mailfrom || fd} não diz quais servidores podem enviar por ele.`);
  else if (sp) ck('warn', 'SPF com erro', `Resultado "${sp}": o registro SPF tem problema de configuração ou consulta.`);
  else ck('info', 'SPF não informado', 'O destino não registrou o resultado (faltam Authentication-Results e Received-SPF).');
  if (sp === 'pass' && au.mailfrom && fo && org(au.mailfrom) !== fo) ck('warn', 'SPF aprovou outro domínio', `Aprovou ${au.mailfrom}, mas o remetente visível é ${from.dom}. Sem alinhamento, o SPF sozinho não prova quem enviou.`);
  // DKIM
  const dsel = au.dk.find(x => x.r === 'pass' && org(x.d) === fo) || au.dk.find(x => x.r === 'pass') || au.dk[0];
  let dkimRes = dsel ? dsel.r : null;
  if (dsel?.r === 'pass' && (!fo || org(dsel.d) === fo || !dsel.d)) ck('ok', 'DKIM válido', `A assinatura de ${dsel.d || sigD || 'o domínio'} conferiu: o conteúdo não foi alterado no caminho.`);
  else if (dsel?.r === 'pass') ck('warn', 'DKIM de outro domínio', `Assinado por ${dsel.d}, não por ${from.dom}. Comum em plataformas de envio, mas não comprova o remetente.`);
  else if (dsel?.r === 'fail') ck('bad', 'DKIM inválido', 'A assinatura não confere: a mensagem foi alterada ou a assinatura é falsa.');
  else if (dsel) ck('warn', 'Sem assinatura DKIM', 'Nada garante que o conteúdo saiu do domínio do remetente sem alteração.');
  else if (sigD) { dkimRes = 'nv'; ck('info', 'DKIM não verificado', `Há assinatura de ${sigD}, mas o destino não registrou o resultado.`); }
  else ck('warn', 'Sem assinatura DKIM', 'A mensagem não tem DKIM-Signature.');
  // DMARC
  const dm = au.dmarc;
  if (dm === 'pass') ck('ok', 'DMARC aprovado', `${fd} passou no alinhamento: SPF ou DKIM confirmam o mesmo domínio do From.`);
  else if (dm === 'fail') ck('bad', 'DMARC reprovado', `O From diz ${fd}, mas nem SPF nem DKIM confirmam esse domínio. É o sinal mais forte de falsificação.`);
  else if (dm) ck('warn', 'Sem DMARC', `${fd} não publica política DMARC, então fica mais fácil usar o nome dele.`);
  else ck('info', 'DMARC não informado', 'O destino não registrou o resultado de DMARC.');
  // remetente
  const em = from?.name.match(/[^\s<>"']+@([^\s<>"']+)/);
  if (em && org(em[1]) !== fo) ck('bad', 'Nome de exibição enganoso', `O nome mostra ${em[0]}, mas o endereço real é ${from.a}.`);
  if (rp && from && rp.dom && org(rp.dom) !== fo) ck('warn', 'Return-Path diferente do remetente', `Devoluções vão para ${rp.dom}, mas o From é ${from.dom}. Normal em newsletters; suspeito quando o e-mail se passa por banco ou fornecedor.`);
  else if (rp && from) ck('ok', 'Return-Path alinhado', `Envelope e remetente são do mesmo domínio (${fo}).`);
  if (rt && rt.dom && org(rt.dom) !== fo) ck('warn', 'Respostas vão para outro domínio', `Ao responder, a mensagem vai para ${rt.a}. Golpes usam isso para receber a resposta da vítima.`);
  if ([from, rp, rt].some(x => x && /xn--/.test(x.dom))) ck('warn', 'Domínio com punycode', 'Há domínio com caracteres especiais (xn--), usado para imitar endereços conhecidos.');
  const mid = ((get(H, 'message-id')[0] || '').match(/@([^>\s]+)/) || [])[1];
  if (mid && fo && org(mid) !== fo) ck('info', 'Message-ID de outro domínio', `Gerado por ${mid}. Comum quando se usa outro serviço de envio; sozinho é só um indício.`);
  // tempo
  const lento = segs.filter(s => s.d != null && s.d > 300000).sort((a, b) => b.d - a.d)[0];
  const t0 = dateH ?? rec[0]?.t, t1 = rec[rec.length - 1]?.t, total = t0 != null && t1 != null ? t1 - t0 : null;
  if (lento) ck('warn', 'Atraso na entrega', `Ficou ${dur(lento.d)} em ${nodes[lento.k].host} antes de chegar a ${nodes[lento.k + 1].host}. Costuma ser fila, greylisting ou filtro antispam.`);
  else if (total != null && total >= 0) ck('ok', 'Entrega rápida', `Do envio à caixa de entrada: ${dur(total)}.`);
  if (segs.some(s => s.d != null && s.d < -60000)) ck('info', 'Relógios divergentes', 'Algum servidor marcou horário anterior ao do salto anterior; os tempos desse trecho não são confiáveis.');
  const ext = segs.filter(s => !s.interno), aberto = ext.find(s => !s.tls);
  if (aberto) ck('warn', 'Trecho sem criptografia', `Entre ${nodes[aberto.k].host} e ${nodes[aberto.k + 1].host} a mensagem trafegou sem TLS.`);
  else if (ext.length) ck('ok', 'Criptografado no caminho', 'Todos os trechos entre servidores usaram TLS.');
  const ordem = { bad: 0, warn: 1, info: 2, ok: 3 };
  C.sort((a, b) => ordem[a.s] - ordem[b.s]);
  let vs, vt, vr;
  const bad = C.find(c => c.s === 'bad'), warn = C.find(c => c.s === 'warn');
  if (!rec.length && !H.length) { vs = 'info'; vt = 'Cole um cabeçalho'; vr = 'Use um dos exemplos ou cole o cabeçalho completo de uma mensagem.'; }
  else if (!rec.length) { vs = 'info'; vt = 'Faltam dados'; vr = 'Não encontrei linhas Received. Cole o cabeçalho completo, não só o corpo.'; }
  else if (bad) { vs = 'bad'; vt = 'Provável falsificação'; vr = `Não confie neste e-mail: ${bad.t}.`; }
  else if (warn) { vs = 'warn'; vt = 'Atenção'; vr = `${warn.t}. Veja os detalhes abaixo.`; }
  else { vs = 'ok'; vt = 'Parece legítimo'; vr = 'Autenticação aprovada e caminho sem alertas.'; }
  return { H, rec, nodes, segs, from, rp, rt, au, dkimRes, sigD, C, vs, vt, vr, total, subject: mimeDec(get(H, 'subject')[0] || ''), dateH };
}
