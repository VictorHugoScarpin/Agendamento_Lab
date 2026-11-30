/** Textos e imagens institucionais exibidos no site (mantidos pelo PO). */
export const INSTITUICAO = {
  sigla: 'FAP',
  nome: 'Faculdade Adventista do Paraná',
  sistema: 'SGL',
  sistemaNome: 'Sistema de Gerenciamento de Laboratórios',
  contatoCoordenacao: 'coordenacao@fap.edu.br',
  /** Logo oficial (web/public/marca/logo-fap.svg). Se não existir, aparece a sigla. */
  logo: '/marca/logo-fap.svg',
};

/**
 * Fotos dos laboratórios (coloque os arquivos em web/public/fotos/).
 * Se uma foto não existir, o site mostra só a cor de fundo — nada quebra.
 */
export const FOTOS = {
  login: '/fotos/login.jpg',
  laboratorio: {
    'LAB-INF': '/fotos/lab-informatica.jpg',
    'LAB-RED': '/fotos/lab-redes.jpg',
  } as Record<string, string>,
};
