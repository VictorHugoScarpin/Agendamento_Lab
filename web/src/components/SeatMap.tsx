import type { Computador, Planta } from '@/lib/types';

interface Props {
  computadores: Computador[];
  planta: Planta | null;
  /** Computadores ocupados no horário escolhido (por número). */
  ocupados?: Set<number>;
  /** Computadores em uso agora. */
  emUso?: Set<number>;
  selecionados?: Set<number>;
  /** Se passado, os computadores viram botões. */
  onEscolher?: (pc: Computador) => void;
  /** Permite clicar em computadores ocupados (ex.: consultar quem usou). */
  clicarOcupados?: boolean;
  compacto?: boolean;
}

const PLANTA_PADRAO: Planta = { colunas: 'repeat(6, 1fr)', linhas: 5, gapLinhas: 8 };

/**
 * Planta da sala vista de cima, com o quadro na frente.
 * Cada computador é desenhado como uma mesa; a borda grossa é o lado do monitor (para onde o aluno olha).
 */
export function SeatMap({ computadores, planta, ocupados, emUso, selecionados, onEscolher, clicarOcupados, compacto }: Props) {
  const p = planta ?? PLANTA_PADRAO;
  const altura = compacto ? 22 : 38;

  return (
    <div className={`planta ${compacto ? 'compacta' : ''}`}>
      <div className="planta-quadro">Quadro</div>
      <div
        className="planta-sala"
        style={{
          gridTemplateColumns: p.colunas,
          gridTemplateRows: `repeat(${p.linhas}, ${altura}px)`,
          rowGap: compacto ? Math.round(p.gapLinhas / 2) : p.gapLinhas,
        }}
      >
        {computadores.map((pc) => {
          const manut = pc.status === 'MANUTENCAO';
          const sel = selecionados?.has(pc.numero);
          const ocupado = ocupados?.has(pc.numero);
          const uso = emUso?.has(pc.numero);
          const estado = sel ? 'sel' : manut ? 'manut' : ocupado ? 'ocupado' : uso ? 'uso' : onEscolher ? 'livre' : '';
          const situacao = manut ? 'em manutenção' : ocupado ? 'ocupado' : uso ? 'em uso' : 'livre';
          const titulo = `PC ${pc.numero}${pc.bancada ? ` · ${pc.bancada}` : ''} · ${situacao}`;
          const classe = `mesa ori-${pc.orientacao} ${estado}`;
          const estilo = { gridColumn: pc.coluna, gridRow: pc.fila };

          if (!onEscolher) {
            return (
              <div key={pc.id} className={classe} style={estilo} title={titulo}>
                {pc.numero}
              </div>
            );
          }
          return (
            <button
              key={pc.id}
              type="button"
              className={classe}
              style={estilo}
              title={titulo}
              aria-label={titulo}
              aria-pressed={!!sel}
              disabled={manut || (ocupado && !clicarOcupados)}
              onClick={() => onEscolher(pc)}
            >
              {pc.numero}
            </button>
          );
        })}
      </div>
    </div>
  );
}
