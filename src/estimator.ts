import {
  CloudProvider,
  InstanceTier,
  ServiceResource,
  ServiceCostBreakdown,
  CostEstimate,
  ParsedCompose,
} from './types';

// ── instance selection ──────────────────────────────────────────────────────

function bestInstance(provider: CloudProvider, cpu: number, memMB: number): InstanceTier {
  const candidates = provider.compute.filter(
    (t) => t.cpuCores >= cpu && t.memoryMB >= memMB
  );

  if (candidates.length === 0) {
    // Overshoot: pick the largest available
    return provider.compute[provider.compute.length - 1];
  }

  // Cheapest that fits
  return candidates.reduce((best, t) =>
    t.pricePerMonth < best.pricePerMonth ? t : best
  );
}

// ── managed DB detection heuristic ─────────────────────────────────────────

function shouldUseManagedDB(svc: ServiceResource): boolean {
  // If a service declares it IS a database, we price it as managed DB
  return svc.hasDatabase;
}

function dbSize(memMB: number): 'small' | 'medium' | 'large' {
  if (memMB <= 1024) return 'small';
  if (memMB <= 4096) return 'medium';
  return 'large';
}

// ── per-service cost ────────────────────────────────────────────────────────

function estimateService(
  svc: ServiceResource,
  provider: CloudProvider,
  useManagedDB: boolean
): ServiceCostBreakdown {
  const notes: string[] = [];
  let compute = 0;
  let storage = 0;
  let db = 0;
  let instanceName = '—';

  if (svc.hasDatabase && useManagedDB) {
    // Price as managed DB (no separate compute)
    const dbT = svc.dbType ?? 'postgres';
    const sz = dbSize(svc.memoryMB);
    db = provider.managedDB[dbT][sz] * svc.replicas;
    instanceName = `Managed ${dbT} (${sz})`;
    notes.push(`Priced as managed ${dbT} (${provider.name} managed offering)`);
  } else {
    // Self-hosted on a VM / container
    const inst = bestInstance(provider, svc.cpuCores, svc.memoryMB);
    compute = inst.pricePerMonth * svc.replicas;
    instanceName = inst.name;

    if (svc.replicas > 1) {
      notes.push(`×${svc.replicas} replicas`);
    }

    if (svc.hasDatabase) {
      notes.push('Self-hosted DB — consider a managed option for reliability');
    }
  }

  // Storage
  if (svc.storageMB > 0) {
    const gb = Math.max(svc.storageMB / 1024, provider.storage.minimumGB);
    storage = gb * provider.storage.pricePerGBMonth * svc.replicas;
  }

  const total = compute + storage + db;

  return {
    service: svc.name,
    instance: instanceName,
    compute,
    storage,
    db,
    replicas: svc.replicas,
    total,
    notes,
  };
}

// ── public API ──────────────────────────────────────────────────────────────

export interface EstimateOptions {
  useManagedDB?: boolean;   // default: true
  includeLoadBalancer?: boolean; // auto-detected from public ports
}

export function estimate(
  parsed: ParsedCompose,
  provider: CloudProvider,
  opts: EstimateOptions = {}
): CostEstimate {
  const useManagedDB = opts.useManagedDB ?? true;

  const warnings: string[] = [];
  const breakdowns: ServiceCostBreakdown[] = [];

  for (const svc of parsed.services) {
    breakdowns.push(estimateService(svc, provider, useManagedDB));
  }

  const subtotalCompute = breakdowns.reduce((s, b) => s + b.compute, 0);
  const subtotalStorage = breakdowns.reduce((s, b) => s + b.storage, 0);
  const subtotalDB      = breakdowns.reduce((s, b) => s + (b.db ?? 0), 0);

  // Auto-detect if a load balancer is likely needed
  const hasPublicPorts = parsed.services.some(
    (s) => s.ports.some((p) => [80, 443, 8080, 8443].includes(p))
  );
  const hasMultipleReplicas = parsed.services.some((s) => s.replicas > 1);
  const lbNeeded =
    opts.includeLoadBalancer ??
    (hasPublicPorts && (parsed.services.length > 1 || hasMultipleReplicas));

  const loadBalancer = lbNeeded ? provider.loadBalancer : 0;
  if (lbNeeded) {
    warnings.push('Load balancer included — detected public-facing services');
  }

  const total = subtotalCompute + subtotalStorage + subtotalDB + loadBalancer;

  // Confidence
  const hasResourceLimits = parsed.services.every(
    (s) => s.cpuCores !== 0.5 || s.memoryMB !== 512
  );
  const confidence: CostEstimate['confidence'] = hasResourceLimits
    ? 'medium'
    : 'low';

  if (confidence === 'low') {
    warnings.push(
      'No resource limits set in compose file — estimates use defaults. Add `deploy.resources.limits` for better accuracy.'
    );
  }

  return {
    provider: provider.name,
    services: breakdowns,
    subtotalCompute,
    subtotalStorage,
    subtotalDB,
    loadBalancer,
    total,
    confidence,
    warnings,
  };
}
