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
