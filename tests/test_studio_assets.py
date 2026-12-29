"""Offline Studio resources must also be present in an installed wheel."""
import re
import unittest

from jiuliu_agent_flow.studio import ASSETS, HERE


class StudioAssetsTests(unittest.TestCase):
    def test_local_asset_graph(self):
        html = (HERE / ASSETS["/"][0]).read_text(encoding="utf-8")
        linked = set(re.findall(r'(?:href|src)="(/[^"]+)"', html))
        self.assertTrue({"/graph.css", "/app.css", "/orbit.css", "/cabin.css", "/app.js"} <= linked)
        for path in linked:
            self.assertIn(path, ASSETS)
        js = (HERE / "app.js").read_text(encoding="utf-8")
        modules = set(re.findall(r"""from ['"]\./([^'"]+)['"]""", js))
        self.assertTrue({"orbit.js", "graph.js", "cabin.js"} <= modules)
        for module in modules:
            self.assertEqual(ASSETS["/" + module], (module, "text/javascript"))

    def test_orbit_keeps_one_accessible_workspace(self):
        html = (HERE / "index.html").read_text(encoding="utf8")
        for key in ("scene", "orbitOutput", "content", "panelTitle", "fold", "nav"):
            self.assertEqual(html.count(f'id="{key}"'), 1, key)
        self.assertIn('aria-keyshortcuts="Escape"', html)
        self.assertIn('aria-labelledby="panelTitle"', html)

    def test_assets_available_from_distribution(self):
        for path, (file, kind) in ASSETS.items():
            with self.subTest(path=path):
                self.assertTrue((HERE / file).read_bytes())
                if path.endswith(".css"):
                    self.assertEqual(kind, "text/css")

    def test_interactive_orbit_is_bundled_for_offline_use(self):
        js = (HERE / "orbit.js").read_text(encoding="utf8")
        for name in ("stellar.js", "nebula-motion.js", "life.js"):
            self.assertIn("./" + name, js)
            self.assertEqual(ASSETS["/" + name], (name, "text/javascript"))
            visual = (HERE / name).read_text(encoding="utf8")
            self.assertNotRegex(visual, r"https?://|\bfetch\s*\(")
        self.assertEqual(ASSETS["/sky.webp"], ("sky.webp", "image/webp"))
        self.assertEqual((HERE / "sky.webp").read_bytes()[8:12], b"WEBP")
        self.assertIn("url(sky.webp)", (HERE / "orbit.css").read_text(encoding="utf8"))

    def test_public_credits_are_opt_in(self):
        html = (HERE / "index.html").read_text(encoding="utf8")
        self.assertIn("© 2026 玖陆智能科技（内蒙古）有限公司", html)
        self.assertIn("Apache-2.0", html)
        urls = re.findall(r'<a href="([^"]+)" target="_blank" rel="noopener noreferrer">', html)
        prefix = "https://github.com/jiuliuaiceo-spec/"
        for name in ("living-os", "jiuliu-knowledge-community", "jiuliu-agent-flow-community"):
            self.assertIn(prefix+name, urls)
        self.assertNotRegex(html, r'<(?:link|script|img)[^>]+(?:src|href)="https?://')
