// Gera as imagens de compartilhamento (Open Graph) em 1200x630, no estilo do site.
// Roda apenas no build: o resultado são arquivos .jpg estáticos em /og/.
import fs from 'node:fs';
import path from 'node:path';
import satori from 'satori';
import { Resvg } from '@resvg/resvg-js';
import sharp from 'sharp';

const raiz = process.cwd();
const fonte = (pkg: string, arq: string) => fs.readFileSync(path.join(raiz, 'node_modules/@fontsource', pkg, 'files', arq));

let fontesCache: any[] | null = null;
function fontes() {
  if (fontesCache) return fontesCache;
  const f = (name: string, pkg: string, base: string, weight: number, style: 'normal' | 'italic' = 'normal') =>
    ['latin', 'latin-ext'].map((sub) => ({ name, data: fonte(pkg, `${base}-${sub}-${weight}-${style}.woff`), weight, style }));
  fontesCache = [
    ...f('Cinzel', 'cinzel', 'cinzel', 700),
    ...f('Cinzel', 'cinzel', 'cinzel', 600),
    ...f('Garamond', 'eb-garamond', 'eb-garamond', 400),
    ...f('Garamond', 'eb-garamond', 'eb-garamond', 400, 'italic'),
  ];
  return fontesCache;
}

function imagemBase64(nome?: string) {
  if (!nome) return null;
  const arq = path.join(raiz, 'public/images', `${nome}.jpg`);
  if (!fs.existsSync(arq)) return null;
  return `data:image/jpeg;base64,${fs.readFileSync(arq).toString('base64')}`;
}

// Pequeno auxiliar para montar a árvore de elementos que o Satori entende
type No = { type: string; props: Record<string, any> };
const h = (type: string, style: Record<string, any>, children?: any, extra: Record<string, any> = {}): No => ({
  type,
  props: { style: { display: 'flex', ...style }, children, ...extra },
});

const cores = {
  pergaminho: '#f3ecdc',
  papel: '#fbf7ee',
  tinta: '#2a231d',
  suave: '#5b4f43',
  mariano: '#1f3557',
  ouro: '#9a7529',
  ouroClaro: '#c9a55a',
  bordo: '#7a2a22',
};
const selos: Record<string, { cor: string; fundo: string }> = {
  aprovada: { cor: '#2f5d3a', fundo: '#e3ecdc' },
  permitida: { cor: '#8a5a12', fundo: '#f5e7c8' },
  'nao-analisada': { cor: '#4e5561', fundo: '#e6e6e2' },
  'nao-reconhecida': { cor: '#7a2a22', fundo: '#f2dcd6' },
};

export interface DadosOg {
  rubrica: string;
  titulo: string;
  subtitulo?: string;
  imagem?: string;
  status?: string;
  rotuloStatus?: string;
}

// A Cinzel não tem alguns acentos do Leste europeu (Š, ż, ł…): nesses casos, usa a letra base.
const paraCinzel = (t: string) =>
  [...t].map((c) => (c.charCodeAt(0) > 0xff ? c.normalize('NFD').replace(/[̀-ͯ]/g, '').replace('ł', 'l').replace('Ł', 'L') : c)).join('');

export async function gerarOg(dados: DadosOg): Promise<Buffer> {
  const d = {
    ...dados,
    titulo: paraCinzel(dados.titulo),
    rubrica: paraCinzel(dados.rubrica),
    subtitulo: dados.subtitulo && paraCinzel(dados.subtitulo),
  };
  const img = imagemBase64(d.imagem);
  const tamanhoTitulo = d.titulo.length > 42 ? 50 : d.titulo.length > 28 ? 58 : 66;
  const selo = d.status ? selos[d.status] : null;

  const arvore = h(
    'div',
    { width: 1200, height: 630, background: cores.pergaminho, fontFamily: 'Garamond', color: cores.tinta },
    [
      // Moldura da imagem
      h(
        'div',
        { width: 470, height: 630, padding: 34, background: cores.mariano, alignItems: 'center', justifyContent: 'center' },
        h(
          'div',
          { width: 402, height: 562, padding: 8, background: cores.papel, border: `2px solid ${cores.ouroClaro}` },
          img
            ? h('img', { width: 382, height: 542, objectFit: 'cover', objectPosition: 'center 25%' }, undefined, { src: img, width: 382, height: 542 })
            : h('div', { width: 382, height: 542, background: cores.mariano, alignItems: 'center', justifyContent: 'center', color: cores.ouroClaro, fontFamily: 'Cinzel', fontSize: 140 }, 'M')
        )
      ),
      // Texto
      h('div', { flex: 1, flexDirection: 'column', padding: '58px 60px 46px 56px', justifyContent: 'space-between' }, [
        h('div', { flexDirection: 'column' }, [
          h('div', { fontFamily: 'Cinzel', fontWeight: 600, fontSize: 21, letterSpacing: 4, color: cores.bordo, textTransform: 'uppercase' }, d.rubrica),
          h('div', { width: 90, height: 3, background: cores.ouroClaro, margin: '22px 0 26px' }),
          h('div', { fontFamily: 'Cinzel', fontWeight: 700, fontSize: tamanhoTitulo, lineHeight: 1.12, color: cores.mariano }, d.titulo),
          d.subtitulo
            ? h('div', { fontStyle: 'italic', fontSize: 30, lineHeight: 1.3, color: cores.suave, marginTop: 20 }, d.subtitulo)
            : h('div', {}, ''),
          selo && d.rotuloStatus
            ? h(
                'div',
                { marginTop: 28, alignSelf: 'flex-start', alignItems: 'center', padding: '8px 18px', borderRadius: 4, border: `2px solid ${selo.cor}`, background: selo.fundo, color: selo.cor, fontFamily: 'Cinzel', fontWeight: 600, fontSize: 20, letterSpacing: 2, textTransform: 'uppercase' },
                [h('div', { width: 12, height: 12, borderRadius: 6, background: selo.cor, marginRight: 12 }), d.rotuloStatus]
              )
            : h('div', {}, ''),
        ]),
        h('div', { alignItems: 'center', justifyContent: 'space-between', borderTop: `1px solid ${cores.ouroClaro}`, paddingTop: 20 }, [
          h('div', { fontFamily: 'Cinzel', fontWeight: 700, fontSize: 30, color: cores.mariano, letterSpacing: 1 }, 'Arquivo de Maria'),
          h('div', { fontStyle: 'italic', fontSize: 26, color: cores.ouro }, 'Ad Iesum per Mariam'),
        ]),
      ]),
    ]
  );

  const svg = await satori(arvore as any, { width: 1200, height: 630, fonts: fontes() });
  const png = new Resvg(svg, { fitTo: { mode: 'width', value: 1200 } }).render().asPng();
  // JPEG leve: o WhatsApp ignora imagens de prévia muito pesadas
  return sharp(png).jpeg({ quality: 84, mozjpeg: true }).toBuffer();
}
