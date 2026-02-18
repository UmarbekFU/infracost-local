import { CloudProvider } from '../types';

// Prices from DigitalOcean public pricing (Feb 2026)
// https://www.digitalocean.com/pricing
const do_provider: CloudProvider = {
  name: 'DigitalOcean',
  shortName: 'DO',
  currency: 'USD',

  compute: [
    // Basic Droplets (shared CPU)
    { name: 'Basic 512MB',  cpuCores: 1,  memoryMB: 512,  pricePerMonth: 4,    description: 'Basic · 1 vCPU · 512 MB' },
    { name: 'Basic 1GB',    cpuCores: 1,  memoryMB: 1024, pricePerMonth: 6,    description: 'Basic · 1 vCPU · 1 GB' },
    { name: 'Basic 2GB',    cpuCores: 1,  memoryMB: 2048, pricePerMonth: 12,   description: 'Basic · 1 vCPU · 2 GB' },
    { name: 'Basic 4GB',    cpuCores: 2,  memoryMB: 4096, pricePerMonth: 24,   description: 'Basic · 2 vCPU · 4 GB' },
    { name: 'Basic 8GB',    cpuCores: 4,  memoryMB: 8192, pricePerMonth: 48,   description: 'Basic · 4 vCPU · 8 GB' },
    // General Purpose (dedicated CPU)
    { name: 'GP 8GB',       cpuCores: 2,  memoryMB: 8192,  pricePerMonth: 63,  description: 'General · 2 vCPU · 8 GB (dedicated)' },
    { name: 'GP 16GB',      cpuCores: 4,  memoryMB: 16384, pricePerMonth: 126, description: 'General · 4 vCPU · 16 GB (dedicated)' },
    { name: 'GP 32GB',      cpuCores: 8,  memoryMB: 32768, pricePerMonth: 252, description: 'General · 8 vCPU · 32 GB (dedicated)' },
    // Memory-optimized
    { name: 'Mem 16GB',     cpuCores: 2,  memoryMB: 16384, pricePerMonth: 84,  description: 'Memory · 2 vCPU · 16 GB' },
    { name: 'Mem 32GB',     cpuCores: 4,  memoryMB: 32768, pricePerMonth: 168, description: 'Memory · 4 vCPU · 32 GB' },
  ],

  storage: {
    pricePerGBMonth: 0.10,   // Block Storage
    minimumGB: 1,
  },

  managedDB: {
    postgres: { small: 15,  medium: 50,  large: 100  },
    mysql:    { small: 15,  medium: 50,  large: 100  },
    redis:    { small: 15,  medium: 30,  large: 60   },
    mongo:    { small: 15,  medium: 50,  large: 100  },
  },

  egress: 0.01,        // $0.01/GB over free tier
  loadBalancer: 12,    // $12/month per LB
};

export default do_provider;
