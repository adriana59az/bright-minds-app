"""Juega todas las páginas de la demo con las respuestas correctas.

Uso:
    pip install playwright && playwright install chromium
    python tests/recorrer_unidades.py

Abre demo/index.html directo del disco (vista sencilla, sin 3D), entra a cada
grado e isla, contesta cada ejercicio y revisa que la app diga que está bien.
Termina con código 1 si algo falla.
"""
import pathlib
import re
import sys

from playwright.sync_api import sync_playwright

DEMO = pathlib.Path(__file__).resolve().parent.parent / "demo" / "index.html"


def contestar(pg, ex):
    t = ex["type"]
    if t in ("listen", "choose"):
        pg.locator("#p-body .opt").evaluate_all(
            "(els, a) => els.find(e => e.dataset.k === a).click()", ex["a"])
    elif t == "match":
        for izq, der in ex["pairs"]:
            pg.locator("#p-body .col").nth(0).locator(".opt", has_text=izq).first.click()
            pg.locator("#p-body .col").nth(1).locator(".opt", has_text=der).first.click()
        return
    elif t in ("order", "spell"):
        piezas = ex["words"] if t == "order" else list(ex["word"])
        for w in piezas:
            # texto exacto: "in" no debe tocar la ficha "morning."
            pg.locator("#p-body .chips:not(.answer) .chip:not(.used)",
                       has_text=re.compile("^" + re.escape(w) + "$")).first.click()
    pg.click("#p-check")


def revisar_prueba(b, fallas):
    """Con el código de prueba solo se juegan 3 ejercicios de la Isla 1 de 1.º."""
    pg = b.new_page(viewport={"width": 1100, "height": 900})
    pg.goto(DEMO.as_uri())
    pg.evaluate("localStorage.clear()")
    pg.reload()
    pg.click("#ch-kid")
    pg.fill("#code-in", "BM3A-K7P2")
    pg.click("#code-go")
    pg.fill("#p-kid", "Ana")
    pg.fill("#p-name", "Prueba")
    pg.fill("#p-phone", "5512345678")
    pg.click("#w-next")
    pg.check("#c1")
    pg.click("#w-next")
    clave = ["🐱", "🍎", "🚗"]
    for d in clave:
        pg.click(f'.pics button[data-p="{d}"]')
    pg.click("#w-done")
    pg.click("#w-kid")
    for d in clave:
        pg.click(f'.pics button[data-p="{d}"]')
    if pg.is_visible("#avmaker"):
        pg.click("#av-done")
    if not pg.is_visible("#trial-bar"):
        fallas.append("Prueba: no se ve el aviso de prueba gratis")
    # Otro grado: aviso para contratar
    pg.locator(".grade-pick button").nth(2).click()
    if not pg.is_visible("#trial-gate") or pg.evaluate("state.grade") != 1:
        fallas.append("Prueba: se pudo cambiar de grado")
    pg.click("#tg-stay")
    # Segunda página de la isla 1: bloqueada
    pg.locator(".isle").nth(0).locator(".stop button").nth(1).click()
    if not pg.is_visible("#trial-gate") or pg.is_visible("#player"):
        fallas.append("Prueba: se abrió la página 2 de la isla 1")
    pg.click("#tg-stay")
    # Isla 2: bloqueada
    pg.locator(".isle").nth(1).locator(".stop button").nth(0).click()
    if not pg.is_visible("#trial-gate") or pg.is_visible("#player"):
        fallas.append("Prueba: se abrió la isla 2")
    pg.click("#tg-stay")
    # Juegos de palabras: bloqueados
    pg.locator(".vw-game").first.click()
    if not pg.is_visible("#trial-gate") or pg.is_visible("#vgame"):
        fallas.append("Prueba: se abrieron los juegos de palabras")
    pg.click("#tg-stay")
    # Primera página: exactamente 3 ejercicios
    pg.locator(".isle").nth(0).locator(".stop button").nth(0).click()
    jugados = 0
    for _ in range(20):
        if pg.locator("#back").count():
            break
        contestar(pg, pg.evaluate("L.ex[idx]"))
        pg.click("#p-check")
        jugados += 1
    if jugados != 3:
        fallas.append(f"Prueba: se jugaron {jugados} ejercicios en vez de 3")
    if pg.evaluate("Object.keys(state.done).length"):
        fallas.append("Prueba: la página quedó como terminada")
    pg.click("#tf-more")
    if not pg.is_visible("#trial-gate"):
        fallas.append("Prueba: al terminar no aparece el aviso para contratar")
    # Ya tengo mi código: con un código de la maestra se abre todo
    pg.click("#tg-code")
    pg.fill("#code-in", "BM1A-Q4ZN")
    pg.click("#code-go")
    if not pg.is_visible("#p-name") or pg.is_visible("#p-kid"):
        fallas.append("Prueba: el código de la maestra no siguió el registro normal")
    print("Prueba gratis revisada: 3 ejercicios y lo demás con aviso")
    pg.close()


def main():
    fallas, paginas = [], 0
    with sync_playwright() as p:
        b = p.chromium.launch()
        pg = b.new_page(viewport={"width": 1100, "height": 900})
        errores = []
        pg.on("pageerror", lambda e: errores.append(str(e)))
        pg.goto(DEMO.as_uri())
        pg.evaluate("localStorage.clear()")
        pg.reload()
        # Entra como alumno desde la portada, igual que un niño nuevo:
        # Soy alumno -> código -> datos del papá -> privacidad -> clave de dibujos
        revisar_prueba(b, fallas)
        # Código hecho por la maestra: abre todo
        pg.click("#ch-kid")
        pg.fill("#code-in", "BM1A-Q4ZN")
        pg.click("#code-go")
        pg.fill("#p-name", "Prueba")
        pg.fill("#p-phone", "5512345678")
        pg.click("#w-next")
        pg.check("#c1")
        pg.click("#w-next")
        clave = ["🐶", "🌙", "⭐"]
        for d in clave:
            pg.click(f'.pics button[data-p="{d}"]')
        pg.click("#w-done")
        pg.click("#w-kid")
        for d in clave:
            pg.click(f'.pics button[data-p="{d}"]')
        # La primera vez el alumno arma su personaje (opciones en inglés)
        if not pg.is_visible("#avmaker"):
            fallas.append("No apareció la pantalla para armar el personaje")
        else:
            pg.click('#av-body [data-tab="1"]')
            pg.click('#av-body button[data-k=hair][data-v=curly]')
            pg.click('#av-body [data-tab="2"]')
            pg.click('#av-body button[data-k=top][data-v=hoodie]')
            pg.click("#av-done")
            if pg.evaluate("!myAvatar() || myAvatar().hair !== 'curly' || myAvatar().top !== 'hoodie'"):
                fallas.append("El personaje no se guardó")
        for g in range(1, 7):
            pg.locator(".grade-pick button").nth(g - 1).click()
            islas = pg.locator(".isle")
            for u in range(islas.count()):
                bases = islas.nth(u).locator(".stop button:not([disabled])")
                for s in range(bases.count()):
                    bases.nth(s).click()
                    titulo = pg.evaluate("L.t")
                    for _ in range(30):
                        if pg.locator("#back").count():
                            break
                        ex = pg.evaluate("L.ex[idx]")
                        contestar(pg, ex)
                        msg = pg.inner_text("#p-msg")
                        if not msg.startswith(("¡", "Great")):
                            fallas.append(f"{g}.º · isla {u + 1} · {titulo}: {ex['type']} → {msg}")
                        pg.click("#p-check")
                    pg.click("#back")
                    paginas += 1
        puntos = pg.evaluate("points()")
        ganados = pg.evaluate("allChars().filter(c => c.won).map(c => c.n)")
        especiales = pg.evaluate("Object.keys(SPECIAL).length")
        b.close()
    print(f"Páginas jugadas: {paginas} (incluye {especiales} lecciones especiales)")
    print(f"Puntos: {puntos} · Personajes ganados: {', '.join(ganados)}")
    for f in fallas + errores:
        print("FALLA:", f)
    sys.exit(1 if fallas or errores else 0)


if __name__ == "__main__":
    main()
