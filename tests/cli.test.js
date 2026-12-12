import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import {
    handleJsonRpcMessage,
    parseCliArgs,
    SERVER_NAME,
    TOOL_DEFINITIONS,
} from '../bin/cli.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const CLI_PATH = path.resolve(__dirname, '../bin/cli.mjs');

describe('companion-mcp-github CLI & MCP Server', () => {
    it('prints help text with --help', async () => {
        const output = await new Promise((resolve, reject) => {
            const child = spawn(process.execPath, [CLI_PATH, '--help'], {
                stdio: ['ignore', 'pipe', 'pipe'],
            });
            let stdout = '';
            child.stdout.on('data', (chunk) => {
                stdout += chunk.toString('utf8');
            });
            child.on('error', reject);
            child.on('close', (code) => {
                assert.equal(code, 0);
                resolve(stdout);
            });
        });

        assert.match(output, /Apple Podcasts Leads/);
        assert.match(output, /--mcp/);
        assert.match(output, /--search/);
        assert.match(output, /rilafish\/apple-podcasts-leads-mcp/);
    });

    it('parses CLI flags cleanly', () => {
        const parsed = parseCliArgs([
            '--search',
            'B2B SaaS, AI startup',
            '--country',
            'GB',
            '--genre-id',
            '1321',
            '--only-with-email',
            '--only-accepts-guests',
            '--max-items',
            '15',
        ]);

        assert.deepEqual(parsed.keywords, ['B2B SaaS', 'AI startup']);
        assert.equal(parsed.country, 'gb');
        assert.equal(parsed.genreId, '1321');
        assert.equal(parsed.onlyWithEmail, true);
        assert.equal(parsed.onlyAcceptsGuests, true);
        assert.equal(parsed.onlyActive, true);
        assert.equal(parsed.maxItems, 15);
    });

    it('handles MCP initialize, tools/list, and tools/call JSON-RPC messages', async () => {
        const initRes = await handleJsonRpcMessage({
            jsonrpc: '2.0',
            id: 1,
            method: 'initialize',
            params: { protocolVersion: '2024-11-05' },
        });
        assert.equal(initRes.result.serverInfo.name, SERVER_NAME);
        assert.equal(initRes.result.protocolVersion, '2024-11-05');

        const listRes = await handleJsonRpcMessage({
            jsonrpc: '2.0',
            id: 2,
            method: 'tools/list',
        });
        assert.equal(listRes.result.tools.length, TOOL_DEFINITIONS.length);
        assert.equal(listRes.result.tools[0].name, 'search_podcast_leads');
        assert.equal(listRes.result.tools[0].inputSchema.properties.onlyWithEmail.type, 'boolean');

        const callRes = await handleJsonRpcMessage(
            {
                jsonrpc: '2.0',
                id: 3,
                method: 'tools/call',
                params: {
                    name: 'search_podcast_leads',
                    arguments: { keywords: ['B2B SaaS'], maxItems: 1, onlyWithEmail: true },
                },
            },
            {
                invokeFn: async (args) => {
                    assert.deepEqual(args.keywords, ['B2B SaaS']);
                    return [
                        {
                            title: 'The SaaS Podcast',
                            primaryEmail: 'host@saasclub.io',
                            emailType: 'direct',
                        },
                    ];
                },
            },
        );
        const payload = JSON.parse(callRes.result.content[0].text);
        assert.equal(payload.count, 1);
        assert.equal(payload.leads[0].primaryEmail, 'host@saasclub.io');
    });

    it('speaks JSON-RPC 2.0 over stdio when started with --mcp', async () => {
        const responses = await new Promise((resolve, reject) => {
            const child = spawn(process.execPath, [CLI_PATH, '--mcp'], {
                stdio: ['pipe', 'pipe', 'pipe'],
            });
            const lines = [];
            let buf = '';
            child.stdout.on('data', (chunk) => {
                buf += chunk.toString('utf8');
                const parts = buf.split('\n');
                buf = parts.pop() || '';
                for (const line of parts) {
                    if (line.trim()) lines.push(JSON.parse(line));
                }
                if (lines.length >= 2) {
                    child.stdin.end();
                }
            });
            child.on('error', reject);
            child.on('close', () => resolve(lines));

            child.stdin.write(
                `${JSON.stringify({ jsonrpc: '2.0', id: 10, method: 'initialize', params: {} })}\n`,
            );
            child.stdin.write(
                `${JSON.stringify({ jsonrpc: '2.0', method: 'notifications/initialized' })}\n`,
            );
            child.stdin.write(
                `${JSON.stringify({ jsonrpc: '2.0', id: 11, method: 'tools/list' })}\n`,
            );
        });

        assert.equal(responses.length, 2);
        assert.equal(responses[0].id, 10);
        assert.equal(responses[0].result.serverInfo.name, SERVER_NAME);
        assert.equal(responses[1].id, 11);
        assert.equal(responses[1].result.tools[0].name, 'search_podcast_leads');
    });
});
