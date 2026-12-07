import type { APIRoute, GetStaticPaths } from 'astro';
import { getCollection } from 'astro:content';
import { gerarOg, type DadosOg } from '../../lib/og';
import { statusInfo } from '../../lib/status';

// Imagens de compartilhamento (1200x630), geradas no build:
//   /og/<slug>.jpg  → uma por verbete
//   /og/inicio.jpg, /og/mapa.jpg, /og/linha-do-tempo.jpg, /og/sobre.jpg → páginas gerais
export const getStaticPaths: GetStaticPaths = async () => {
  const todas = await getCollection('aparicoes');

  const verbetes = todas.map((entry) => {
    const d = entry.data;
    const dados: DadosOg = {
      rubrica: `${d.tipo} · ${d.pais} · ${d.ano}`,
      titulo: d.titulo,
      subtitulo: d.invocacao !== d.titulo ? d.invocacao : undefined,
      imagem: d.imagem,
      status: d.status,
      rotuloStatus: statusInfo[d.status].longo,
    };
    return { params: { slug: entry.id }, props: { dados } };
  });

  const paginas: Record<string, DadosOg> = {
    inicio: {
      rubrica: 'Catálogo das aparições marianas',
      titulo: 'Arquivo de Maria',
      subtitulo: `História, mensagem e situação oficial de ${todas.length} aparições e devoções a Nossa Senhora.`,
      imagem: 'hero-imaculada',
    },
    mapa: { rubrica: 'O mundo visitado pela Mãe', titulo: 'Mapa das aparições', subtitulo: 'Do Tepeyac a Kibeho, de Saragoça a Akita.', imagem: 'guadalupe' },
    'linha-do-tempo': { rubrica: 'Dois mil anos', titulo: 'Linha do tempo', subtitulo: 'Século após século, a Mãe aponta para o Filho.', imagem: 'pilar' },
    sobre: { rubrica: 'Sobre o Arquivo', titulo: 'Por Maria, a Jesus', subtitulo: 'Como a Igreja discerne as aparições marianas.', imagem: 'imaculada' },
  };
  const gerais = Object.entries(paginas).map(([slug, dados]) => ({ params: { slug }, props: { dados } }));

  return [...verbetes, ...gerais];
};

export const GET: APIRoute = async ({ props }) => {
  const jpg = await gerarOg((props as { dados: DadosOg }).dados);
  return new Response(new Uint8Array(jpg), { headers: { 'Content-Type': 'image/jpeg' } });
};
