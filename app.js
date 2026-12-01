// not sure what to watch? · studioE96
// Lógica de la web: árbol de preguntas, filtros y revelación de la peli.

(function () {
  'use strict';

  // ---------- Medidas del árbol ----------
  var OY = 28;             // margen superior del árbol
  var CT = 940;            // altura donde empiezan las cartas
  var CARTAS_X = [20, 350, 680];
  var GIROS = [-1.2, 0.8, 1.4];
  var COLOR_LINEA = '#E5615B';

  // ---------- Las preguntas ----------
  // x, y: posición de la caja · Y / N: a dónde lleva el SÍ / NO
  // p: puntos que suma a cada etiqueta · ex: etiquetas que descarta
  // m: altura del codo de la línea · topic: si su tema ya está descartado, se salta
  var NODOS = {
    n1: { x: 370, y: 0, t: '¿Tienes más de 100 minutos?', Y: { to: 'n2', p: { larga: 3 }, ex: ['corta'], m: 120 }, N: { to: 'n2', p: { corta: 3 }, ex: ['larga'], m: 130 } },
    n2: { x: 370, y: 150, t: '¿Seguimos con algo tranquilo?', Y: { to: 'n4', p: { tranquilo: 3 }, ex: ['miedo', 'accion', 'movido'], m: 262 }, N: { to: 'n3', p: { movido: 3 }, ex: ['tranquilo'], m: 262 } },
    n4: { x: 150, y: 290, topic: 'romance', t: '¿Te apetece una historia de amor?', Y: { to: 'n6', p: { romance: 3 }, req: ['romance'], m: 402 }, N: { to: 'n10', p: {}, ex: ['romance'], m: 402 } },
    n3: { x: 590, y: 290, topic: 'cabeza', t: '¿Quieres que te explote la cabeza?', Y: { to: 'n5', p: { cabeza: 3 }, req: ['cabeza'], m: 402 }, N: { to: 'n8', p: {}, ex: ['cabeza'], m: 402 } },
    n6: { x: 20, y: 450, r: 690, topic: 'llorar', t: '¿Te apetece una buena llorera?', Y: { to: 'n7', p: { llorar: 3 }, req: ['llorar'], m: 690 }, N: { to: 'n7', p: { comfort: 2 }, ex: ['llorar'], m: 700 } },
    n10: { x: 260, y: 450, r: 710, topic: 'risa', t: '¿Te hacen falta unas carcajadas?', Y: { to: 'n7', p: { risa: 3 }, req: ['risa'], m: 710 }, N: { to: 'n7', p: { comfort: 1 }, ex: ['risa'], m: 720 } },
    n5: { x: 500, y: 450, r: 690, topic: 'misterio', t: '¿Resolvemos un misterio?', Y: { to: 'n9', p: { misterio: 3 }, req: ['misterio'], m: 572 }, N: { to: 'n9', p: {}, ex: ['misterio'], m: 572 } },
    n8: { x: 740, y: 450, r: 690, topic: 'miedo', t: '¿Pasamos un poco de miedo?', Y: { to: 'n9', p: { miedo: 3 }, req: ['miedo'], m: 572 }, N: { to: 'n9', p: { accion: 3 }, ex: ['miedo'], m: 572 } },
    n9: { x: 620, y: 610, t: '¿Algo de este siglo?', Y: { to: 'n7', p: { reciente: 2 }, ex: ['clasica'], m: 732 }, N: { to: 'n7', p: { clasica: 2 }, ex: ['reciente'], m: 742 } },
    n7: { x: 370, y: 770, t: '¿Le damos una oportunidad a la animación?', Y: { to: null, p: { animacion: 3 }, ex: ['real'] }, N: { to: null, p: { real: 2 }, ex: ['animacion'] } }
  };

  // Si no hay ninguna peli perfecta, se cede primero en esto (nunca en lo emocional)
  var CEDER = [['corta', 'larga'], ['real', 'animacion'], ['reciente', 'clasica']];

  var CHISTES = [
    'HAS VISTO MÁS PELIS QUE EL PROYECCIONISTA DE TU BARRIO. ESTA ES LA QUE MÁS SE ACERCA',
    'TU LETTERBOXD DEBE DE ESTAR ARDIENDO. NO QUEDA NINGUNA EXACTA, PERO ESTA ANDA CERCA',
    '¿SEGURO QUE NO VIVES EN UNA FILMOTECA? ESTO ES LO MÁS PARECIDO QUE NOS QUEDA',
    'NI LOS CRÍTICOS DE CANNES HAN VISTO TANTO. TOMA, LA QUE MÁS SE PARECE'
  ];
  var AGOTADO = 'TE HAS VISTO EL CATÁLOGO ENTERO. VUELVE MAÑANA (O SAL A QUE TE DÉ EL AIRE, QUE TAMBIÉN ESTÁ BIEN)';

  var ALMACEN = [];
  var MIS_PLATAFORMAS = [];   // las que marca el visitante en la caja de AL AZAR

  // Junta las variantes de cada plataforma bajo un solo nombre
  var MARCAS = [
    ['movistar', 'Movistar Plus+'], ['prime video', 'Prime Video'], ['disney', 'Disney+'], ['netflix', 'Netflix'],
    ['filmin', 'Filmin'], ['skyshowtime', 'SkyShowtime'], ['sky showtime', 'SkyShowtime'], ['hbo max', 'HBO Max'],
    ['apple tv', 'Apple TV'], ['mubi', 'MUBI'], ['atres', 'Atresplayer'], ['tivify', 'Tivify'], ['flixol', 'FlixOlé'],
    ['crunchyroll', 'Crunchyroll']
  ];
  function marca(nombre) {
    var n = nombre.toLowerCase();
    for (var i = 0; i < MARCAS.length; i++) if (n.indexOf(MARCAS[i][0]) >= 0) return MARCAS[i][1];
    return nombre.replace(/ Amazon Channel$/i, '').trim();
  }
  function tengoAcceso(peli) {
    if (!MIS_PLATAFORMAS.length) return true;
    return (peli.marcas || []).some(function (m) { return MIS_PLATAFORMAS.indexOf(m) >= 0; });
  }

  // ---------- Estado ----------
  function inicial() {
    return { cur: 'n1', respuestas: {}, siguiente: {}, carta: null, peli: null, extra: null, modoExtra: null, vistas: [], agotado: false };
  }
  var E = inicial();

  // ---------- Filtros ----------
  function descartadas(resp) {
    var ex = [];
    Object.keys(resp).forEach(function (id) { var e = NODOS[id][resp[id]]; if (e && e.ex) ex = ex.concat(e.ex); });
    return ex;
  }
  function requeridas(resp) {
    var rq = [];
    Object.keys(resp).forEach(function (id) { var e = NODOS[id][resp[id]]; if (e && e.req) rq = rq.concat(e.req); });
    return rq;
  }
  function choques(peli, resp) {
    var ex = descartadas(resp);
    return peli.tags.filter(function (t) { return ex.indexOf(t) >= 0; }).length;
  }
  function puntos(peli, resp) {
    var s = 0;
    Object.keys(resp).forEach(function (id) {
      var e = NODOS[id][resp[id]]; if (!e) return;
      var p = e.p;
      Object.keys(p).forEach(function (tag) { if (peli.tags.indexOf(tag) >= 0) s += p[tag]; });
    });
    return s - 10 * choques(peli, resp);
  }
  function resolver(to, resp) {
    if (!to) return null;
    var fin = resp.n7 !== undefined ? null : 'n7';
    if (to === 'n7') return fin;
    if (resp[to] !== undefined || Object.keys(resp).length >= 5) return fin;
    var tema = NODOS[to].topic;
    if (tema && descartadas(resp).indexOf(tema) >= 0) return fin;
    return to;
  }
  function quedan(id, resp) {
    if (!id) return 0;
    if (id === 'n7') return 1;
    var a = Object.assign({}, resp); a[id] = '?';
    var mejor = 99;
    ['Y', 'N'].forEach(function (k) { mejor = Math.min(mejor, quedan(resolver(NODOS[id][k].to, a), a)); });
    return 1 + mejor;
  }
  function mejorPeli(resp, vistas) {
    var libres = ALMACEN.map(function (_, i) { return i; }).filter(function (i) { return vistas.indexOf(i) < 0; });
    if (!libres.length) return { i: -1, cedido: false };
    var ex = descartadas(resp), rq = requeridas(resp), cedido = false;
    function vale(i, prohibidas, obligatorias) {
      var t = ALMACEN[i].tags;
      return !t.some(function (x) { return prohibidas.indexOf(x) >= 0; }) && obligatorias.every(function (x) { return t.indexOf(x) >= 0; });
    }
    var cand = libres.filter(function (i) { return vale(i, ex, rq); });
    // Si no hay ninguna perfecta: se cede en duración, luego formato, luego época, y por último en lo que pediste con un SÍ.
    // Lo que descartaste con un NO no se cede nunca.
    for (var r = 0; !cand.length && r <= CEDER.length; r++) {
      var blandas = CEDER.slice(0, r + 1).reduce(function (a, x) { return a.concat(x); }, []);
      var duras = ex.filter(function (t) { return blandas.indexOf(t) < 0; });
      cand = libres.filter(function (i) { return vale(i, duras, r < CEDER.length ? rq : []); });
      cedido = cand.length > 0;
    }
    if (!cand.length && vistas.length) return { i: -1, cedido: false };
    if (!cand.length) {
      var menos = Math.min.apply(null, libres.map(function (i) { return choques(ALMACEN[i], resp); }));
      cand = libres.filter(function (i) { return choques(ALMACEN[i], resp) === menos; });
      cedido = true;
    }
    var top = Math.max.apply(null, cand.map(function (i) { return puntos(ALMACEN[i], resp); }));
    var empates = cand.filter(function (i) { return puntos(ALMACEN[i], resp) === top; });
    // Desempate por nota de TMDB: se elige al azar entre las tres mejor valoradas
    empates.sort(function (a, b) { return (ALMACEN[b].nota || 0) - (ALMACEN[a].nota || 0); });
    var mejores = empates.slice(0, 3);
    return { i: mejores[Math.floor(Math.random() * mejores.length)], cedido: cedido };
  }


  // ---------- Estadísticas ----------
  function contar(evento) {
    try {
      if (window.goatcounter && window.goatcounter.count) window.goatcounter.count({ path: evento, title: evento, event: true });
    } catch (e) { /* si el contador no carga, la web sigue igual */ }
  }

  // ---------- Acciones ----------
  function responder(id, k) {
    if (E.cur !== id) return;
    E.respuestas[id] = k;
    var nx = resolver(NODOS[id][k].to, E.respuestas);
    E.siguiente[id] = nx;
    if (nx) { E.cur = nx; pintar(); centrar('.activa-ahora, .pregunta.activa'); return; }
    E.cur = null;
    if (!ALMACEN.length) { E.agotado = true; pintar(); document.getElementById('agotado').textContent = 'NO SE HA PODIDO CARGAR EL ALMACÉN DE PELIS. PRUEBA A RECARGAR LA PÁGINA'; return; }
    var r = mejorPeli(E.respuestas, []);
    E.peli = r.i < 0 ? Math.floor(Math.random() * ALMACEN.length) : r.i;
    E.carta = Math.floor(Math.random() * 3);
    E.vistas = [E.peli];
    contar('arbol-completado');
    E.extra = null; E.modoExtra = null; E.agotado = false;
    pintar();
    centrar('.detalle-movil, .carta.delante');
  }
  function otra() {
    var azar = E.modoExtra === 'riesgo' && E.carta === null;
    var pick;
    if (azar) {
      var libres = ALMACEN.map(function (_, i) { return i; }).filter(function (i) { return E.vistas.indexOf(i) < 0 && tengoAcceso(ALMACEN[i]); });
      pick = libres.length ? libres[Math.floor(Math.random() * libres.length)] : -1;
    } else {
      pick = mejorPeli(E.respuestas, E.vistas).i;
    }
    if (pick < 0) { E.agotado = true; pintar(); contar('catalogo-agotado'); return; }
    E.extra = pick; E.modoExtra = azar ? 'riesgo' : 'otra'; E.vistas.push(pick);
    contar('ya-la-he-visto');
    pintar(); bajarAPeli();
  }
  function alAzar() {
    var libres = ALMACEN.map(function (_, i) { return i; }).filter(function (i) { return E.vistas.indexOf(i) < 0 && tengoAcceso(ALMACEN[i]); });
    if (!libres.length) libres = ALMACEN.map(function (_, i) { return i; }).filter(function (i) { return tengoAcceso(ALMACEN[i]); });
    if (!libres.length) libres = ALMACEN.map(function (_, i) { return i; });
    var pick = libres[Math.floor(Math.random() * libres.length)];
    E.extra = pick; E.modoExtra = 'riesgo'; E.vistas.push(pick); E.agotado = false;
    contar('al-azar');
    pintar(); bajarAPeli();
  }
  function reiniciar() {
    E = inicial(); pintar();
    document.getElementById('arriba').scrollIntoView({ block: 'start' });
  }
  function centrar(selector) {
    var el = document.querySelector(selector);
    if (el) el.scrollIntoView({ block: 'center', inline: 'center' });
  }
  function bajarAPeli() {
    var el = document.getElementById('peli-extra');
    if (el) el.scrollIntoView({ block: 'center' });
  }

  // ---------- Dibujo a mano ----------
  function azarFijo(seed) { var x = Math.sin(seed * 12.9898) * 43758.5453; return x - Math.floor(x); }
  function trazoTembloroso(pts, seed, amp, ox, oy) {
    var out = [], k = 0;
    for (var i = 0; i < pts.length - 1; i++) {
      var a = pts[i], b = pts[i + 1], dx = b[0] - a[0], dy = b[1] - a[1];
      var len = Math.sqrt(dx * dx + dy * dy) || 1, pasos = Math.max(1, Math.round(len / 34));
      var nx = -dy / len, ny = dx / len;
      for (var j = (i === 0 ? 0 : 1); j <= pasos; j++) {
        var t = j / pasos;
        var off = (j > 0 && j < pasos) ? (azarFijo(seed + (k++)) - 0.5) * 2 * amp : (azarFijo(seed + 50 + (k++)) - 0.5) * amp * 0.6;
        out.push([a[0] + dx * t + nx * off - ox, a[1] + dy * t + ny * off - oy]);
      }
    }
    var d = 'M ' + out[0][0].toFixed(1) + ' ' + out[0][1].toFixed(1);
    for (var q = 1; q < out.length - 1; q++) {
      d += ' Q ' + out[q][0].toFixed(1) + ' ' + out[q][1].toFixed(1) + ' ' + ((out[q][0] + out[q + 1][0]) / 2).toFixed(1) + ' ' + ((out[q][1] + out[q + 1][1]) / 2).toFixed(1);
    }
    var u = out[out.length - 1];
    return d + ' L ' + u[0].toFixed(1) + ' ' + u[1].toFixed(1);
  }
  function linea(pts, seed, flecha) {
    var xs = pts.map(function (p) { return p[0]; }), ys = pts.map(function (p) { return p[1]; });
    var minx = Math.min.apply(null, xs) - 10, maxx = Math.max.apply(null, xs) + 10;
    var miny = Math.min.apply(null, ys) - 10, maxy = Math.max.apply(null, ys) + 10;
    var w = maxx - minx, h = maxy - miny;
    var d = trazoTembloroso(pts, seed, 1.8, minx, miny), d2 = trazoTembloroso(pts, seed + 300, 2.2, minx, miny);
    if (flecha) {
      var ex = flecha[0] - minx, ey = flecha[1] - miny;
      d += ' M ' + (ex - 7) + ' ' + (ey - 10) + ' L ' + ex + ' ' + ey + ' L ' + (ex + 6.5) + ' ' + (ey - 11);
      d2 += ' M ' + (ex - 6) + ' ' + (ey - 11) + ' L ' + (ex + 0.5) + ' ' + (ey - 1) + ' L ' + (ex + 7) + ' ' + (ey - 9);
    }
    return '<svg class="trazo" aria-hidden="true" style="left:' + minx + 'px;top:' + miny + 'px;width:' + w + 'px;height:' + h + 'px" viewBox="0 0 ' + w + ' ' + h + '">' +
      '<path d="' + d + '" fill="none" stroke="' + COLOR_LINEA + '" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<path d="' + d2 + '" fill="none" stroke="' + COLOR_LINEA + '" stroke-width="1" stroke-linecap="round" stroke-linejoin="round" opacity="0.55"/></svg>';
  }

  // ---------- Pintar ----------
  function esc(t) { return String(t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function poster(peli, clase) {
    if (peli.poster) return '<img class="poster ' + (clase || '') + '" src="' + esc(peli.poster) + '" alt="Póster de ' + esc(peli.title) + '" loading="lazy">';
    return '<div class="poster ' + (clase || '') + '" style="background:' + esc(peli.color || '#333') + '">[PÓSTER]</div>';
  }
  function original(peli) {
    function n(t) { return String(t || '').toLowerCase().replace(/[^a-z0-9áéíóúüñ]/g, ''); }
    if (!peli.original || n(peli.original) === n(peli.title)) return '';
    return '<span class="original">' + esc(peli.original) + '</span>';
  }
  function datos(peli) {
    var plat = peli.marcas && peli.marcas.length ? peli.marcas.join(' · ') : '';
    return '<span class="dato">' + esc([peli.year, peli.dur, peli.dir].filter(Boolean).join(' · ')) + '</span>' +
      '<span class="dato">' + esc(peli.genre) + '</span>' +
      (plat ? '<span class="dato">' + esc(plat) + '</span>' : '');
  }

  var MOVIL = window.matchMedia('(max-width: 760px)');

  function pintar() {
    var resueltos = E.carta !== null;
    if (MOVIL.matches) pintarMovil(); else pintarArbol();
    pintarResto(resueltos);
  }

  // ---------- Versión móvil: el camino en vertical, una pregunta cada vez ----------
  function lineaVertical(seed, alto) {
    var d = trazoTembloroso([[12, 0], [12, alto]], seed, 1.6, 0, 0), d2 = trazoTembloroso([[12, 0], [12, alto]], seed + 300, 2, 0, 0);
    return '<svg class="trazo-movil" aria-hidden="true" width="24" height="' + alto + '" viewBox="0 0 24 ' + alto + '" style="overflow:visible">' +
      '<path d="' + d + '" fill="none" stroke="' + COLOR_LINEA + '" stroke-width="2.4" stroke-linecap="round"/>' +
      '<path d="' + d2 + '" fill="none" stroke="' + COLOR_LINEA + '" stroke-width="1" stroke-linecap="round" opacity="0.55"/></svg>';
  }
  function pintarMovil() {
    var resueltos = E.carta !== null, html = '<div class="movil">', seed = 7;
    html += '<span class="inicio-movil">start</span>';
    var id = 'n1';
    while (id && E.respuestas[id] !== undefined) {
      var k = E.respuestas[id];
      html += '<div class="paso-hecho"><span class="paso-texto">' + esc(NODOS[id].t) + '</span><span class="paso-resp">' + (k === 'Y' ? 'sí' : 'no') + '</span></div>';
      html += lineaVertical(seed += 17, 34);
      id = E.siguiente[id];
    }
    if (E.cur) {
      var n = NODOS[E.cur];
      html += '<div class="pregunta-movil activa-ahora"><p>' + esc(n.t) + '</p><div class="resp-movil">' +
        '<button type="button" class="etiqueta btn-movil" data-nodo="' + E.cur + '" data-k="Y">sí</button>' +
        '<button type="button" class="etiqueta btn-movil" data-nodo="' + E.cur + '" data-k="N">no</button></div></div>';
      html += '<div class="espera-movil" aria-hidden="true"></div>';
    }
    html += '<div class="cartas-movil">';
    [0, 1, 2].forEach(function (i) {
      var delante = resueltos && E.carta === i;
      html += '<div class="carta-movil' + (resueltos && !delante ? ' apagada' : '') + '" style="transform:rotate(' + GIROS[i] + 'deg)">' +
        (delante ? poster(ALMACEN[E.peli]) : '<div class="reverso">?</div>') + '</div>';
    });
    html += '</div>';
    if (resueltos) {
      var p = ALMACEN[E.peli];
      html += '<div class="detalle-movil"><span class="titulo-peli">' + esc(p.title) + '</span>' + original(p) + datos(p);
      if (E.extra === null) {
        html += '<div class="acciones-carta"><button type="button" class="btn btn-lleno" data-accion="otra">ya la he visto</button>' +
          '<button type="button" class="btn btn-borde" data-accion="reset">volver a empezar</button></div>';
      }
      html += '</div>';
    }
    html += '</div>';
    var arbol = document.getElementById('arbol');
    arbol.classList.add('en-movil');
    arbol.style.height = 'auto';
    arbol.innerHTML = html;
  }

  // ---------- Versión ordenador: el árbol completo ----------
  function pintarArbol() {
    var html = '', seed = 1, resueltos = E.carta !== null;
    var nodo1 = NODOS.n1;
    html += '<span class="inicio" style="left:' + (nodo1.x + 2) + 'px;top:-6px">start</span>';

    Object.keys(NODOS).forEach(function (id) {
      var n = NODOS[id];
      var resp = E.respuestas[id], activa = E.cur === id, pendiente = resp === undefined && !activa;
      ['Y', 'N'].forEach(function (k) {
        seed += 17;
        if (resp !== k) return;
        var e = n[k], x0 = n.x + (k === 'Y' ? 82 : 138), y0 = n.y + OY + 86, tgt = E.siguiente[id];
        if (tgt) {
          var T = NODOS[tgt], tx = T.x + 110, ty = T.y + OY + 2, ym = (tgt === e.to ? e.m : (n.r || 360)) + OY;
          html += linea([[x0, y0], [x0, ym], [tx, ym], [tx, ty]], seed);
        } else if (resueltos) {
          var wx = CARTAS_X[E.carta] + 130, ym2 = CT - 34;
          html += linea([[x0, y0], [x0, ym2], [wx, ym2], [wx, CT - 8]], seed, [wx, CT - 8]);
        }
      });
      var op = pendiente ? (resueltos ? 0.18 : 0.4) : 1;
      html += '<div class="pregunta' + (activa ? ' activa' : '') + '" style="left:' + n.x + 'px;top:' + (n.y + OY) + 'px;opacity:' + op + '">' + esc(n.t) + '</div>';
      ['Y', 'N'].forEach(function (k) {
        var elegida = resp === k;
        var opt = activa ? 1 : (resp !== undefined ? (elegida ? 1 : 0.3) : (resueltos ? 0.15 : 0.35));
        html += '<button type="button" class="etiqueta' + (activa ? ' activa' : '') + (elegida ? ' elegida' : '') + '" data-nodo="' + id + '" data-k="' + k + '"' +
          (activa ? '' : ' disabled') + ' aria-label="' + (k === 'Y' ? 'Sí' : 'No') + ': ' + esc(n.t) + '" style="left:' + (n.x + (k === 'Y' ? 58 : 114)) + 'px;top:' + (n.y + OY + 60) + 'px;opacity:' + opt + '">' + (k === 'Y' ? 'sí' : 'no') + '</button>';
      });
    });

    [0, 1, 2].forEach(function (i) {
      var delante = E.carta === i && E.peli !== null, apagada = resueltos && !delante;
      html += '<div class="carta' + (delante ? ' delante' : '') + '" style="left:' + CARTAS_X[i] + 'px;top:' + CT + 'px;transform:rotate(' + GIROS[i] + 'deg);opacity:' + (apagada ? 0.35 : 1) + '">';
      if (delante) {
        var p = ALMACEN[E.peli];
        html += poster(p) + '<div class="datos"><span class="titulo-peli">' + esc(p.title) + '</span>' + original(p) + datos(p) + '</div>';
        if (E.extra === null) {
          html += '<div class="acciones-carta"><button type="button" class="btn btn-lleno" data-accion="otra">ya la he visto</button>' +
            '<button type="button" class="btn btn-borde" data-accion="reset">volver a empezar</button></div>';
        }
      } else {
        html += '<div class="reverso" aria-hidden="true">?</div>';
      }
      html += '</div>';
    });
    var arbol = document.getElementById('arbol');
    arbol.classList.remove('en-movil');
    arbol.innerHTML = html;
    var altoCartas = 0;
    arbol.querySelectorAll('.carta').forEach(function (c) { altoCartas = Math.max(altoCartas, c.offsetHeight); });
    arbol.style.height = Math.max(1300, CT + altoCartas + 40) + 'px';
  }

  function pintarResto(resueltos) {
    // Palomitas y refresco
    var n = Object.keys(E.respuestas).length;
    var frac = resueltos ? 1 : (n === 0 ? 0 : n / (n + quedan(E.cur, E.respuestas)));
    var pal = document.getElementById('llenoPalomitas'), ref = document.getElementById('llenoRefresco');
    pal.setAttribute('y', 114 - 104 * frac); pal.setAttribute('height', 104 * frac);
    ref.setAttribute('y', 114 - 74 * frac); ref.setAttribute('height', 74 * frac);
    document.getElementById('progreso').setAttribute('aria-label', resueltos ? 'Peli elegida' : 'Progreso: ' + n + ' preguntas contestadas');

    // Peli extra
    var extra = document.getElementById('extra');
    if (E.extra !== null) {
      var x = ALMACEN[E.extra], chiste = CHISTES[E.vistas.length % CHISTES.length];
      var cabecera = E.modoExtra === 'riesgo'
        ? '<span class="sello">al azar</span>'
        : '<span class="sello">Si ya la has visto…</span><span class="chiste">' + chiste + '</span>';
      extra.innerHTML = '<div class="extra" id="peli-extra">' + poster(x) + '<div class="info">' + cabecera +
        '<span class="titulo-peli">' + esc(x.title) + '</span>' + original(x) + datos(x) + '</div></div>';
    } else {
      extra.innerHTML = '';
    }
    var ag = document.getElementById('agotado');
    ag.hidden = !E.agotado; ag.textContent = E.agotado ? AGOTADO : '';

    document.getElementById('cajaRiesgo').hidden = resueltos;
    // Con la peli recién descubierta, los botones van debajo de la carta; abajo solo aparecen con una peli extra
    document.getElementById('btnOtra').hidden = E.extra === null;
    document.getElementById('btnReset').hidden = !(E.extra !== null || (n > 0 && !resueltos));
  }

  // ---------- Arranque ----------
  function fechaHoy() {
    var d = new Date();
    function z(v) { return (v < 10 ? '0' : '') + v; }
    document.getElementById('fecha').textContent = z(d.getDate()) + '.' + z(d.getMonth() + 1) + '.' + d.getFullYear();
    document.getElementById('edicion').textContent = Math.floor((d - new Date(d.getFullYear(), 0, 0)) / 86400000);
  }

  document.getElementById('arbol').addEventListener('click', function (ev) {
    var acc = ev.target.closest('[data-accion]');
    if (acc) { if (acc.dataset.accion === 'otra') otra(); else reiniciar(); return; }
    var b = ev.target.closest('.etiqueta');
    if (b && !b.disabled) responder(b.dataset.nodo, b.dataset.k);
  });
  function pintarChips() {
    var cuenta = {};
    ALMACEN.forEach(function (p) { (p.marcas || []).forEach(function (m) { cuenta[m] = (cuenta[m] || 0) + 1; }); });
    var top = Object.keys(cuenta).sort(function (a, b) { return cuenta[b] - cuenta[a]; }).slice(0, 9);
    if (top.length < 2) return;
    try { MIS_PLATAFORMAS = JSON.parse(localStorage.getItem('mis-plataformas') || '[]').filter(function (m) { return top.indexOf(m) >= 0; }); } catch (e) { MIS_PLATAFORMAS = []; }
    document.getElementById('tituloPlataformas').hidden = false;
    document.getElementById('chipsPlataformas').innerHTML = top.map(function (m) {
      return '<button type="button" class="chip" data-marca="' + esc(m) + '" aria-pressed="' + (MIS_PLATAFORMAS.indexOf(m) >= 0) + '">' + esc(m) + '</button>';
    }).join('');
  }
  document.getElementById('chipsPlataformas').addEventListener('click', function (ev) {
    var c = ev.target.closest('.chip');
    if (!c) return;
    var m = c.dataset.marca, i = MIS_PLATAFORMAS.indexOf(m);
    if (i >= 0) MIS_PLATAFORMAS.splice(i, 1); else MIS_PLATAFORMAS.push(m);
    c.setAttribute('aria-pressed', String(i < 0));
    try { localStorage.setItem('mis-plataformas', JSON.stringify(MIS_PLATAFORMAS)); } catch (e) {}
  });
  document.getElementById('btnAzar').addEventListener('click', alAzar);
  document.getElementById('btnOtra').addEventListener('click', otra);
  document.getElementById('btnReset').addEventListener('click', reiniciar);

  if (MOVIL.addEventListener) MOVIL.addEventListener('change', pintar);
  fechaHoy();
  pintar();
  // Carga el almacén y, si existe, aplica las correcciones manuales (títulos, directores...)
  function cargar(url) {
    return fetch(url, { cache: 'no-cache' }).then(function (r) { return r.ok ? r.json() : {}; }).catch(function () { return {}; });
  }
  Promise.all([cargar('almacen.json'), cargar('correcciones.json')]).then(function (res) {
    var datos = res[0], arreglos = res[1] || {};
    ALMACEN = (datos.pelis || []).map(function (p) {
      var fijo = arreglos[String(p.id)] || {};
      var tags = p.tags.filter(function (t) { return t !== 'reciente' && t !== 'clasica'; });
      var year = fijo.year || p.year;
      tags.push(parseInt(year, 10) >= 2000 ? 'reciente' : 'clasica');
      var marcas = (p.plataformas || []).map(marca).filter(function (x, i, a) { return a.indexOf(x) === i; });
      return Object.assign({}, p, fijo, { tags: tags, marcas: marcas });
    });
    if (!ALMACEN.length) console.warn('No se pudo cargar almacen.json');
    pintarChips();
  });

  // Para hacer pruebas desde la consola del navegador
  window.__notsure = { NODOS: NODOS, estado: function () { return E; }, almacen: function () { return ALMACEN; } };
})();
