import { Activity, AlertTriangle, ShieldCheck } from 'lucide-react';
import type { RiskLevel } from '../config/riskConfig.ts';

interface RiskBadgeProps {
  level: RiskLevel | string;
  size?: 'sm' | 'md';
}

export function RiskBadge({ level, size = 'sm' }: RiskBadgeProps) {
  const normalized = level === 'Lower' || level === 'Medium' || level === 'Higher' ? level : 'Medium';

  const config = {
    Lower: {
      label: 'Lower risk',
      classes:
        'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800/80',
      Icon: ShieldCheck,
    },
    Medium: {
      label: 'Medium risk',
      classes:
        'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800/80',
      Icon: AlertTriangle,
    },
    Higher: {
      label: 'Higher risk',
      classes:
        'bg-rose-50 text-rose-800 border-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800/80',
      Icon: Activity,
    },
  }[normalized];

  const Icon = config.Icon;
  const padding = size === 'md' ? 'px-3 py-1.5 text-xs' : 'px-2.5 py-1 text-xs';

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-lg border font-medium whitespace-nowrap shrink-0 ${padding} ${config.classes}`}
    >
      <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      <span>{config.label}</span>
    </span>
  );
}
