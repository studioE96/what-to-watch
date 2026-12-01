# not sure what to watch?

Un fanzine de cine que te elige peli con un árbol de preguntas. Un proyecto de **studioE96**.

---

## Qué hay en esta carpeta

| Archivo | Qué es |
|---|---|
| `index.html` | El esqueleto de la web (lo que se ve). |
| `estilos.css` | La ropa: colores, letras, boletos, trazos a mano. |
| `app.js` | El cerebro: las preguntas, los filtros y la elección de la peli. |
| `almacen.json` | El almacén de pelis ya etiquetadas. Ahora tiene 24 pelis de prueba; el robot lo sustituirá por las de verdad. |
| `grano.png` | La textura de grano de película. |
| `scripts/construir-almacen.mjs` | El programa que descarga las pelis de TMDB y las etiqueta. |
| `.github/workflows/actualizar-almacen.yml` | Las instrucciones para que GitHub ejecute ese programa cada lunes. |

---

## Publicarla paso a paso

### 1. Crear la cuenta y el proyecto en GitHub
1. Créate una cuenta en github.com.
2. Crea un repositorio nuevo (botón **New**). Nombre: `not-sure-what-to-watch`. Márcalo como **Public**. No marques nada más.
3. En la página del repositorio vacío, pulsa **uploading an existing file** y arrastra **todo el contenido de esta carpeta** (incluida la carpeta `.github`; si tu ordenador la oculta, mira el apartado "La carpeta .github no aparece" más abajo).
4. Abajo, pulsa **Commit changes**.

### 2. Guardar tu llave de TMDB en secreto
1. En el repositorio: **Settings → Secrets and variables → Actions**.
2. **New repository secret**. Nombre: `TMDB_API_KEY`. Valor: tu API key de TMDB (la corta, no el "token" largo).
3. Guardar. Nadie más puede verla, ni siquiera en el código.

### 3. Llenar el almacén por primera vez
1. Pestaña **Actions**. Si te pide activar los workflows, acéptalo.
2. Elige **Actualizar almacén de pelis** y pulsa **Run workflow**.
3. Tarda unos minutos. Cuando salga el tic verde, `almacen.json` ya tendrá las pelis de verdad. A partir de ahí se renueva solo cada lunes.

### 4. Encender la web
1. **Settings → Pages**.
2. En **Source**, elige **Deploy from a branch**, rama `main`, carpeta `/ (root)`, y guarda.
3. En un par de minutos te dará la dirección, algo como `https://tu-usuario.github.io/not-sure-what-to-watch/`.
4. Vuelve a los ajustes de tu cuenta de TMDB y actualiza la URL de tu aplicación con esa dirección.

---

## Pendiente antes de enseñarla al mundo

- **Logo de TMDB:** descarga uno de los logos oficiales de su página de logos y atribución, guárdalo en esta carpeta como `tmdb-logo.svg` y súbelo. Mientras no esté, en el pie aparece la palabra "TMDB".

---

## Cómo cambiar cosas sin miedo

- **Las preguntas:** en `app.js`, dentro de `NODOS`. Cada una tiene su texto (`t`), a qué pregunta lleva el SÍ (`Y`) y el NO (`N`), qué suma (`p`) y qué descarta (`ex`).
- **Los chistes:** en `app.js`, en `CHISTES` y `AGOTADO`.
- **Qué pelis entran en el almacén:** en `scripts/construir-almacen.mjs`, en `CRITERIOS` (votos mínimos, nota mínima...).
- **Cómo se etiqueta cada peli:** en el mismo archivo, en la función `traducir` y en las listas de `PALABRAS`.

Después de cambiar los criterios o el traductor, lanza el workflow a mano (paso 3) para regenerar el almacén.

---

## Problemas típicos

- **La carpeta .github no aparece:** en Mac, pulsa `Cmd + Shift + .` en el Finder para ver archivos ocultos. En Windows, en el Explorador: Vista → Mostrar → Elementos ocultos.
- **El workflow falla en rojo:** casi siempre es la llave. Revisa que el secreto se llame exactamente `TMDB_API_KEY`.
- **Si abres `index.html` con doble clic no salen pelis:** es normal, el navegador no deja leer `almacen.json` así. Se ve bien una vez publicada.

---

Este producto usa la API de TMDB pero no está respaldado ni certificado por TMDB. Datos de plataformas: JustWatch.
