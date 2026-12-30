import { Hono } from "npm:hono";
import { cors } from "npm:hono/cors";
import { logger } from "npm:hono/logger";
import { createClient } from "npm:@supabase/supabase-js@2";
import * as kv from "./kv_store.tsx";
import {
  catalogComponents,
  compatibilityRules,
  performanceWeights,
  scoringBenchmarks,
  powerEstimationRules,
  templates,
  nodeConnectionMap,
} from "./seed_data.tsx";

const app = new Hono();

// ── Supabase client for Storage ──
const supabase = createClient(
  Deno.env.get("SUPABASE_URL")!,
  Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
);

const BUCKET_NAME = "make-6a3a96ed-product-images";

// Idempotently create bucket on startup
(async () => {
  try {
    const { data: buckets } = await supabase.storage.listBuckets();
    const bucketExists = buckets?.some((bucket: any) => bucket.name === BUCKET_NAME);
    if (!bucketExists) {
      const { error } = await supabase.storage.createBucket(BUCKET_NAME, { public: false });
      if (error) console.log("Bucket creation error:", error);
      else console.log(`Bucket '${BUCKET_NAME}' created.`);
    } else {
      console.log(`Bucket '${BUCKET_NAME}' already exists.`);
    }
  } catch (e) {
    console.log("Bucket init error:", e);
  }
})();

// Enable logger
app.use('*', logger(console.log));

// Enable CORS for all routes and methods
app.use(
  "/*",
  cors({
    origin: "*",
    allowHeaders: ["Content-Type", "Authorization"],
    allowMethods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    exposeHeaders: ["Content-Length"],
    maxAge: 600,
  }),
);

// Health check endpoint
app.get("/make-server-6a3a96ed/health", (c) => {
  return c.json({ status: "ok" });
});

// ─────────────────────────────────────────────────────────────
// SEED ENDPOINT — Populates the KV store with all data
// ─────────────────────────────────────────────────────────────
app.post("/make-server-6a3a96ed/seed", async (c) => {
  try {
    await kv.mset(
      [
        "catalog_components",
        "logic_compatibility_rules",
        "logic_performance_weights",
        "logic_scoring_benchmarks",
        "power_estimation_rules",
        "templates",
        "node_connection_map",
      ],
      [
        catalogComponents,
        compatibilityRules,
        performanceWeights,
        scoringBenchmarks,
        powerEstimationRules,
        templates,
        nodeConnectionMap,
      ]
    );
    return c.json({ status: "ok", message: "All 7 keys seeded successfully", keys: [
      "catalog_components",
      "logic_compatibility_rules",
      "logic_performance_weights",
      "logic_scoring_benchmarks",
      "power_estimation_rules",
      "templates",
      "node_connection_map",
    ]});
  } catch (error) {
    console.log("Seed error:", error);
    return c.json({ status: "error", message: `Seed failed: ${error}` }, 500);
  }
});

// ─────────────────────────────────────────────────────────────
// GET ALL DATA — Returns all keys in a single payload
// ─────────────────────────────────────────────────────────────
app.get("/make-server-6a3a96ed/data", async (c) => {
  try {
    const keys = [
      "catalog_components",
      "logic_compatibility_rules",
      "logic_performance_weights",
      "logic_scoring_benchmarks",
      "power_estimation_rules",
      "templates",
      "node_connection_map",
    ];
    // Use individual gets to avoid mget ordering issues
    const result: Record<string, any> = {};
    await Promise.all(
      keys.map(async (k) => {
        result[k] = (await kv.get(k)) ?? null;
      })
    );
    return c.json({ status: "ok", data: result });
  } catch (error) {
    console.log("Data fetch error:", error);
    return c.json({ status: "error", message: `Data fetch failed: ${error}` }, 500);
  }
});

// ─────────────────────────────────────────────────────────────
// GET COMPONENTS BY CATEGORY
// e.g. /components?category=cpu
// ─────────────────────────────────────────────────────────────
app.get("/make-server-6a3a96ed/components", async (c) => {
  try {
    const category = c.req.query("category");
    const allComponents = await kv.get("catalog_components");
    if (!allComponents) {
      return c.json({ status: "error", message: "Database not seeded. POST /seed first." }, 404);
    }
    if (category) {
      const filtered = allComponents.filter((comp: any) => comp.category === category);
      return c.json({ status: "ok", category, count: filtered.length, data: filtered });
    }
    return c.json({ status: "ok", count: allComponents.length, data: allComponents });
  } catch (error) {
    console.log("Components fetch error:", error);
    return c.json({ status: "error", message: `Components fetch failed: ${error}` }, 500);
  }
});

// ─────────────────────────────────────────────────────────────
// GET SINGLE COMPONENT BY ID
// ─────────────────────────────────────────────────────────────
app.get("/make-server-6a3a96ed/components/:id", async (c) => {
  try {
    const id = c.req.param("id");
    const allComponents = await kv.get("catalog_components");
    if (!allComponents) {
      return c.json({ status: "error", message: "Database not seeded." }, 404);
    }
    const component = allComponents.find((comp: any) => comp.id === id);
    if (!component) {
      return c.json({ status: "error", message: `Component '${id}' not found.` }, 404);
    }
    return c.json({ status: "ok", data: component });
  } catch (error) {
    console.log("Component fetch error:", error);
    return c.json({ status: "error", message: `Component fetch failed: ${error}` }, 500);
  }
});

// ─────────────────────────────────────────────────────────────
// GET COMPATIBILITY RULES
// Optionally filter by source or target category
// ─────────────────────────────────────────────────────────────
app.get("/make-server-6a3a96ed/rules", async (c) => {
  try {
    const source = c.req.query("source");
    const target = c.req.query("target");
    const allRules = await kv.get("logic_compatibility_rules");
    if (!allRules) {
      return c.json({ status: "error", message: "Database not seeded." }, 404);
    }
    let filtered = allRules;
    if (source) {
      filtered = filtered.filter((r: any) => r.source === source);
    }
    if (target) {
      filtered = filtered.filter((r: any) => r.target === target);
    }
    return c.json({ status: "ok", count: filtered.length, data: filtered });
  } catch (error) {
    console.log("Rules fetch error:", error);
    return c.json({ status: "error", message: `Rules fetch failed: ${error}` }, 500);
  }
});

// ───────────────────────────────────────────────────────────
// GET TEMPLATES
// ─────────────────────────────────────────────────────────────
app.get("/make-server-6a3a96ed/templates", async (c) => {
  try {
    const allTemplates = await kv.get("templates");
    if (!allTemplates) {
      return c.json({ status: "error", message: "Database not seeded." }, 404);
    }
    return c.json({ status: "ok", data: allTemplates });
  } catch (error) {
    console.log("Templates fetch error:", error);
    return c.json({ status: "error", message: `Templates fetch failed: ${error}` }, 500);
  }
});

// ─────────────────────────────────────────────────────────────
// GET NODE CONNECTION MAP
// ─────────────────────────────────────────────────────────────
app.get("/make-server-6a3a96ed/node-map", async (c) => {
  try {
    const map = await kv.get("node_connection_map");
    if (!map) {
      return c.json({ status: "error", message: "Database not seeded." }, 404);
    }
    return c.json({ status: "ok", data: map });
  } catch (error) {
    console.log("Node map fetch error:", error);
    return c.json({ status: "error", message: `Node map fetch failed: ${error}` }, 500);
  }
});

// ───────────────────────────────────────────────────────────
// POST CALCULATE — Accepts a build (component IDs) and returns
// performance scores, power estimation, and total price.
// ─────────────────────────────────────────────────────────────
app.post("/make-server-6a3a96ed/calculate", async (c) => {
  try {
    const body = await c.req.json();
    const componentIds: string[] = body.component_ids ?? [];

    if (componentIds.length === 0) {
      return c.json({ status: "ok", data: {
        total_price_usd: 0,
        total_wattage: 0,
        estimated_voltage: 120,
        performance: { gaming: 0, workstation: 0, daily: 0 },
        big_score: 0,
        compatibility_issues: []
      }});
    }

    // Fetch all required data — use individual gets to avoid mget ordering issues
    const [allComponents, rules, weights, benchmarks, powerRules] = await Promise.all([
      kv.get("catalog_components"),
      kv.get("logic_compatibility_rules"),
      kv.get("logic_performance_weights"),
      kv.get("logic_scoring_benchmarks"),
      kv.get("power_estimation_rules"),
    ]);

    if (!allComponents) {
      return c.json({ status: "error", message: "Database not seeded." }, 404);
    }

    // Resolve component IDs to full objects
    const selectedComponents = componentIds
      .map((id: string) => allComponents.find((c: any) => c.id === id))
      .filter(Boolean);

    // ── Total Price ──
    const totalPrice = selectedComponents.reduce((sum: number, c: any) => sum + (c.price_usd ?? 0), 0);

    // ── Total Wattage ──
    const tdpFields = powerRules?.component_tdp_fields ?? {};
    let totalWattage = 0;
    for (const comp of selectedComponents) {
      const field = tdpFields[comp.category];
      if (typeof field === "number") {
        totalWattage += field;
      } else if (typeof field === "string") {
        const keys = field.split(".");
        let val = comp;
        for (const k of keys) val = val?.[k];
        totalWattage += (typeof val === "number" ? val : 0);
      }
    }
    totalWattage = Math.round(totalWattage * (powerRules?.overhead_multiplier ?? 1.15));

    // ── Voltage ──
    const voltage = powerRules?.voltage_standard ?? 120;

    // ── Performance Scores ──
    const getComponentScore = (comp: any, category: string): number => {
      const bench = benchmarks?.[category];
      if (!bench) return 0;
      let rawScore = 0;
      const s = comp.specs;
      switch (category) {
        case "cpu":
          rawScore = (s.cores ?? 0) * (s.boost_clock_ghz ?? 0);
          break;
        case "gpu":
          rawScore = (s.vram_gb ?? 0) * (s.boost_clock_mhz ?? 0) / 100;
          break;
        case "ram":
          rawScore = (s.capacity_gb ?? 0) * (s.speed_mhz ?? 0) / 1000;
          break;
        case "storage":
          rawScore = (s.read_speed_mbps ?? 0) / 100;
          break;
        case "cpu_cooler":
          rawScore = s.tdp_rating_watts ?? 0;
          break;
        default:
          return 0;
      }
      const normalized = Math.min(100, Math.max(0,
        ((rawScore - bench.min) / (bench.max - bench.min)) * 100
      ));
      return Math.round(normalized);
    };

    const categoryScores: Record<string, number> = {};
    const categoryMap: Record<string, string> = { cpu_cooler: "cooling" };
    for (const comp of selectedComponents) {
      const cat = comp.category;
      const scoreKey = categoryMap[cat] ?? cat;
      const score = getComponentScore(comp, cat);
      if (score > 0) {
        categoryScores[scoreKey] = Math.max(categoryScores[scoreKey] ?? 0, score);
      }
    }

    const performance: Record<string, number> = {};
    for (const profile of ["gaming", "workstation", "daily"]) {
      const w = weights?.[profile] ?? {};
      let total = 0;
      for (const [cat, weight] of Object.entries(w)) {
        if (cat === "description") continue;
        total += (categoryScores[cat] ?? 0) * (weight as number);
      }
      performance[profile] = Math.round(Math.min(100, Math.max(0, total)));
    }

    const bigScore = Math.round(
      (performance.gaming + performance.workstation + performance.daily) / 3
    );

    // ── Compatibility Check ──
    const compatibilityIssues: any[] = [];
    const byCategory: Record<string, any[]> = {};
    for (const comp of selectedComponents) {
      if (!byCategory[comp.category]) byCategory[comp.category] = [];
      byCategory[comp.category].push(comp);
    }

    const getNestedValue = (obj: any, path: string): any => {
      return path.split(".").reduce((o, k) => o?.[k], obj);
    };

    if (rules) {
      for (const rule of rules) {
        if (rule.target === "_system") {
          // Handle formula-based system rules
          const psu = byCategory["psu"]?.[0];
          const cpu = byCategory["cpu"]?.[0];
          const gpu = byCategory["gpu"]?.[0];
          if (psu && (cpu || gpu)) {
            const cpuTdp = cpu?.specs?.tdp_watts ?? 0;
            const gpuTdp = gpu?.specs?.tdp_watts ?? 0;
            const requiredWattage = (cpuTdp + gpuTdp) * 1.25;
            if (psu.specs.wattage < requiredWattage) {
              compatibilityIssues.push({
                rule_id: rule.id,
                severity: rule.severity,
                message: rule.message
                  .replace("{source_value}", String(psu.specs.wattage))
                  .replace("{target_value}", String(Math.round(requiredWattage)))
              });
            }
          }
          continue;
        }

        const sources = byCategory[rule.source] ?? [];
        const targets = byCategory[rule.target] ?? [];

        for (const src of sources) {
          for (const tgt of targets) {
            let srcVal: any;
            let tgtVal: any;

            if (rule.field_source === "_count") {
              srcVal = sources.length;
            } else {
              srcVal = getNestedValue(src, rule.field_source);
            }
            tgtVal = getNestedValue(tgt, rule.field_target);

            let pass = true;
            switch (rule.type) {
              case "exact_match":
                pass = srcVal === tgtVal;
                break;
              case "range_check":
                if (rule.operator === "<=") pass = srcVal <= tgtVal;
                else if (rule.operator === ">=") pass = srcVal >= tgtVal;
                break;
              case "array_contains":
                if (rule.operator === "contains") pass = Array.isArray(srcVal) && srcVal.includes(tgtVal);
                else if (rule.operator === "in") pass = Array.isArray(tgtVal) && tgtVal.includes(srcVal);
                break;
            }

            if (!pass) {
              compatibilityIssues.push({
                rule_id: rule.id,
                severity: rule.severity,
                source_component: src.id,
                target_component: tgt.id,
                message: rule.message
                  .replace("{source_value}", String(srcVal))
                  .replace("{target_value}", String(tgtVal))
              });
            }
          }
        }
      }
    }

    return c.json({
      status: "ok",
      data: {
        total_price_usd: totalPrice,
        total_wattage: totalWattage,
        estimated_voltage: voltage,
        performance,
        big_score: bigScore,
        compatibility_issues: compatibilityIssues,
        resolved_components: selectedComponents.map((c: any) => ({
          id: c.id,
          category: c.category,
          name: c.name,
          brand: c.brand,
          price_usd: c.price_usd,
        }))
      }
    });
  } catch (error) {
    console.log("Calculate error:", error);
    return c.json({ status: "error", message: `Calculation failed: ${error}` }, 500);
  }
});

// ─────────────────────────────────────────────────────────────
// BUILDS — Save / Load / List user builds
// ─────────────────────────────────────────────────────────────

/** Generate a short random ID for builds */
function nanoid(len = 8): string {
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
  let id = "";
  for (let i = 0; i < len; i++) id += chars[Math.floor(Math.random() * chars.length)];
  return id;
}

// Save a build
app.post("/make-server-6a3a96ed/builds", async (c) => {
  try {
    const body = await c.req.json();
    const { nodes, edges, componentMap, groupMeta, name } = body;
    if (!nodes || !edges) {
      return c.json({ status: "error", message: "Missing nodes or edges in request body" }, 400);
    }
    const id = nanoid(10);
    const key = `build:${id}`;
    const payload = {
      id,
      name: name || "Untitled Build",
      nodes,
      edges,
      componentMap: componentMap || {},
      groupMeta: groupMeta || {},
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    await kv.set(key, payload);
    console.log(`Build saved: ${key}`);
    return c.json({ status: "ok", data: { id, key } });
  } catch (error) {
    console.log("Build save error:", error);
    return c.json({ status: "error", message: `Build save failed: ${error}` }, 500);
  }
});

// Load a build by ID
app.get("/make-server-6a3a96ed/builds/:id", async (c) => {
  try {
    const id = c.req.param("id");
    const key = `build:${id}`;
    const data = await kv.get(key);
    if (!data) {
      return c.json({ status: "error", message: `Build '${id}' not found.` }, 404);
    }
    return c.json({ status: "ok", data });
  } catch (error) {
    console.log("Build load error:", error);
    return c.json({ status: "error", message: `Build load failed: ${error}` }, 500);
  }
});

// List all saved builds (lightweight — returns id, name, timestamps only)
app.get("/make-server-6a3a96ed/builds", async (c) => {
  try {
    const all = await kv.getByPrefix("build:");
    const list = (all || []).map((b: any) => ({
      id: b.id,
      name: b.name,
      createdAt: b.createdAt,
      updatedAt: b.updatedAt,
      nodeCount: Array.isArray(b.nodes) ? b.nodes.length : 0,
    }));
    // Sort newest first
    list.sort((a: any, b: any) => (b.createdAt || "").localeCompare(a.createdAt || ""));
    return c.json({ status: "ok", count: list.length, data: list });
  } catch (error) {
    console.log("Builds list error:", error);
    return c.json({ status: "error", message: `Builds list failed: ${error}` }, 500);
  }
});

// Delete a build
app.delete("/make-server-6a3a96ed/builds/:id", async (c) => {
  try {
    const id = c.req.param("id");
    const key = `build:${id}`;
    await kv.del(key);
    return c.json({ status: "ok", message: `Build '${id}' deleted.` });
  } catch (error) {
    console.log("Build delete error:", error);
    return c.json({ status: "error", message: `Build delete failed: ${error}` }, 500);
  }
});

// ─────────────────────────────────────────────────────────────
// PRODUCT IMAGES — Upload / Get / List category images
// Stored in Supabase Storage bucket
// ───────────────────────────────────────────────────────────

const VALID_CATEGORIES = [
  "cpu", "motherboard", "gpu", "ram", "storage", "psu", "case",
  "cpu_cooler", "case_fan", "rgb", "monitor", "keyboard", "mouse", "router",
];

// Get signed URL for a single category image
app.get("/make-server-6a3a96ed/product-images/:category", async (c) => {
  try {
    const category = c.req.param("category");

    // List files for this category
    const { data: files, error: listError } = await supabase.storage.from(BUCKET_NAME).list("", {
      search: category,
    });

    if (listError) {
      console.log("List error:", listError);
      return c.json({ status: "error", message: `List failed: ${listError.message}` }, 500);
    }

    const match = files?.find((f: any) => f.name.startsWith(category + "."));
    if (!match) {
      return c.json({ status: "ok", data: null, message: `No image for '${category}'` });
    }

    const { data: signedData, error: signError } = await supabase.storage
      .from(BUCKET_NAME)
      .createSignedUrl(match.name, 3600);

    if (signError) {
      return c.json({ status: "error", message: `Signed URL failed: ${signError.message}` }, 500);
    }

    return c.json({
      status: "ok",
      data: {
        category,
        file: match.name,
        signedUrl: signedData.signedUrl,
        size: match.metadata?.size,
      },
    });
  } catch (error) {
    console.log("Product image get error:", error);
    return c.json({ status: "error", message: `Product image get failed: ${error}` }, 500);
  }
});

// List all uploaded category images with signed URLs
app.get("/make-server-6a3a96ed/product-images", async (c) => {
  try {
    const { data: files, error: listError } = await supabase.storage.from(BUCKET_NAME).list("", {
      limit: 100,
    });

    if (listError) {
      console.log("List all error:", listError);
      return c.json({ status: "error", message: `List failed: ${listError.message}` }, 500);
    }

    if (!files || files.length === 0) {
      return c.json({ status: "ok", data: {} });
    }

    // Filter to valid category image files
    const imageFiles = files.filter((f: any) => {
      const name = f.name;
      return VALID_CATEGORIES.some((cat) => name.startsWith(cat + "."));
    });

    // Batch create signed URLs
    const result: Record<string, string> = {};
    await Promise.all(
      imageFiles.map(async (f: any) => {
        const category = f.name.split(".")[0];
        const { data: signedData } = await supabase.storage
          .from(BUCKET_NAME)
          .createSignedUrl(f.name, 3600);
        if (signedData?.signedUrl) {
          result[category] = signedData.signedUrl;
        }
      })
    );

    return c.json({ status: "ok", data: result });
  } catch (error) {
    console.log("Product images list error:", error);
    return c.json({ status: "error", message: `Product images list failed: ${error}` }, 500);
  }
});

// ── Utility: list raw files in bucket (for debugging) ──
app.get("/make-server-6a3a96ed/product-images-raw", async (c) => {
  try {
    const { data: files, error } = await supabase.storage.from(BUCKET_NAME).list("", { limit: 200 });
    if (error) return c.json({ status: "error", message: error.message }, 500);
    const names = (files || []).map((f: any) => f.name);
    return c.json({ status: "ok", files: names });
  } catch (error) {
    return c.json({ status: "error", message: `${error}` }, 500);
  }
});

// ── Utility: rename a file in bucket (copy + delete) ──
app.post("/make-server-6a3a96ed/product-images-rename", async (c) => {
  try {
    const { oldName, newName } = await c.req.json();
    if (!oldName || !newName) {
      return c.json({ status: "error", message: "Provide oldName and newName" }, 400);
    }

    // Download old file
    const { data: fileData, error: dlError } = await supabase.storage
      .from(BUCKET_NAME)
      .download(oldName);
    if (dlError || !fileData) {
      return c.json({ status: "error", message: `Download '${oldName}' failed: ${dlError?.message}` }, 500);
    }

    // Determine content type from extension
    const ext = newName.split(".").pop()?.toLowerCase() || "png";
    const mimeMap: Record<string, string> = {
      png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg",
      webp: "image/webp", gif: "image/gif", avif: "image/avif",
    };
    const contentType = mimeMap[ext] || "image/png";

    // Upload with new name
    const arrayBuffer = await fileData.arrayBuffer();
    const { error: upError } = await supabase.storage
      .from(BUCKET_NAME)
      .upload(newName, new Uint8Array(arrayBuffer), { contentType, upsert: true });
    if (upError) {
      return c.json({ status: "error", message: `Upload '${newName}' failed: ${upError.message}` }, 500);
    }

    // Delete old file
    await supabase.storage.from(BUCKET_NAME).remove([oldName]);

    console.log(`Renamed '${oldName}' → '${newName}'`);
    return c.json({ status: "ok", oldName, newName });
  } catch (error) {
    return c.json({ status: "error", message: `Rename failed: ${error}` }, 500);
  }
});

// ── Image catalog: list all files with signed URLs ──
app.get("/make-server-6a3a96ed/product-image-catalog", async (c) => {
  try {
    const { data: files, error } = await supabase.storage.from(BUCKET_NAME).list("", { limit: 200 });
    if (error) return c.json({ status: "error", message: error.message }, 500);
    const items: any[] = [];
    const filenames = (files || []).filter((f: any) => f.name && !f.name.startsWith(".")).map((f: any) => f.name);
    if (filenames.length === 0) return c.json({ status: "ok", data: [] });

    // Get signed URLs for all files
    const { data: signedData, error: signError } = await supabase.storage
      .from(BUCKET_NAME)
      .createSignedUrls(filenames, 3600);
    if (signError) return c.json({ status: "error", message: signError.message }, 500);

    // Get all metadata from KV
    const metaEntries = await kv.getByPrefix("img-meta:");

    const metaMap: Record<string, any> = {};
    if (Array.isArray(metaEntries)) {
      metaEntries.forEach((entry: any) => {
        if (entry && entry.filename) metaMap[entry.filename] = entry;
      });
    }

    filenames.forEach((name: string, i: number) => {
      const signed = signedData?.[i];
      items.push({
        filename: name,
        signedUrl: signed?.signedUrl || null,
        meta: metaMap[name] || null,
      });
    });

    return c.json({ status: "ok", data: items });
  } catch (error) {
    return c.json({ status: "error", message: `Catalog failed: ${error}` }, 500);
  }
});

// ── Save image metadata to KV ──
app.post("/make-server-6a3a96ed/product-image-meta", async (c) => {
  try {
    const { filename, brand, type, category } = await c.req.json();
    if (!filename) return c.json({ status: "error", message: "filename required" }, 400);

    const key = `img-meta:${filename}`;
    const value = { filename, brand: brand || "", type: type || "", category: category || "" };
    await kv.set(key, value);
    console.log(`Saved image meta: ${key} → ${JSON.stringify(value)}`);
    return c.json({ status: "ok", data: value });
  } catch (error) {
    return c.json({ status: "error", message: `Save meta failed: ${error}` }, 500);
  }
});

// ── Get all image metadata from KV ──
app.get("/make-server-6a3a96ed/product-image-meta", async (c) => {
  try {
    const entries = await kv.getByPrefix("img-meta:");
    return c.json({ status: "ok", data: entries || [] });
  } catch (error) {
    return c.json({ status: "error", message: `Get meta failed: ${error}` }, 500);
  }
});

// ── Apply classification: save meta + rename file to {category}.{ext} ──
app.post("/make-server-6a3a96ed/product-image-apply", async (c) => {
  try {
    const { filename, brand, type, category } = await c.req.json();
    if (!filename || !category) {
      return c.json({ status: "error", message: "filename and category required" }, 400);
    }

    // Save metadata
    const key = `img-meta:${filename}`;
    const value = { filename, brand: brand || "", type: type || "", category };
    await kv.set(key, value);

    // Rename file to {category}.{ext}
    const ext = filename.split(".").pop()?.toLowerCase() || "png";
    const newName = `${category}.${ext}`;

    if (filename !== newName) {
      const { data: fileData, error: dlError } = await supabase.storage
        .from(BUCKET_NAME)
        .download(filename);
      if (dlError || !fileData) {
        return c.json({ status: "error", message: `Download '${filename}' failed: ${dlError?.message}` }, 500);
      }

      const mimeMap: Record<string, string> = {
        png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg",
        webp: "image/webp", gif: "image/gif", avif: "image/avif",
      };
      const contentType = mimeMap[ext] || "image/png";
      const arrayBuffer = await fileData.arrayBuffer();

      const { error: upError } = await supabase.storage
        .from(BUCKET_NAME)
        .upload(newName, new Uint8Array(arrayBuffer), { contentType, upsert: true });
      if (upError) {
        return c.json({ status: "error", message: `Upload '${newName}' failed: ${upError.message}` }, 500);
      }

      // Delete old file only if name actually changed
      await supabase.storage.from(BUCKET_NAME).remove([filename]);

      // Update meta key to new filename
      await kv.del(key);
      const newKey = `img-meta:${newName}`;
      await kv.set(newKey, { ...value, filename: newName });

      console.log(`Applied classification: '${filename}' → '${newName}' [${brand} / ${type} / ${category}]`);
      return c.json({ status: "ok", oldName: filename, newName, meta: { ...value, filename: newName } });
    }

    console.log(`Applied classification (no rename): '${filename}' [${brand} / ${type} / ${category}]`);
    return c.json({ status: "ok", oldName: filename, newName: filename, meta: value });
  } catch (error) {
    return c.json({ status: "error", message: `Apply failed: ${error}` }, 500);
  }
});

// ────────────────────────────────────────────────────────────
// OPEN ICECAT — Product search & image fetching
// Uses Icecat's live JSON API to find PC component images
// Docs: https://icecat.biz/en/menu/open-icecat-api
// ─────────────────────────────────────────────────────────────

const ICECAT_BASE = "https://live.icecat.biz";

function getIcecatAuth(): string {
  const username = Deno.env.get("ICECAT_USERNAME") || "";
  const apiKey = Deno.env.get("ICECAT_API_KEY") || "";
  return "Basic " + btoa(`${username}:${apiKey}`);
}

function getIcecatUsername(): string {
  return Deno.env.get("ICECAT_USERNAME") || "";
}

// Search Icecat by brand + product code/name
// GET /icecat/search?brand=Intel&productcode=i9-14900K
// GET /icecat/search?q=RTX+4070 (free text → uses brand+productcode extraction)
app.get("/make-server-6a3a96ed/icecat/search", async (c) => {
  try {
    const brand = c.req.query("brand") || "";
    const productCode = c.req.query("productcode") || "";
    const query = c.req.query("q") || "";
    const lang = c.req.query("lang") || "en";

    if (!brand && !productCode && !query) {
      return c.json({ status: "error", message: "Provide brand+productcode or q (free text)" }, 400);
    }

    // Build Icecat API URL
    const params = new URLSearchParams({ UserName: getIcecatUsername(), lang: lang });
    if (brand) params.set("Brand", brand);
    if (productCode) params.set("ProductCode", productCode);
    // If free-text query provided, use Icecat's full-text search endpoint
    if (query && !brand && !productCode) {
      params.set("fulltext", query);
    }

    const url = `${ICECAT_BASE}/api/?${params.toString()}`;
    console.log(`Icecat search: ${url}`);

    const res = await fetch(url, {
      headers: { Authorization: getIcecatAuth() },
    });

    if (!res.ok) {
      const text = await res.text();
      console.log(`Icecat API error (${res.status}): ${text}`);

      // ── Auto-fallback: on 404 (product not found), try index search ──
      if (res.status === 404) {
        const fallbackQuery = [brand, productCode, query].filter(Boolean).join(" ");
        console.log(`Icecat exact match failed, falling back to index search: "${fallbackQuery}"`);
        try {
          const indexUrl = `${ICECAT_BASE}/rest/product-search?q=${encodeURIComponent(fallbackQuery)}&n=8&stype=JSON`;
          const indexRes = await fetch(indexUrl, { headers: { Authorization: getIcecatAuth() } });
          if (indexRes.ok) {
            const indexData = await indexRes.json();
            const products = (indexData?.products || indexData?.data?.products || []).map((p: any) => ({
              icecat_id: p?.product_id || p?.ID || "",
              brand: p?.supplier || p?.Brand || "",
              productName: p?.short_name || p?.ProductName || p?.name || "",
              productCode: p?.mpn || p?.ProductCode || "",
              thumbPic: p?.thumb_pic || p?.ThumbPic || "",
              highPic: p?.high_pic || p?.HighPic || "",
              category: p?.catid_name || p?.Category || "",
            }));
            if (products.length > 0) {
              return c.json({
                status: "ok",
                data: null,
                fallback: true,
                fallbackMessage: `Exact product not found. Showing ${products.length} index results instead.`,
                indexResults: products,
              });
            }
          }
        } catch (fbErr) {
          console.log("Fallback index search also failed:", fbErr);
        }
      }

      return c.json({
        status: "error",
        message: `Icecat API returned ${res.status}: ${text.substring(0, 500)}`,
      }, res.status as any);
    }

    const data = await res.json();

    // Extract image URLs from response
    const generalInfo = data?.data?.GeneralInfo || {};
    const images = data?.data?.Image || [];
    const gallery = data?.data?.Gallery || [];

    const result = {
      productName: generalInfo?.ProductName || generalInfo?.Title || "",
      brand: generalInfo?.BrandInfo?.BrandName || brand,
      productCode: generalInfo?.ProductCode || productCode,
      // Main product images
      highPic: generalInfo?.ProductPicture?.HighPic || "",
      lowPic: generalInfo?.ProductPicture?.LowPic || "",
      thumbPic: generalInfo?.ProductPicture?.ThumbPic || "",
      // Gallery images (additional angles)
      gallery: gallery.map((img: any) => ({
        high: img?.HighPic || "",
        low: img?.LowPic || "",
        thumb: img?.ThumbPic || "",
      })).filter((g: any) => g.high || g.low),
      // All image variants
      allImages: images.map((img: any) => ({
        high: img?.HighPic || img?.Pic || "",
        low: img?.LowPic || "",
        thumb: img?.ThumbPic || "",
        description: img?.Description || "",
      })).filter((g: any) => g.high || g.low),
      // Raw response for debugging
      _raw: {
        responseCode: data?.data?.Code || data?.Code,
        message: data?.data?.ErrorMessage || data?.msg,
      },
    };

    return c.json({ status: "ok", data: result });
  } catch (error) {
    console.log("Icecat search error:", error);
    return c.json({ status: "error", message: `Icecat search failed: ${error}` }, 500);
  }
});

// Icecat search index — searches Icecat's XML index for multiple results
// GET /icecat/index?q=RTX+4070&limit=5
app.get("/make-server-6a3a96ed/icecat/index", async (c) => {
  try {
    const query = c.req.query("q") || "";
    const limit = parseInt(c.req.query("limit") || "10");

    if (!query) {
      return c.json({ status: "error", message: "Provide q (search query)" }, 400);
    }

    // Use Icecat's JSON search/suggest endpoint
    const url = `${ICECAT_BASE}/rest/product-search?q=${encodeURIComponent(query)}&n=${limit}&stype=JSON`;
    console.log(`Icecat index search: ${url}`);

    const res = await fetch(url, {
      headers: { Authorization: getIcecatAuth() },
    });

    if (!res.ok) {
      const text = await res.text();
      console.log(`Icecat index error (${res.status}): ${text}`);
      return c.json({
        status: "error",
        message: `Icecat index returned ${res.status}: ${text.substring(0, 500)}`,
      }, res.status as any);
    }

    const data = await res.json();

    // Parse search results
    const products = (data?.products || data?.data?.products || []).map((p: any) => ({
      icecat_id: p?.product_id || p?.ID || "",
      brand: p?.supplier || p?.Brand || "",
      productName: p?.short_name || p?.ProductName || p?.name || "",
      productCode: p?.mpn || p?.ProductCode || "",
      thumbPic: p?.thumb_pic || p?.ThumbPic || "",
      highPic: p?.high_pic || p?.HighPic || "",
      category: p?.catid_name || p?.Category || "",
    }));

    return c.json({ status: "ok", count: products.length, data: products });
  } catch (error) {
    console.log("Icecat index search error:", error);
    return c.json({ status: "error", message: `Icecat index search failed: ${error}` }, 500);
  }
});

// Download an Icecat image and save it to Supabase Storage bucket
// POST /icecat/download-image  { imageUrl, category, filename? }
app.post("/make-server-6a3a96ed/icecat/download-image", async (c) => {
  try {
    const { imageUrl, category, filename } = await c.req.json();

    if (!imageUrl || !category) {
      return c.json({ status: "error", message: "imageUrl and category required" }, 400);
    }

    if (!VALID_CATEGORIES.includes(category)) {
      return c.json({ status: "error", message: `Invalid category '${category}'. Valid: ${VALID_CATEGORIES.join(", ")}` }, 400);
    }

    console.log(`Downloading Icecat image: ${imageUrl} → category: ${category}`);

    // Fetch the image
    const imgRes = await fetch(imageUrl);
    if (!imgRes.ok) {
      return c.json({ status: "error", message: `Failed to download image: ${imgRes.status}` }, 500);
    }

    const contentType = imgRes.headers.get("content-type") || "image/jpeg";
    const extMap: Record<string, string> = {
      "image/png": "png",
      "image/jpeg": "jpg",
      "image/webp": "webp",
      "image/gif": "gif",
    };
    const ext = extMap[contentType] || "jpg";
    const storageName = filename || `${category}.${ext}`;

    const arrayBuffer = await imgRes.arrayBuffer();

    // Upload to Supabase Storage (upsert = overwrite existing)
    const { error: upError } = await supabase.storage
      .from(BUCKET_NAME)
      .upload(storageName, new Uint8Array(arrayBuffer), { contentType, upsert: true });

    if (upError) {
      console.log("Storage upload error:", upError);
      return c.json({ status: "error", message: `Upload failed: ${upError.message}` }, 500);
    }

    // Generate signed URL for the newly uploaded image
    const { data: signedData } = await supabase.storage
      .from(BUCKET_NAME)
      .createSignedUrl(storageName, 3600);

    // Save metadata
    const metaKey = `img-meta:${storageName}`;
    await kv.set(metaKey, {
      filename: storageName,
      category,
      source: "icecat",
      sourceUrl: imageUrl,
      uploadedAt: new Date().toISOString(),
    });

    console.log(`Icecat image saved: ${storageName} (${arrayBuffer.byteLength} bytes)`);
    return c.json({
      status: "ok",
      data: {
        filename: storageName,
        category,
        contentType,
        size: arrayBuffer.byteLength,
        signedUrl: signedData?.signedUrl || null,
      },
    });
  } catch (error) {
    console.log("Icecat download-image error:", error);
    return c.json({ status: "error", message: `Download image failed: ${error}` }, 500);
  }
});

// Bulk search: find Icecat images for all catalog components
// POST /icecat/bulk-search  { components: [{ id, brand, name, category }] }
app.post("/make-server-6a3a96ed/icecat/bulk-search", async (c) => {
  try {
    const { components } = await c.req.json();
    if (!Array.isArray(components) || components.length === 0) {
      return c.json({ status: "error", message: "Provide components array" }, 400);
    }

    const results: any[] = [];
    // Process sequentially to avoid rate limiting
    for (const comp of components) {
      try {
        const params = new URLSearchParams({
          UserName: getIcecatUsername(),
          lang: "en",
          Brand: comp.brand || "",
          ProductCode: comp.name || "",
        });
        const url = `${ICECAT_BASE}/api/?${params.toString()}`;
        const res = await fetch(url, {
          headers: { Authorization: getIcecatAuth() },
        });

        if (res.ok) {
          const data = await res.json();
          const generalInfo = data?.data?.GeneralInfo || {};
          results.push({
            id: comp.id,
            brand: comp.brand,
            name: comp.name,
            category: comp.category,
            found: !!generalInfo?.ProductPicture?.HighPic,
            highPic: generalInfo?.ProductPicture?.HighPic || "",
            lowPic: generalInfo?.ProductPicture?.LowPic || "",
            thumbPic: generalInfo?.ProductPicture?.ThumbPic || "",
            productName: generalInfo?.ProductName || "",
          });
        } else {
          results.push({
            id: comp.id,
            brand: comp.brand,
            name: comp.name,
            category: comp.category,
            found: false,
            error: `HTTP ${res.status}`,
          });
        }
      } catch (err) {
        results.push({
          id: comp.id,
          brand: comp.brand,
          name: comp.name,
          category: comp.category,
          found: false,
          error: `${err}`,
        });
      }
    }

    const found = results.filter((r) => r.found).length;
    return c.json({ status: "ok", total: results.length, found, data: results });
  } catch (error) {
    console.log("Icecat bulk-search error:", error);
    return c.json({ status: "error", message: `Bulk search failed: ${error}` }, 500);
  }
});

Deno.serve(app.fetch);