"""Exercise the static register via a temporary loopback HTTP server."""
import json
import shutil
from contextlib import contextmanager
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
rows = json.loads((ROOT / "data/incidents.json").read_text(encoding="utf-8"))["incidents"]


class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


@contextmanager
def server():
    handler = partial(QuietHandler, directory=str(ROOT))
    with ThreadingHTTPServer(("127.0.0.1", 0), handler) as web:
        thread = Thread(target=web.serve_forever, daemon=True)
        thread.start()
        try:
            yield f"http://127.0.0.1:{web.server_port}/"
        finally:
            web.shutdown()
            thread.join()


def check_width(page):
    """The plot can scroll internally on narrow screens, the page should not."""
    page.evaluate("document.fonts.ready")
    width, content = page.evaluate("[innerWidth, document.documentElement.scrollWidth]")
    if content > width + 1:
        items = page.evaluate("""[...document.body.querySelectorAll('*')].filter(n =>
          n.getBoundingClientRect().right > innerWidth + 1 && !n.closest('.year-chart')
        ).slice(0, 12).map(n => [n.tagName, n.id, n.className, n.getBoundingClientRect().right])""")
        raise AssertionError((page.url, width, content, items))


def exercise(page, url):
    errors = []
    page.on("pageerror", lambda err: errors.append(str(err)))
    page.on("response", lambda res: errors.append(res.url) if res.status >= 400 else None)
    page.goto(url)
    page.set_default_timeout(6000)
    get = page.locator
    results = get("#results .record")
    expect(results).to_have_count(len(rows))
    check_width(page)
    for name in ("Bergans", "Active Brands", "Upstairs Stryn"):
        get("#search").fill(name)
        expect(results.filter(has_text="Front Systems AS")).to_have_count(1)
    get("#search").fill("Eviny")
    expect(get("#claim-list article")).to_have_count(1)
    expect(get("#claim-list")).to_contain_text("indikasjoner på datatyveri")
    expect(results).to_have_count(0)
    check_width(page)
    get("#search").fill("Ransomhub")
    expect(get("#claim-list article")).to_have_count(1)
    get("#search").fill("")
    get('[data-metric="confirmed"]').click()
    expect(get("#claims")).to_be_hidden()
    expect(results).to_have_count(sum(r["status"] == "confirmed" for r in rows))
    get('[data-metric="total"]').click()
    get('[data-shortcut="email"]').click()
    expect(results).to_have_count(sum("email" in r["data"]["confirmed"] + r["data"]["possible"] for r in rows))
    get("#more").click()
    get("#evidence").select_option("confirmed")
    expect(results).to_have_count(sum("email" in r["data"]["confirmed"] for r in rows))
    check_width(page)
    get("#reset").click()
    get("#mode-time").click()
    expect(get(".timeline-heading")).to_have_count(len({i["incident_year"] for i in rows}))
    check_width(page)
    get("#mode-list").click()
    get("#search").fill("___no_match___")
    expect(get("#empty")).to_be_visible()
    get("#clear-empty").click()
    get("#search").fill(rows[0]["organization"])
    expect(results.first).to_be_visible()
    get("#results [data-save]").first.click()
    page.reload()
    expect(get("#saved-count")).to_have_text("1")
    get(".saved-link").click()
    expect(get("#saved-list .record")).to_have_count(1)
    get("#saved-list .record-row").click()
    expect(get("#detail-title")).to_be_visible()
    check_width(page)
    get("#detail .check-item input").first.check()
    expect(get("#detail progress")).to_have_js_property("value", 1)
    get("#detail .with-text").click()
    expect(get("#saved-count")).to_have_text("0")
    page.get_by_role("link", name="Register", exact=True).click()
    get("#register .compare-open").click()
    get("#first").select_option(rows[0]["id"])
    get("#second").select_option(rows[1]["id"])
    expect(get(".compare-grid")).to_be_visible()
    assert get("dialog").evaluate("n => n.scrollWidth <= n.clientWidth + 1")
    get("#close-compare").click()
    get('nav a[href="#statistikk"]').click()
    expect(get(".year-bin").first).to_be_visible()
    check_width(page)
    get(".year-bin").last.click()
    year = max(i["incident_year"] for i in rows)
    expect(results).to_have_count(sum(i["incident_year"] == year for i in rows))
    get('nav a[href="#rad"]').click()
    get('[data-advice="password"]').click()
    get("#guide input").first.check()
    expect(get("#guide progress")).to_have_js_property("value", 1)
    check_width(page)
    get('nav a[href="#om"]').click()
    expect(get("#om")).to_be_visible()
    page.keyboard.press("/")
    expect(get("#search")).to_be_focused()
    assert not errors, errors
    print("OK", page.viewport_size, len(rows), "entries")


if __name__ == "__main__":
    with server() as url, sync_playwright() as pw:
        chrome = shutil.which("google-chrome") or shutil.which("google-chrome-stable")
        browser = pw.chromium.launch(executable_path=chrome)
        try:
            for width, height in ((1366, 920), (390, 844), (320, 720)):
                tab = browser.new_page(viewport={"width": width, "height": height})
                exercise(tab, url)
                tab.close()
        finally:
            browser.close()
