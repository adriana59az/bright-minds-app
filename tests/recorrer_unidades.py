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

# Micrófono de mentira: el navegador "escucha" lo que diga window.__oido
MICRO_FALSO = """
window.__oido = "";
window.SpeechRecognition = window.webkitSpeechRecognition = class {
  start() { setTimeout(() => {
    this.onresult && this.onresult({ results: [[{ transcript: window.__oido }]] });
    this.onend && this.onend(); }, 10); }
  stop() {} abort() {}
};
"""


def pagina(b):
    pg = b.new_page(viewport={"width": 1100, "height": 900})
    pg.add_init_script(MICRO_FALSO)
    return pg


def decir(pg, frase):
    """El niño toca el micrófono y dice la frase."""
    pg.evaluate("t => window.__oido = t", frase)
    pg.click("#p-body .mic")
    pg.wait_for_selector("#p-check:not([disabled])")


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
    elif t == "speak":
        decir(pg, ex["phrase"])
    pg.click("#p-check")


def entrar(pg, quien, clave):
    """Pantalla de "¿Quién va a practicar?": elige al niño y toca sus 3 dibujos."""
    pg.locator(".who button", has_text=quien).click()
    for d in clave:
        pg.click(f'.pics button[data-p="{d}"]')
    if pg.is_visible("#avmaker"):
        pg.click("#av-done")


def jugar_pagina(pg):
    """Juega la página abierta con las respuestas correctas. Regresa cuántos ejercicios jugó."""
    jugados = 0
    for _ in range(40):
        if pg.locator("#back").count():
            break
        contestar(pg, pg.evaluate("L.ex[idx]"))
        pg.click("#p-check")
        jugados += 1
    return jugados


def revisar_prueba(b, fallas):
    """Con el código de prueba se juegan completas las 3 primeras lecciones de la Isla 1 de 1.º,
    y el avance de cada niño queda guardado aparte."""
    pg = pagina(b)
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
    entrar(pg, "Ana", clave)
    if not pg.is_visible("#trial-bar"):
        fallas.append("Prueba: no se ve el aviso de prueba gratis")
    # Otro grado: aviso para contratar
    pg.locator(".grade-pick button").nth(2).click()
    if not pg.is_visible("#trial-gate") or pg.evaluate("state.grade") != 1:
        fallas.append("Prueba: se pudo cambiar de grado")
    pg.click("#tg-stay")
    # Cuarta página de la isla 1: bloqueada
    pg.locator(".isle").nth(0).locator(".stop button").nth(3).click()
    if not pg.is_visible("#trial-gate") or pg.is_visible("#player"):
        fallas.append("Prueba: se abrió la página 4 de la isla 1")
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
    # Las 3 primeras lecciones se juegan completas
    for n, pid in enumerate(["g1u1p1", "g1u1p2", "g1u1p3"]):
        pg.locator(".isle").nth(0).locator(".stop button").nth(n).click()
        total = pg.evaluate("L.ex.length")
        jugados = jugar_pagina(pg)
        if jugados != total:
            fallas.append(f"Prueba: en {pid} se jugaron {jugados} de {total} ejercicios")
        if not pg.evaluate(f"!!state.done['{pid}']"):
            fallas.append(f"Prueba: {pid} no quedó como terminada")
        if n < 2:
            pg.click("#back")
    if not pg.locator("#tf-more").count():
        fallas.append("Prueba: al terminar las 3 lecciones no aparece el botón para contratar")
    pg.click("#tf-more")
    if not pg.is_visible("#trial-gate"):
        fallas.append("Prueba: al terminar no aparece el aviso para contratar")
    # Ya tengo mi código: con un código de la maestra se abre todo y se agrega otro hijo
    pg.click("#tg-code")
    pg.fill("#code-in", "BM1A-Q4ZN")
    pg.click("#code-go")
    if not pg.is_visible("#p-name") or pg.is_visible("#p-kid"):
        fallas.append("Prueba: el código de la maestra no siguió el registro normal")
    pg.fill("#p-name", "Prueba")
    pg.fill("#p-phone", "5512345678")
    pg.click("#w-next")
    pg.check("#c1")
    pg.click("#w-next")
    # La clave de un hermano no se puede repetir (ni con los mismos dibujos en otro orden)
    for d in reversed(clave):
        pg.click(f'.pics button[data-p="{d}"]')
    pg.click("#w-done")
    if "ya son la clave de Ana" not in pg.inner_text("#w-err") or pg.evaluate("state.family.kids.length") != 1:
        fallas.append("Claves: se aceptó para Mateo la misma clave de dibujos que tiene Ana")
    clave2 = ["🐶", "🌙", "⭐"]
    for d in clave2:
        pg.click(f'.pics button[data-p="{d}"]')
    pg.click("#w-done")
    if pg.evaluate("state.family.kids.map(k => k.name).join()") != "Ana,Mateo G.":
        fallas.append("Avance: al agregar un hijo se borró al primero: "
                      + pg.evaluate("state.family.kids.map(k => k.name).join()"))
    pg.click("#w-kid")
    entrar(pg, "Mateo", clave2)
    if pg.evaluate("Object.keys(state.done).length"):
        fallas.append("Avance: Mateo empezó con las estampas de Ana")
    pg.locator(".isle").nth(0).locator(".stop button").nth(3).click()  # Mateo sí puede la 4
    jugar_pagina(pg)
    pg.click("#back")
    # La isla 2 no se abre hasta terminar la isla 1
    pg.locator(".isle").nth(1).locator(".stop button").nth(0).click()
    if pg.is_visible("#player") or "Isla 1" not in pg.text_content("#toast"):
        fallas.append("Islas: la isla 2 se abrió sin terminar la isla 1")
    # Mateo se saltó las 3 primeras: el aviso nombra solo UNA (la primera que se saltó)
    # y en todo el mapa hay una sola flecha, en la base que sigue
    aviso = pg.inner_text("#isle-miss") if pg.is_visible("#isle-miss") else ""
    if "Good morning!" not in aviso or pg.locator("#isle-miss .miss-btn").count() != 1 \
            or pg.locator(".stop.missing").count() != 1:
        fallas.append("Islas: el aviso o la flecha no señalan solo la que sigue a Mateo")
    # Las actividades dicen el nombre del niño que entró, no "Sofi"
    pid = pg.evaluate("""Object.keys(PAGE).find(id => JSON.stringify(PAGE[id].p).includes('{name}'))""")
    pg.evaluate(f"openLesson(PAGE['{pid}'].p)")
    texto = pg.evaluate("JSON.stringify(L.ex)")
    if "{name}" in texto or "My name is Mateo" not in texto:
        fallas.append(f"Nombre: en {pid} no se cambió {{name}} por Mateo")
    pg.evaluate("closeLesson()")
    # El muñequito se para en la base que sigue de la última que resolvió (la de la flecha)
    sigue = pg.locator(".isle").nth(0).locator(".stop").nth(4)
    if pg.evaluate("nowPageId(1)") != "g1u1p5" or not sigue.locator(".me-on").count() \
            or "missing" not in (sigue.get_attribute("class") or "") or pg.locator(".me-on").count() != 1:
        fallas.append("Muñequito: no quedó parado en la base que sigue a Mateo (g1u1p5) con la flecha")
    # Recargar la página (como cerrar y abrir el navegador) y volver a entrar como Ana
    pg.reload()
    pg.click("#ch-kid")
    entrar(pg, "Ana", clave)
    hechas = pg.evaluate("Object.keys(state.done).sort().join()")
    if hechas != "g1u1p1,g1u1p2,g1u1p3":
        fallas.append(f"Avance: Ana tiene {hechas or 'nada'} en vez de sus 3 lecciones")
    hechas = pg.evaluate("Object.keys(state.prog['Mateo G.'].done).join()")
    if hechas != "g1u1p4":
        fallas.append(f"Avance: Mateo tiene {hechas or 'nada'} en vez de g1u1p4")
    if pg.evaluate("'done' in JSON.parse(localStorage.getItem('bmh-demo'))"):
        fallas.append("Avance: todavía se guarda un avance compartido entre hermanos")
    # ¿Olvidaste tus dibujos? Papá o mamá ve las claves con el código de WhatsApp y puede cambiarlas
    pg.evaluate("show('home'); tab = 'choose'; renderAccess()")
    pg.click("#ch-kid")
    pg.click("#k-forgot")
    pg.fill("#rc-phone", "5512345678")
    pg.click("#rc-send")
    pg.fill("#rc-code", "123456")
    pg.click("#rc-send")
    lista = pg.inner_text(".rc-list")
    if " ".join(clave) not in lista or " ".join(clave2) not in lista:
        fallas.append("Recuperar clave: no se ven las claves de los hijos")
    pg.locator(".rc-list [data-i]").nth(0).click()
    for d in clave2:
        pg.click(f'.pics button[data-p="{d}"]')
    pg.click("#rc-save")
    if "ya son la clave de Mateo" not in pg.inner_text("#rc-err"):
        fallas.append("Recuperar clave: se aceptó para Ana la clave de Mateo")
    nueva = ["🌈", "🐟", "🎈"]
    for d in nueva:
        pg.click(f'.pics button[data-p="{d}"]')
    pg.click("#rc-save")
    pg.click("#rc-done")
    entrar(pg, "Ana", nueva)
    if not pg.evaluate("document.querySelector('#v-kid').classList.contains('on')"):
        fallas.append("Recuperar clave: Ana no pudo entrar con su clave nueva")
    # El administrador ve la clave de cada niño
    pg.evaluate("adminOn = true; show('teacher'); renderAdmin(); adTab('familias')")
    fam = pg.inner_text("#adm-families")
    if " ".join(nueva) not in fam or " ".join(clave2) not in fam:
        fallas.append("Admin: no se ve la clave de dibujos de cada niño")
    print("Prueba gratis revisada: 3 lecciones completas, lo demás con aviso y el avance de cada niño aparte")
    pg.close()


def revisar_pistas(b, fallas):
    """Si falla 3 veces seguidas, aparece la pista y sigue en el mismo ejercicio.
    Al acertar una palabra en 1.º a 4.º se ve deletreada (D-O-G · DOG)."""
    pg = pagina(b)
    pg.goto(DEMO.as_uri())
    pg.evaluate("localStorage.clear()")
    pg.reload()
    pg.evaluate("show('kid')")
    if pg.is_visible("#avmaker"):
        pg.click("#av-done")
    # Busca un ejercicio "listen" de 1.º con respuesta de una palabra
    pid, n = pg.evaluate("""(() => { for (const u of G[1].units) for (const p of u.pages) { const i = (p.ex||[]).findIndex(e => e.type === 'listen' && /^[a-z]{3,}$/i.test(e.a) && e.opts.length > 2);
          if (i >= 0) return [p.id, i]; } })()""")
    pg.evaluate(f"(() => {{ const p = PAGE['{pid}'].p; openLesson(p); idx = {n}; renderEx(); }})()")
    ex = pg.evaluate("L.ex[idx]")
    cuenta = f"{n + 1}/{pg.evaluate('L.ex.length')}"
    if pg.inner_text("#p-count") != cuenta:
        fallas.append(f"Contador: dice {pg.inner_text('#p-count')!r} en vez de {cuenta}")
    malas = [o["k"] for o in ex["opts"] if o["k"] != ex["a"]]
    for vez in range(3):
        pg.locator("#p-body .opt:not(.gone)").evaluate_all(
            "(els, a) => els.find(e => e.dataset.k === a).click()", malas[0])
        pg.click("#p-check")
        if pg.evaluate("idx") != n:
            fallas.append("Pistas: al fallar pasó al siguiente ejercicio")
            break
    if not pg.is_visible("#p-hint") or "💡" not in pg.inner_text("#p-msg"):
        fallas.append("Pistas: a los 3 fallos no apareció la pista")
    if pg.locator("#p-body .opt.gone").count() != 1:
        fallas.append("Pistas: la pista no quitó una respuesta mala")
    contestar(pg, ex)
    deletreo = ex["a"].upper()
    texto = pg.inner_text("#p-msg")
    if "-".join(deletreo) not in texto or deletreo not in texto:
        fallas.append(f"Deletreo: al acertar no se ve {'-'.join(deletreo)} · {deletreo} ({texto!r})")
    print(f"Pistas y deletreo revisados ({pid}: {ex['a']})")
    pg.close()


def revisar_hablar(b, fallas):
    """En Speaking se compara lo que se oyó con la frase: lo distinto no pasa,
    se puede reintentar y al tercer intento se deja seguir."""
    pg = pagina(b)
    pg.goto(DEMO.as_uri())
    pg.evaluate("localStorage.clear()")
    pg.reload()
    pg.evaluate("show('kid')")
    if pg.is_visible("#avmaker"):
        pg.click("#av-done")
    pg.evaluate("""(() => { const p = PAGE['g4u1p3'].p; openLesson(p);
        idx = p.ex.findIndex(e => e.type === 'speak'); renderEx(); })()""")
    n = pg.evaluate("idx")
    if pg.evaluate("L.ex[idx].phrase") != "Are you listening? Yes, I am!":
        fallas.append("Hablar: cambió la frase de g4u1p3; actualiza esta prueba")
    if not pg.is_disabled("#p-check"):
        fallas.append("Hablar: se puede tocar Revisar sin haber hablado")
    decir(pg, "Could you listening")
    pg.click("#p-check")
    msg = pg.inner_text("#p-msg")
    if pg.evaluate("checked") or msg.startswith(("¡", "Great")):
        fallas.append(f"Hablar: aceptó 'Could you listening' ({msg!r})")
    if "Could you listening" not in msg or pg.locator("#p-body .say-words .miss").count() != 4:
        fallas.append(f"Hablar: no dice qué escuchó ni marca las palabras que faltan ({msg!r})")
    decir(pg, "are you listening yes I am")
    pg.click("#p-check")
    if not pg.inner_text("#p-msg").startswith(("¡", "Great")):
        fallas.append("Hablar: no aceptó la frase bien dicha después de un intento")
    pg.click("#p-check")
    # Al tercer intento fallido se deja seguir, pero cuenta como fallado
    pg.evaluate("idx = L.ex.findIndex(e => e.type === 'speak'); renderEx()")
    for _ in range(3):
        decir(pg, "hello")
        pg.click("#p-check")
    if not pg.evaluate("checked") or "Buen esfuerzo" not in pg.inner_text("#p-msg"):
        fallas.append("Hablar: al tercer intento no se le dejó seguir")
    # Casos del comparador
    casos = [("Stand up, please!", "stand up", False),
             ("Hello! My name is Sam. I'm seven years old.", "hello my name is Sam I am 7 years old", True),
             ("My favourite season is spring. I like flowers.", "my favorite season is spring I like flowers", True),
             ("I can ride a bike but I can't play the piano.", "I can ride a bike but I can play the piano", False),
             # Una palabra de contenido distinta no pasa; una palabra chiquita sí se perdona
             ("I usually play football, but today I'm reading.", "I usually play football but today I'm breathing", False),
             ("I usually play football, but today I'm reading.", "I usually play football today I'm reading", True),
             ("I usually play football, but today I'm reading.", "I usually play football but today I reading", True),
             ("My favourite season is spring. I like flowers.", "my favorite season is summer I like flowers", False)]
    for frase, oido, bien in casos:
        if pg.evaluate("([f, h]) => sayMatch(f, [h]).ok", [frase, oido]) != bien:
            fallas.append(f"Hablar: {oido!r} para {frase!r} debería {'pasar' if bien else 'no pasar'}")
    print(f"Hablar revisado (g4u1p3, ejercicio {n + 1})")
    pg.close()


def main():
    fallas, paginas, diplomas = [], 0, 0
    with sync_playwright() as p:
        b = p.chromium.launch()
        pg = pagina(b)
        errores = []
        pg.on("pageerror", lambda e: errores.append(str(e)))
        pg.goto(DEMO.as_uri())
        pg.evaluate("localStorage.clear()")
        pg.reload()
        # Entra como alumno desde la portada, igual que un niño nuevo:
        # Soy alumno -> código -> datos del papá -> privacidad -> clave de dibujos
        revisar_prueba(b, fallas)
        revisar_pistas(b, fallas)
        revisar_hablar(b, fallas)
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
                    if pg.locator(".isle-win .diploma").count():
                        diplomas += 1
                    pg.click("#back")
                    paginas += 1
        puntos = pg.evaluate("points()")
        ganados = pg.evaluate("allChars().filter(c => c.won).map(c => c.n)")
        especiales = pg.evaluate("Object.keys(SPECIAL).length")
        islas_total = pg.evaluate("[1,2,3,4,5,6].reduce((a, g) => a + G[g].units.filter((u, i) => islePages(g, i).length).length, 0)")
        if diplomas != islas_total:
            fallas.append(f"Diplomas: salieron {diplomas} al terminar islas, deberían ser {islas_total}")
        if pg.locator("#diplomas .diploma").count() != islas_total:
            fallas.append("Diplomas: el apartado Mis diplomas no tiene uno por isla")
        b.close()
    print(f"Páginas jugadas: {paginas} (incluye {especiales} lecciones especiales) · Diplomas: {diplomas}")
    print(f"Puntos: {puntos} · Personajes ganados: {', '.join(ganados)}")
    for f in fallas + errores:
        print("FALLA:", f)
    sys.exit(1 if fallas or errores else 0)


if __name__ == "__main__":
    main()
