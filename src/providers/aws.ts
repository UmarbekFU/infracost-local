import { CloudProvider } from '../types';

// AWS EC2 on-demand pricing (us-east-1, Linux, Feb 2026)
// App containers priced as ECS on EC2 (not Fargate, which is more expensive)
const aws_provider: CloudProvider = {
  name: 'AWS (EC2/ECS)',
  shortName: 'AWS',
  currency: 'USD',

  compute: [
    // t3 general purpose (burstable)
    { name: 't3.micro',   cpuCores: 2,  memoryMB: 1024,  pricePerMonth: 8.35,  description: 't3.micro · 2 vCPU · 1 GB (burstable)' },
    { name: 't3.small',   cpuCores: 2,  memoryMB: 2048,  pricePerMonth: 16.79, description: 't3.small · 2 vCPU · 2 GB (burstable)' },
    { name: 't3.medium',  cpuCores: 2,  memoryMB: 4096,  pricePerMonth: 33.58, description: 't3.medium · 2 vCPU · 4 GB (burstable)' },
    { name: 't3.large',   cpuCores: 2,  memoryMB: 8192,  pricePerMonth: 67.16, description: 't3.large · 2 vCPU · 8 GB (burstable)' },
    { name: 't3.xlarge',  cpuCores: 4,  memoryMB: 16384, pricePerMonth: 134.0, description: 't3.xlarge · 4 vCPU · 16 GB (burstable)' },
    // m5 general purpose (steady-state)
    { name: 'm5.large',   cpuCores: 2,  memoryMB: 8192,  pricePerMonth: 70.08, description: 'm5.large · 2 vCPU · 8 GB' },
    { name: 'm5.xlarge',  cpuCores: 4,  memoryMB: 16384, pricePerMonth: 140.2, description: 'm5.xlarge · 4 vCPU · 16 GB' },
    { name: 'm5.2xlarge', cpuCores: 8,  memoryMB: 32768, pricePerMonth: 280.3, description: 'm5.2xlarge · 8 vCPU · 32 GB' },
    // r5 memory-optimized
    { name: 'r5.large',   cpuCores: 2,  memoryMB: 16384, pricePerMonth: 91.98, description: 'r5.large · 2 vCPU · 16 GB (memory opt)' },
    { name: 'r5.xlarge',  cpuCores: 4,  memoryMB: 32768, pricePerMonth: 184.0, description: 'r5.xlarge · 4 vCPU · 32 GB (memory opt)' },
  ],

  storage: {
    pricePerGBMonth: 0.08,   // EBS gp3
    minimumGB: 8,
  },

  managedDB: {
    // RDS pricing (db.t3.micro / db.t3.small / db.m5.large)
    postgres: { small: 25,  medium: 80,   large: 180  },
    mysql:    { small: 25,  medium: 80,   large: 180  },
    redis:    { small: 16,  medium: 50,   large: 110  },  // ElastiCache
    mongo:    { small: 57,  medium: 115,  large: 230  },  // DocumentDB
  },

  egress: 0.09,         // $0.09/GB out after 100 GB free
  loadBalancer: 22.27,  // ALB base ~$16.43 + LCU
};

export default aws_provider;
