"""Open PhD Tracker on this computer only."""

import argparse
import sys
import webbrowser
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
HOST = "127.0.0.1"
PORT = 8765
FILES = {
    "index.html": "text/html; charset=utf-8",
    "styles.css": "text/css; charset=utf-8",
    "app.js": "text/javascript; charset=utf-8",
    "progress.js": "text/javascript; charset=utf-8",
    "workout.js": "text/javascript; charset=utf-8",
    "reminders.js": "text/javascript; charset=utf-8",
    "calendar.js": "text/javascript; charset=utf-8",
    "alerts.js": "text/javascript; charset=utf-8",
    "mobile.js": "text/javascript; charset=utf-8",
    "sw.js": "text/javascript; charset=utf-8",
    "manifest.webmanifest": "application/manifest+json",
    "valley.webp": "image/webp",
    "activities.webp": "image/webp",
    "icon.svg": "image/svg+xml",
    "icon-192.png": "image/png",
    "icon-512.png": "image/png",
}


class TrackerHandler(BaseHTTPRequestHandler):
    def version_string(self):
        return "PhD Tracker"

    def end_headers(self):
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("X-Frame-Options", "DENY")
        self.send_header("Referrer-Policy", "no-referrer")
        self.send_header("Permissions-Policy", "geolocation=(), camera=(), microphone=()")
        self.send_header("Cross-Origin-Resource-Policy", "same-origin")
        self.send_header("Content-Security-Policy", "frame-ancestors 'none'")
        super().end_headers()

    def do_GET(self):
        port = self.server.server_port
        hosts = self.headers.get_all("Host", [])
        if len(hosts) != 1 or hosts[0].lower() not in {f"{HOST}:{port}", f"localhost:{port}"}:
            return self.send_error(400)
        path = self.path.split("?", 1)[0]
        name = "index.html" if path == "/" else path.removeprefix("/")
        source = ROOT / name
        if name not in FILES or source.is_symlink():
            return self.send_error(404)
        try:
            data = source.read_bytes()
        except OSError:
            return self.send_error(404)
        self.send_response(200)
        self.send_header("Content-Type", FILES[name])
        self.send_header("Content-Length", str(len(data)))
        self.send_header("Cache-Control", "no-cache")
        self.end_headers()
        if self.command != "HEAD":
            self.wfile.write(data)

    do_HEAD = do_GET

    def log_message(self, *args):
        pass  # Do not log request URLs or browser addresses.


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--no-browser", action="store_true",
                        help="Start the local server without opening the browser.")
    args = parser.parse_args()
    try:
        server = ThreadingHTTPServer((HOST, PORT), TrackerHandler)
    except OSError as error:
        print(f"Could not start PhD Tracker on port {PORT}. {error}")
        print("If PhD Tracker is already open, use its existing Terminal window.")
        return 1
    with server:
        url = f"http://{HOST}:{PORT}/"
        print(f"\nPhD Tracker is running only on this computer at {url}", flush=True)
        print("Keep this window open. Press Control+C here to stop.\n", flush=True)
        if not args.no_browser:
            webbrowser.open(url)
        server.serve_forever()


if __name__ == "__main__":
    try:
        sys.exit(main())
    except KeyboardInterrupt:
        print("\nPhD Tracker stopped.")
