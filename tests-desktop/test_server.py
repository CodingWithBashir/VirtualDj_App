"""Tests for the NEXDJ desktop launcher's embedded UI server (stdlib only).

Run: python3 -m unittest discover -s tests-desktop -t .
These verify the exact serving behavior the desktop shell depends on:
index serving, SPA fallback for history-mode routes, correct MIME types,
404 for missing assets, and localhost-only binding.
"""
import os
import sys
import tempfile
import unittest
import urllib.request
from pathlib import Path

REPO = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(REPO / "desktop"))
import nexdj_launcher as L  # noqa: E402


class UiServerTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.root = Path(tempfile.mkdtemp(prefix="nexdj-ui-"))
        (cls.root / "assets").mkdir()
        (cls.root / "index.html").write_text(
            "<!doctype html><title>NEXDJ</title><div id=\"app\"></div>"
        )
        (cls.root / "assets" / "app.js").write_text("console.log('nexdj')")
        cls.server, cls.url = L.start_server(cls.root)

    @classmethod
    def tearDownClass(cls):
        cls.server.shutdown()

    def get(self, path):
        with urllib.request.urlopen(self.url.rstrip("/") + path, timeout=5) as r:
            return r.status, r.headers.get("Content-Type", ""), r.read().decode()

    def test_serves_index_at_root(self):
        status, ctype, body = self.get("/")
        self.assertEqual(status, 200)
        self.assertIn("text/html", ctype)
        self.assertIn('id="app"', body)

    def test_spa_fallback_for_history_routes(self):
        status, ctype, body = self.get("/performance/two-deck")
        self.assertEqual(status, 200)
        self.assertIn("text/html", ctype)
        self.assertIn('id="app"', body)

    def test_missing_asset_returns_404(self):
        with self.assertRaises(urllib.error.HTTPError) as ctx:
            self.get("/assets/missing.js")
        self.assertEqual(ctx.exception.code, 404)

    def test_js_mime_type(self):
        status, ctype, _ = self.get("/assets/app.js")
        self.assertEqual(status, 200)
        self.assertEqual(ctype, "text/javascript")

    def test_binds_localhost_only(self):
        self.assertEqual(self.server.server_address[0], "127.0.0.1")
        self.assertGreater(self.server.server_address[1], 0)

    def test_dist_root_resolution_prefers_repo_layout(self):
        # In the repo, desktop/../dist exists after `npm run build`.
        root = L.resolve_dist_root()
        self.assertTrue((root / "index.html").is_file())


if __name__ == "__main__":
    unittest.main()
