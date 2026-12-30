/**
 * Nexus PC — API Layer (Offline / Local Mode)
 *
 * All data operations run locally in the browser.
 * No Supabase dependency — seed data is statically bundled,
 * calculations run client-side, builds persist in localStorage.
 */
import {
  calculateBuildLocal,
  saveBuildLocal,
  loadBuildLocal,
  listBuildsLocal,
  deleteBuildLocal,
} from "./localEngine";

// ── Seed / Fetch — no-ops in local mode (data loaded via RootLayout) ──

export async function seedDatabase() {
  return { status: "ok", message: "Local mode — no seed needed" };
}

export async function fetchAllData() {
  // Not used in local mode — RootLayout imports directly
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

// ── Product Images — disabled in local mode ──
// Falls back to Unsplash category images via PCNode.tsx categoryFallbacks

export async function getAllProductImages(): Promise<Record<string, string>> {
  return {};
}

export async function getRawProductFiles(): Promise<string[]> {
  return [];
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
