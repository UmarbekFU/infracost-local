#!/usr/bin/env ts-node
import { Command } from 'commander';
import * as path from 'path';
import * as fs from 'fs';
import { parseCompose } from './parser';
import { estimate } from './estimator';
import { renderEstimate, renderComparison } from './renderer';
import do_provider   from './providers/digitalocean';
import aws_provider  from './providers/aws';
import gcp_provider  from './providers/gcp';
import { CloudProvider } from './types';

const PROVIDERS: Record<string, CloudProvider> = {
  do:  do_provider,
  aws: aws_provider,
  gcp: gcp_provider,
};

const program = new Command();

program
  .name('infracost-local')
  .description(
    'Estimate monthly cloud costs from a docker-compose file.\n' +
    'The indie hacker cost estimator — before you deploy, see what it\'ll cost.'
  )
  .version('1.0.0');

program
  .command('estimate [file]')
  .alias('e')
  .description('Estimate costs for a docker-compose file')
  .option('-p, --provider <name>', 'Cloud provider: do | aws | gcp | all', 'all')
  .option('--self-hosted-db', 'Treat DB containers as self-hosted VMs, not managed services')
  .option('--no-lb', 'Skip load balancer cost')
  .option('--json', 'Output raw JSON')
  .action((file: string | undefined, options) => {
    const composePath = file ?? findCompose();

    if (!composePath) {
      console.error(
        '✗ No docker-compose file found. Pass a path or run from a directory containing one.'
      );
      process.exit(1);
    }

    let parsed;
    try {
      parsed = parseCompose(composePath);
    } catch (err) {
      console.error(`✗ ${(err as Error).message}`);
      process.exit(1);
    }

    const providerKey: string = options.provider.toLowerCase();
    const targetProviders: CloudProvider[] =
      providerKey === 'all'
        ? Object.values(PROVIDERS)
        : [PROVIDERS[providerKey]].filter(Boolean);

    if (targetProviders.length === 0) {
      console.error(`✗ Unknown provider "${options.provider}". Choose: do, aws, gcp, all`);
      process.exit(1);
    }

    const estimateOpts = {
      useManagedDB: !options.selfHostedDb,
      includeLoadBalancer: options.lb === false ? false : undefined,
    };

    const estimates = targetProviders.map((p) => estimate(parsed, p, estimateOpts));

    if (options.json) {
      console.log(JSON.stringify(estimates, null, 2));
      return;
    }

    if (estimates.length === 1) {
      renderEstimate(estimates[0]);
    } else {
      // Show all, then comparison
      for (const est of estimates) {
        renderEstimate(est);
      }
      renderComparison(estimates);
    }
  });

program
  .command('providers')
  .description('List supported cloud providers and their pricing tiers')
  .action(() => {
    for (const [key, prov] of Object.entries(PROVIDERS)) {
      console.log(`\n[${key.toUpperCase()}] ${prov.name}`);
      console.log('  Instance tiers:');
      for (const tier of prov.compute) {
        console.log(
          `    ${tier.name.padEnd(16)}  ${tier.description.padEnd(36)}  $${tier.pricePerMonth}/mo`
        );
      }
      console.log(`  Storage: $${prov.storage.pricePerGBMonth}/GB/mo`);
      console.log(`  Load Balancer: $${prov.loadBalancer}/mo`);
    }
    console.log('');
  });

program.parse(process.argv);

// ── helpers ──────────────────────────────────────────────────────────────────

function findCompose(): string | null {
  const names = [
    'docker-compose.yml',
    'docker-compose.yaml',
    'compose.yml',
    'compose.yaml',
  ];
  for (const name of names) {
    const p = path.join(process.cwd(), name);
    if (fs.existsSync(p)) return p;
  }
  return null;
}
