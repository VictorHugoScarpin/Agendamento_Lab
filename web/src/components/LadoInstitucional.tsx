'use client';

import { FOTOS } from '@/content/instituicao';
import type { Laboratorio } from '@/lib/types';
import { useDados } from '@/lib/useDados';
import { Foto } from './Foto';
import { Marca } from './Shell';

/** Lado esquerdo das telas de login e cadastro: foto do laboratório e ocupação de agora. */
export function LadoInstitucional() {
  const { dados: labs } = useDados<Laboratorio[]>('/laboratorios');
  return (
    <section className="auth-side">
      <Foto src={FOTOS.login} alt="Laboratório de informática da FAP" />
      <Marca grande />
      <div style={{ marginTop: 'auto', marginBottom: 24 }}>
        <h1 className="display">Reserve seu horário nos laboratórios de Informática e de Redes.</h1>
        <p style={{ maxWidth: 460, marginTop: 12, color: '#d5deeb' }}>
          Escolha o computador, acompanhe a aprovação do técnico e veja quanto cada sala está ocupada.
        </p>
      </div>
      {labs && (
        <div className="auth-status" style={{ marginTop: 0 }}>
          {labs.map((l) => (
            <div key={l.id}>
              <b className="num">
                {Math.max(0, l.agora.capacidade - l.agora.vagasEmUso)}
                <span style={{ fontSize: 14, fontWeight: 400 }}> de {l.agora.capacidade} livres</span>
              </b>
              <span>
                {l.nome} · {l.agora.aberto ? 'aberto agora' : `abre às ${l.abre}`}
              </span>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
