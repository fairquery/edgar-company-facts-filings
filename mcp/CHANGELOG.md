# Changelog (MCP server)

## 1.2.5 - 2026-10-18
- Tool text only (Glama conciseness pass): RETURNS no longer repeats field lists that `outputSchema` defines; BEHAVIOR no longer restates the read-only annotation; edgar_batch_export prices only under COST.
- Fix: edgar_get_filing_document documented `company` as required; it is optional and only needed together with accessionNumber when documentUrl is omitted (ignored when documentUrl is given).
- Disambiguation: edgar_batch_export WHEN / WHEN NOT now say it is for 5+ companies or bulk text excerpts; for 1-4 companies use the free per-company tools (same SEC data). edgar_list_filings / edgar_get_company_facts point to edgar_get_concept_across_companies for many companies.
- No tool names, input or output schemas, limits, behavior or prices changed.
- Version 1.2.4 was used only as a Glama release label; the package skips it.
