/* Raio-X de um e-mail — interface: veredito, selos, rota animada, barra de tempo, rastreio e controles */
{
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const reduz = matchMedia('(prefers-reduced-motion: reduce)').matches;
const hhmm = t => t == null ? '—' : new Date(t).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
const dia = t => t == null ? '' : new Date(t).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' }).replace('.', '');

/* ---------- selos (carimbos postais) ---------- */
const CAR = { pass: ['ok', 'APROVADO'], fail: ['bad', 'REPROVADO'], softfail: ['warn', 'SUSPEITO'], neutral: ['warn', 'NEUTRO'], none: ['warn', 'AUSENTE'], nv: ['', 'NÃO VERIFICADO'], temperror: ['warn', 'ERRO'], permerror: ['warn', 'ERRO'], policy: ['warn', 'POLÍTICA'] };
function selo(nome, r, data) {
  const [c, t] = CAR[r] || ['', r ? r.toUpperCase() : 'SEM DADO'];
  const id = 'arc-' + nome.toLowerCase();
  return `<svg class="selo ${c}" viewBox="0 0 100 100" role="img" aria-label="${nome}: ${esc(t)}">
    <defs><path id="${id}-t" d="M14 50 A36 36 0 0 1 86 50"/><path id="${id}-b" d="M8.5 50 A41.5 41.5 0 0 0 91.5 50"/></defs>
    <circle cx="50" cy="50" r="46.5" fill="none" stroke="currentColor" stroke-width="2.6"/>
    <circle cx="50" cy="50" r="29" fill="none" stroke="currentColor" stroke-width="1" opacity=".55"/>
    <text class="arc ${t.length > 10 ? 'l' : ''}"><textPath href="#${id}-t" startOffset="50%" text-anchor="middle">${esc(t)}</textPath></text>
    <text class="arc d"><textPath href="#${id}-b" startOffset="50%" text-anchor="middle">${esc(data)}</textPath></text>
    <text x="50" y="${nome.length > 4 ? 55 : 57}" text-anchor="middle" class="nm" font-size="${nome.length > 4 ? 15 : 19}">${nome}</text></svg>`;
}

/* ---------- rota animada na chapa ---------- */
const fig = $('#fig'), svg = $('#route');
let A = null;
const anim = { t0: 0, ativo: false, raf: 0 };
const corte = (s, n) => s.length > n ? s.slice(0, n - 1) + '…' : s;
function layout() {
  const W = svg.clientWidth, n = A.nodes.length;
  const vert = n > 1 && (W - 150) / (n - 1) < 120;
  if (vert) { fig.style.height = (40 + (n - 1) * 112 + 56) + 'px'; return { vert, P: A.nodes.map((_, k) => [30, 34 + k * 112]) }; }
  fig.style.height = '210px';
  return { vert, P: A.nodes.map((_, k) => [n === 1 ? W / 2 : 75 + k * (W - 150) / (n - 1), 78]) };
}
function desenha() {
  if (!A || !A.nodes.length) { fig.style.height = '90px'; svg.innerHTML = '<text x="50%" y="50" text-anchor="middle" fill="var(--bone2)" font-size="15">O trajeto aparece aqui.</text>'; return; }
  const { vert, P } = layout();
  const W = svg.clientWidth, curto = W < 520;
  let o = '<defs><filter id="gl" x="-80%" y="-80%" width="260%" height="260%"><feGaussianBlur stdDeviation="3.2" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>';
  A.segs.forEach((s, k) => {
    const [x1, y1] = P[k], [x2, y2] = P[k + 1];
    const lento = s.d != null && s.d > 300000, sem = !s.tls && !s.interno;
    const cor = lento ? 'var(--fwarn)' : sem ? 'var(--fbad)' : 'var(--bone)';
    o += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${cor}" stroke-width="${lento ? 4.5 : 2}" stroke-linecap="round" ${sem ? 'stroke-dasharray="7 6"' : ''} opacity="${lento || sem ? 1 : .5}" ${lento ? 'filter="url(#gl)"' : ''}/>`;
    const mx = (x1 + x2) / 2, my = (y1 + y2) / 2, rot = s.interno ? 'interno' : s.tls ? 'TLS' : 'sem TLS';
    const tc = lento ? 'var(--fwarn)' : 'var(--bone)';
    if (vert) o += `<text x="${mx + 30}" y="${my + 12}" font-size="13.5" fill="${lento ? 'var(--fwarn)' : 'var(--bone2)'}" font-weight="${lento ? 700 : 400}">↓ ${esc(dur(s.d))} · ${rot}</text>`;
    else {
      o += `<text x="${mx}" y="${my - 13}" text-anchor="middle" font-size="14.5" font-weight="${lento ? 700 : 600}" fill="${tc}">${esc(dur(s.d))}</text>`;
      if (!curto) o += `<text x="${mx}" y="${my + 23}" text-anchor="middle" font-size="12" fill="${sem ? 'var(--fbad)' : 'var(--bone2)'}">${rot}</text>`;
    }
  });
  A.nodes.forEach((n, k) => {
    const [x, y] = P[k], ult = k === A.nodes.length - 1, pri = k === 0;
    const fill = pri ? 'var(--fblue)' : ult ? 'var(--fok)' : 'var(--film)';
    const st = pri ? 'var(--fblue)' : ult ? 'var(--fok)' : 'var(--bone)';
    const ic = pri || ult ? '#081221' : 'var(--bone)';
    o += `<g><title>${esc(n.host)} ${esc(n.ip)}</title><circle cx="${x}" cy="${y}" r="30" fill="${st}" opacity=".08"/><circle cx="${x}" cy="${y}" r="22" fill="${fill}" stroke="${st}" stroke-width="2"/>`;
    o += ult ? `<path d="M${x - 9} ${y - 1}h4.5l2.2 3.4h4.6l2.2-3.4h4.5v8h-18z" fill="none" stroke="${ic}" stroke-width="1.8" stroke-linejoin="round"/>`
      : pri ? `<rect x="${x - 9}" y="${y - 7}" width="18" height="11" rx="1.5" fill="none" stroke="${ic}" stroke-width="1.8"/><path d="M${x - 11} ${y + 7}h22" stroke="${ic}" stroke-width="1.8" stroke-linecap="round"/>`
      : `<path d="M${x - 8} ${y - 6}h16M${x - 8} ${y}h16M${x - 8} ${y + 6}h16" stroke="${ic}" stroke-width="1.8" stroke-linecap="round"/>`;
    o += '</g>';
    const lim = vert ? Math.max(14, Math.floor((W - 74) / 7.8)) : Math.max(10, Math.floor((W - 150) / Math.max(1, A.nodes.length - 1) / 7.6));
    if (vert) {
      o += `<text x="66" y="${y - 9}" font-size="12.5" font-weight="600" fill="var(--bone2)">${esc(n.role)}</text>`;
      o += `<text x="66" y="${y + 9}" font-size="14" font-family="IBM Plex Mono,monospace" fill="var(--bone)">${esc(corte(n.host, lim))}</text>`;
      if (n.ip) o += `<text x="66" y="${y + 26}" font-size="12" font-family="IBM Plex Mono,monospace" fill="var(--bone2)">${esc(n.ip)}</text>`;
      if (n.auth) o += `<text x="66" y="${y + 43}" font-size="12" font-weight="600" fill="var(--fblue)">checou SPF · DKIM · DMARC</text>`;
    } else {
      o += `<text x="${x}" y="${y - 38}" text-anchor="middle" font-size="13" font-weight="600" fill="var(--bone2)">${esc(n.role)}</text>`;
      o += `<text x="${x}" y="${y + 44}" text-anchor="middle" font-size="13.5" font-family="IBM Plex Mono,monospace" fill="var(--bone)">${esc(corte(n.host, lim))}</text>`;
      if (n.ip) o += `<text x="${x}" y="${y + 62}" text-anchor="middle" font-size="12" font-family="IBM Plex Mono,monospace" fill="var(--bone2)">${esc(corte(n.ip, lim))}</text>`;
      if (n.auth) o += `<text x="${x}" y="${y + 82}" text-anchor="middle" font-size="12" font-weight="600" fill="var(--fblue)">checou SPF · DKIM · DMARC</text>`;
    }
  });
  o += `<g id="env" style="display:none" filter="url(#gl)"><rect x="-17" y="-12" width="34" height="24" rx="3" fill="var(--bone)" stroke="var(--fbad)" stroke-width="2.4" stroke-dasharray="5 3"/><path d="M-15 -10 L0 3 L15 -10" fill="none" stroke="#1f47c9" stroke-width="2.2" stroke-linejoin="round"/></g>`;
  svg.innerHTML = o;
  A.P = P;
  posEnvelope();
}
// cada trecho dura conforme o atraso real (escala log), com pausa em cada servidor
function plano() {
  let t = 0;
  A.plan = A.segs.map(s => {
    const sec = s.d != null ? Math.max(0, s.d / 1000) : 1, d = 650 + Math.min(1900, 520 * Math.log10(1 + sec));
    const p = { a: t, b: t + d }; t += d + 260; return p;
  });
  A.dur = t;
}
function posEnvelope() {
  const env = svg.querySelector('#env'); if (!env || !A.P) return;
  if (!anim.ativo) { env.style.display = 'none'; return; }
  const el = performance.now() - anim.t0;
  let k = A.plan.findIndex(p => el < p.b + 260); if (k < 0) k = A.plan.length - 1;
  const p = A.plan[k], f = Math.max(0, Math.min(1, (el - p.a) / (p.b - p.a)));
  const e = f < .5 ? 2 * f * f : 1 - (-2 * f + 2) ** 2 / 2;
  const [x1, y1] = A.P[k], [x2, y2] = A.P[k + 1];
  env.style.display = '';
  env.setAttribute('transform', `translate(${(x1 + (x2 - x1) * e).toFixed(1)} ${(y1 + (y2 - y1) * e).toFixed(1)})`);
}
function quadro() {
  if (!anim.ativo) return;
  posEnvelope();
  if (performance.now() - anim.t0 >= A.dur) { anim.ativo = false; posEnvelope(); bate(); return; }
  anim.raf = requestAnimationFrame(quadro);
}
function bate() { const s = $('#stamps'); s.classList.add('hit'); requestAnimationFrame(() => s.classList.remove('wait')); }
function anima() {
  cancelAnimationFrame(anim.raf);
  const s = $('#stamps'); s.classList.remove('hit');
  if (reduz || !A.segs.length) { anim.ativo = false; s.classList.remove('wait'); posEnvelope(); return; }
  s.classList.add('wait');
  plano(); anim.t0 = performance.now(); anim.ativo = true; anim.raf = requestAnimationFrame(quadro);
}
const ro = new ResizeObserver(() => { if (A) desenha(); });
ro.observe(svg);

/* ---------- onde o tempo foi gasto ---------- */
function barra() {
  const el = $('#tbar'), ok = A.segs.filter(s => s.d != null && s.d >= 0), tot = ok.reduce((a, s) => a + s.d, 0);
  if (!ok.length || !tot) { el.innerHTML = ''; return; }
  el.innerHTML = `<div class="tbh"><span>Onde o tempo foi gasto</span><b>${esc(dur(tot))}</b></div><div class="bar">` +
    ok.map(s => {
      const lento = s.d > 300000, sem = !s.tls && !s.interno, de = A.nodes[s.k].host, para = A.nodes[s.k + 1].host;
      return `<div class="sg ${lento ? 'lento' : sem ? 'sem' : ''}" style="flex:${Math.max(s.d / tot * 100, 2).toFixed(2)} 1 0" title="${esc(de)} → ${esc(para)}: ${esc(dur(s.d))}">${s.d / tot > .12 ? `<span>${esc(de.split('.')[0])} · ${esc(dur(s.d))}</span>` : ''}</div>`;
    }).join('') + '</div>';
}

/* ---------- rastreio ---------- */
function rastreio() {
  const el = $('#track');
  if (!A.rec.length) { el.innerHTML = '<li class="vazio">Nenhuma linha Received encontrada. Cole o cabeçalho completo.</li>'; return; }
  const it = [];
  if (A.dateH != null) it.push({ t: A.dateH, cls: 'ini', h: 'Mensagem criada', p: A.from ? 'por ' + esc(A.from.a) : '', chips: [] });
  A.rec.forEach((r, k) => {
    const s = A.segs[k], lento = s.d != null && s.d > 300000, fim = k === A.rec.length - 1;
    const chips = [];
    if (s.d != null) chips.push(`<span class="pill ${lento ? 'warn' : ''}">+${esc(dur(s.d))}${lento ? ' de espera' : ''}</span>`);
    chips.push(`<span class="pill">${esc(r.w || '—')}</span>`);
    chips.push(s.interno ? '<span class="pill">interno</span>' : s.tls ? '<span class="pill ok">TLS</span>' : '<span class="pill bad">sem TLS</span>');
    if (A.nodes[k + 1].auth) chips.push('<span class="pill blue">checou SPF · DKIM · DMARC</span>');
    it.push({ t: r.t, cls: (lento ? 'lento ' : '') + (fim ? 'fim' : ''), h: (fim ? 'Entregue em ' : 'Recebido por ') + `<b>${esc(r.by || 'servidor')}</b>`, p: `vindo de ${esc(r.from || '—')}${r.ip ? ' (' + esc(r.ip) + ')' : ''}`, chips });
  });
  el.innerHTML = it.map(i => `<li class="${i.cls}"><div class="hr">${esc(hhmm(i.t))}<small>${esc(dia(i.t))}</small></div><div class="rail"><i></i></div><div class="ev"><h3>${i.h}</h3>${i.p ? `<p>${i.p}</p>` : ''}<div class="chips">${i.chips.join('')}</div></div></li>`).join('');
}

/* ---------- render geral ---------- */
const ROT = { bad: ['✕', 'grave', 'graves'], warn: ['!', 'atenção', 'atenção'], info: ['i', 'info', 'info'], ok: ['✓', 'ok', 'ok'] };
function render() {
  A = analisa($('#raw').value);
  const vt = $('#vt'); vt.textContent = A.vt; vt.className = 'vt ' + A.vs;
  $('#vr').textContent = A.vr;
  const n = A.segs.length;
  $('#meta').textContent = n ? `${n} ${n === 1 ? 'salto' : 'saltos'} · ${A.total != null && A.total >= 0 ? dur(A.total) + ' do envio à caixa' : 'tempo total indisponível'}` : '';
  const t0 = A.dateH ?? A.rec[0]?.t;
  const data = t0 != null ? new Date(t0).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' }).replace(/\./g, '').replace(/ de /g, ' ').toUpperCase() : 'RAIO-X';
  $('#stamps').innerHTML = selo('SPF', A.au.spf, data) + selo('DKIM', A.dkimRes, data) + selo('DMARC', A.au.dmarc, data);
  const cont = { bad: 0, warn: 0, info: 0, ok: 0 }; A.C.forEach(c => cont[c.s]++);
  $('#cnt').innerHTML = Object.keys(ROT).filter(k => cont[k]).map(k => `<span class="pill ${k}">${cont[k]} ${cont[k] > 1 ? ROT[k][2] : ROT[k][1]}</span>`).join('');
  $('#checks').innerHTML = A.C.length ? A.C.map(c => `<li class="ck ${c.s}"><span class="ic" aria-label="${ROT[c.s][1]}">${ROT[c.s][0]}</span><div><h3>${esc(c.t)}</h3><p>${esc(c.d)}</p></div></li>`).join('') : '<li class="vazio">Nada para verificar ainda.</li>';
  rastreio();
  const campo = (k, v) => v ? `<tr><th scope="row">${k}</th><td class="m">${esc(v)}</td></tr>` : '';
  const fH = k => mimeDec(get(A.H, k)[0] || '');
  const sig = get(A.H, 'dkim-signature')[0] || '', sel = (sig.match(/\bs=([^;\s]+)/) || [])[1];
  $('#fields').innerHTML = '<tbody>' + campo('From', fH('from')) + campo('Return-Path', fH('return-path')) + campo('Reply-To', fH('reply-to')) + campo('To', fH('to')) +
    campo('Assunto', A.subject) + campo('Date', fH('date')) + campo('Message-ID', fH('message-id')) + campo('Programa', fH('x-mailer') || fH('user-agent')) +
    campo('DKIM', A.sigD ? `d=${A.sigD}` + (sel ? ` · s=${sel}` : '') : '') + '</tbody>';
  const linhas = [
    'Raio-X do e-mail',
    A.subject ? `Assunto: ${A.subject}` : '',
    A.from ? `De: ${A.from.a}` + (A.rp ? ` | Return-Path: ${A.rp.a}` : '') + (A.rt ? ` | Reply-To: ${A.rt.a}` : '') : '',
    `Veredito: ${A.vt} — ${A.vr}`,
    `SPF: ${A.au.spf || 'sem dado'}${A.au.mailfrom ? ' (' + A.au.mailfrom + ')' : ''} · DKIM: ${A.dkimRes === 'nv' ? 'não verificado' : A.dkimRes || 'sem dado'} · DMARC: ${A.au.dmarc || 'sem dado'}`,
    A.nodes.length ? 'Caminho: ' + A.nodes.map((n, k) => n.host + (k < A.segs.length ? ` (+${dur(A.segs[k].d)})` : '')).join(' → ') : '',
    A.total != null && A.total >= 0 ? `Tempo total: ${dur(A.total)}` : '',
    ...(A.C.some(c => c.s === 'bad' || c.s === 'warn') ? ['Pontos de atenção:', ...A.C.filter(c => c.s === 'bad' || c.s === 'warn').map(c => `- ${c.t}: ${c.d}`)] : [])
  ].filter(Boolean);
  $('#sum').textContent = linhas.join('\n');
  barra(); desenha(); anima();
}

/* ---------- controles ---------- */
const exBtns = [...document.querySelectorAll('#ex button')];
const marca = k => exBtns.forEach(b => b.setAttribute('aria-pressed', b.dataset.ex === k));
function exemplo(k) { $('#raw').value = EX[k]; marca(k); render(); }
$('#ex').addEventListener('click', e => { const b = e.target.closest('button[data-ex]'); if (b) exemplo(b.dataset.ex); });
$('#go').addEventListener('click', () => { marca(null); render(); });
$('#clr').addEventListener('click', () => { $('#raw').value = ''; marca(null); render(); $('#raw').focus(); });
let tm;
$('#raw').addEventListener('input', () => { clearTimeout(tm); tm = setTimeout(() => { marca(null); render(); }, 600); });
$('#replay').addEventListener('click', anima);
$('#copy').addEventListener('click', async () => {
  try { await navigator.clipboard.writeText($('#sum').textContent); $('#copy').textContent = 'Copiado'; }
  catch { const r = document.createRange(); r.selectNodeContents($('#sum')); const s = getSelection(); s.removeAllRanges(); s.addRange(r); $('#copy').textContent = 'Texto selecionado: Ctrl+C'; }
  setTimeout(() => { $('#copy').textContent = 'Copiar resumo'; }, 2200);
});
exemplo('golpe');
}
