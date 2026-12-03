# Bright Minds en Casa

Plataforma de inglés para practicar en casa (primaria, 1.º a 6.º), basada en el programa curricular de Bright Minds rumbo al nivel A2 (Cambridge A2 Key for Schools).

## Qué hay aquí

| Carpeta | Contenido |
|---|---|
| `demo/` | Demo navegable (`index.html`): vista de alumno, papá o mamá y maestra |
| `index.html` | Redirige a la demo, para que la liga principal del sitio funcione |
| `CLAUDE.md` | Reglas del proyecto para Claude Code |
| `tests/` | Prueba que juega todas las páginas |

## Ver la demo

La vista 3D necesita que la página esté publicada (GitHub Pages). Si abres `demo/index.html` directo desde tu compu, se muestra la vista sencilla. Para publicarla gratis: **Settings → Pages → Branch: main → carpeta `/ (root)`** y entra a `https://adriana59az.github.io/bright-minds-app/`.

## Cómo probar el acceso

1. **Inicio → Tengo un código:** usa `BM3A-K7P2`, llena los datos y elige 3 dibujos.
2. **Soy alumno:** toca los mismos 3 dibujos en orden.
3. **Ya tengo cuenta:** el WhatsApp que registraste y el código `123456`.
4. **Maestra:** genera un código nuevo y actívalo desde Inicio.

## Estado

- [x] Demo de interfaz (vistas de alumno, papá o mamá y maestra)
- [x] Unidad 1 de 1.º completa: 9 páginas basadas en el workbook
- [x] Unidad 2 de 1.º completa (*My classroom*): 9 páginas con colores, útiles escolares e instrucciones de clase
- [x] Página de inicio con alta por código (maestra → papá → alumno con clave de dibujos)
- [x] Mundo de aventura: islas por unidad, camino de niveles, sonidos y confeti
- [x] Mundo 3D tipo maqueta (Three.js) con vista sencilla para equipos lentos
- [x] Isla 3D animada en la página de inicio
- [ ] Validación con papás y directores
- [ ] Legal y fiscal (figura, pacto de socias, marca, aviso de privacidad)
- [ ] MVP con cuentas, pagos y avance real

## Créditos

- [Three.js](https://threejs.org) (licencia MIT), incluido en `demo/vendor/`.

## Notas

- El repo es público: aquí solo va la demo. Los workbooks, el plan de negocio y el tracker se quedan en Drive.
- Contenido © Bright Minds Tutoring Services.
