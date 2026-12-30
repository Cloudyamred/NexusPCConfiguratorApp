import { projectId, publicAnonKey } from "/utils/supabase/info";

const API = `https://${projectId}.supabase.co/functions/v1/make-server-6a3a96ed`;
const headers = {
  Authorization: `Bearer ${publicAnonKey}`,
  "Content-Type": "application/json",
};

export async function seedDatabase() {
  const res = await fetch(`${API}/seed`, { method: "POST", headers });
  return res.json();
}

export async function fetchAllData() {
  const res = await fetch(`${API}/data`, { method: "GET", headers });
  return res.json();
}

export async function fetchComponents(category?: string) {
  const url = category ? `${API}/components?category=${category}` : `${API}/components`;
  const res = await fetch(url, { method: "GET", headers });
  return res.json();
}

export async function fetchComponentById(id: string) {
  const res = await fetch(`${API}/components/${id}`, { method: "GET", headers });
  return res.json();
}

export async function fetchRules(source?: string, target?: string) {
  const params = new URLSearchParams();
  if (source) params.set("source", source);
  if (target) params.set("target", target);
  const url = `${API}/rules${params.toString() ? "?" + params.toString() : ""}`;
  const res = await fetch(url, { method: "GET", headers });
  return res.json();
}

export async function fetchTemplates() {
  const res = await fetch(`${API}/templates`, { method: "GET", headers });
  return res.json();
}

export async function fetchNodeMap() {
  const res = await fetch(`${API}/node-map`, { method: "GET", headers });
  return res.json();
}

export async function calculateBuild(componentIds: string[]) {
  const res = await fetch(`${API}/calculate`, {
    method: "POST",
    headers,
    body: JSON.stringify({ component_ids: componentIds }),
  });
  return res.json();
}

// ── Build persistence ──

export interface SaveBuildPayload {
  nodes: any[];
  edges: any[];
  componentMap: Record<string, string>;
  groupMeta: Record<string, any>;
  name?: string;
}

export async function saveBuild(payload: SaveBuildPayload) {
  const res = await fetch(`${API}/builds`, {
    method: "POST",
    headers,
    body: JSON.stringify(payload),
  });
  return res.json();
}

export async function loadBuild(id: string) {
  const res = await fetch(`${API}/builds/${id}`, { method: "GET", headers });
  return res.json();
}

export async function listBuilds() {
  const res = await fetch(`${API}/builds`, { method: "GET", headers });
  return res.json();
}

export async function deleteBuild(id: string) {
  const res = await fetch(`${API}/builds/${id}`, { method: "DELETE", headers });
  return res.json();
}

// ── Product Images (Supabase Storage) ──

export async function getAllProductImages(): Promise<Record<string, string>> {
  const res = await fetch(`${API}/product-images`, { method: "GET", headers });
  const json = await res.json();
  return json.status === "ok" ? json.data : {};
}

export async function getRawProductFiles(): Promise<string[]> {
  const res = await fetch(`${API}/product-images-raw`, { method: "GET", headers });
  const json = await res.json();
  return json.status === "ok" ? json.files : [];
}

export async function renameProductFile(oldName: string, newName: string) {
  const res = await fetch(`${API}/product-images-rename`, {
    method: "POST",
    headers,
    body: JSON.stringify({ oldName, newName }),
  });
  return res.json();
}

// ── Image Catalog & Metadata ──

export interface ImageCatalogItem {
  filename: string;
  signedUrl: string | null;
  meta: { filename: string; brand: string; type: string; category: string } | null;
}

export async function getImageCatalog(): Promise<ImageCatalogItem[]> {
  const res = await fetch(`${API}/product-image-catalog`, { method: "GET", headers });
  const json = await res.json();
  return json.status === "ok" ? json.data : [];
}

export async function saveImageMeta(
  filename: string,
  brand: string,
  type: string,
  category: string
) {
  const res = await fetch(`${API}/product-image-meta`, {
    method: "POST",
    headers,
    body: JSON.stringify({ filename, brand, type, category }),
  });
  return res.json();
}

export async function applyImageClassification(
  filename: string,
  brand: string,
  type: string,
  category: string
) {
  const res = await fetch(`${API}/product-image-apply`, {
    method: "POST",
    headers,
    body: JSON.stringify({ filename, brand, type, category }),
  });
  return res.json();
}

