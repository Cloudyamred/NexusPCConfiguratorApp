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

// ── Open Icecat — Product Search & Image Fetching ──

export interface IcecatSearchResult {
  productName: string;
  brand: string;
  productCode: string;
  highPic: string;
  lowPic: string;
  thumbPic: string;
  gallery: { high: string; low: string; thumb: string }[];
  allImages: { high: string; low: string; thumb: string; description: string }[];
  _raw: { responseCode: number; message: string };
}

export interface IcecatIndexItem {
  icecat_id: string;
  brand: string;
  productName: string;
  productCode: string;
  thumbPic: string;
  highPic: string;
  category: string;
}

/** Search Icecat by brand + product code (exact match).
 *  Returns full JSON response including possible fallback index results. */
export async function icecatSearchRaw(
  brand?: string,
  productCode?: string,
  query?: string
): Promise<any> {
  const params = new URLSearchParams();
  if (brand) params.set("brand", brand);
  if (productCode) params.set("productcode", productCode);
  if (query) params.set("q", query);

  const res = await fetch(`${API}/icecat/search?${params.toString()}`, {
    method: "GET",
    headers,
  });
  return res.json();
}

/** Search Icecat by brand + product code (exact match) */
export async function icecatSearch(
  brand?: string,
  productCode?: string,
  query?: string
): Promise<IcecatSearchResult | null> {
  const json = await icecatSearchRaw(brand, productCode, query);
  if (json.status !== "ok") {
    console.error("Icecat search error:", json.message);
    return null;
  }
  return json.data;
}

/** Search Icecat index for multiple results */
export async function icecatIndex(
  query: string,
  limit = 10
): Promise<IcecatIndexItem[]> {
  const res = await fetch(
    `${API}/icecat/index?q=${encodeURIComponent(query)}&limit=${limit}`,
    { method: "GET", headers }
  );
  const json = await res.json();
  if (json.status !== "ok") {
    console.error("Icecat index error:", json.message);
    return [];
  }
  return json.data;
}

/** Download an Icecat image and save it to Supabase Storage */
export async function icecatDownloadImage(
  imageUrl: string,
  category: string,
  filename?: string
) {
  const res = await fetch(`${API}/icecat/download-image`, {
    method: "POST",
    headers,
    body: JSON.stringify({ imageUrl, category, filename }),
  });
  return res.json();
}

/** Bulk search Icecat for images across multiple components */
export async function icecatBulkSearch(
  components: { id: string; brand: string; name: string; category: string }[]
) {
  const res = await fetch(`${API}/icecat/bulk-search`, {
    method: "POST",
    headers,
    body: JSON.stringify({ components }),
  });
  return res.json();
}