import { hmParaMin, hora, minParaHm, minutosDoDia } from '@/lib/format';

interface Bloco {
  id: string;
  inicio: string;
  fim: string;
  status: string;
  rotulo?: string;
}

/** Barra do dia (abertura → fechamento) com os blocos reservados. */
export function Timeline({ abre, fecha, blocos, mostrarAgora = true }: { abre: string; fecha: string; blocos: Bloco[]; mostrarAgora?: boolean }) {
  const ini = hmParaMin(abre);
  const fim = hmParaMin(fecha);
  const total = fim - ini;
  const pos = (m: number) => `${Math.min(100, Math.max(0, ((m - ini) / total) * 100))}%`;
  const agora = minutosDoDia(new Date());
  const marcas = [ini, ini + total / 4, ini + total / 2, ini + (3 * total) / 4, fim].map((m) => minParaHm(Math.round(m / 30) * 30));

  return (
    <div>
      <div className="timeline">
        {blocos.map((b) => {
          const a = minutosDoDia(b.inicio);
          const z = minutosDoDia(b.fim);
          return (
            <div
              key={b.id}
              className={`blk ${b.status === 'PENDENTE' ? 'pend' : ''}`}
              style={{ left: pos(a), width: `calc(${pos(z)} - ${pos(a)})` }}
              title={`${hora(b.inicio)}–${hora(b.fim)}${b.rotulo ? ` · ${b.rotulo}` : ''}`}
            />
          );
        })}
        {mostrarAgora && agora > ini && agora < fim && <div className="now" style={{ left: pos(agora) }} />}
      </div>
      <div className="timeline-axis">
        {marcas.map((m, i) => (
          <span key={i}>{m}</span>
        ))}
      </div>
    </div>
  );
}
