# Nanza Accounting2.9.143

This version supersedes the unpublished2.9.141/2.9.142 candidates and includes
their Classic layout and owner-approved27November FX/VAT work. The next unique
version distinguishes these fixes from development packages already labelled142.

- Trial Balance and Statement of Account show both currency groups together on
  A4 landscape. Measured columns keep whole monetary values and negative amounts;
  descriptions wrap. The matched USD/LBP acceptance sample drops from two pages
  to one in both English and Arabic. Long statements preserve every transaction
  and repeat the currency/account header on later pages. Excel fits one page wide.
- Purchases opens both cost and supplier accounts directly through Accounts.
  The existing invoice editor has a resizing/scrolling form, fixed Save area and
  full wrapped account number/name captions. This uses the established update API,
  with its existing audit and locking policy; it adds no new correction policy.
- The original invoice total stays fixed while portions are edited. A visible
  Decimal difference blocks mismatched saving. For original111, taxable80 and
  VAT8.80 leave22.20 to reconcile; entering22.20 in the exempt portion gives111.
  No balancing amount is silently placed in a suspense or expense account.
- Preserves the owner's published purchase/discount and payment-approval changes
  from2141c9d/2741c12. The merged callbacks are retested through the real Tk/HTTP
  purchase/editor workflow.

Focused checks:
`python -m unittest tests.test_account_print_layout tests.test_uploaded_invoice_editor tests.test_fx_book_cents -v`

Full checks:
`python -m unittest discover -v -s tests -t . -p "test_*.py"`

See [2.9.142 financial scope](RELEASE_2.9.142.md) for the policy, historical-data
boundary and official VAT sources. The installer workflow attaches its exact
package hash and disposable-runner startup/upgrade results. Interactive installed
package workflows, Windows125% scaling and accountant-reviewed month close
remain separate acceptance evidence; build success alone does not certify them.
