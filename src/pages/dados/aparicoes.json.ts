import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import { statusInfo } from '../../lib/status';
import creditos from '../../data/credits.json';

// Base de dados da API pública, gerada no build em /dados/aparicoes.json.
// O Worker em worker/index.ts lê este arquivo e aplica filtros e paginação em /api/v1/…
export const GET: APIRoute = async ({ site }) => {
  const abs = (p: string) => new URL(p, site).href;
  const todas = (await getCollection('aparicoes')).sort((a, b) => a.data.ano - b.data.ano);
  const cred = creditos as Record<string, { page: string; license: string; artist: string }>;

  const aparicoes = todas.map((e) => {
    const d = e.data;
    const c = d.imagem ? cred[d.imagem] : undefined;
    return {
      id: e.id,
      titulo: d.titulo,
      invocacao: d.invocacao,
      tipo: d.tipo,
      local: d.local,
      pais: d.pais,
      coordenadas: d.coordenadas ? { latitude: d.coordenadas[0], longitude: d.coordenadas[1] } : null,
      ano: d.ano,
      periodo: d.periodo,
      videntes: d.videntes,
      situacao: {
        codigo: d.status,
        rotulo: statusInfo[d.status].rotulo,
        descricao: d.situacao,
        autoridade: d.autoridade,
        ano_reconhecimento: d.anoReconhecimento ?? null,
      },
      festa: d.festa ?? null,
      resumo: d.resumo,
      cristo: d.cristo,
      imagem: d.imagem
        ? {
            url: abs(`/images/${d.imagem}.jpg`),
            legenda: d.legenda ?? null,
            autor: c?.artist ?? null,
            licenca: c?.license ?? null,
            fonte: c?.page ?? null,
          }
        : null,
      fontes: d.fontes,
      texto_markdown: e.body?.trim() ?? '',
      links: {
        html: abs(`/aparicoes/${e.id}/`),
        markdown: abs(`/aparicoes/${e.id}.md`),
        imagem_compartilhamento: abs(`/og/${e.id}.jpg`),
      },
    };
  });

  const situacoes = Object.entries(statusInfo).map(([codigo, s]) => ({
    codigo,
    rotulo: s.rotulo,
    descricao: s.descricao,
  }));

  return new Response(JSON.stringify({ gerado_em: new Date().toISOString(), situacoes, aparicoes }), {
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });
};
