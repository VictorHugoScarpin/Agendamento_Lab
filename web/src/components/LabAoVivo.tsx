import { FOTOS } from '@/content/instituicao';
import type { Laboratorio } from '@/lib/types';
import { Foto } from './Foto';
import { SeatMap } from './SeatMap';

/** Cartão com foto, situação de agora e planta do laboratório. */
export function LabAoVivo({ lab, compacto, acoes }: { lab: Laboratorio; compacto?: boolean; acoes?: React.ReactNode }) {
  const { aberto, computadoresEmUso, vagasEmUso, capacidade } = lab.agora;
  const livres = Math.max(0, capacidade - vagasEmUso);
  const manut = lab.computadores.length - capacidade;
  const estado = !aberto ? { t: 'Fechado', c: 'mute' } : livres === 0 ? { t: 'Lotado', c: 'err' } : vagasEmUso > 0 ? { t: 'Em uso', c: 'info' } : { t: 'Livre', c: 'ok' };

  return (
    <div className="panel">
      <div className="foto">
        <Foto src={FOTOS.laboratorio[lab.codigo]} alt={lab.nome} />
        <div className="legenda">
          <div className="row between">
            <b>{lab.nome}</b>
            <span className={`badge ${estado.c}`}>{estado.t}</span>
          </div>
          <span>
            {lab.bloco} · das {lab.abre} às {lab.fecha}
          </span>
        </div>
      </div>
      <div className="panel-b stack sm">
        <div className="row between">
          <span className="small muted">
            <b className="num" style={{ color: 'var(--text)' }}>
              {livres}
            </b>{' '}
            de {capacidade} computadores livres agora
          </span>
          {manut > 0 && <span className="small dim">{manut} em manutenção</span>}
        </div>
        <SeatMap computadores={lab.computadores} planta={lab.planta} emUso={new Set(computadoresEmUso)} compacto={compacto} />
        {acoes}
      </div>
    </div>
  );
}
