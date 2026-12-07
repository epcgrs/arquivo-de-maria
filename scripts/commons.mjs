#!/usr/bin/env node
// Ferramenta para buscar e baixar imagens do Wikimedia Commons, com crédito.
//
// Buscar candidatas (mostra título, tamanho, licença e autor):
//   node scripts/commons.mjs buscar "Lourdes apparition painting" "Fatima 1917"
//
// Baixar (salva em public/images/<slug>.jpg e registra o crédito em src/data/credits.json):
//   node scripts/commons.mjs baixar lourdes="Virgilio Tojetti 1877 Our Lady of Lourdes.jpg"
//
// A API do Wikimedia limita requisições rápidas; o script espera entre chamadas.

import fs from 'node:fs';
import path from 'node:path';

const RAIZ = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const PASTA = path.join(RAIZ, 'public/images');
const CREDITOS = path.join(RAIZ, 'src/data/credits.json');
const UA = { 'User-Agent': 'arquivo-de-maria/1.0 (catalogo de aparicoes marianas)' };
const espera = (ms) => new Promise((r) => setTimeout(r, ms));
const semTags = (s = '') => s.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();

async function api(params) {
  const u = new URL('https://commons.wikimedia.org/w/api.php');
  Object.entries({ format: 'json', action: 'query', ...params }).forEach(([k, v]) => u.searchParams.set(k, v));
  for (let t = 0; t < 6; t++) {
    const txt = await (await fetch(u, { headers: UA })).text();
    try { return JSON.parse(txt); } catch { await espera(15000 * (t + 1)); }
  }
  throw new Error('API do Wikimedia não respondeu');
}

const ii = { prop: 'imageinfo', iiprop: 'url|extmetadata|size', iiurlwidth: '1280', iiextmetadatafilter: 'LicenseShortName|Artist' };

async function buscar(termos) {
  for (const q of termos) {
    await espera(5000);
    const j = await api({ generator: 'search', gsrsearch: `${q} filetype:bitmap`, gsrnamespace: '6', gsrlimit: '6', ...ii });
    console.log(`\n=== ${q}`);
    for (const p of Object.values(j.query?.pages ?? {})) {
      const i = p.imageinfo[0], m = i.extmetadata ?? {};
      console.log(` - ${p.title.replace(/^File:/, '')}  ${i.width}x${i.height} | ${m.LicenseShortName?.value} | ${semTags(m.Artist?.value).slice(0, 50)}`);
    }
  }
}

async function baixar(pares) {
  const creditos = JSON.parse(fs.readFileSync(CREDITOS, 'utf8'));
  for (const par of pares) {
    const [slug, ...resto] = par.split('=');
    const titulo = resto.join('=');
    await espera(5000);
    const j = await api({ titles: `File:${titulo}`, ...ii });
    const p = Object.values(j.query.pages)[0];
    if (!p.imageinfo) { console.log(`ERRO ${slug}: arquivo não encontrado`); continue; }
    const i = p.imageinfo[0], m = i.extmetadata ?? {};
    await espera(2000);
    const res = await fetch(i.thumburl || i.url, { headers: UA });
    if (!res.ok) { console.log(`ERRO ${slug}: HTTP ${res.status}`); continue; }
    const destino = path.join(PASTA, `${slug}.jpg`);
    fs.writeFileSync(destino, Buffer.from(await res.arrayBuffer()));
    creditos[slug] = {
      title: titulo,
      page: i.descriptionurl,
      license: m.LicenseShortName?.value,
      artist: semTags(m.Artist?.value) || 'Autor desconhecido',
    };
    console.log(`ok ${slug} — ${creditos[slug].license} | ${creditos[slug].artist}`);
  }
  fs.writeFileSync(CREDITOS, JSON.stringify(creditos, null, 2) + '\n');
}

const [cmd, ...args] = process.argv.slice(2);
if (cmd === 'buscar') await buscar(args);
else if (cmd === 'baixar') await baixar(args);
else console.log('Uso: node scripts/commons.mjs buscar "termo" | baixar slug="Arquivo.jpg"');
