// API pública do Arquivo de Maria — roda num Cloudflare Worker.
//
// Só as rotas /api/* passam por este código (ver "run_worker_first" em wrangler.jsonc);
// o resto do site continua sendo servido como arquivos estáticos, sem custo de execução.
//
//   GET /api/v1                     → índice da API
//   GET /api/v1/aparicoes           → lista com filtros e paginação
//   GET /api/v1/aparicoes/:id       → um verbete completo (com o texto em Markdown)
//   GET /api/v1/paises              → países e quantidade de verbetes
//   GET /api/v1/situacoes           → códigos de situação na Igreja
//
// Documentação: /api (página do site)

interface Env {
  ASSETS: { fetch: (req: Request | string) => Promise<Response> };
}

type Aparicao = {
  id: string;
  titulo: string;
  invocacao: string;
  tipo: string;
  local: string;
  pais: string;
  ano: number;
  videntes: string[];
  resumo: string;
  situacao: { codigo: string; rotulo: string };
  texto_markdown: string;
  fontes: unknown[];
  [k: string]: unknown;
};
type Base = { gerado_em: string; situacoes: { codigo: string; rotulo: string; descricao: string }[]; aparicoes: Aparicao[] };

const VERSAO = 'v1';
const POR_PAGINA_PADRAO = 20;
const POR_PAGINA_MAX = 100;

// A base é lida uma vez por instância do Worker e reaproveitada
let base: Base | null = null;
async function carregar(env: Env, origem: string): Promise<Base> {
  if (base) return base;
  const r = await env.ASSETS.fetch(new Request(`${origem}/dados/aparicoes.json`));
  if (!r.ok) throw new Error(`base indisponível (${r.status})`);
  base = (await r.json()) as Base;
  return base;
}

const norm = (t: string) => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, HEAD, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
};

function json(corpo: unknown, status = 200, extra: Record<string, string> = {}) {
  return new Response(JSON.stringify(corpo, null, 2), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': status === 200 ? 'public, max-age=300, s-maxage=3600' : 'no-store',
      ...CORS,
      ...extra,
    },
  });
}
const erro = (status: number, mensagem: string, detalhes?: unknown) =>
  json({ erro: { status, mensagem, ...(detalhes ? { detalhes } : {}) } }, status);

// Versão resumida usada nas listagens (sem o texto completo)
function resumo(a: Aparicao) {
  const { texto_markdown, fontes, ...resto } = a;
  return resto;
}

function inteiro(valor: string | null, nome: string, min: number, max: number): number | undefined {
  if (valor === null || valor === '') return undefined;
  const n = Number(valor);
  if (!Number.isInteger(n) || n < min || n > max) throw new ParamInvalido(nome, `deve ser um inteiro entre ${min} e ${max}`);
  return n;
}
class ParamInvalido extends Error {
  constructor(public param: string, public motivo: string) {
    super(`${param} ${motivo}`);
  }
}
const lista = (v: string | null) => (v ? v.split(',').map(norm).filter(Boolean) : []);

function listar(url: URL, b: Base) {
  const p = url.searchParams;
  const termos = norm(p.get('q') ?? '').split(/\s+/).filter(Boolean);
  const paises = lista(p.get('pais'));
  const situacoes = lista(p.get('situacao'));
  const tipos = lista(p.get('tipo'));
  const anoDe = inteiro(p.get('ano_de'), 'ano_de', -9999, 9999);
  const anoAte = inteiro(p.get('ano_ate'), 'ano_ate', -9999, 9999);
  const pagina = inteiro(p.get('pagina'), 'pagina', 1, 100000) ?? 1;
  const porPagina = inteiro(p.get('por_pagina'), 'por_pagina', 1, POR_PAGINA_MAX) ?? POR_PAGINA_PADRAO;
  const ordem = p.get('ordem') ?? 'ano';
  if (!['ano', '-ano', 'titulo', '-titulo'].includes(ordem)) throw new ParamInvalido('ordem', 'deve ser ano, -ano, titulo ou -titulo');
  const validas = b.situacoes.map((s) => s.codigo);
  const invalidas = situacoes.filter((s) => !validas.includes(s));
  if (invalidas.length) throw new ParamInvalido('situacao', `desconhecida: ${invalidas.join(', ')}. Use: ${validas.join(', ')}`);

  let res = b.aparicoes.filter((a) => {
    if (termos.length) {
      const texto = norm([a.titulo, a.invocacao, a.tipo, a.local, a.pais, a.videntes.join(' '), a.resumo].join(' '));
      if (!termos.every((t) => texto.includes(t))) return false;
    }
    if (paises.length && !paises.includes(norm(a.pais))) return false;
    if (situacoes.length && !situacoes.includes(a.situacao.codigo)) return false;
    if (tipos.length && !tipos.some((t) => norm(a.tipo).includes(t))) return false;
    if (anoDe !== undefined && a.ano < anoDe) return false;
    if (anoAte !== undefined && a.ano > anoAte) return false;
    return true;
  });

  const desc = ordem.startsWith('-');
  const campo = ordem.replace('-', '');
  res = res.sort((x, y) => {
    const r = campo === 'titulo' ? x.titulo.localeCompare(y.titulo, 'pt') : x.ano - y.ano;
    return desc ? -r : r;
  });

  const total = res.length;
  const totalPaginas = Math.max(1, Math.ceil(total / porPagina));
  const inicio = (pagina - 1) * porPagina;
  const pag = (n: number) => {
    const u = new URL(url);
    u.searchParams.set('pagina', String(n));
    return u.href;
  };

  return {
    dados: res.slice(inicio, inicio + porPagina).map(resumo),
    paginacao: {
      pagina,
      por_pagina: porPagina,
      total,
      total_paginas: totalPaginas,
      anterior: pagina > 1 ? pag(pagina - 1) : null,
      proxima: pagina < totalPaginas ? pag(pagina + 1) : null,
    },
    filtros: Object.fromEntries([...p.entries()].filter(([k]) => !['pagina', 'por_pagina'].includes(k))),
  };
}

export default {
  async fetch(req: Request, env: Env): Promise<Response> {
    const url = new URL(req.url);
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });
    if (req.method !== 'GET' && req.method !== 'HEAD') return erro(405, 'Método não permitido. Use GET.');

    // Fora de /api, entrega o site estático normalmente
    if (!url.pathname.startsWith('/api/')) return env.ASSETS.fetch(req);

    const caminho = url.pathname.replace(/\/+$/, '');
    const raiz = `${url.origin}/api/${VERSAO}`;

    try {
      const b = await carregar(env, url.origin);

      if (caminho === '/api' || caminho === `/api/${VERSAO}`) {
        return json({
          nome: 'API do Arquivo de Maria',
          versao: VERSAO,
          documentacao: `${url.origin}/api-docs/`,
          atualizado_em: b.gerado_em,
          total_aparicoes: b.aparicoes.length,
          rotas: {
            aparicoes: `${raiz}/aparicoes`,
            aparicao: `${raiz}/aparicoes/{id}`,
            paises: `${raiz}/paises`,
            situacoes: `${raiz}/situacoes`,
          },
        });
      }

      if (caminho === `/api/${VERSAO}/aparicoes`) return json(listar(url, b));

      const m = caminho.match(new RegExp(`^/api/${VERSAO}/aparicoes/([a-z0-9-]+)$`));
      if (m) {
        const a = b.aparicoes.find((x) => x.id === m[1]);
        return a ? json({ dados: a }) : erro(404, `Verbete "${m[1]}" não encontrado.`);
      }

      if (caminho === `/api/${VERSAO}/paises`) {
        const cont = new Map<string, number>();
        for (const a of b.aparicoes) cont.set(a.pais, (cont.get(a.pais) ?? 0) + 1);
        const dados = [...cont.entries()]
          .map(([pais, total]) => ({ pais, total, aparicoes: `${raiz}/aparicoes?pais=${encodeURIComponent(pais)}` }))
          .sort((x, y) => x.pais.localeCompare(y.pais, 'pt'));
        return json({ dados });
      }

      if (caminho === `/api/${VERSAO}/situacoes`) {
        const dados = b.situacoes.map((s) => ({
          ...s,
          total: b.aparicoes.filter((a) => a.situacao.codigo === s.codigo).length,
          aparicoes: `${raiz}/aparicoes?situacao=${s.codigo}`,
        }));
        return json({ dados });
      }

      return erro(404, 'Rota não encontrada.', { rotas_disponiveis: `${raiz}` });
    } catch (e) {
      if (e instanceof ParamInvalido) return erro(400, `Parâmetro inválido: ${e.param} ${e.motivo}.`);
      return erro(500, 'Erro interno ao processar a requisição.');
    }
  },
};
