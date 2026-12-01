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
- A manually created chart account is shared with the same company's existing
  fiscal years. Automatic numbering considers every year. An explicit number
  already present in another year is refused with the year and account name;
  existing names are not overwritten. Parent IDs are mapped by code, other
  companies stay isolated, and a failed target write rolls back the operation.
  This uses existing tables. SQLite's attached-file limit is checked before
  writing; unusually large year archives receive an explicit refusal. Ordinary
  rollback is tested; power-loss atomicity across multiple WAL files is not
  claimed. Existing account renames and bulk imports retain their own workflows.
- A first page visit resets its scroll position immediately. The former delayed
  reset could undo a wheel/keyboard scroll made in the first200ms. Returning to
  a previously opened page retains the accountant's position. The navigation
  regression and the existing real-Tk wheel test cover these separate paths.
- Reclassifying an uploaded invoice's expense portions no longer creates a
  missing legacy cash settlement or replaces an unchanged inline payment's
  stored rows/book values. Payment edits still update their settlement; changing
  a supplier updates an existing linked settlement. Backfilling old missing
  payments remains an explicit reviewed action. Synthetic regression tests
  reproduce both the missing-entry and already-settled cases.
- The invoice change audit now records before/after values of both expense
  portions and the account used for the portion without VAT, even when the total
  and VAT are unchanged.

Focused checks:
`python -m unittest tests.test_account_print_layout tests.test_uploaded_invoice_editor tests.test_fx_book_cents -v`

Full checks:
`python -m unittest discover -v -s tests -t . -p "test_*.py"`

See [2.9.142 financial scope](RELEASE_2.9.142.md) for the policy, historical-data
boundary and official VAT sources. The installer workflow attaches its exact
package hash and disposable-runner startup/upgrade results. Interactive installed
package workflows, Windows125% scaling and accountant-reviewed month close
remain separate acceptance evidence; build success alone does not certify them.
Each packaged launch requires a fresh window marker. The stopped previous
version's marker cannot satisfy the upgraded package's startup check; cleanup
is restricted to the disposable runner directory and regression-tested.
Upgrade comparisons preserve and hash every original named column, including
amounts, while recording additive columns separately. Removed columns or changed
original values fail the check. The fixture selects Head Office and completes
that version's own normal initialization before its baseline/lock. Existing
startup normalization of older null
branch IDs remains an inherited behavior, not a claim of byte-identical metadata
for all legacy files.
