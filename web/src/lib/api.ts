const BASE = (process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3333').replace(/\/$/, '');
const CHAVE_TOKEN = 'sgl.token';

export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
  ) {
    super(message);
  }
}

export const token = {
  ler: () => (typeof window === 'undefined' ? null : window.localStorage.getItem(CHAVE_TOKEN)),
  salvar: (t: string) => window.localStorage.setItem(CHAVE_TOKEN, t),
  limpar: () => window.localStorage.removeItem(CHAVE_TOKEN),
};

async function request<T>(metodo: string, caminho: string, corpo?: unknown): Promise<T> {
  const headers: Record<string, string> = {};
  const t = token.ler();
  if (t) headers.Authorization = `Bearer ${t}`;
  if (corpo !== undefined) headers['Content-Type'] = 'application/json';

  let resp: Response;
  try {
    resp = await fetch(`${BASE}${caminho}`, { method: metodo, headers, body: corpo === undefined ? undefined : JSON.stringify(corpo) });
  } catch {
    throw new ApiError('Não foi possível falar com o servidor. Verifique sua conexão.', 0);
  }

  const texto = await resp.text();
  const dados = texto ? JSON.parse(texto) : null;
  if (!resp.ok) {
    const msg = Array.isArray(dados?.message) ? dados.message[0] : dados?.message;
    if (resp.status === 401 && t) token.limpar();
    throw new ApiError(msg || 'Algo deu errado. Tente de novo.', resp.status);
  }
  return dados as T;
}

export const api = {
  get: <T>(caminho: string) => request<T>('GET', caminho),
  post: <T>(caminho: string, corpo?: unknown) => request<T>('POST', caminho, corpo ?? {}),
  patch: <T>(caminho: string, corpo?: unknown) => request<T>('PATCH', caminho, corpo ?? {}),
};
