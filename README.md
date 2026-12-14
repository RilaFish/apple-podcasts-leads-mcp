# Apple Podcasts Leads, Host Emails & Guest Outreach MCP

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](./LICENSE)
[![Apify Actor](https://img.shields.io/badge/Apify-rilafish%2Fapple--podcasts--leads--mcp-purple)](https://apify.com/rilafish/apple-podcasts-leads-mcp)
[![Glama MCP Server](https://glama.ai/mcp/servers/RilaFish/apple-podcasts-leads-mcp/badge)](https://glama.ai/mcp/servers/RilaFish/apple-podcasts-leads-mcp)

Zero-dependency **Model Context Protocol (MCP) Server & CLI Connector Kit** for discovering active Apple Podcasts, extracting verified host/booking emails, analyzing RSS publishing cadence, and qualifying guest-interview & sponsor-ready shows.

Powered by the hosted Apify Actor: **[`rilafish/apple-podcasts-leads-mcp`](https://apify.com/rilafish/apple-podcasts-leads-mcp)**.

![Apple Podcasts Leads and Host Emails MCP Preview](https://rilafish.github.io/assets/previews/apple-podcasts-leads-mcp-preview.png)

---

## Option 1: Hosted Streamable-HTTP MCP (Zero Install — Recommended)

Add to **Cursor**, **Claude**, **Windsurf**, **VS Code**, or any MCP-compatible client:

```json
{
  "mcpServers": {
    "apple-podcasts-leads": {
      "url": "https://mcp.apify.com/?actors=rilafish/apple-podcasts-leads-mcp",
      "headers": {
        "Authorization": "Bearer YOUR_APIFY_TOKEN"
      }
    }
  }
}
```

## Option 2: Local Stdio MCP Server (Zero Dependencies via `npx`)

```json
{
  "mcpServers": {
    "apple-podcasts-leads": {
      "command": "npx",
      "args": ["-y", "github:RilaFish/apple-podcasts-leads-mcp", "--mcp"],
      "env": {
        "APIFY_TOKEN": "YOUR_APIFY_TOKEN"
      }
    }
  }
}
```

## Option 3: CLI Usage (Zero Clone via `npx`)

```bash
export APIFY_TOKEN="YOUR_APIFY_TOKEN"

# Find 10 active B2B SaaS & AI startup podcasts with verified host emails
npx -y github:RilaFish/apple-podcasts-leads-mcp --search "B2B SaaS,AI startup" --only-with-email --max-items 10

# Filter for guest-interview podcasts only
npx -y github:RilaFish/apple-podcasts-leads-mcp --search "SaaS founders" --only-with-email --only-accepts-guests --max-items 10

# Enrich a specific Apple Podcasts URL
npx -y github:RilaFish/apple-podcasts-leads-mcp --apple-url "https://podcasts.apple.com/us/podcast/id916927819"
```

---

## Available MCP Tool: `search_podcast_leads`

| Parameter | Type | Default | Description |
| --- | --- | --- | --- |
| `keywords` | `string[]` | — | Apple Podcasts search queries (auto-deduplicated) |
| `country` | `string` | `"us"` | 2-letter ISO Apple store country code |
| `genreId` | `string` | — | Optional Apple Podcasts numeric genre ID (`1321` Business, `1493` Entrepreneurship, `1318` Technology) |
| `applePodcastUrls` | `string[]` | — | Direct Apple Podcasts URLs or numeric IDs |
| `rssUrls` | `string[]` | — | Direct podcast RSS XML feed URLs |
| `onlyWithEmail` | `boolean` | `true` | Only deliver & pay for leads with an extracted contact email |
| `preferDirectEmailOnly` | `boolean` | `false` | Exclude generic hosting relays (`@anchor.fm`, `noreply@`, `podcast@substack.com`) |
| `onlyActive` | `boolean` | `true` | Exclude podfaded shows older than `activeWithinDays` |
| `activeWithinDays` | `integer` | `90` | Active recency window in days |
| `onlyAcceptsGuests` | `boolean` | `false` | Require guest-interview signals in recent episodes |
| `enrichWebsiteContacts` | `boolean` | `true` | Fast 1-hop homepage lookup for dedicated domains lacking a direct RSS email |
| `maxItems` | `integer` | `10` | Maximum qualified leads to return |

## Pay-Per-Event Pricing

- **$0.004 / qualified lead delivered** (**$4.00 / 1,000 enriched podcast leads**).
- `$0.00` for zero results, filtered-out shows without email (`onlyWithEmail: true`), podfaded shows (`onlyActive: true`), or skipped duplicates (`onlyNew: true`).

## Testing

```bash
npm test
```

## Try Online on Glama

View this server on the [Glama MCP Directory](https://glama.ai/mcp/servers/RilaFish/apple-podcasts-leads-mcp) where you can:

- browse the server's tools and check its quality score
- test the server online using [MCP Inspector](https://glama.ai/mcp/inspector)

## Links & Related B2B MCP Servers

- **GitHub Repository:** <https://github.com/RilaFish/apple-podcasts-leads-mcp>
- **Apify Store Actor:** <https://apify.com/rilafish/apple-podcasts-leads-mcp>
- **Hosted MCP Endpoint:** `https://mcp.apify.com/?actors=rilafish/apple-podcasts-leads-mcp`

### Related B2B MCP Servers & Data Tools

| Product | Pricing | Apify Store | GitHub MCP Repo | Hosted MCP |
| --- | --- | --- | --- | --- |
| **US Federal Contracts & Grants MCP (SAM.gov + Grants.gov)** | `$2.50 / 1K opportunities` | [Apify Store](https://apify.com/rilafish/us-federal-contracts-grants-mcp) | [GitHub](https://github.com/RilaFish/us-federal-contracts-grants-mcp) | `https://mcp.apify.com/?actors=rilafish/us-federal-contracts-grants-mcp` |
| **Apple Podcasts Leads & Host Emails MCP** | `$4.00 / 1K verified leads` | [Apify Store](https://apify.com/rilafish/apple-podcasts-leads-mcp) | [GitHub](https://github.com/RilaFish/apple-podcasts-leads-mcp) | `https://mcp.apify.com/?actors=rilafish/apple-podcasts-leads-mcp` |
| **UK Companies House KYB, Directors & Beneficial Owners MCP** | `$3.00 / 1K enriched companies` | [Apify Store](https://apify.com/rilafish/uk-companies-house-leads-mcp) | [GitHub](https://github.com/RilaFish/uk-companies-house-leads-mcp) | `https://mcp.apify.com/?actors=rilafish/uk-companies-house-leads-mcp` |
| **Shopify App Store Scraper — Pricing, Emails & Reviews MCP** | `$3.50 / 1K records` | [Apify Store](https://apify.com/rilafish/shopify-app-store-leads-mcp) | [GitHub](https://github.com/RilaFish/shopify-app-store-leads-mcp) | `https://mcp.apify.com/?actors=rilafish/shopify-app-store-leads-mcp` |
| **Academic Research, PubMed, arXiv & OpenAlex Papers MCP** | `$2.00 / 1K papers` | [Apify Store](https://apify.com/rilafish/academic-research-papers-mcp) | [GitHub](https://github.com/RilaFish/academic-research-papers-mcp) | `https://mcp.apify.com/?actors=rilafish/academic-research-papers-mcp` |
| **Google Patents & Prior-Art Claims MCP** | `$5.00 / 1K patents` | [Apify Store](https://apify.com/rilafish/google-patents-prior-art-mcp) | [GitHub](https://github.com/RilaFish/google-patents-prior-art-mcp) | `https://mcp.apify.com/?actors=rilafish/google-patents-prior-art-mcp` |
| **SEC Form D Startup Funding & VC Deal Leads MCP** | `$4.00 / 1K filings` | [Apify Store](https://apify.com/rilafish/sec-form-d-funding-leads-mcp) | [GitHub](https://github.com/RilaFish/sec-form-d-funding-leads-mcp) | `https://mcp.apify.com/?tools=rilafish/sec-form-d-funding-leads-mcp` |

Explore all 7 RilaFish MCP servers and the interactive 1-click MCP config generator at **[rilafish.github.io](https://rilafish.github.io/)**.
