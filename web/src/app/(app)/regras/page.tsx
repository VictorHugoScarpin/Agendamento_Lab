import { INSTITUICAO } from '@/content/instituicao';
import { REGRAS_DE_USO, TERMO_DE_RESPONSABILIDADE } from '@/content/regras';

export default function RegrasPage() {
  return (
    <>
      <div className="page-head">
        <div>
          <h1 className="h1">Regras de uso</h1>
          <p className="muted" style={{ margin: '6px 0 0', maxWidth: 640 }}>
            Valem para o Laboratório de Informática e o Laboratório de Redes da {INSTITUICAO.sigla}. O sistema aplica essas regras automaticamente.
          </p>
        </div>
      </div>

      <div className="split">
        <div className="panel">
          {REGRAS_DE_USO.map((r) => (
            <div key={r.codigo} className="list-item" style={{ alignItems: 'flex-start' }}>
              <span className="badge plain accent">{r.codigo}</span>
              <div className="grow">
                <div className="h2">{r.titulo}</div>
                <p className="muted" style={{ margin: '4px 0 0' }}>
                  {r.texto}
                </p>
              </div>
            </div>
          ))}
        </div>

        <aside className="stack sticky">
          <div className="panel">
            <div className="panel-h">
              <span className="eyebrow">Termo de responsabilidade</span>
            </div>
            <div className="panel-b stack sm small muted">
              {TERMO_DE_RESPONSABILIDADE.map((t, i) => (
                <div key={i}>
                  <span className="num dim">{String(i + 1).padStart(2, '0')}</span> {t}
                </div>
              ))}
            </div>
          </div>
          <div className="panel">
            <div className="panel-h">
              <span className="eyebrow">Sobre o sistema</span>
            </div>
            <div className="panel-b small muted stack sm">
              <div>
                {INSTITUICAO.sistema} · {INSTITUICAO.sistemaNome}. Projeto acadêmico da {INSTITUICAO.nome}.
              </div>
              <div>Dúvidas ou problemas: {INSTITUICAO.contatoCoordenacao}</div>
            </div>
          </div>
        </aside>
      </div>
    </>
  );
}
