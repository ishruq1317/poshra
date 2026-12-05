import { Ban, CircleCheck, Inbox, PackageCheck, ShieldAlert, ShieldCheck, Sparkles, TriangleAlert, Truck, Undo2 } from 'lucide-react';
import { useApp } from '@/app/store';
import type { Risk } from '@/domain/insights';
import type { OrderStatus } from '@/domain/types';
import { Badge, type Tone } from './kit';

export const STATUS_ICON = { new: Inbox, confirmed: CircleCheck, shipped: Truck, delivered: PackageCheck, returned: Undo2, cancelled: Ban } as const;
const STATUS_TONE: Record<OrderStatus, Tone> = { new: 'marigold', confirmed: 'neel', shipped: 'neutral', delivered: 'jute', returned: 'alta', cancelled: 'neutral' };

export function StatusBadge({ status }: { status: OrderStatus }) {
  const { t } = useApp();
  return (
    <Badge tone={STATUS_TONE[status]} icon={STATUS_ICON[status]}>
      {t(`status.${status}`)}
    </Badge>
  );
}

const RISK_ICON = { new: Sparkles, trusted: ShieldCheck, watch: TriangleAlert, risky: ShieldAlert } as const;
const RISK_TONE: Record<Risk, Tone> = { new: 'neutral', trusted: 'jute', watch: 'marigold', risky: 'alta' };

export function RiskBadge({ risk }: { risk: Risk }) {
  const { t } = useApp();
  return (
    <Badge tone={RISK_TONE[risk]} icon={RISK_ICON[risk]}>
      {t(`risk.${risk}`)}
    </Badge>
  );
}
