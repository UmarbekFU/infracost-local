import chalk from 'chalk';
import { CostEstimate, ServiceCostBreakdown } from './types';

const $ = (n: number) =>
  n === 0 ? chalk.dim('—') : `$${n.toFixed(2)}`;

const confidenceColor = {
  high:   chalk.green,
  medium: chalk.yellow,
  low:    chalk.red,
};

function bar(value: number, max: number, width = 20): string {
  const filled = Math.round((value / max) * width);
  const empty  = width - filled;
  return chalk.cyan('█'.repeat(Math.max(0, filled))) + chalk.dim('░'.repeat(Math.max(0, empty)));
}

function serviceRow(b: ServiceCostBreakdown, maxTotal: number): string {
  const replicaTag = b.replicas > 1 ? chalk.dim(` ×${b.replicas}`) : '';
  const name = chalk.bold(b.service.padEnd(18)) + replicaTag;
  const inst = chalk.dim(b.instance.padEnd(24));
  const total = chalk.white(`$${b.total.toFixed(2).padStart(7)}/mo`);
  const miniBar = bar(b.total, maxTotal, 14);
  return `  ${name}  ${inst}  ${miniBar}  ${total}`;
}

export function renderEstimate(est: CostEstimate): void {
  const providerLabel = chalk.bold.blue(est.provider);
  const confLabel = confidenceColor[est.confidence](`[${est.confidence} confidence]`);

  console.log('');
  console.log(chalk.bold('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━'));
  console.log(` infracost-local  ${providerLabel}  ${confLabel}`);
  console.log(chalk.bold('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━'));
  console.log('');

  const maxTotal = Math.max(...est.services.map((s) => s.total), 1);

  // Header
  console.log(
    chalk.dim(
      `  ${'SERVICE'.padEnd(18)}  ${'INSTANCE'.padEnd(24)}  ${'COST SHARE'.padEnd(16)}  MONTHLY`
    )
  );
  console.log(chalk.dim('  ' + '─'.repeat(71)));

  for (const svc of est.services) {
    console.log(serviceRow(svc, maxTotal));

    // Sub-breakdown
    if (svc.compute > 0 || svc.storage > 0 || (svc.db ?? 0) > 0) {
      const parts: string[] = [];
      if (svc.compute > 0)    parts.push(`compute ${$(svc.compute)}`);
      if (svc.storage > 0)    parts.push(`storage ${$(svc.storage)}`);
      if ((svc.db ?? 0) > 0)  parts.push(`managed-db ${$(svc.db ?? 0)}`);
      console.log(chalk.dim(`     └─ ${parts.join('  ·  ')}`));
    }

    for (const note of svc.notes) {
      console.log(chalk.dim(`     ⚠  ${note}`));
    }
  }

  // Totals
  console.log('');
  console.log(chalk.dim('  ' + '─'.repeat(71)));

  const printLine = (label: string, value: number) => {
    if (value === 0) return;
    console.log(
      `  ${chalk.dim(label.padEnd(44))}  ${chalk.white(`$${value.toFixed(2).padStart(7)}/mo`)}`
    );
  };

  printLine('Compute subtotal',     est.subtotalCompute);
  printLine('Storage subtotal',     est.subtotalStorage);
  printLine('Managed DB subtotal',  est.subtotalDB);
  printLine('Load balancer',        est.loadBalancer);

  console.log('');
  const totalStr = `$${est.total.toFixed(2)}/mo`;
  console.log(
    `  ${chalk.bold('ESTIMATED TOTAL'.padEnd(44))}  ${chalk.bold.green(totalStr.padStart(10))}`
  );
  console.log('');

  // Headline for easy reading
  const rounded = Math.round(est.total);
  console.log(
    chalk.bold.white(
      `  ✦  This setup will cost ~$${rounded}/month on ${est.provider}.`
    )
  );

  // Warnings
  if (est.warnings.length > 0) {
    console.log('');
    console.log(chalk.yellow('  Heads-up:'));
    for (const w of est.warnings) {
      console.log(chalk.yellow(`  · ${w}`));
    }
  }

  console.log('');
  console.log(chalk.bold('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━'));
  console.log('');
}

export function renderComparison(estimates: CostEstimate[]): void {
  console.log('');
  console.log(chalk.bold('━━  Provider Comparison  ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━'));
  console.log('');

  const sorted = [...estimates].sort((a, b) => a.total - b.total);
  const cheapest = sorted[0].total;

  for (const est of sorted) {
    const pct = est.total === cheapest
      ? chalk.green(' cheapest')
      : chalk.dim(` +${Math.round(((est.total - cheapest) / cheapest) * 100)}% vs cheapest`);

    const bar20 = bar(est.total, sorted[sorted.length - 1].total, 20);
    const total = chalk.bold(`$${est.total.toFixed(2).padStart(8)}/mo`);
    const name  = est.provider.padEnd(22);
    console.log(`  ${chalk.blue(name)}  ${bar20}  ${total}${pct}`);
  }

  console.log('');
  console.log(chalk.dim(`  Confidence: estimates based on public list prices, on-demand rates.`));
  console.log(chalk.dim(`  Reserved/committed-use discounts can reduce costs 30-60%.`));
  console.log('');
}
