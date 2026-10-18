# Changelog (MCP server)

## 1.3.0 - unreleased (preview)
- New free tool `edgar_get_filing_index`: every file of one SEC filing from its EDGAR filing index page (primary document, exhibits, XBRL data files) with SEC document type, description, size and a direct URL for edgar_get_filing_document, plus header facts (form, filing date, acceptance time, period of report, 8-K items, filers). Input: index_url from edgar_list_filings, or company + accessionNumber; optional exact docTypes filter; limit/offset paging. One sec.gov GET, same <=5 req/s throttle and User-Agent.
- edgar_list_filings points to it. `npm run smoke` (offline parser fixture, also in CI) and `npm run test:live` cover it (10-K, EX-21.1 filter, exhibit text, 8-K items, unknown accession).

## 1.2.5 - 2026-10-18
- Tool text only (Glama conciseness pass): RETURNS no longer repeats field lists that `outputSchema` defines; BEHAVIOR no longer restates the read-only annotation; edgar_batch_export prices only under COST.
- Fix: edgar_get_filing_document documented `company` as required; it is optional and only needed together with accessionNumber when documentUrl is omitted (ignored when documentUrl is given).
- Disambiguation: edgar_batch_export WHEN / WHEN NOT now say it is for 5+ companies or bulk text excerpts; for 1-4 companies use the free per-company tools (same SEC data). edgar_list_filings / edgar_get_company_facts point to edgar_get_concept_across_companies for many companies.
- No tool names, input or output schemas, limits, behavior or prices changed.
- Version 1.2.4 was used only as a Glama release label; the package skips it.
