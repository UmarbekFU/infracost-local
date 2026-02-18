export interface ServiceResource {
  name: string;
  image?: string;
  cpuCores: number;       // fractional OK (0.25, 0.5, 1, 2...)
  memoryMB: number;
  storageMB: number;      // from volumes
  replicas: number;
  ports: number[];
  hasDatabase: boolean;
  dbType?: 'postgres' | 'mysql' | 'redis' | 'mongo';
  environment?: Record<string, string>;
}

export interface ParsedCompose {
  services: ServiceResource[];
  totalStorageMB: number;
}

export interface InstanceTier {
  name: string;
  cpuCores: number;
  memoryMB: number;
  pricePerMonth: number;
  description: string;
}

export interface StoragePricing {
  pricePerGBMonth: number;
  minimumGB: number;
}

export interface ManagedDBPricing {
  postgres: { small: number; medium: number; large: number };
  mysql:    { small: number; medium: number; large: number };
  redis:    { small: number; medium: number; large: number };
  mongo:    { small: number; medium: number; large: number };
}

export interface CloudProvider {
  name: string;
  shortName: string;
  currency: string;
  compute: InstanceTier[];
  storage: StoragePricing;
  managedDB: ManagedDBPricing;
  egress: number;           // $ per GB egress
  loadBalancer: number;     // $ per LB per month
}

export interface ServiceCostBreakdown {
  service: string;
  instance: string;
  compute: number;
  storage: number;
  db?: number;
  replicas: number;
  total: number;
  notes: string[];
}

export interface CostEstimate {
  provider: string;
  services: ServiceCostBreakdown[];
  subtotalCompute: number;
  subtotalStorage: number;
  subtotalDB: number;
  loadBalancer: number;
  total: number;
  confidence: 'low' | 'medium' | 'high';
  warnings: string[];
}
