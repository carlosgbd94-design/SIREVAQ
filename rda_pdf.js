// PDF de Indicadores RDA. Todo se dibuja como vector en carta horizontal (279.4 x 215.9 mm): las gráficas no son
// capturas, así que no se deforman, no se pixelean y el archivo pesa poco. rda_ui.js arma el «modelo»; aquí solo se dibuja.
(function () {
  const PW = 279.4, PH = 215.9, M = 12, CW = PW - 2 * M, BOT = PH - 14;
  const TINTA = [15, 23, 42], GRIS = [100, 116, 139], LINEA = [226, 232, 240], SUAVE = [248, 250, 252];

  // Helvetica estándar solo trae Latin-1
  const tx = (s) => String(s == null ? '' : s).replace(/[−–—]/g, '-').replace(/…/g, '...').replace(/→/g, '>').replace(/≥/g, '>=').replace(/≤/g, '<=').replace(/[^\x20-\xFF]/g, '').trim();
  const fmt = (n) => Number(n || 0).toLocaleString('es-MX', { maximumFractionDigits: 1 });
  const rgb = (c, def = [2, 132, 199]) => {
    const h = /^#([0-9a-f]{6})$/i.exec(String(c || ''));
    if (h) return [0, 2, 4].map((i) => parseInt(h[1].slice(i, i + 2), 16));
    const m = /rgba?\((\d+)\D+(\d+)\D+(\d+)/.exec(String(c || ''));
    return m ? [+m[1], +m[2], +m[3]] : def;
  };
  const AZUL = [2, 132, 199], AZUL_OSC = [7, 89, 133], CELESTE = [186, 230, 253];
  const PALETA = ['#0284c7', '#1e3a5f', '#38bdf8', '#94a3b8', '#7dd3fc', '#0f172a'], RIEL = '#dbe4ef';
  // Mismos cortes que la pantalla: óptimo 95, regular 75. El óptimo va en azul.
  const NIVEL = { ok: { barra: AZUL, tinta: AZUL_OSC, texto: 'ÓPTIMO' }, warn: { barra: [217, 119, 6], tinta: [180, 83, 9], texto: 'REGULAR' }, bad: { barra: [220, 38, 38], tinta: [185, 28, 28], texto: 'CRÍTICO' } };
  const tono = (v) => NIVEL[v >= 95 ? 'ok' : v >= 75 ? 'warn' : 'bad'];
  // Barra delgada como la de la pantalla
  const medidor = (doc, x, y, w, h, pct, color) => {
    doc.setFillColor(...LINEA); doc.roundedRect(x, y, w, h, h / 2, h / 2, 'F');
    const lleno = Math.min(1, Math.max(0, pct / 100)) * w;
    if (lleno > 0) { doc.setFillColor(...color); doc.roundedRect(x, y, Math.max(h, lleno), h, h / 2, h / 2, 'F'); }
  };
  const fuente = (doc, tam, negrita, color) => { doc.setFont('helvetica', negrita ? 'bold' : 'normal'); doc.setFontSize(tam); doc.setTextColor(...(color || TINTA)); };
  const caja = (doc, x, y, w, h, r, relleno, borde) => {
    if (relleno) doc.setFillColor(...relleno);
    if (borde) { doc.setDrawColor(...borde); doc.setLineWidth(0.25); }
    doc.roundedRect(x, y, w, h, r, r, relleno && borde ? 'FD' : relleno ? 'F' : 'S');
  };
  // Recorta a una línea que quepa en el ancho
  const corta = (doc, s, w) => {
    let t = tx(s);
    if (doc.getTextWidth(t) <= w) return t;
    while (t.length > 1 && doc.getTextWidth(t + '...') > w) t = t.slice(0, -1);
    return t.trim() + '...';
  };
  const lineas = (doc, s, w, max) => {
    const l = doc.splitTextToSize(tx(s), w);
    if (l.length <= max) return l;
    return [...l.slice(0, max - 1), corta(doc, l.slice(max - 1).join(' '), w)];
  };

  /* ───────── gráficas ───────── */
  function leyenda(doc, series, x, y, w) {
    fuente(doc, 7.5, false, GRIS);
    let cx = x;
    series.forEach((s) => {
      const t = corta(doc, s.nombre, 40), an = doc.getTextWidth(t) + 9;
      if (cx + an > x + w) return;
      doc.setFillColor(...rgb(s.color)); doc.circle(cx + 1.4, y - 1, 1.4, 'F');
      doc.text(t, cx + 4, y);
      cx += an;
    });
  }

  function columnas(doc, g, x, y, w, h) {
    const n = g.categorias.length, k = g.series.length;
    const max = Math.max(1, ...g.series.flatMap((s) => s.datos.map(Number).filter(Number.isFinite)));
    const pieH = (k > 1 ? 6 : 0) + 6 + (g.notas ? 6 : 0);
    const base = y + h - pieH, alto = h - pieH - 6, grupo = w / n;
    const bw = Math.min(16, (grupo * 0.78) / k);
    doc.setDrawColor(...LINEA); doc.setLineWidth(0.3); doc.line(x, base, x + w, base);
    g.categorias.forEach((c, i) => {
      const x0 = x + grupo * i + (grupo - bw * k) / 2;
      g.series.forEach((s, j) => {
        const v = Number(s.datos[i]) || 0, bh = v > 0 ? Math.max(0.6, (v / max) * alto) : 0;
        if (bh) { doc.setFillColor(...rgb((s.colores && s.colores[i]) || s.color)); doc.rect(x0 + bw * j + 0.4, base - bh, bw - 0.8, bh, 'F'); }
        const t = fmt(v) + (g.sufijo || '');
        fuente(doc, 7, true);
        if (doc.getTextWidth(t) <= bw + (k === 1 ? grupo - bw : 1)) doc.text(t, x0 + bw * j + bw / 2, base - bh - 1.2, { align: 'center' });
      });
      fuente(doc, 8, false, GRIS);
      doc.text(corta(doc, c, grupo - 2), x + grupo * i + grupo / 2, base + 4.5, { align: 'center' });
      if (g.notas && g.notas[i]) {
        const v = parseFloat(g.notas[i]);
        const n = g.tonosNota ? NIVEL[g.tonosNota[i]] : Number.isFinite(v) ? tono(v) : null;
        fuente(doc, 9, true, n ? n.tinta : GRIS);
        doc.text(tx(g.notas[i]), x + grupo * i + grupo / 2, base + 10, { align: 'center' });
      }
    });
    if (k > 1) leyenda(doc, g.series, x, y + h - 0.5, w);
  }

  function barrasLargas(doc, g, x, y, w, h) {
    // La serie «Meta» va de fondo (riel) y las demás encima
    const meta = g.series.length > 1 ? g.series.find((s) => /meta|poblaci/i.test(s.nombre)) : null;
    const series = g.series.filter((s) => s !== meta);
    const pieH = g.series.length > 1 ? 6 : 0;
    const varias = series.length > 1;
    const filaMin = 2.7 * series.length + 1.2;
    const caben = Math.max(1, Math.floor((h - pieH) / Math.max(5.4, filaMin)));
    const n = Math.min(g.categorias.length, caben);
    const fila = Math.min(varias ? 14 : 10, (h - pieH - (n < g.categorias.length ? 4 : 0)) / n);
    const etqW = Math.min(52, w * 0.42), valW = g.notas ? 30 : 18, bx = x + etqW + 2, bwMax = w - etqW - valW - 4;
    const max = Math.max(1, ...g.series.flatMap((s) => s.datos.slice(0, n).map(Number).filter(Number.isFinite)));
    for (let i = 0; i < n; i++) {
      const yy = y + fila * i, cy = yy + fila / 2;
      fuente(doc, 7.5, false, TINTA);
      doc.text(corta(doc, g.categorias[i], etqW), x, cy + 1.1);
      const bh = Math.min(4.2, (fila - 1.2) / series.length);
      if (meta) {
        const mw = (Math.max(0, Number(meta.datos[i]) || 0) / max) * bwMax;
        if (mw > 0) { doc.setFillColor(...rgb(meta.color, [203, 213, 225])); doc.rect(bx, cy - (bh * series.length) / 2, mw, bh * series.length, 'F'); }
      }
      series.forEach((s, j) => {
        const v = Number(s.datos[i]) || 0, ww = (Math.max(0, v) / max) * bwMax;
        const by = cy - (bh * series.length) / 2 + bh * j;
        if (ww > 0) { doc.setFillColor(...rgb((s.colores && s.colores[i]) || s.color)); doc.rect(bx, by + (meta ? bh * 0.2 : 0.2), Math.max(0.6, ww), meta ? bh * 0.6 : bh - 0.4, 'F'); }
        if (varias) { fuente(doc, 6, true); doc.text(fmt(v) + (g.sufijo || ''), bx + Math.max(0.6, ww) + 1, by + bh / 2 + 0.7); }
      });
      if (varias) continue;
      fuente(doc, 7.5, true);
      const val = series.map((s) => fmt(s.datos[i]) + (g.sufijo || '')).join(' / ') + (meta ? ' de ' + fmt(meta.datos[i]) : '');
      doc.text(corta(doc, g.notas && g.notas[i] ? val + '  ' + g.notas[i] : val, valW), x + w, cy + 1.1, { align: 'right' });
    }
    if (n < g.categorias.length) { fuente(doc, 7, false, GRIS); doc.text(tx(`Primeras ${n} de ${g.categorias.length}; el detalle completo está en la tabla.`), x, y + h - pieH - 0.5); }
    if (pieH) leyenda(doc, g.series, x, y + h - 0.5, w);
  }

  function grafica(doc, g, x, y, w, h) {
    caja(doc, x, y, w, h, 4, [255, 255, 255], LINEA);
    fuente(doc, 9, true, GRIS);
    doc.text(corta(doc, g.titulo, w - 10), x + 5, y + 7);
    if (!g.categorias || !g.categorias.length || !g.series.length) { fuente(doc, 8, false, GRIS); doc.text('Sin datos para graficar', x + w / 2, y + h / 2, { align: 'center' }); return; }
    const larga = g.horizontal || g.categorias.length > 6;
    (larga ? barrasLargas : columnas)(doc, g, x + 5, y + 11, w - 10, h - 15);
  }

  /* ───────── portada ───────── */
  function encabezado(doc, m) {
    if (m.marca) {
      doc.saveGraphicsState();
      doc.setGState(new doc.GState({ opacity: 0.025 }));
      const tw = 40, th = tw / m.marca.ratio;
      for (let x = -8; x < PW; x += tw) for (let y = -8; y < PH; y += th) doc.addImage(m.marca.data, 'PNG', x, y, tw, th, 'marca', 'FAST');
      doc.restoreGraphicsState();
    }
    caja(doc, M, 7, CW, 26, 10, [255, 255, 255], LINEA);
    let x = M + 6;
    if (m.logo) {
      const h = 21, w = h * m.logo.ratio;
      doc.addImage(m.logo.data, 'PNG', x, 9.5, w, h, 'logo', 'FAST');
      x += w + 8;
      doc.setDrawColor(...LINEA); doc.setLineWidth(0.3); doc.line(x - 4, 12, x - 4, 28);
    }
    const corteW = m.corte ? 56 : 0, anchoT = PW - M - x - corteW - 10;
    fuente(doc, 7.5, true, AZUL);
    doc.text(tx(m.rotulo || 'INDICADORES ANALÍTICOS RDA'), x, 14.5);
    fuente(doc, 18, true);
    let tam = 18;
    while (tam > 12 && doc.getTextWidth(tx(m.titulo)) > anchoT) doc.setFontSize(--tam);
    doc.text(corta(doc, m.titulo, anchoT), x, 22);
    fuente(doc, 9, false, GRIS);
    doc.text(corta(doc, m.subtitulo, anchoT), x, 28);
    if (corteW) {
      const cx = PW - M - corteW - 4;
      caja(doc, cx, 11, corteW, 18, 9, CELESTE);
      fuente(doc, 7, true, AZUL_OSC); doc.text(tx(m.corteRotulo || 'AVANCE AL CIERRE'), cx + corteW / 2, 17.5, { align: 'center' });
      fuente(doc, 13, true, TINTA);
      for (let t = 13; t > 9 && doc.getTextWidth(tx(m.corte.toUpperCase())) > corteW - 8;) doc.setFontSize(--t);
      doc.text(corta(doc, m.corte.toUpperCase(), corteW - 6), cx + corteW / 2, 25, { align: 'center' });
    }
  }

  function cifras(doc, m, y) {
    const t = m.tarjetas || [];
    if (t.length) {
      const sep = 4, w = (CW - sep * (t.length - 1)) / t.length;
      t.forEach((c, i) => {
        const x = M + (w + sep) * i;
        caja(doc, x, y, w, 17, 6, [255, 255, 255], LINEA);
        fuente(doc, 7.5, true, GRIS); doc.text(corta(doc, c.etiqueta.toUpperCase(), w - 10), x + 6, y + 6);
        fuente(doc, 16, true); doc.text(corta(doc, c.valor, w - 10), x + 6, y + 13.5);
      });
      y += 20;
    }
    const tira = m.tira || [];
    if (tira.length) {
      const porFila = Math.min(tira.length, 8), sep = 3, w = (CW - sep * (porFila - 1)) / porFila;
      const conPct = tira.every((c) => String(c.valor).includes('%'));
      const alto = conPct && tira.length <= 5 ? 22 : 13;
      tira.forEach((c, i) => {
        const x = M + (w + sep) * (i % porFila), yy = y + Math.floor(i / porFila) * (alto + 2);
        const v = String(c.valor).includes('%') ? parseFloat(c.valor) : NaN, n = Number.isFinite(v) ? tono(v) : null;
        caja(doc, x, yy, w, alto, 6, [255, 255, 255], LINEA);
        fuente(doc, 6.5, true, GRIS); doc.text(corta(doc, c.etiqueta.toUpperCase(), w - 10), x + 5, yy + 4.8);
        fuente(doc, alto > 13 ? 17 : 10.5, true, n ? n.tinta : TINTA); doc.text(corta(doc, c.valor, w - 10), x + 5, yy + (alto > 13 ? 12.8 : 9.4));
        if (n && alto > 13) {
          fuente(doc, 6.5, true, n.tinta); doc.text(n.texto, x + w - 5, yy + 12.8, { align: 'right' });
          medidor(doc, x + 5, yy + 16.5, w - 10, 2, v, n.barra);
        } else if (n) medidor(doc, x + 5, yy + 10.8, w - 10, 1.1, v, n.barra);
      });
      y += Math.ceil(tira.length / porFila) * (alto + 2) + 1;
    }
    return y;
  }

  /* ───────── tabla ───────── */
  function medidas(doc, m) {
    const nCol = m.columnas.length, hayMuni = m.filas.some((f) => f.municipio);
    const wClues = 23, wMuni = hayMuni ? 24 : 0;
    const wVal = Math.max(11, Math.min(26, (CW - wClues - wMuni - 72) / nCol));
    const wNombre = CW - wClues - wMuni - wVal * nCol;
    const tam = wVal < 15 ? 7 : 8;
    fuente(doc, 6.5, true);
    const cab = m.columnas.map((c) => lineas(doc, c.toUpperCase(), wVal - 1.5, 3));
    const hCab = 4 + Math.max(1, ...cab.map((l) => l.length)) * 2.8;
    fuente(doc, tam, false);
    const filas = m.filas.map((f) => {
      if (f.grupo) return { ...f, h: 7 };
      const nom = lineas(doc, f.nombre, wNombre - 3, 2);
      return { ...f, nom, h: nom.length > 1 ? 8.6 : 5.8 };
    });
    return { wClues, wMuni, wVal, wNombre, tam, cab, hCab, filas, hayMuni };
  }

  function cabecera(doc, m, t, y) {
    caja(doc, M, y, CW, t.hCab, 3, TINTA);
    fuente(doc, 6.5, true, [255, 255, 255]);
    const cy = y + t.hCab / 2 + 1;
    doc.text('CLUES', M + 3, cy);
    doc.text('UNIDAD MÉDICA', M + t.wClues, cy);
    if (t.hayMuni) doc.text('MUNICIPIO', M + t.wClues + t.wNombre, cy);
    t.cab.forEach((l, i) => doc.text(l, M + t.wClues + t.wNombre + t.wMuni + t.wVal * i + t.wVal / 2, cy - (l.length - 1) * 1.4, { align: 'center' }));
    return y + t.hCab + 0.5;
  }

  function fila(doc, t, f, y, par) {
    if (f.grupo) {
      caja(doc, M, y + 0.8, CW, f.h - 1.4, 2.8, CELESTE);
      fuente(doc, 8, true, AZUL_OSC);
      doc.text(corta(doc, f.grupo.toUpperCase() + (f.sigue ? ' (continuación)' : ''), CW - 10), M + 4, y + f.h / 2 + 1.3);
      return;
    }
    if (f.total) caja(doc, M, y + 0.4, CW, f.h - 0.4, 2.8, TINTA);
    else if (par) { doc.setFillColor(...SUAVE); doc.rect(M, y, CW, f.h, 'F'); }
    const base = y + f.h / 2 + 1, blanco = [255, 255, 255];
    fuente(doc, t.tam, f.total, f.total ? blanco : GRIS);
    doc.text(corta(doc, f.clues, t.wClues - 4), M + 3, base);
    fuente(doc, t.tam, f.total, f.total ? blanco : TINTA);
    doc.text(f.nom, M + t.wClues, base - (f.nom.length - 1) * 1.45);
    if (t.hayMuni) doc.text(corta(doc, f.municipio || '', t.wMuni - 2), M + t.wClues + t.wNombre, base);
    f.celdas.forEach((c, i) => {
      const cx = M + t.wClues + t.wNombre + t.wMuni + t.wVal * i + t.wVal / 2;
      const v = String(c).includes('%') ? parseFloat(c) : NaN;
      if (Number.isFinite(v) && !f.total) {
        const n = tono(v), an = Math.min(t.wVal - 3, 14);
        fuente(doc, t.tam, true, n.tinta);
        doc.text(corta(doc, c, t.wVal - 1), cx, base - 0.6, { align: 'center' });
        medidor(doc, cx - an / 2, y + f.h - 1.5, an, 0.8, v, n.barra);
        return;
      }
      fuente(doc, t.tam, f.total, f.total ? blanco : TINTA);
      doc.text(corta(doc, c, t.wVal - 1), cx, base, { align: 'center' });
    });
  }

  function tabla(doc, m, t, y) {
    const filas = t.filas;
    y = cabecera(doc, m, t, y);
    let grupo = null, par = false, enHoja = 0;
    for (let i = 0; i < filas.length; i++) {
      const f = filas[i];
      // lo que debe quedar junto: el rótulo de grupo con sus primeras 2 unidades, y las 2 últimas unidades con el TOTAL
      let junto = f.h;
      if (f.grupo) junto += filas.slice(i + 1, i + 3).reduce((a, x) => a + x.h, 0);
      const resto = filas.slice(i);
      if (enHoja && resto.filter((x) => !x.grupo && !x.total).length <= 2) junto = resto.reduce((a, x) => a + x.h, 0);
      if (y + junto > BOT) {
        doc.addPage();
        y = cabecera(doc, m, t, M);
        enHoja = 0;
        if (grupo && !f.grupo && !f.total) { const g = { grupo, sigue: true, h: 7 }; fila(doc, t, g, y); y += g.h; }
      }
      fila(doc, t, f, y, par);
      y += f.h; enHoja++;
      if (f.grupo) { grupo = f.grupo; par = false; } else par = !par;
    }
  }

  /* ───────── documento ───────── */
  function pie(doc, marcaTexto) {
    const n = doc.internal.getNumberOfPages();
    const cuando = `Reporte generado el ${new Date().toLocaleString('es-MX')} · Inteligencia operativa JS1`;
    for (let i = 1; i <= n; i++) {
      doc.setPage(i);
      fuente(doc, 7.5, false, GRIS);
      doc.text(tx(cuando), M + (marcaTexto ? 26 : 0), PH - 7);
      if (marcaTexto) doc.addImage(marcaTexto.data, 'PNG', M, PH - 10.2, 22, 22 / marcaTexto.ratio, 'palabra', 'FAST');
      doc.text(tx(`Página ${i} de ${n}`), PW - M, PH - 7, { align: 'right' });
    }
  }

  function dibujar(jsPDF, m) {
    const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'letter', compress: true });
    encabezado(doc, m);
    let y = cifras(doc, m, 36) + 1;
    const t = m.filas && m.filas.length ? medidas(doc, m) : null;
    const hTabla = t ? t.hCab + 0.5 + t.filas.reduce((a, f) => a + f.h, 0) : 0;
    const graficas = m.graficas || [];
    // si la tabla es corta, cabe debajo de las gráficas en la misma hoja
    const junta = t && hTabla <= BOT - y - 62;
    if (graficas.length) {
      const h = junta ? Math.min(100, BOT - y - hTabla - 5) : BOT - y;
      const sep = 5, w = (CW - sep * (graficas.length - 1)) / graficas.length;
      graficas.forEach((g, i) => grafica(doc, g, M + (w + sep) * i, y, w, h));
      y += h + 4;
    }
    if (t) {
      if (!junta && (graficas.length || y + hTabla > BOT)) { doc.addPage(); y = M; }
      tabla(doc, m, t, y);
    }
    pie(doc, m.palabra);
    return doc;
  }

  /* ───────── de ECharts al modelo ───────── */
  function deEcharts(chart, titulo) {
    const op = chart && chart.getOption ? chart.getOption() : null;
    if (!op || !op.series || !op.series.length) return null;
    const valor = (d) => Number(d && typeof d === 'object' ? (Array.isArray(d) ? d[d.length - 1] : d.value) : d) || 0;
      const base = PALETA;
    if (op.series[0].type === 'pie') {
      const data = op.series[0].data || [], total = data.reduce((a, d) => a + valor(d), 0);
      return {
        titulo, horizontal: true, categorias: data.map((d) => d.name),
        series: [{ nombre: titulo, color: base[0], datos: data.map(valor), colores: data.map((d, i) => base[i % base.length]) }],
        notas: data.map((d) => total ? `(${Math.round(valor(d) / total * 100)}%)` : '')
      };
    }
    const ejeY = (op.yAxis || [])[0] || {}, horizontal = ejeY.type === 'category';
    const eje = horizontal ? ejeY : (op.xAxis || [])[0] || {};
    let categorias = (eje.data || []).map((c) => String(c && typeof c === 'object' ? c.value : c).replace(/\n/g, ' '));
    const esPct = (s) => s.yAxisIndex === 1 || s.xAxisIndex === 1 || s.type === 'line';
    const barras = op.series.filter((s) => !esPct(s)), pct = op.series.filter(esPct);
    const usar = barras.length ? barras : op.series;
    // dos años comparados: el anterior en gris y el actual en azul
    const porAnio = usar.length === 2 && usar.every((s) => /20\d\d/.test(s.name || ''));
    let series = usar.map((s, i) => ({
      nombre: s.name || titulo,
      color: /meta|poblaci/i.test(s.name || '') ? RIEL : porAnio ? ['#94a3b8', '#0284c7'][i] : base[i % base.length],
      colores: [],
      datos: (s.data || []).map(valor)
    }));
    let notas = barras.length && pct.length ? (pct[0].data || []).map((d) => fmt(valor(d)) + '%') : null;
    // en ECharts las barras horizontales se listan de abajo hacia arriba
    if (horizontal && !eje.inverse) {
      categorias = categorias.slice().reverse();
      series = series.map((s) => ({ ...s, datos: s.datos.slice().reverse(), colores: s.colores.slice().reverse() }));
      if (notas) notas = notas.slice().reverse();
    }
    const ejeValor = ((horizontal ? op.xAxis : op.yAxis) || [])[0] || {};
    const enPct = String((ejeValor.axisLabel || {}).formatter || '').includes('%');
    const sufijo = enPct || series.every((s) => /avance|cobertura|%/i.test(s.nombre)) ? '%' : '';
    return { titulo, horizontal, categorias, series, notas, sufijo };
  }

  /* ───────── reporte por bloques (comparativa, deserción) ───────── */
  // Tabla genérica: cols = [{t, peso, al}], filas = [{c:[], tonos:{i:'ok'}, total, grupo}]
  function tablaLibre(doc, b, y) {
    const suma = b.cols.reduce((a, c) => a + (c.peso || 1), 0);
    const anchos = b.cols.map((c) => CW * (c.peso || 1) / suma);
    const xs = anchos.map((_, i) => M + anchos.slice(0, i).reduce((a, w) => a + w, 0));
    fuente(doc, 6.8, true);
    const cab = b.cols.map((c, i) => lineas(doc, String(c.t).toUpperCase(), anchos[i] - 3, 3));
    const hCab = 4 + Math.max(1, ...cab.map((l) => l.length)) * 2.8;
    const filas = b.filas.map((f) => {
      if (f.grupo) return { ...f, h: 7 };
      fuente(doc, 7.8, !!f.total);
      const ls = f.c.map((v, i) => lineas(doc, v, anchos[i] - 3, 2));
      return { ...f, ls, h: ls.some((l) => l.length > 1) ? 8.8 : 5.8 };
    });
    const tx0 = (i) => (b.cols[i].al === 'izq' ? xs[i] + 2.5 : xs[i] + anchos[i] / 2);
    const op = (i) => (b.cols[i].al === 'izq' ? undefined : { align: 'center' });
    const titulo = () => {
      if (!b.titulo) return;
      fuente(doc, 11, true); doc.text(corta(doc, b.titulo, CW), M, y + 4); y += 6.5;
      if (b.sub) { fuente(doc, 8, false, GRIS); doc.text(corta(doc, b.sub, CW), M, y + 2); y += 5; }
    };
    const cabeza = () => {
      caja(doc, M, y, CW, hCab, 3, TINTA);
      fuente(doc, 6.8, true, [255, 255, 255]);
      cab.forEach((l, i) => doc.text(l, tx0(i), y + hCab / 2 + 1 - (l.length - 1) * 1.4, op(i)));
      y += hCab + 0.5;
    };
    const juntas = (i) => filas.slice(i).reduce((a, f) => a + f.h, 0);
    const inicio = (b.titulo ? 6.5 : 0) + (b.sub ? 5 : 0) + hCab + filas.slice(0, 3).reduce((a, f) => a + f.h, 0);
    // si cabe entera en una hoja nueva y aquí no, pasa completa
    const completa = inicio - filas.slice(0, 3).reduce((a, f) => a + f.h, 0) + juntas(0);
    if (y + inicio > BOT || (y + completa > BOT && completa <= BOT - M && filas.length <= 12)) { doc.addPage(); y = M; }
    titulo(); cabeza();
    filas.forEach((f, i) => {
      let necesita = f.grupo ? f.h + filas.slice(i + 1, i + 3).reduce((a, x) => a + x.h, 0) : f.h;
      if (i > 1 && filas.length - i <= 2) necesita = juntas(i);
      if (y + necesita > BOT) { doc.addPage(); y = M; cabeza(); }
      if (f.grupo) {
        caja(doc, M, y + 0.8, CW, f.h - 1.4, 2.8, CELESTE);
        fuente(doc, 8, true, AZUL_OSC); doc.text(corta(doc, f.grupo, CW - 8), M + 4, y + f.h / 2 + 1.3);
      } else {
        if (f.total) caja(doc, M, y + 0.4, CW, f.h - 0.4, 2.8, TINTA);
        else if (i % 2) { doc.setFillColor(...SUAVE); doc.rect(M, y, CW, f.h, 'F'); }
        f.ls.forEach((l, j) => {
          const col = !f.total && f.tonos && NIVEL[f.tonos[j]];
          if (col) { doc.setFillColor(...col.barra); doc.circle(xs[j] + anchos[j] / 2 - doc.getTextWidth(String(l[0])) / 2 - 2.2, y + f.h / 2, 0.8, 'F'); }
          fuente(doc, 7.8, f.total || !!col, f.total ? [255, 255, 255] : col ? col.tinta : TINTA);
          doc.text(l, tx0(j), y + f.h / 2 + 1 - (l.length - 1) * 1.5, op(j));
        });
      }
      y += f.h;
    });
    return y + 6;
  }

  function parrafos(doc, b, y) {
    fuente(doc, 8.5, false);
    const bloques = b.textos.map((t) => doc.splitTextToSize(tx(t), CW - 6));
    if (b.titulo) {
      if (y + 6 + bloques[0].length * 4 > BOT) { doc.addPage(); y = M; }
      fuente(doc, 11, true); doc.text(tx(b.titulo), M, y + 4); y += 7;
    }
    bloques.forEach((l) => {
      if (y + l.length * 4 > BOT) { doc.addPage(); y = M; }
      fuente(doc, 8.5, false, [51, 65, 85]);
      doc.setFillColor(...AZUL); doc.circle(M + 1.2, y + 2.2, 0.9, 'F');
      doc.text(l, M + 5, y + 3);
      y += l.length * 4 + 1.5;
    });
    return y + 4;
  }

  // Varias gráficas, tantas por renglón como se pida
  function rejilla(doc, b, y) {
    const por = b.porFila || 2, sep = 5, h = b.alto || 62;
    const n = b.graficas.length;
    for (let i = 0; i < n; i += por) {
      const fila = b.graficas.slice(i, i + por);
      if (y + h + (i === 0 && b.titulo ? 7 : 0) > BOT) { doc.addPage(); y = M; }
      if (i === 0 && b.titulo) { fuente(doc, 11, true); doc.text(tx(b.titulo), M, y + 4); y += 7; }
      const w = (CW - sep * (fila.length - 1)) / fila.length;
      fila.forEach((g, j) => grafica(doc, g, M + (w + sep) * j, y, w, h));
      y += h + sep;
    }
    return y + 1;
  }

  function reporte(jsPDF, m) {
    const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'letter', compress: true });
    encabezado(doc, m);
    let y = cifras(doc, m, 36) + 2;
    const pinta = { tabla: tablaLibre, texto: parrafos, graficas: rejilla };
    (m.bloques || []).forEach((b) => { if (b) y = pinta[b.tipo](doc, b, y); });
    pie(doc, m.palabra);
    return doc;
  }

  // Imagen reducida al tamaño en que se imprime
  const imagen = (url, altoPx) => new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const k = Math.min(1, altoPx / img.naturalHeight);
      const c = document.createElement('canvas');
      c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      resolve({ data: c.toDataURL('image/png'), ratio: c.width / c.height });
    };
    img.onerror = () => resolve(null);
    img.src = url;
  });
  const logos = async () => {
    const [logo, marca, palabra] = await Promise.all([imagen('assets/Seseq_vertical_2025.png', 260), imagen('assets/marca/flor.png', 160), imagen('assets/marca/palabra_claro.png', 70)]);
    return { logo, marca, palabra };
  };

  window.RdaPdf = { dibujar, reporte, tabla: tablaLibre, grafica, deEcharts, encabezado, pie, logos };
})();
