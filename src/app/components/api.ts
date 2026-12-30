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

export async function uploadProductImage(category: string, file: File) {
  const formData = new FormData();
  formData.append("file", file);
  const res = await fetch(`${API}/product-images/${category}`, {
    method: "POST",
    headers: { Authorization: `Bearer ${publicAnonKey}` },
    body: formData,
  });
  return res.json();
}

export async function getProductImageUrl(category: string) {
  const res = await fetch(`${API}/product-images/${category}`, { method: "GET", headers });
  return res.json();
}

export async function getAllProductImages(): Promise<Record<string, string>> {
  const res = await fetch(`${API}/product-images`, { method: "GET", headers });
  const json = await res.json();
  return json.status === "ok" ? json.data : {};
}

export async function deleteProductImage(category: string) {
  const res = await fetch(`${API}/product-images/${category}`, { method: "DELETE", headers });
  return res.json();
}