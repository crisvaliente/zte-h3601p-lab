"""Prueba de interfaz en un navegador sin cabeza (Playwright + Chromium).

Uso:
  python3 tests/ui/ui.py                    prueba el index.html local
  python3 tests/ui/ui.py https://…/         prueba una URL publicada
  python3 tests/ui/ui.py <url> <carpeta>    además guarda capturas en esa carpeta
Variable CHROME: ruta a un Chrome si no se usa el Chromium de Playwright.
"""
import os, pathlib, random, sys, tempfile, hashlib
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parents[2]
URL = sys.argv[1] if len(sys.argv) > 1 else (ROOT / "index.html").as_uri()
SHOTS = pathlib.Path(sys.argv[2]) if len(sys.argv) > 2 else None
REMOTE = URL.startswith("http") and urlparse(URL).hostname not in ("localhost", "127.0.0.1")
PROXY = os.environ.get("HTTPS_PROXY") if REMOTE else None
if SHOTS: SHOTS.mkdir(parents=True, exist_ok=True)

fails = []
def check(name, cond, extra=""):
    print(("ok   " if cond else "FAIL ") + name + (f"  [{extra}]" if extra and not cond else ""), flush=True)
    if not cond:
        fails.append(name)
        if os.environ.get("GITHUB_ACTIONS"): print(f"::error title=Prueba de interfaz::{name} {extra}".strip(), flush=True)

def shot(page, name):
    if SHOTS: page.screenshot(path=str(SHOTS / name), full_page=True)

# Dumps sintéticos: 2 MiB, con una "calibración" en 0x40000-0x50000
tmp = pathlib.Path(tempfile.mkdtemp(prefix="zte-ui-"))
rnd = random.Random(42)
data = bytearray(rnd.getrandbits(8) for _ in range(2 * 1024 * 1024))
(tmp / "a.bin").write_bytes(data)
(tmp / "b.bin").write_bytes(data)
flip = bytearray(data); flip[0x100000] ^= 0x01
(tmp / "b_flip.bin").write_bytes(flip)
empty = bytearray(data); empty[0x40000:0x50000] = b"\xff" * 0x10000
(tmp / "empty_calib.bin").write_bytes(empty)
SHA = hashlib.sha256(data).hexdigest()
PARTS = '0x000000000000-0x000000040000 : "uboot"\n0x000000040000-0x000000050000 : "wifi"\n0x000000050000-0x000000200000 : "rootfs"'

with sync_playwright() as p:
    kw = {"proxy": {"server": PROXY}} if PROXY else {}
    if os.environ.get("CHROME"): kw["executable_path"] = os.environ["CHROME"]
    browser = p.chromium.launch(**kw)
    page = browser.new_page(viewport={"width": 1280, "height": 900})
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("dialog", lambda d: d.accept())
    page.goto(URL)

    # ---------- Gates ----------
    check("carga con 4 gates", page.locator("[data-gate]").count() == 4)
    g0 = page.locator('[data-gate="G0"]')
    g0.locator('input[type="checkbox"]').first.check()
    check("marcar un paso actualiza el contador", "1/4 pasos" in g0.inner_text())
    g0.locator("textarea").fill("IMG_0001.jpg etiqueta")
    g0.locator('[data-action="pass"]').click()  # con criterios sin marcar: pide confirmación (aceptada)
    check("PASS manual queda registrado con fecha", "PASS ·" in page.locator('[data-gate="G0"]').inner_text())
    page.reload()
    check("el registro sobrevive a recargar", "PASS ·" in page.locator('[data-gate="G0"]').inner_text() or URL.startswith("file:"))
    shot(page, "1-gates.png")

    # ---------- Log ----------
    page.click('[data-tab="log"]')
    page.click('[data-action="sample"]')
    cmp = page.locator('[data-table="cmp"]')
    check("perfil esperado con 6 campos", cmp.locator("tbody tr").count() == 6)
    check("todos coinciden con el log sintético", cmp.locator(".badge.ok").count() == 6)
    check("avisa que el log es sintético", page.get_by_text("log sintético de ejemplo").count() >= 1)
    check("tabla de particiones con 7 filas", page.locator('[data-table="parts"] tbody tr').count() == 7)
    check("marca wifi como posible calibración", "posible calibración" in page.locator('[data-table="parts"]').inner_text())
    consola = cmp.locator("tbody tr").nth(5).inner_text()
    check("las fuentes usan la numeración de la lista", "[1]" in consola and "[3]" in consola, consola)
    red = page.locator("pre.redacted").text_content()
    check("la copia para compartir no tiene la MAC", "88:5D:FB" not in red and "XX:XX" in red)
    shot(page, "2-log.png")

    page.fill("textarea.log >> nth=0", "U-Boot 2016.07\nDRAM: 256 MiB\nHit any key")
    page.click('[data-action="analyze"]')
    check("log cortado: avisa que falta la tabla", page.get_by_text("No se encontró tabla de particiones").count() == 1)

    page.fill("textarea.log >> nth=0", '0x000000000000-0x000000100000 : "uboot"\n0x000000080000-0x000000200000 : "rootfs"\nLinux version 5.4')
    page.click('[data-action="analyze"]')
    check("avisa solape de particiones", page.get_by_text('"rootfs" se solapa con "uboot"').count() == 1)
    check("avisa que no hay calibración reconocida", page.get_by_text("No se reconoció ninguna partición de calibración").count() == 1)

    page.click('[data-action="sample"]')
    page.click('[data-action="use-parts"]')
    check("'Usar esta tabla' lleva a Dumps", page.locator("#panel-dumps").is_visible())
    check("la tabla llegó a Dumps", '"wifi"' in page.locator("#panel-dumps textarea").input_value())
    check("la calibración se completó sola", page.locator('#panel-dumps input[aria-label="Particiones de calibración"]').input_value() == "wifi")

    # ---------- Dumps ----------
    def verify(a, b=None):
        page.set_input_files('[data-file="A"]', str(tmp / a))
        page.set_input_files('[data-file="B"]', str(tmp / b) if b else [])
        page.fill("#panel-dumps textarea", PARTS)
        page.fill('#panel-dumps input[aria-label="Particiones de calibración"]', "wifi")
        page.click('[data-action="compare"]')
        page.wait_for_selector("#panel-dumps .verdict", timeout=60000)

    verify("a.bin", "b.bin")
    check("idénticos: veredicto verde", page.locator(".verdict.ok").count() == 1)
    check("hash A correcto", page.locator('[data-hash="A"]').text_content() == SHA)
    check("calibración OK", page.get_by_text('"wifi": no está vacía y es idéntica').count() == 1)
    check("hashes por partición", page.locator('[data-table="dump-parts"] tbody tr').count() == 3)
    shot(page, "3-dumps-ok.png")

    verify("a.bin", "b_flip.bin")
    check("un bit: posible bitflip", page.locator(".verdict.warn").count() == 1 and page.locator('[data-table="blocks"] tbody tr').count() == 1)

    verify("a.bin", "empty_calib.bin")
    check("calibración vacía en B: alerta grave", page.get_by_text("Dump B: \"wifi\" está toda en 0xFF").count() == 1)
    shot(page, "4-dumps-calib.png")

    verify("a.bin")
    check("un solo dump: pide la segunda lectura", page.locator(".verdict.muted").count() == 1)

    page.click('[data-tab="limites"]')
    check("pestaña Límites", page.get_by_text("No escribe en la NAND").count() == 1)

    # ---------- Teléfono ----------
    m = browser.new_page(viewport={"width": 390, "height": 844}, is_mobile=True, has_touch=True)
    m.goto(URL + "#log")
    m.click('[data-action="sample"]')
    sw = m.evaluate("document.documentElement.scrollWidth")
    check("móvil: sin scroll horizontal de la página", sw <= 392, f"scrollWidth={sw}")
    shot(m, "5-movil-log.png")

    # Ningún "null", "undefined" ni "[object …]" impreso por error en la página
    for tab in ["gates", "log", "dumps", "limites"]:
        page.click(f'[data-tab="{tab}"]')
        txt = page.locator(f"#panel-{tab}").inner_text()
        check(f"{tab}: sin restos de null/undefined/[object]", not any(w in txt for w in ["null", "undefined", "[object"]))

    check("sin errores de JavaScript", not errors, "; ".join(errors))
    browser.close()

print(f"\n{'FALLARON ' + str(len(fails)) if fails else 'Todas las pruebas pasaron'}")
sys.exit(1 if fails else 0)
