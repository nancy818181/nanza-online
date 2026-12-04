"""Browser entry point for the Nanza accounting pilot."""

import argparse
from pathlib import Path
from urllib.parse import parse_qs, urlencode, urlsplit

import nanza_paths  # noqa: F401
from server import ApiHandler, run_server


ASSET_ROOT = Path(__file__).resolve().parent / "web"
ASSETS = {
    "/": ("index.html", "text/html; charset=utf-8"),
    "/app.css": ("app.css", "text/css; charset=utf-8"),
    "/app.js": ("app.js", "text/javascript; charset=utf-8"),
}


class WebHandler(ApiHandler):
    """Expose the browser pilot's routes on a dedicated listener."""

    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("Referrer-Policy", "no-referrer")
        self.send_header("Content-Security-Policy",
                         "default-src 'none'; script-src 'self'; style-src 'self'; "
                         "connect-src 'self'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'")
        super().end_headers()

    def _json(self, status, body):
        if status >= 500:
            body = {"error": "The server could not complete this request."}
        if status == 200 and urlsplit(self.path).path == "/api/companies":
            body = {"items": [
                {"id": company["id"], "name": company["name"],
                 "years": [{"year": fiscal["year"]} for fiscal in company.get("years", [])]}
                for company in body["items"]
            ]}
        if status == 201 and urlsplit(self.path).path == "/api/companies":
            body = {"company": {"id": body["company"]["id"]}}
        super()._json(status, body)

    def _unavailable(self):
        self.close_connection = True
        self._json(404, {"error": "Page not found"})

    def do_GET(self):
        url = urlsplit(self.path)
        path = url.path
        if path in ASSETS:
            filename, content_type = ASSETS[path]
            data = (ASSET_ROOT / filename).read_bytes()
            self.close_connection = True
            self.send_response(200)
            self.send_header("Content-Type", content_type)
            self.send_header("Content-Length", str(len(data)))
            self.end_headers()
            self.wfile.write(data)
        elif path in {"/health", "/api/companies"}:
            super().do_GET()
        elif path in {"/api/trial-balance", "/api/accounts", "/api/invoices"}:
            company = self.headers.get("X-Company-ID")
            year = self.headers.get("X-Fiscal-Year", "")
            if not company or len(year) != 4 or not year.isascii() or not year.isdecimal() or year == "0000":
                self.close_connection = True
                self._json(400, {"error": "Select a company and fiscal year."})
                return
            query = {}
            if path == "/api/trial-balance":
                query = {"from_date": f"{year}-01-01", "to_date": f"{year}-12-31",
                         "posting_status": "posted"}
            elif path == "/api/invoices":
                kind = parse_qs(url.query).get("kind", [""])[0]
                if kind not in {"sale", "purchase"}:
                    self.close_connection = True
                    self._json(400, {"error": "Select sales or purchases."})
                    return
                query = {"kind": kind}
            self.path = path + "?" + urlencode(query)
            super().do_GET()
        else:
            self._unavailable()

    def do_POST(self):
        if urlsplit(self.path).path in {"/api/login", "/api/logout", "/api/companies"}:
            return super().do_POST()
        self._unavailable()

    do_PUT = do_DELETE = _unavailable


def main():
    parser = argparse.ArgumentParser(description="Run the Nanza Online accounting pilot")
    parser.add_argument("--database", type=Path, required=True)
    parser.add_argument("--host", default="127.0.0.1")
    parser.add_argument("--port", type=int, default=8080)
    parser.add_argument("--tls-cert")
    parser.add_argument("--tls-key")
    args = parser.parse_args()
    args.database.parent.mkdir(parents=True, exist_ok=True)
    run_server(host=args.host, port=args.port, database=str(args.database),
               tls_cert=args.tls_cert, tls_key=args.tls_key, handler_class=WebHandler)


if __name__ == "__main__":
    main()
