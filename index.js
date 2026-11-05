#!/usr/bin/env node

/**
 * GemsMakers Model Context Protocol (MCP) Server
 * Connects Claude Desktop, Cursor, and Windsurf directly to GemsMakers REST calculation engine.
 * https://gemsmakers.com/developers.php
 */

import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from "@modelcontextprotocol/sdk/types.js";

const API_BASE = "https://gemsmakers.com/api/v1/calculate.php";

async function queryGemsmakers(action, params) {
  const url = new URL(API_BASE);
  url.searchParams.set("action", action);
  for (const [key, val] of Object.entries(params)) {
    if (val !== undefined && val !== null) {
      url.searchParams.set(key, String(val));
    }
  }

  const res = await fetch(url.toString(), {
    headers: { "User-Agent": "GemsMakers-MCP-Server/1.0.0" }
  });
  if (!res.ok) {
    throw new Error(`GemsMakers API error: ${res.status} ${res.statusText}`);
  }
  return await res.json();
}

const server = new Server(
  {
    name: "gemsmakers-mcp-server",
    version: "1.0.0",
  },
  {
    capabilities: {
      tools: {},
    },
  }
);

// Define tool schemas
server.setRequestHandler(ListToolsRequestSchema, async () => {
  return {
    tools: [
      {
        name: "bullion_melt",
        description: "Calculate fine pure precious metal content, troy ounces, and total intrinsic melt value given weight, karat/purity, and spot price.",
        inputSchema: {
          type: "object",
          properties: {
            weight_g: { type: "number", description: "Weight of item in grams" },
            karat: { type: "number", description: "Karat (e.g. 10, 14, 18, 22, 24)" },
            purity_pct: { type: "number", description: "Optional fineness percentage (0-100)" },
            spot_per_oz: { type: "number", description: "Market spot price per troy ounce in USD" },
            metal: { type: "string", enum: ["gold", "silver", "platinum", "palladium"], description: "Precious metal type" }
          },
          required: ["weight_g", "spot_per_oz"]
        }
      },
      {
        name: "specific_gravity",
        description: "Compute Archimedean specific gravity from dry and submerged weights, displacement volume, and identify matching precious metal alloys.",
        inputSchema: {
          type: "object",
          properties: {
            weight_air: { type: "number", description: "Dry weight in air (grams)" },
            weight_water: { type: "number", description: "Submerged weight in water (grams)" }
          },
          required: ["weight_air", "weight_water"]
        }
      },
      {
        name: "watch_beat_math",
        description: "Calculate mechanical watch movement escapement frequency in Hertz, ticks per second, and daily rate deviation.",
        inputSchema: {
          type: "object",
          properties: {
            bph: { type: "number", description: "Vibrations per hour (e.g. 18000, 21600, 28800, 36000)" },
            lift_angle: { type: "number", description: "Balance wheel lift angle in degrees (default 52)" },
            rate_sec_day: { type: "number", description: "Daily rate deviation in seconds/day" }
          },
          required: ["bph"]
        }
      },
      {
        name: "beam_deflection",
        description: "Calculate Euler-Bernoulli elastic beam maximum center deflection, deflection limit ratio (L/d), and maximum bending moment.",
        inputSchema: {
          type: "object",
          properties: {
            load_n: { type: "number", description: "Total uniformly distributed load in Newtons" },
            length_m: { type: "number", description: "Clear beam span in meters" },
            elasticity_gpa: { type: "number", description: "Modulus of elasticity in GPa (e.g. 200 for structural steel)" },
            inertia_cm4: { type: "number", description: "Second moment of area Ix in cm^4" }
          },
          required: ["load_n", "length_m", "elasticity_gpa", "inertia_cm4"]
        }
      },
      {
        name: "fossil_age_overlap",
        description: "Calculate chronostratigraphic Concurrent Range Zone overlap duration in millions of years across 2 or more index fossil taxa.",
        inputSchema: {
          type: "object",
          properties: {
            taxa: { type: "string", description: "Comma-separated index fossil names (e.g. 'Scaphites,Belemnitella' or 'Paradoxides,Olenellus')" }
          },
          required: ["taxa"]
        }
      }
    ]
  };
});

// Execute tool requests
server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;
  try {
    const result = await queryGemsmakers(name, args || {});
    return {
      content: [
        {
          type: "text",
          text: JSON.stringify(result, null, 2),
        },
      ],
    };
  } catch (error) {
    return {
      isError: true,
      content: [
        {
          type: "text",
          text: `Error executing ${name}: ${error.message}`,
        },
      ],
    };
  }
});

async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error("GemsMakers MCP Server running on stdio");
}

main().catch((err) => {
  console.error("Fatal error:", err);
  process.exit(1);
});
