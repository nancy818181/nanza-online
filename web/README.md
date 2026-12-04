# Nanza Online pilot

The browser pilot supports sign-in, company and fiscal-year selection, administrator company creation, and read-only access to the posted trial balance, chart of accounts, sales invoices, and purchase invoices. It uses the existing Nanza Python server and company-year SQLite databases.

From the repository root, start the pilot against a dedicated test data directory:

```sh
python run_web.py --database /path/to/pilot/nanza.db
```

Supply the initial password via the server's secret environment variable `SABER_ADMIN_PASSWORD` when provisioning a fresh database. Open http://127.0.0.1:8080 in a browser. Sign in as an administrator and use **New company** to provision a synthetic company for testing.

For a network test, use a Python host with a persistent volume for the database and company files. Bind the pilot to the intended interface with `--host` and provide trusted certificates with `--tls-cert` and `--tls-key`. Use one server process per data directory. Restrict access to the pilot audience through the host's network controls. Use synthetic data until deployment and desktop-to-web reconciliation have been verified.
