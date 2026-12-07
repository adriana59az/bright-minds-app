# Agentes de Claude Code para Bright Minds en Casa

Estos son "ayudantes" que Claude Code puede llamar para revisar el trabajo. Cada uno tiene una sola especialidad, **solo lee y reporta** (no cambia archivos) y responde en español.

| Agente | Para qué sirve | Cuándo usarlo |
|---|---|---|
| `code-reviewer` | Revisa un cambio antes del merge: errores, reglas de CLAUDE.md, privacidad y corre la prueba | Antes de cada merge |
| `ui-ux-designer` | Revisa que la pantalla sea fácil para niños y papás, accesible y que se vea bien en celular | Cuando cambies o agregues una vista o un ejercicio |
| `performance-engineer` | Mide que la app y el mapa 3D vayan rápido en celulares baratos | Cuando agregues algo pesado o algo se sienta lento |

## Cómo se usan

En Claude Code (claude.ai/code o VS Code), con este repositorio abierto, pídelo con palabras:

- "Usa el agente **code-reviewer** para revisar esta rama antes del merge."
- "Pídele al **ui-ux-designer** que revise el tablero de papás en celular."
- "Que el **performance-engineer** mida el mapa 3D en un celular de gama baja."

También puedes escribir `/agents` para ver la lista. Claude puede llamarlos solo cuando le parezca útil, pero conviene pedirlo directo.

## De dónde salen

Se tomaron del catálogo [claude-code-templates](https://github.com/davila7/claude-code-templates) (licencia MIT), se leyeron completos y se reescribieron para este proyecto: en español, con las reglas de CLAUDE.md, pensando en celulares de gama baja y sin permiso para editar archivos. Si agregas otro agente de un catálogo, léelo antes: son instrucciones de terceros.
