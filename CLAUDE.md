# Bright Minds en Casa

Plataforma web de inglés para que niños de primaria (1.º a 6.º) practiquen en casa lo que ven en el taller de Bright Minds. Sigue el programa curricular de Bright Minds rumbo al nivel A2 (Cambridge A2 Key for Schools). Proyecto de Adriana (Adri) y su socia, Miss Esmeralda.

## Cómo trabajamos

- Todo en **español**: conversación, mensajes de commit, pull requests y textos de la app. El contenido para practicar (ejercicios, frases) va en inglés.
- **Nunca trabajes directo en `main`.** Crea una rama, súbela y abre un pull request con una descripción clara de qué cambia y cómo se probó. Adri revisa y hace el merge; `main` se publica sola en GitHub Pages.
- Antes de abrir un pull request, **corre la prueba** (ver abajo) y revisa la vista en celular.
- Explica las cosas en palabras sencillas: Adri está aprendiendo Claude Code con este proyecto.

## Estructura

| Archivo | Qué es |
|---|---|
| `demo/index.html` | Toda la app: estilos, contenido (`const G`), vistas de inicio, alumno, papá o mamá y maestra, y el reproductor de lecciones |
| `demo/mundo3d.js` | Mundo 3D del alumno e isla del inicio (Three.js, módulo ES) |
| `demo/escenas.js` | Escena animada de cada isla según su tema (rutina, alberca, bici, zoológico…). Unidad nueva: agrega su tema en `KINDS` |
| `demo/vendor/` | Three.js 0.170 y OrbitControls (MIT). No los edites |
| `index.html` | Redirige a `demo/` |
| `tests/recorrer_unidades.py` | Juega todas las páginas con las respuestas correctas |
| `.claude/agents/` | Agentes revisores (código, UI/UX, rendimiento). Ver `.claude/README.md` |

El contenido vive en `const G` dentro de `demo/index.html`: grado → unidades → páginas → ejercicios. Ids de página: `g{grado}u{unidad}p{página}` (por ejemplo `g1u2p3`).

Tipos de ejercicio: `listen` (escuchar y elegir), `choose` (elegir), `match` (unir), `order` (ordenar palabras), `spell` (deletrear con letras) y `speak` (hablar). En `listen` y `choose`, `a` debe ser exactamente igual a una clave `k` de las opciones.

## Reglas de contenido

- **No copies hojas de terceros.** Los workbooks traen 94 páginas de British Council (LearnEnglish Kids). Recrea solo el tipo de actividad, con palabras, objetos y dibujos propios.
- **No uses logos ni marcas de Cambridge.** Se puede decir "alineado al MCER" y "prepara para A2 Key for Schools".
- Ni personajes ni marcas conocidas: la mascota es **Bri**, un lápiz propio.
- **Las respuestas siempre van revueltas**: la correcta no puede quedar en la misma posición en dos preguntas seguidas, y en `match` ningún par puede quedar en el mismo renglón. Esto ya lo hace el reproductor; no pongas las opciones en un orden fijo esperando que se vean así.
- Cada página lleva **mínimo 10 ejercicios**, mezclando los tipos que van con sus habilidades.
- Cada página nueva lleva su estampa (`sticker`). Si es nueva, se dibuja como `<symbol id="st-...">` en el SVG del final del archivo, con el mismo estilo: círculo blanco con borde tinta.
- Cada unidad cierra con una página de repaso **"Show what you know"** que practica las 4 habilidades.
- Vocabulario: usa la lista A2 Key de Cambridge y el reparto por grado del programa curricular.

## Diseño

- Colores: tinta `#1E2A5A`, amarillo `#FFC93C`, coral `#EF5B7F`, azul `#3E95D8`, verde `#2F9E62`. Tipografías: Baloo 2 (títulos) y Nunito (texto).
- Bordes tinta gruesos y sombras sólidas desplazadas (sin difuminar), como de juguete.
- Debe funcionar en celulares Android de gama baja: si agregas algo pesado, que la "Vista sencilla" siga funcionando.
- Respeta `prefers-reduced-motion` y deja visible el foco del teclado.

## Datos y privacidad

- La demo guarda todo en `localStorage` (clave `bmh-demo`). No hay servidor todavía.
- La cuenta es del papá o la mamá; el niño es un perfil dentro de ella. No pidas datos de más del niño (nada de CURP, foto ni dirección).

## Prueba

```bash
pip install playwright && playwright install chromium
python tests/recorrer_unidades.py
```

Debe terminar sin líneas `FALLA:`. Si agregas páginas, el total de "Páginas jugadas" debe subir.

Para ver el 3D en tu compu hace falta un servidor (`python -m http.server` en la raíz y abrir `http://localhost:8000/demo/`). Abriendo el archivo directo se ve la vista sencilla.
