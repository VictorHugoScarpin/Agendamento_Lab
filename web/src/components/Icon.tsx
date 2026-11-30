/** Ícones de traço simples, desenhados para o SGL (24×24). */
const caminhos = {
  inicio: 'M4 11.5 12 5l8 6.5V19a1 1 0 0 1-1 1h-4.5v-5h-5v5H5a1 1 0 0 1-1-1z',
  reservar: 'M5 6h14v13H5zM5 10h14M9 3.5V7M15 3.5V7M12 13v4M10 15h4',
  reservas: 'M5 6h14v13H5zM5 10h14M9 3.5V7M15 3.5V7M8.5 14h3M8.5 16.5h6',
  labs: 'M4 5h16v10H4zM9 19h6M12 15v4',
  regras: 'M7 3.5h7l4 4V20H7zM14 3.5V8h4M10 12h5M10 15.5h5',
  monitor: 'M12 4a3.5 3.5 0 1 1 0 7 3.5 3.5 0 0 1 0-7zM5 20c.8-3.6 3.6-5.5 7-5.5s6.2 1.9 7 5.5M17 6.5l1.5 1.5L21 5.5',
  painel: 'M4 20V10M10 20V4M16 20v-7M22 20H2',
  sair: 'M14 5h4v14h-4M10 8l-4 4 4 4M6 12h10',
  seta: 'M5 12h14M13 6l6 6-6 6',
  check: 'M5 12.5l4.5 4.5L19 7.5',
  x: 'M6 6l12 12M18 6 6 18',
  alerta: 'M12 4 3 20h18zM12 10v4.5M12 17v.5',
  relogio: 'M12 4a8 8 0 1 1 0 16 8 8 0 0 1 0-16zM12 8v4.5l3 1.5',
  rede: 'M12 4v5M6 15v-3h12v3M4 15h4v5H4zM10 15h4v5h-4zM16 15h4v5h-4zM9.5 4h5v5h-5z',
  pc: 'M4 5h16v10H4zM9 19h6M12 15v4',
} as const;

export type NomeIcone = keyof typeof caminhos;

export function Icon({ nome, tamanho = 18 }: { nome: NomeIcone; tamanho?: number }) {
  return (
    <svg width={tamanho} height={tamanho} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d={caminhos[nome]} />
    </svg>
  );
}
