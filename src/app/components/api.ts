/**
 * Nexus PC — API Layer (Offline / Local Mode)
 *
 * All data operations run locally in the browser.
 * No Supabase Edge Function dependency — seed data is statically bundled,
 * calculations run client-side, builds persist in localStorage.
 *
 * Product images use permanent public Supabase Storage URLs (no signing needed).
 * The bucket was made public before disconnecting the Edge Function.
 * Filenames are cached in localStorage so images work indefinitely.
 */
import {
  calculateBuildLocal,
  saveBuildLocal,
  loadBuildLocal,
  listBuildsLocal,
  deleteBuildLocal,
} from "./localEngine";

// ── Supabase Storage constants (public bucket — no auth needed) ──
const SUPABASE_PROJECT_ID = "eswlwrvilpyzuybiucmx";
const BUCKET_NAME = "make-6a3a96ed-product-images";
const PUBLIC_STORAGE_BASE = `https://${SUPABASE_PROJECT_ID}.supabase.co/storage/v1/object/public/${BUCKET_NAME}`;

// Legacy Edge Function URL (used for one-time filename discovery only)
const API = `https://${SUPABASE_PROJECT_ID}.supabase.co/functions/v1/make-server-6a3a96ed`;

const IMAGE_CACHE_KEY = "nexus-pc-image-filenames";

// ── Seed / Fetch — no-ops in local mode (data loaded via RootLayout) ──

export async function seedDatabase() {
  return { status: "ok", message: "Local mode — no seed needed" };
}

export async function fetchAllData() {
  return { status: "ok", data: null };
}

export async function fetchComponents(_category?: string) {
  return { status: "ok", data: [] };
}

export async function fetchComponentById(_id: string) {
  return { status: "ok", data: null };
}

export async function fetchRules(_source?: string, _target?: string) {
  return { status: "ok", data: [] };
}

export async function fetchTemplates() {
  return { status: "ok", data: [] };
}

export async function fetchNodeMap() {
  return { status: "ok", data: {} };
}

// ── Calculate — runs entirely in the browser ──

export async function calculateBuild(componentIds: string[]) {
  const result = calculateBuildLocal(componentIds);
  return { status: "ok" as const, data: result };
}

// ── Build persistence — localStorage ──

export interface SaveBuildPayload {
  nodes: any[];
  edges: any[];
  componentMap: Record<string, string>;
  groupMeta: Record<string, any>;
  name?: string;
}

export async function saveBuild(payload: SaveBuildPayload) {
  return saveBuildLocal(payload);
}

export async function loadBuild(id: string) {
  return loadBuildLocal(id);
}

export async function listBuilds() {
  return listBuildsLocal();
}

export async function deleteBuild(id: string) {
  return deleteBuildLocal(id);
}

// ── Product Images — Public Supabase Storage URLs ──
// The bucket was made public before disconnecting. Files are served via
// permanent URLs like: https://{project}.supabase.co/storage/v1/object/public/{bucket}/{filename}
// Filenames are cached in localStorage so no API call is needed after first discovery.

/**
 * Get all product images as key → public URL map.
 *
 * Strategy:
 * 1. Check localStorage cache for filenames → build public URLs instantly
 * 2. If no cache, try the Edge Function (may still be alive) to discover filenames
 * 3. Cache discovered filenames for future offline use
 * 4. If everything fails, return {} and Unsplash fallbacks kick in
 */
export async function getAllProductImages(): Promise<Record<string, string>> {
  // 1. Try localStorage cache first
  const cached = getCachedFilenames();
  if (cached && cached.length > 0) {
    return buildPublicUrlMap(cached);
  }

  // 2. Try to discover filenames from Edge Function (one-time)
  try {
    const res = await fetch(`${API}/product-images-raw`, {
      method: "GET",
      headers: { "Content-Type": "application/json" },
    });
    const json = await res.json();
    if (json.status === "ok" && Array.isArray(json.files) && json.files.length > 0) {
      // Filter to image files only
      const imageExts = ["png", "jpg", "jpeg", "webp", "gif", "avif"];
      const imageFiles: string[] = json.files.filter((f: string) => {
        const ext = f.split(".").pop()?.toLowerCase();
        return ext && imageExts.includes(ext);
      });

      // Cache filenames
      cacheFilenames(imageFiles);
      console.log(`Discovered & cached ${imageFiles.length} product image filenames`);
      return buildPublicUrlMap(imageFiles);
    }
  } catch {
    console.log("Edge Function unavailable — using cached images or Unsplash fallbacks");
  }

  return {};
}

function getCachedFilenames(): string[] | null {
  try {
    const raw = localStorage.getItem(IMAGE_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

function cacheFilenames(filenames: string[]) {
  try {
    localStorage.setItem(IMAGE_CACHE_KEY, JSON.stringify(filenames));
  } catch {
    // localStorage full or unavailable
  }
}

function buildPublicUrlMap(filenames: string[]): Record<string, string> {
  const result: Record<string, string> = {};
  for (const name of filenames) {
    const key = name.replace(/\.[^.]+$/, ""); // strip extension → variant key
    result[key] = `${PUBLIC_STORAGE_BASE}/${name}`;
  }
  return result;
}

// ── Remaining image management functions (no-ops in offline mode) ──

export async function getRawProductFiles(): Promise<string[]> {
  const cached = getCachedFilenames();
  return cached || [];
}

export async function renameProductFile(_oldName: string, _newName: string) {
  return { status: "ok", message: "Local mode — rename not available" };
}

export interface ImageCatalogItem {
  filename: string;
  signedUrl: string | null;
  meta: { filename: string; brand: string; type: string; category: string } | null;
}

export async function getImageCatalog(): Promise<ImageCatalogItem[]> {
  return [];
}

export async function saveImageMeta(
  _filename: string,
  _brand: string,
  _type: string,
  _category: string,
) {
  return { status: "ok", message: "Local mode — meta not available" };
}

export async function applyImageClassification(
  _filename: string,
  _brand: string,
  _type: string,
  _category: string,
) {
  return { status: "ok", message: "Local mode — classification not available" };
}
