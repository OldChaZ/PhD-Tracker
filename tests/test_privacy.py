"""Privacy regression checks. All examples are synthetic and run locally."""

import http.client
import sys
import threading
import unittest
from pathlib import Path
from xml.etree import ElementTree

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "tools"))
import package_release as release
import serve
from check_privacy import check_privacy, check_text


class ReleaseTests(unittest.TestCase):
    def test_indicators_fail_without_printing_the_match(self):
        examples = [
            "reader" + "@example.org",
            "/" + "Users" + "/reader/project",
            "C:" + "\\Users" + "\\reader\\project",
            ".".join(["192", "0", "2", "5"]),
            "2001:db8" + "::1",
            "-----BEGIN " + "PRIVATE KEY-----",
            "ghp_" + "x" * 36,
            "client_secret" + ' = "example"',
            "DEVELOPMENT_TEAM" + " = TESTTEAM00;",
            '{"version":1,' + '"name":"Example","projects":[]}',
        ]
        for index, example in enumerate(examples):
            with self.subTest(index=index):
                with self.assertRaises(ValueError) as result:
                    check_text("sample.pbxproj", example.encode())
                self.assertNotIn(example, str(result.exception))
        check_text("guide", b"http://127.0.0.1:8765/")

    def test_changed_screenshot_requires_review(self):
        source = release.source_files()
        source["docs/images/reading.png"] += b"new metadata"
        with self.assertRaisesRegex(ValueError, "metadata"):
            check_privacy(source)

    def test_app_files_and_permissions(self):
        html = release.contents("index.html").decode()
        for directive in ("default-src 'none'", "connect-src 'none'", "script-src 'self'",
                          "form-action 'none'", "base-uri 'none'", "no-referrer"):
            self.assertIn(directive, html[:html.index("<script")])
        manifest = ElementTree.fromstring(release.contents("android/app/src/main/AndroidManifest.xml"))
        attr = "{http://schemas.android.com/apk/res/android}"
        self.assertEqual({item.get(attr + "name") for item in manifest
                          if item.tag.startswith("uses-permission")},
                         {"android.permission.POST_NOTIFICATIONS", "android.permission.RECEIVE_BOOT_COMPLETED"})
        self.assertEqual(manifest.find("application").get(attr + "allowBackup"), "false")
        self.assertNotIn(b"NSLocation", release.contents("ios/PhDTracker/Info.plist"))
        self.assertEqual(serve.HOST, "127.0.0.1")


class PreviewTests(unittest.TestCase):
    def test_local_server(self):
        with serve.ThreadingHTTPServer((serve.HOST, 0), serve.TrackerHandler) as server:
            worker = threading.Thread(target=server.serve_forever, daemon=True)
            worker.start()

            def get(path, **headers):
                client = http.client.HTTPConnection(serve.HOST, server.server_port, timeout=5)
                try:
                    client.request("GET", path, headers=headers)
                    response = client.getresponse()
                    return response.status, response.headers, response.read()
                finally:
                    client.close()

            try:
                status, headers, page = get("/")
                self.assertEqual(status, 200)
                self.assertEqual(page, release.contents("index.html"))
                self.assertEqual(headers["Referrer-Policy"], "no-referrer")
                self.assertEqual(headers["X-Frame-Options"], "DENY")
                self.assertIn("geolocation=()", headers["Permissions-Policy"])
                self.assertNotIn("Python", headers["Server"])
                self.assertEqual(get("/", Host="example.invalid")[0], 400)
                for path in ("/.git/config", "/.env", "/backup.json", "/dist/SHA256SUMS", "/tools/serve.py"):
                    self.assertEqual(get(path)[0], 404)
            finally:
                server.shutdown()
                worker.join()
