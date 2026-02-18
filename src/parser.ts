import * as yaml from 'js-yaml';
import * as fs from 'fs';
import * as path from 'path';
import { ParsedCompose, ServiceResource } from './types';

// DB image name patterns
const DB_PATTERNS: Record<string, ServiceResource['dbType']> = {
  postgres:   'postgres',
  postgis:    'postgres',
  mysql:      'mysql',
  mariadb:    'mysql',
  redis:      'redis',
  mongo:      'mongo',
  mongodb:    'mongo',
};

// Images that are clearly just app servers / caches with well-known footprints
const LIGHTWEIGHT_IMAGES = new Set([
  'nginx', 'caddy', 'traefik', 'haproxy', 'envoy',
]);

function parseMemory(raw: string | number): number {
  if (typeof raw === 'number') return raw;
  const s = String(raw).trim().toLowerCase();
  if (s.endsWith('g'))  return parseFloat(s) * 1024;
  if (s.endsWith('gb')) return parseFloat(s) * 1024;
  if (s.endsWith('m'))  return parseFloat(s);
  if (s.endsWith('mb')) return parseFloat(s);
  if (s.endsWith('k'))  return parseFloat(s) / 1024;
  if (s.endsWith('kb')) return parseFloat(s) / 1024;
  // bare bytes
  return parseFloat(s) / (1024 * 1024);
}

function parseCPU(raw: string | number): number {
  if (typeof raw === 'number') return raw;
  const s = String(raw).trim();
  // Docker uses nanocpus internally, but compose uses fractional strings like "0.5" or "500m"
  if (s.endsWith('m')) return parseFloat(s) / 1000;
  return parseFloat(s);
}

function detectDB(image: string): ServiceResource['dbType'] | undefined {
  const base = image.split(':')[0].split('/').pop()?.toLowerCase() ?? '';
  for (const [pattern, type] of Object.entries(DB_PATTERNS)) {
    if (base.includes(pattern)) return type;
  }
  return undefined;
}

function isLightweight(image: string): boolean {
  const base = image.split(':')[0].split('/').pop()?.toLowerCase() ?? '';
  return LIGHTWEIGHT_IMAGES.has(base);
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function extractResources(name: string, svc: any): ServiceResource {
  const image: string = svc.image ?? name;
  const dbType = detectDB(image);
  const lightweight = isLightweight(image);

  // CPU defaults
  let cpuCores = 0.5;
  let memoryMB = 512;

  const deploy = svc.deploy ?? {};
  const resources = deploy.resources ?? {};
  const limits = resources.limits ?? {};
  const reservations = resources.reservations ?? {};

  if (limits.cpus)                       cpuCores = parseCPU(limits.cpus);
  else if (reservations.cpus)            cpuCores = parseCPU(reservations.cpus);
  else if (svc.cpu_shares)               cpuCores = svc.cpu_shares / 1024;
  else if (dbType)                       cpuCores = 1;
  else if (lightweight)                  cpuCores = 0.25;

  if (limits.memory)                     memoryMB = parseMemory(limits.memory);
  else if (reservations.memory)          memoryMB = parseMemory(reservations.memory);
  else if (svc.mem_limit)                memoryMB = parseMemory(svc.mem_limit);
  else if (dbType === 'postgres' || dbType === 'mysql') memoryMB = 1024;
  else if (dbType === 'redis')           memoryMB = 256;
  else if (dbType === 'mongo')           memoryMB = 1024;
  else if (lightweight)                  memoryMB = 128;

  // Storage from named volumes / bind mounts
  let storageMB = 0;
  const volumes: string[] = svc.volumes ?? [];
  for (const v of volumes) {
    const vStr = typeof v === 'string' ? v : (v as { source?: string }).source ?? '';
    // Heuristic: persistent volumes get 10 GB base; bind mounts get 1 GB
    if (vStr.startsWith('./') || vStr.startsWith('/')) storageMB += 1024;
    else storageMB += 10 * 1024;
  }
  if (dbType && storageMB === 0) storageMB = 20 * 1024; // 20 GB default for DB

  // Ports
  const ports: number[] = [];
  for (const p of svc.ports ?? []) {
    const pStr = String(typeof p === 'object' ? (p as { published?: number }).published ?? '' : p);
    const parsed = parseInt(pStr.split(':').pop() ?? '0', 10);
    if (!isNaN(parsed) && parsed > 0) ports.push(parsed);
  }

  const replicas: number = deploy.replicas ?? 1;

  return {
    name,
    image,
    cpuCores,
    memoryMB,
    storageMB,
    replicas,
    ports,
    hasDatabase: !!dbType,
    dbType,
    environment: svc.environment ?? {},
  };
}

export function parseCompose(filePath: string): ParsedCompose {
  const abs = path.resolve(filePath);
  if (!fs.existsSync(abs)) {
    throw new Error(`File not found: ${abs}`);
  }

  const raw = fs.readFileSync(abs, 'utf8');
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const doc = yaml.load(raw) as any;

  if (!doc || !doc.services) {
    throw new Error('No "services" key found — is this a valid docker-compose file?');
  }

  const services: ServiceResource[] = [];
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  for (const [name, svc] of Object.entries<any>(doc.services)) {
    services.push(extractResources(name, svc));
  }

  const totalStorageMB = services.reduce((sum, s) => sum + s.storageMB * s.replicas, 0);

  return { services, totalStorageMB };
}
