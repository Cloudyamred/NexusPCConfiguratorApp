// Global state store for Nexus PC
// Simple pub/sub reactive store - no extra dependencies needed

import { useEffect, useState, useCallback, useRef } from "react";

export interface ComponentData {
  id: string;
  category: string;
  name: string;
  brand: string;
  price_usd: number;
  specs: Record<string, any>;
  tags: string[];
}

export interface TemplateData {
  id: string;
  name: string;
  description: string;
  icon: string;
  layout?: string;  // "micro_pc" for Micro PC barebones builds
  components: Record<string, string>;
}

export interface CompatibilityIssue {
  rule_id: string;
  severity: string;
  source_component?: string;
  target_component?: string;
  message: string;
}

export interface ResolvedComponent {
  id: string;
  category: string;
  name: string;
  brand: string;
  price_usd: number;
}

export interface CalculationResult {
  total_price_usd: number;
  total_wattage: number;
  estimated_voltage: number;
  performance: { gaming: number; workstation: number; daily: number };
  big_score: number;
  compatibility_issues: CompatibilityIssue[];
  resolved_components?: ResolvedComponent[];
}

export interface NexusStore {
  // Database
  components: ComponentData[];
  templates: TemplateData[];
  rules: any[];
  nodeMap: Record<string, any>;
  seeded: boolean;

  // Canvas state
  selectedNodeIds: string[]; // component IDs currently on canvas

  // Calculations
  calcResult: CalculationResult | null;
  calculating: boolean;
}

const defaultCalcResult: CalculationResult = {
  total_price_usd: 0,
  total_wattage: 0,
  estimated_voltage: 120,
  performance: { gaming: 0, workstation: 0, daily: 0 },
  big_score: 0,
  compatibility_issues: [],
};

let store: NexusStore = {
  components: [],
  templates: [],
  rules: [],
  nodeMap: {},
  seeded: false,
  selectedNodeIds: [],
  calcResult: defaultCalcResult,
  calculating: false,
};

type Listener = () => void;
const listeners = new Set<Listener>();

function notify() {
  listeners.forEach((l) => l());
}

export function getStore() {
  return store;
}

export function updateStore(partial: Partial<NexusStore>) {
  store = { ...store, ...partial };
  notify();
}

export function useStore<T>(selector: (s: NexusStore) => T): T {
  const [value, setValue] = useState(() => selector(store));
  const selectorRef = useRef(selector);
  selectorRef.current = selector;

  useEffect(() => {
    const listener = () => {
      const newVal = selectorRef.current(store);
      // Use reference equality to bail out if value unchanged
      setValue((prev) => (Object.is(prev, newVal) ? prev : newVal));
    };
    listeners.add(listener);
    return () => { listeners.delete(listener); };
  }, []);

  return value;
}

export function getComponentsByCategory(category: string): ComponentData[] {
  return store.components.filter((c) => c.category === category);
}

export function getComponentById(id: string): ComponentData | undefined {
  return store.components.find((c) => c.id === id);
}