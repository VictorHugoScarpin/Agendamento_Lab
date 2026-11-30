import { ROTULO_STATUS, TOM_STATUS } from '@/lib/format';
import type { StatusReserva } from '@/lib/types';

export function StatusBadge({ status }: { status: StatusReserva }) {
  return <span className={`badge ${TOM_STATUS[status]}`}>{ROTULO_STATUS[status]}</span>;
}
