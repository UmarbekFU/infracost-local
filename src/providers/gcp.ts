import { CloudProvider } from '../types';

// GCP Compute Engine pricing (us-central1, Linux, Feb 2026)
// Using e2 (cost-optimized) and n2 (balanced) instance families
const gcp_provider: CloudProvider = {
  name: 'Google Cloud (GCE)',
  shortName: 'GCP',
  currency: 'USD',

  compute: [
    // e2 shared-core (cost optimized)
    { name: 'e2-micro',     cpuCores: 0.25, memoryMB: 1024,  pricePerMonth: 6.11,  description: 'e2-micro · 0.25 vCPU · 1 GB' },
    { name: 'e2-small',     cpuCores: 0.5,  memoryMB: 2048,  pricePerMonth: 13.37, description: 'e2-small · 0.5 vCPU · 2 GB' },
    { name: 'e2-medium',    cpuCores: 1,    memoryMB: 4096,  pricePerMonth: 26.73, description: 'e2-medium · 1 vCPU · 4 GB' },
    // e2 standard
    { name: 'e2-standard-2', cpuCores: 2,   memoryMB: 8192,  pricePerMonth: 48.92, description: 'e2-standard-2 · 2 vCPU · 8 GB' },
    { name: 'e2-standard-4', cpuCores: 4,   memoryMB: 16384, pricePerMonth: 97.84, description: 'e2-standard-4 · 4 vCPU · 16 GB' },
    { name: 'e2-standard-8', cpuCores: 8,   memoryMB: 32768, pricePerMonth: 195.7, description: 'e2-standard-8 · 8 vCPU · 32 GB' },
    // n2 highmem (memory optimized)
    { name: 'n2-highmem-2', cpuCores: 2,    memoryMB: 16384, pricePerMonth: 90.44, description: 'n2-highmem-2 · 2 vCPU · 16 GB' },
    { name: 'n2-highmem-4', cpuCores: 4,    memoryMB: 32768, pricePerMonth: 180.9, description: 'n2-highmem-4 · 4 vCPU · 32 GB' },
  ],

  storage: {
    pricePerGBMonth: 0.04,   // Persistent Disk standard
    minimumGB: 10,
  },

  managedDB: {
    // Cloud SQL pricing
    postgres: { small: 24,  medium: 70,  large: 155  },
    mysql:    { small: 24,  medium: 70,  large: 155  },
    redis:    { small: 20,  medium: 55,  large: 120  },  // Memorystore
    mongo:    { small: 30,  medium: 80,  large: 180  },  // Atlas on GCP
  },

  egress: 0.08,        // $0.08/GB egress (North America)
  loadBalancer: 18.26, // HTTP(S) LB base
};

export default gcp_provider;
