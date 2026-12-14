# Portfolio — Frank Cairampoma

Sitio web estático (personal) de **Frank Cairampoma**, posicionado como
**Fullstack Web & Mobile Developer con enfoque en IA (LLM)**.

El portfolio tiene dos versiones equivalentes y en paralelo:

| Archivo       | Idioma  | Descripción                                              |
| ------------- | ------- | -------------------------------------------------------- |
| `index.html`  | Español | Versión principal                                        |
| `ingles.html` | Inglés  | Traducción con la misma estructura y contenido equivalente |

Ambas páginas mantienen exactamente la misma estructura de secciones, de modo que
cualquier cambio de maquetación se aplica a las dos.

---

## Secciones

| Sección           | `id`            | Qué contiene                                                            |
| ----------------- | --------------- | ----------------------------------------------------------------------- |
| Hero              | `main-header`   | Propuesta de valor: web + mobile + IA/LLM                              |
| Sobre mí          | `about-me`      | Biografía, qué hago, datos (codificación, mobile, educación, idiomas)   |
| **Stack**         | `stack`         | Tecnologías agrupadas: Web Frontend, Web Backend, Mobile, IA/LLM         |
| **Experiencia**   | `experiencia`   | Línea de tiempo con rol, empresa, años, descripción y tags             |
| **Proyectos IA**  | `proyectos-ia`  | Proyectos con IA/LLM (en curso / exploración)                           |
| GitHub            | `github`        | Gráfico de contribuciones                                              |
| Portafolio        | `portfolio`     | Productos y empresas, con filtro por categoría                          |
| Contacto          | `contact`       | CTAs a email, LinkedIn y GitHub + datos de contacto                    |

---

## Stack técnico del sitio

- **HTML5** estático, sin build step obligatorio
- **Bootstrap 3** (grid y componentes)
- **jQuery 1.11** + plugins:
  - `jquery.filterizr` — filtro por categoría en el portafolio
  - `jquery.waypoints` — animaciones al hacer scroll
  - `jquery.imagesloaded` — espera de carga de imágenes antes del filtro
- **particles.js** — fondo animado del hero
- **typewriter.js** — efecto de máquina de escribir en el hero
- **Ionicons** — iconografía
- **Sass (SCSS)** — estilos, con **Bourbon 4** como capa de mixins
- **Animate.css 3.4.0** — animaciones de entrada

---

## Verlo localmente

El sitio es 100 % estático, así que basta con servir la raíz del repositorio.

### Opción 1 — Python (no requiere instalar nada en el proyecto)

```bash
cd C:/Users/USER/Documents/CODE/Portfolio
python -m http.server 8000
```

Luego abrir <http://localhost:8000> (ES) o <http://localhost:8000/ingles.html> (EN).

### Opción 2 — Node.js

```bash
cd C:/Users/USER/Documents/CODE/Portfolio
npm install          # instala sass (y http-server) desde package.json
npm start            # compila el CSS y levanta el servidor en :8000
```

O solo el servidor:

```bash
npx http-server -p 8000 -c-1
```

### Opción 3 — VS Code

Usar la extensión **Live Server**: clic derecho sobre `index.html` → *Open with Live Server*.

> Se necesita un servidor (y no `file://`) porque las páginas cargan el gráfico de
> contribuciones de GitHub desde un servicio externo y usan `fetch`/AJAX en algunos flujos.

---

## Scripts npm

| Script                | Qué hace                                                        |
| --------------------- | ---------------------------------------------------------------- |
| `npm run build:css`   | Compila `res/css/styles.scss` → `res/css/styles.css`            |
| `npm run watch:css`   | Recompila el CSS automáticamente al guardar el SCSS              |
| `npm run serve`       | Levanta un servidor estático en <http://localhost:8000>           |
| `npm start`           | `build:css` + `serve`                                            |

---

## Estructura del repositorio

```
.
├── index.html            # Portfolio (español)
├── ingles.html           # Portfolio (inglés)
├── 404.html              # Página de error
├── favicon.ico
├── README.md
├── ext/                  # Dependencias vendorizadas de terceros
│   ├── css/              # bootstrap.min.css, ionicons.min.css, animate.css
│   ├── fonts/            # Ionicons
│   └── js/               # particles, filterizr, waypoints, particle config
└── res/                  # Recursos propios
    ├── css/
    │   ├── styles.scss   # Fuente de estilos (Sass + Bourbon)
    │   ├── styles.css    # CSS compilado (generado, no editar a mano)
    │   └── bourbon/      # Bourbon 4.3.4 (vendorizado, MIT)
    ├── img/              # Imágenes, logos y capturas
    └── js/
        ├── app.js        # Lógica de la página (nav, filtro, animaciones)
        └── typewriter.js  # Plugin del hero
```

---

## Compilar los estilos

`res/css/styles.css` es **generado** a partir de `res/css/styles.scss`.
**No edites `styles.css` a mano**: edita el SCSS y recompila.

### Requisitos

- Node.js 18+ (solo para el compilador)
- Sass (`sass` de npm)

El mixin de Bourbon ya está vendorizado en `res/css/bourbon/`, así que no hace
falta instalar Bourbon por separado.

### Compilar

```bash
# desde la raíz del repo
npm install
npm run build:css
```

O directamente con `npx`:

```bash
npx sass --no-source-map --style=compressed res/css/styles.scss res/css/styles.css
```

El mixin de Bourbon ya está vendorizado en `res/css/bourbon/`, así que no hace
falta instalar Bourbon por separado.

Los avisos `DEPRECATION WARNING` sobre división con `/` provienen de Bourbon 4
y no afectan al resultado compilado.

---

## Marcadores pendientes

Los puntos que el owner debe completar están marcados en el HTML con el formato:

```html
<span class="to-complete">[COMPLETAR: descripción de lo que falta]</span>
```

Se renderizan resaltados en amarillo, así que son fáciles de localizar tanto en
el código como en el navegador. Búsqueda rápida:

```bash
grep -n "COMPLETAR" index.html ingles.html
```

### Resumen de los marcadores

| Sección                  | Qué falta                                                                 |
| ------------------------ | ------------------------------------------------------------------------- |
| Stack — IA y LLM         | Confirmar RAG, búsqueda semántica, agentes y bases vectoriales           |
| Stack — Web Backend      | Confirmar PostgreSQL y Redis                                               |
| Stack — Web Frontend     | Confirmar si sigue usando jQuery en proyectos actuales                     |
| Stack — Mobile           | Indicar la versión de Expo que maneja                                     |
| Experiencia              | Años y rol exacto de cada empresa                                        |
| Proyectos IA             | Estado real, fecha y enlaces de los proyectos que siguen en curso        |
| Portafolio               | `zombie.pe` no resuelve: actualizar la URL                                |
| Contacto                 | Ciudad de referencia y disponibilidad para proyectos remotos              |

### Sobre la sección Stack

La sección **Stack** está respaldada por la **API pública de GitHub** del owner
(<https://github.com/fralch>). Cada tecnología listada se puede verificar en sus
repositorios públicos, de dos formas:

1. **En los metadatos**: el lenguaje del repo, el `package.json`, el
   `pubspec.yaml` o el `composer.json`. Ejemplos: React Native + Expo
   (`Zarahemla`, `Gym`, `Villding`), Laravel (`Watuy`, `3dcad`,
   `megaEquipamiento`), FastAPI (`LearningFastAPI`), NestJS
   (`pichangas_backend`), Three.js (`3dcad`), Tailwind (`megaEquipamiento`).
2. **En el código fuente**: hay integraciones que no dejan rastro en los
   metadatos porque llaman a la API a pelo con `fetch`/`axios` en vez de usar
   un SDK. Es el caso de la tarjeta de **IA y LLM**:
   - [`pichangas_backend/src/gpt/gpt.controller.ts`](https://github.com/fralch/pichangas_backend)
     — controller NestJS que llama a la API de modelos de lenguaje con un
     *prompt* de sistema y salida estructurada en JSON.
   - [`QueCocinoHoy/utils/cocinando.js`](https://github.com/fralch/QueCocinoHoy)
     — app móvil React Native que consume la misma API desde el cliente.

   Un escaneo automático **solo de `package.json` no encuentra estas
   integraciones**, porque no usan el SDK `openai`. La tarjeta enlaza a los
   repos para que cualquiera pueda comprobarlo.

Lo que **no** aparece ni en los metadatos ni en el código fuente —versiones
concretas de Expo, PostgreSQL, Redis, **RAG**, **búsqueda semántica**,
**agentes**, **bases de datos vectoriales**, años de experiencia o métricas—
queda marcado con `[COMPLETAR: ...]` para que lo confirme el owner.

Puedes re-verificarlo tú mismo:

```bash
# repositorios y lenguajes
curl -s https://api.github.com/users/fralch/repos?per_page=100 | jq -r '.[].language' | sort | uniq -c | sort -rn

# dependencias de un repo concreto
curl -s https://raw.githubusercontent.com/fralch/Zarahemla/master/package.json | jq '.dependencies'

# integraciones de IA que no aparecen en los metadatos (búsqueda en el código)
for r in QueCocinoHoy pichangas_backend; do
  echo "== $r =="
  curl -s "https://api.github.com/repos/fralch/$r/git/trees/main?recursive=1" \
    | jq -r '.tree[].path' | grep -E '\.(ts|js)$'
done
```

### Sobre la sección de Proyectos IA

La primera tarjeta (**QueCocinoHoy**) es un proyecto real y publicado, con
enlaces a su app móvil y a su backend. Las demás son líneas de trabajo en curso
y llevan marcadores `[COMPLETAR: ...]` con lo que el owner debe confirmar
(estado, fechas, enlaces).



### Imagen de la sección "Sobre mí"

La sección usa `res/img/frank_about.jpg`, que es la fotografía personal de
Frank Cairampoma. Antes el archivo se llamaba `yiotis_lgbysea.jpg` (heredado
de la plantilla original del tema); se renombró con `git mv` para eliminar la
referencia a otro autor, sin cambiar el contenido.

Para sustituirla por otra imagen:

1. Guarda el archivo en `res/img/`.
2. En `res/css/styles.scss`, cambia la regla `.about-me .bg-me`:

   ```scss
   .bg-me {
       @extend %featBG;
       background-image: url(../img/frank_about.jpg);
       ...
   }
   ```

3. Recompila el CSS (ver arriba).

---

## Contacto

- Email: `ingfralch@gmail.com`
- LinkedIn: <https://www.linkedin.com/in/frank-cairampoma-78454895>
- GitHub: <https://github.com/fralch/>
- Teléfono: `+51 961610362`

---

## Licencia

El código del sitio es de **Frank Cairampoma**. Las librerías de terceros
vendorizadas en `ext/` y `res/css/bourbon/` conservan sus respectivas licencias
(Bootstrap MIT, Ionicons MIT, Animate.css MIT, Bourbon MIT).
