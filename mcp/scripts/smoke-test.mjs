/**
 * Smoke test: initialize + tools/list without token; optional --call with APIFY_TOKEN.
 * Never prints APIFY_TOKEN.
 */
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const serverJs = path.join(__dirname, '..', 'dist', 'index.js');
const doCall = process.argv.includes('--call');

async function withClient(env, fn) {
    const transport = new StdioClientTransport({
        command: process.execPath,
        args: [serverJs],
        env,
        stderr: 'pipe',
    });
    const client = new Client({ name: 'fairquery-smoke', version: '1.0.0' });
    await client.connect(transport);
    try {
        return await fn(client);
    } finally {
        await client.close();
    }
}

// Offline: filing index parser on a fixture shaped like an EDGAR {accession}-index.htm page.
{
    const { parseFilingIndex } = await import(path.join(__dirname, '..', 'dist', 'filing-index.js'));
    const html = `<div id="formName"><strong>Form 8-K</strong> - Current report: </div>
<div class="infoHead">Filing Date</div><div class="info">2026-10-02</div>
<div class="infoHead">Items</div><div class="info">Item 2.02: Results of Operations<br />Item 9.01: Financial Statements and Exhibits</div>
<span class="companyName">Tesla, Inc. (Filer) <acronym title="Central Index Key">CIK</acronym>: <a href="/cgi-bin/browse-edgar?CIK=0001318605">0001318605 (see all company filings)</a></span>
<table class="tableFile" summary="Document Format Files"><tr><th>Seq</th></tr>
<tr><td scope="row">1</td><td scope="row">8-K</td><td scope="row"><a href="/ix?doc=/Archives/edgar/data/1318605/000162828026064366/tsla-20261002.htm">tsla-20261002.htm</a> &nbsp;&nbsp;<span style="color: green">iXBRL</span></td><td scope="row">8-K</td><td scope="row">31234</td></tr>
<tr><td scope="row">&nbsp;</td><td scope="row">Complete submission text file</td><td scope="row"><a href="/Archives/edgar/data/1318605/000162828026064366/0001628280-26-064366.txt">0001628280-26-064366.txt</a></td><td scope="row">&nbsp;</td><td scope="row">99</td></tr></table>
<table class="tableFile" summary="Data Files"><tr><td scope="row">3</td><td scope="row">XBRL SCHEMA</td><td scope="row"><a href="/Archives/edgar/data/1318605/000162828026064366/tsla.xsd">tsla.xsd</a></td><td scope="row">EX-101.SCH</td><td scope="row">5</td></tr></table>`;
    const { header, documents } = parseFilingIndex(html);
    const ok = header.form === '8-K' && header.filing_date === '2026-10-02' && header.items.length === 2 && header.filers[0].cik === '0001318605' && header.filers[0].role === 'Filer'
        && documents.length === 3 && documents[0].url === 'https://www.sec.gov/Archives/edgar/data/1318605/000162828026064366/tsla-20261002.htm' && documents[0].inline_xbrl && documents[0].document === 'tsla-20261002.htm'
        && documents[1].seq === null && documents[1].doc_type === null && documents[2].section === 'data' && documents[2].doc_type === 'EX-101.SCH';
    if (!ok) throw new Error('parseFilingIndex fixture: ' + JSON.stringify({ header, documents }));
    console.log('OK parseFilingIndex fixture (header, items, filers, viewer prefix removed, data files)');
}

const baseEnv = { ...process.env };
delete baseEnv.APIFY_TOKEN;

await withClient(baseEnv, async (client) => {
    console.log('OK connect+initialize (no token)');
    const { tools } = await client.listTools();
    console.log('OK tools/list count=', tools.length);
    for (const t of tools) {
        console.log('  tool:', t.name);
    }
    if (!tools.some((t) => t.name === 'edgar_get_filing_index')) throw new Error('expected tool edgar_get_filing_index');
    if (!tools.some((t) => t.name === 'edgar_batch_export')) {
        throw new Error('expected tool edgar_batch_export');
    }
    const noToken = await client.callTool({
        name: 'edgar_batch_export',
        arguments: { companies: ['AAPL'], mode: 'facts' },
    });
    const text = JSON.stringify(noToken);
    if (!text.includes('APIFY_TOKEN_MISSING')) {
        throw new Error('expected APIFY_TOKEN_MISSING without token, got: ' + text.slice(0, 300));
    }
    console.log('OK tool without token -> APIFY_TOKEN_MISSING');
});

if (doCall) {
    if (!process.env.APIFY_TOKEN) {
        console.error('FAIL APIFY_TOKEN not set for --call');
        process.exit(1);
    }
    await withClient({ ...process.env }, async (client) => {
        console.log('OK connect+initialize (with token present, value not logged)');
        const result = await client.callTool({
            name: 'edgar_batch_export',
            arguments: {
                companies: ['AAPL'],
                mode: 'facts',
                metrics: ['Assets'],
                maxFactsPerMetric: 2,
            },
        });
        if (result.isError) {
            throw new Error('tool call failed: ' + JSON.stringify(result).slice(0, 500));
        }
        const content = result.content?.[0];
        const raw = content && content.type === 'text' ? content.text : JSON.stringify(result);
        const parsed0 = JSON.parse(raw); const parsed = Array.isArray(parsed0) ? parsed0 : parsed0.items;
        const n = Array.isArray(parsed) ? parsed.length : 1;
        const types = Array.isArray(parsed)
            ? [...new Set(parsed.map((r) => r.type).filter(Boolean))]
            : [];
        console.log('OK tool call rows=', n, 'types=', types.join(',') || 'n/a');
        if (Array.isArray(parsed) && parsed[0]) {
            console.log('OK first_row_keys=', Object.keys(parsed[0]).slice(0, 12).join(','));
        }
    });
}

console.log('OK done');
