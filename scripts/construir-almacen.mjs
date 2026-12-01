// construir-almacen.mjs
// Descarga pelis de TMDB, las traduce a las etiquetas del árbol
// y guarda el resultado en almacen.json (lo que lee la web).
//
// Uso:  TMDB_API_KEY=tu_clave node scripts/construir-almacen.mjs
// Necesita Node 18 o superior (trae fetch de serie). Sin dependencias.

import { writeFile } from 'node:fs/promises';

const API_KEY = process.env.TMDB_API_KEY;
if (!API_KEY) {
  console.error('Falta la clave. Ejecuta: TMDB_API_KEY=tu_clave node scripts/construir-almacen.mjs');
  process.exit(1);
}

// ---------- Criterios del almacén (paso 2) ----------
const CRITERIOS = {
  pais: 'ES',            // plataformas de España
  idioma: 'es-ES',       // títulos y géneros en español
  votosMinimos: 300,     // que no sean pelis desconocidísimas
  notaMinima: 6.5,       // un mínimo de calidad
  sinGeneros: [99, 10770], // sin documentales ni pelis de TV
  maxPaginas: 75         // 20 pelis por página -> hasta 1.500
};

// ---------- Traductor (paso 3) ----------
const G = {
  accion: 28, aventura: 12, animacion: 16, comedia: 35, crimen: 80,
  drama: 18, familia: 10751, terror: 27, misterio: 9648, romance: 10749,
  cienciaFiccion: 878, suspense: 53, belica: 10752, western: 37
};
const MOVIDO = [G.accion, G.aventura, G.suspense, G.terror, G.crimen, G.misterio, G.cienciaFiccion, G.belica, G.western];

const PALABRAS = {
  llorar: ['grief', 'loss of loved one', 'death of', 'terminal illness', 'cancer', 'tragedy', 'tearjerker',
    'sad ending', 'dying', 'funeral', 'mourning', 'heartbreak', 'loss of mother', 'loss of father', 'loss of child'],
  cabeza: ['time travel', 'time loop', 'alternate reality', 'parallel universe', 'twist ending', 'mind bending',
    'mind-bending', 'dream', 'nonlinear timeline', 'memory', 'simulation', 'surreal', 'multiverse', 'existentialism'],
  comfort: ['feel-good', 'feel good', 'friendship', 'heartwarming', 'coming of age', 'found family', 'road trip', 'small town']
};

function contiene(palabrasPeli, lista) {
  return palabrasPeli.some((p) => lista.some((clave) => p.includes(clave)));
}

function traducir(peli) {
  const ids = peli.genres.map((g) => g.id);
  const tiene = (id) => ids.includes(id);
  const palabras = (peli.keywords?.keywords || []).map((k) => k.name.toLowerCase());
  const tags = [];

  tags.push(peli.runtime <= 100 ? 'corta' : 'larga');
  tags.push(tiene(G.animacion) ? 'animacion' : 'real');
  tags.push(MOVIDO.some(tiene) ? 'movido' : 'tranquilo');
  if (tiene(G.terror)) tags.push('miedo');
  if (tiene(G.accion) || tiene(G.aventura)) tags.push('accion');
  if (tiene(G.comedia)) tags.push('risa');
  if (tiene(G.misterio) || tiene(G.crimen)) tags.push('misterio');
  if (tiene(G.romance)) tags.push('romance');
  if (tiene(G.drama) && contiene(palabras, PALABRAS.llorar)) tags.push('llorar');
  if (tiene(G.cienciaFiccion) || contiene(palabras, PALABRAS.cabeza)) tags.push('cabeza');
  if (tiene(G.familia) || contiene(palabras, PALABRAS.comfort)) tags.push('comfort');
  return tags;
}

// ---------- Hablar con TMDB ----------
const BASE = 'https://api.themoviedb.org/3';

async function pedir(ruta, params = {}, intentos = 3) {
  const url = new URL(BASE + ruta);
  url.searchParams.set('api_key', API_KEY);
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, String(v));
  for (let i = 1; i <= intentos; i++) {
    const res = await fetch(url);
    if (res.ok) return res.json();
    if (res.status === 429 || res.status >= 500) {
      await new Promise((r) => setTimeout(r, 1000 * i));
      continue;
    }
    throw new Error(`TMDB respondió ${res.status} en ${ruta}`);
  }
  throw new Error(`TMDB no responde en ${ruta}`);
}

async function listarIds() {
  const ids = [];
  let pagina = 1, total = 1;
  do {
    const datos = await pedir('/discover/movie', {
      language: CRITERIOS.idioma,
      watch_region: CRITERIOS.pais,
      with_watch_monetization_types: 'flatrate',
      'vote_count.gte': CRITERIOS.votosMinimos,
      'vote_average.gte': CRITERIOS.notaMinima,
      without_genres: CRITERIOS.sinGeneros.join(','),
      include_adult: false,
      sort_by: 'popularity.desc',
      page: pagina
    });
    total = Math.min(datos.total_pages, CRITERIOS.maxPaginas);
    datos.results.forEach((r) => ids.push(r.id));
    process.stdout.write(`\rListando pelis: página ${pagina}/${total}`);
    pagina++;
  } while (pagina <= total);
  console.log('');
  return [...new Set(ids)];
}

// ---------- Arreglos generales de nombres ----------
const LATINO = /^[\u0000-\u024F\u1E00-\u1EFF\s.'’\-]+$/;   // letras latinas (con tildes)
const IDIOMAS_LATINOS = ['es', 'en', 'fr', 'it', 'pt', 'de', 'ca', 'nl', 'sv', 'da', 'no', 'pl', 'ro', 'cs', 'fi', 'eu', 'gl'];
const normal = (t) => (t || '').toLowerCase().normalize('NFD').replace(/[^a-z0-9]/g, '');
const cacheNombres = new Map();

// Si el nombre de quien dirige está en otro alfabeto (japonés, coreano...), busca su versión latina
async function nombreLatino(persona) {
  if (LATINO.test(persona.name)) return persona.name;
  if (cacheNombres.has(persona.id)) return cacheNombres.get(persona.id);
  let nombre = persona.name;
  try {
    const datos = await pedir(`/person/${persona.id}`, { language: 'en-US' });
    const alt = [datos.name, ...(datos.also_known_as || [])].find((n) => n && LATINO.test(n));
    if (alt) nombre = alt;
  } catch (e) { /* si falla, se queda el original */ }
  cacheNombres.set(persona.id, nombre);
  return nombre;
}

// Título "de toda la vida": el original si está en alfabeto latino; si no, el título internacional en inglés
function tituloOriginal(p) {
  const ingles = (p.translations?.translations || []).find((t) => t.iso_639_1 === 'en')?.data?.title;
  let original = IDIOMAS_LATINOS.includes(p.original_language) && LATINO.test(p.original_title) ? p.original_title : (ingles || '');
  if (!original || normal(original) === normal(p.title)) return '';
  return original;
}

async function ficha(id) {
  const p = await pedir(`/movie/${id}`, {
    language: CRITERIOS.idioma,
    append_to_response: 'keywords,watch/providers,credits,translations'
  });
  const plataformas = [...new Set((p['watch/providers']?.results?.[CRITERIOS.pais]?.flatrate || []).map((x) => x.provider_name))];
  if (!plataformas.length || !p.runtime) return null; // sin suscripción en España o sin duración: fuera
  const directores = (p.credits?.crew || []).filter((c) => c.job === 'Director').slice(0, 2);
  const director = (await Promise.all(directores.map(nombreLatino))).join(', ');
  return {
    id: p.id,
    title: p.title,
    original: tituloOriginal(p),
    year: (p.release_date || '').slice(0, 4),
    dur: `${p.runtime} MIN`,
    dir: director.toUpperCase(),
    genre: p.genres.slice(0, 2).map((g) => g.name.toUpperCase()).join(' · '),
    poster: p.poster_path ? `https://image.tmdb.org/t/p/w500${p.poster_path}` : '',
    nota: Math.round((p.vote_average || 0) * 10) / 10,
    votos: p.vote_count || 0,
    plataformas,
    tags: traducir(p)
  };
}

async function enParalelo(lista, cuantas, tarea) {
  const out = [];
  let i = 0, hechas = 0;
  async function trabajador() {
    while (i < lista.length) {
      const yo = i++;
      try { out[yo] = await tarea(lista[yo]); } catch (e) { out[yo] = null; console.warn(`\n${e.message}`); }
      hechas++;
      process.stdout.write(`\rDescargando fichas: ${hechas}/${lista.length}`);
    }
  }
  await Promise.all(Array.from({ length: cuantas }, trabajador));
  console.log('');
  return out;
}

const ids = await listarIds();
const fichas = (await enParalelo(ids, 8, ficha)).filter(Boolean);
const almacen = { generado: new Date().toISOString(), pais: CRITERIOS.pais, total: fichas.length, pelis: fichas };
await writeFile(new URL('../almacen.json', import.meta.url), JSON.stringify(almacen));
console.log(`Listo: ${fichas.length} pelis guardadas en almacen.json`);
