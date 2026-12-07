import type { APIRoute, GetStaticPaths } from 'astro';
import { getCollection } from 'astro:content';
import { statusInfo } from '../../lib/status';

// Gera /aparicoes/<slug>.md — versão em texto do artigo para download.
export const getStaticPaths: GetStaticPaths = async () => {
  const todas = await getCollection('aparicoes');
  return todas.map((entry) => ({ params: { slug: entry.id }, props: { entry } }));
};

export const GET: APIRoute = ({ props, site }) => {
  const { entry } = props as { entry: Awaited<ReturnType<typeof getCollection<'aparicoes'>>>[number] };
  const d = entry.data;
  const url = new URL(`/aparicoes/${entry.id}`, site).href;
  const texto = [
    `# ${d.titulo}`,
    `*${d.invocacao}*`,
    '',
    `- **Local:** ${d.local} (${d.pais})`,
    `- **Data:** ${d.periodo}`,
    `- **Videntes:** ${d.videntes.join('; ')}`,
    `- **Situação na Igreja:** ${statusInfo[d.status].longo} — ${d.situacao}`,
    `- **Autoridade:** ${d.autoridade}`,
    d.festa ? `- **Festa:** ${d.festa}` : '',
    '',
    entry.body?.trim() ?? '',
    '',
    '## Maria aponta para Cristo',
    '',
    `> ${d.cristo.texto}`,
    `> — ${d.cristo.referencia}`,
    '',
    '## Fontes',
    ...d.fontes.map((f) => `- [${f.titulo}](${f.url})`),
    '',
    '---',
    `Arquivo de Maria · ${url}`,
    '',
  ]
    .filter((l, i, arr) => !(l === '' && arr[i - 1] === ''))
    .join('\n');

  return new Response(texto, { headers: { 'Content-Type': 'text/markdown; charset=utf-8' } });
};
