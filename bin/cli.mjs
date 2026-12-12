#!/usr/bin/env node
/**
 * Apple Podcasts Leads, Host Emails & Guest Outreach CLI + Stdio MCP Server.
 *
 * Zero-dependency Node.js ESM wrapper around the hosted Apify Actor:
 * https://apify.com/rilafish/apple-podcasts-leads-mcp
 *
 * Usage:
 *   node bin/cli.mjs --help
 *   node bin/cli.mjs --mcp
 *   APIFY_TOKEN="YOUR_APIFY_TOKEN" node bin/cli.mjs --search "B2B SaaS,AI startup" --only-with-email --max-items 5
 */

import readline from 'node:readline';
import { pathToFileURL } from 'node:url';

export const SERVER_NAME = 'apple-podcasts-leads-mcp';
export const SERVER_VERSION = '1.0.0';
export const DEFAULT_PROTOCOL_VERSION = '2024-11-05';
export const DEFAULT_ACTOR_ID = 'rilafish~apple-podcasts-leads-mcp';
export const APIFY_BASE_URL = 'https://api.apify.com/v2';

export const TOOL_DEFINITIONS = [
    {
        name: 'search_podcast_leads',
        description:
            'Discover active Apple Podcasts by niche keywords, Apple Podcasts URLs/IDs, or RSS feed URLs. Extracts verified host & booking emails (distinguishing direct emails from generic hosting relays), 1-hop website contact & social links, publishing cadence, guest-interview signals, and sponsor presence.',
        inputSchema: {
            type: 'object',
            properties: {
                keywords: {
                    type: 'array',
                    items: { type: 'string' },
                    description: 'Niche keywords to search in Apple Podcasts (e.g. ["B2B SaaS", "AI startup"]).',
                },
                country: {
                    type: 'string',
                    default: 'us',
                    description: '2-letter ISO Apple Podcasts store country code (e.g. "us", "gb", "ca", "au").',
                },
                genreId: {
                    type: 'string',
                    description: 'Optional Apple Podcasts numeric genre ID (e.g. "1321" Business, "1493" Entrepreneurship, "1318" Technology).',
                },
                applePodcastUrls: {
                    type: 'array',
                    items: { type: 'string' },
                    description: 'Specific Apple Podcasts URLs or numeric collection IDs to look up.',
                },
                rssUrls: {
                    type: 'array',
                    items: { type: 'string' },
                    description: 'Direct podcast XML RSS feed URLs to enrich.',
                },
                onlyWithEmail: {
                    type: 'boolean',
                    default: true,
                    description: 'When true, return and bill ONLY podcasts with an extracted contact email.',
                },
                preferDirectEmailOnly: {
                    type: 'boolean',
                    default: false,
                    description: 'When true with onlyWithEmail, exclude generic hosting relay emails (e.g. @anchor.fm).',
                },
                onlyActive: {
                    type: 'boolean',
                    default: true,
                    description: 'Exclude podfaded/inactive podcasts older than activeWithinDays.',
                },
                activeWithinDays: {
                    type: 'integer',
                    minimum: 1,
                    maximum: 3650,
                    default: 90,
                    description: 'Maximum days since the latest episode to consider a show active.',
                },
                onlyAcceptsGuests: {
                    type: 'boolean',
                    default: false,
                    description: 'When true, return only podcasts matching guest-interview patterns.',
                },
                minEpisodeCount: {
                    type: 'integer',
                    minimum: 0,
                    maximum: 10000,
                    default: 0,
                    description: 'Minimum number of published episodes required.',
                },
                language: {
                    type: 'string',
                    description: 'Optional ISO language prefix filter (e.g. "en", "es", "de").',
                },
                enrichWebsiteContacts: {
                    type: 'boolean',
                    default: true,
                    description: 'When true, perform a fast 1-hop homepage lookup for dedicated podcast websites lacking a direct RSS email.',
                },
                maxItems: {
                    type: 'integer',
                    minimum: 1,
                    maximum: 2000,
                    default: 10,
                    description: 'Maximum qualified podcast leads to return.',
                },
                onlyNew: {
                    type: 'boolean',
                    default: false,
                    description: 'Skip podcasts already delivered in prior runs stored in stateStoreName.',
                },
                stateStoreName: {
                    type: 'string',
                    default: 'apple-podcasts-leads-state',
                    description: 'Named Apify Key-Value Store for incremental deduplication.',
                },
            },
        },
    },
];

export function printHelp(stream = process.stdout) {
    stream.write(`Apple Podcasts Leads, Host Emails & Guest Outreach CLI / MCP Server v${SERVER_VERSION}
Hosted Apify Actor: https://apify.com/rilafish/apple-podcasts-leads-mcp

Usage:
  podcast-leads-mcp --mcp                       Start JSON-RPC 2.0 MCP server over stdio
  podcast-leads-mcp --search "<k1,k2>" [opts]   Run a live search via Apify Cloud API
  podcast-leads-mcp --help                      Show this help message

Search Options:
  --search <terms>          Comma-separated search keywords (repeatable)
  --apple-url <url|id>      Apple Podcasts URL or numeric collection ID (repeatable)
  --rss-url <url>           Direct podcast RSS feed URL (repeatable)
  --country <code>          2-letter Apple Store country code (default: us)
  --genre-id <id>           Optional Apple Podcasts genre ID (e.g. 1321, 1493, 1318)
  --max-items <n>           Maximum qualified leads to return (default: 10)
  --only-with-email         Return only podcasts with a verified contact email
  --direct-email-only       Exclude generic platform relay emails (@anchor.fm, noreply@)
  --include-inactive        Include podfaded/inactive shows (default: active only)
  --only-accepts-guests     Keep only guest-interview podcasts
  --actor-id <id>           Override Apify Actor ID (default: ${DEFAULT_ACTOR_ID})

Environment:
  APIFY_TOKEN               Required for --search and MCP tool execution
  APIFY_ACTOR_ID            Optional override for Apify Actor ID
`);
}

export function parseCliArgs(argv) {
    const opts = {
        help: false,
        mcp: false,
        keywords: [],
        applePodcastUrls: [],
        rssUrls: [],
        country: 'us',
        genreId: '',
        maxItems: 10,
        onlyWithEmail: false,
        preferDirectEmailOnly: false,
        onlyActive: true,
        onlyAcceptsGuests: false,
        actorId: process.env.APIFY_ACTOR_ID || DEFAULT_ACTOR_ID,
    };

    for (let i = 0; i < argv.length; i += 1) {
        const arg = argv[i];
        if (arg === '--help' || arg === '-h') {
            opts.help = true;
        } else if (arg === '--mcp') {
            opts.mcp = true;
        } else if (arg === '--search' && argv[i + 1]) {
            const parts = argv[++i]
                .split(',')
                .map((s) => s.trim())
                .filter(Boolean);
            opts.keywords.push(...parts);
        } else if (arg === '--apple-url' && argv[i + 1]) {
            opts.applePodcastUrls.push(argv[++i].trim());
        } else if (arg === '--rss-url' && argv[i + 1]) {
            opts.rssUrls.push(argv[++i].trim());
        } else if (arg === '--country' && argv[i + 1]) {
            opts.country = argv[++i].trim().toLowerCase();
        } else if (arg === '--genre-id' && argv[i + 1]) {
            opts.genreId = argv[++i].trim();
        } else if (arg === '--max-items' && argv[i + 1]) {
            opts.maxItems = Math.max(1, Number.parseInt(argv[++i], 10) || 10);
        } else if (arg === '--only-with-email') {
            opts.onlyWithEmail = true;
        } else if (arg === '--direct-email-only') {
            opts.preferDirectEmailOnly = true;
            opts.onlyWithEmail = true;
        } else if (arg === '--include-inactive') {
            opts.onlyActive = false;
        } else if (arg === '--only-accepts-guests') {
            opts.onlyAcceptsGuests = true;
        } else if (arg === '--actor-id' && argv[i + 1]) {
            opts.actorId = argv[++i].trim();
        }
    }

    return opts;
}

export async function invokeApifyActor(actorInput, { token = process.env.APIFY_TOKEN, actorId = DEFAULT_ACTOR_ID, fetchImpl = fetch } = {}) {
    if (!token) {
        throw new Error('APIFY_TOKEN environment variable is required to call the hosted Apify Actor.');
    }

    const endpoint = `${APIFY_BASE_URL}/acts/${encodeURIComponent(actorId)}/run-sync-get-dataset-items?format=json&clean=true`;
    const res = await fetchImpl(endpoint, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(actorInput),
    });

    if (!res.ok) {
        const bodyText = await res.text().catch(() => '');
        throw new Error(`Apify API error HTTP ${res.status}: ${bodyText.slice(0, 300)}`);
    }

    const items = await res.json();
    return Array.isArray(items) ? items : [];
}

export async function handleJsonRpcMessage(msg, { invokeFn = invokeApifyActor } = {}) {
    if (!msg || typeof msg !== 'object') {
        return {
            jsonrpc: '2.0',
            id: null,
            error: { code: -32600, message: 'Invalid Request' },
        };
    }

    const { id, method, params = {} } = msg;

    // Notifications (no id) do not receive a JSON-RPC response
    if (id === undefined || id === null) {
        if (method === 'notifications/initialized' || method === 'notifications/cancelled') {
            return null;
        }
    }

    if (method === 'initialize') {
        return {
            jsonrpc: '2.0',
            id,
            result: {
                protocolVersion: params?.protocolVersion || DEFAULT_PROTOCOL_VERSION,
                capabilities: {
                    tools: {},
                },
                serverInfo: {
                    name: SERVER_NAME,
                    version: SERVER_VERSION,
                },
            },
        };
    }

    if (method === 'ping') {
        return { jsonrpc: '2.0', id, result: {} };
    }

    if (method === 'tools/list') {
        return {
            jsonrpc: '2.0',
            id,
            result: {
                tools: TOOL_DEFINITIONS,
            },
        };
    }

    if (method === 'tools/call') {
        const toolName = params?.name;
        const toolArgs = params?.arguments || {};

        if (toolName !== 'search_podcast_leads') {
            return {
                jsonrpc: '2.0',
                id,
                error: { code: -32602, message: `Unknown tool: ${toolName}` },
            };
        }

        try {
            const items = await invokeFn(toolArgs);
            return {
                jsonrpc: '2.0',
                id,
                result: {
                    content: [
                        {
                            type: 'text',
                            text: JSON.stringify(
                                {
                                    count: items.length,
                                    leads: items,
                                },
                                null,
                                2,
                            ),
                        },
                    ],
                },
            };
        } catch (err) {
            return {
                jsonrpc: '2.0',
                id,
                result: {
                    isError: true,
                    content: [
                        {
                            type: 'text',
                            text: `Error executing search_podcast_leads: ${err.message}`,
                        },
                    ],
                },
            };
        }
    }

    return {
        jsonrpc: '2.0',
        id: id ?? null,
        error: { code: -32601, message: `Method not found: ${method}` },
    };
}

function startStdioMcpServer() {
    const rl = readline.createInterface({
        input: process.stdin,
        terminal: false,
    });

    rl.on('line', async (line) => {
        const trimmed = line.trim();
        if (!trimmed) return;

        let parsed;
        try {
            parsed = JSON.parse(trimmed);
        } catch {
            process.stdout.write(
                `${JSON.stringify({
                    jsonrpc: '2.0',
                    id: null,
                    error: { code: -32700, message: 'Parse error' },
                })}\n`,
            );
            return;
        }

        const response = await handleJsonRpcMessage(parsed);
        if (response !== null) {
            process.stdout.write(`${JSON.stringify(response)}\n`);
        }
    });
}

async function main() {
    const opts = parseCliArgs(process.argv.slice(2));

    if (opts.help || (!opts.mcp && opts.keywords.length === 0 && opts.applePodcastUrls.length === 0 && opts.rssUrls.length === 0)) {
        printHelp(process.stdout);
        process.exit(0);
    }

    if (opts.mcp) {
        startStdioMcpServer();
        return;
    }

    const actorInput = {
        keywords: opts.keywords,
        applePodcastUrls: opts.applePodcastUrls,
        rssUrls: opts.rssUrls,
        country: opts.country,
        genreId: opts.genreId || undefined,
        onlyWithEmail: opts.onlyWithEmail,
        preferDirectEmailOnly: opts.preferDirectEmailOnly,
        onlyActive: opts.onlyActive,
        onlyAcceptsGuests: opts.onlyAcceptsGuests,
        maxItems: opts.maxItems,
    };

    try {
        const items = await invokeApifyActor(actorInput, { actorId: opts.actorId });
        process.stdout.write(`${JSON.stringify(items, null, 2)}\n`);
    } catch (err) {
        process.stderr.write(`Error: ${err.message}\n`);
        process.exit(1);
    }
}

const isMain =
    typeof process !== 'undefined' &&
    Boolean(process.argv[1]) &&
    import.meta.url === pathToFileURL(process.argv[1]).href;

if (isMain) {
    await main();
}
