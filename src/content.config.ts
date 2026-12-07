import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

export const STATUS = ['aprovada', 'permitida', 'nao-analisada', 'nao-reconhecida'] as const;

const aparicoes = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/aparicoes' }),
  schema: z.object({
    titulo: z.string(),
    invocacao: z.string(),
    tipo: z.enum(['Aparição', 'Achado milagroso', 'Aparição e lacrimação', 'Devoção', 'Santuário e devoção', 'Dogma e devoção']),
    local: z.string(),
    pais: z.string(),
    coordenadas: z.tuple([z.number(), z.number()]).optional(),
    ano: z.number().int(),
    periodo: z.string(),
    videntes: z.array(z.string()),
    status: z.enum(STATUS),
    situacao: z.string(),
    autoridade: z.string(),
    anoReconhecimento: z.number().int().optional(),
    festa: z.string().optional(),
    imagem: z.string().optional(),
    legenda: z.string().optional(),
    resumo: z.string(),
    cristo: z.object({ texto: z.string(), referencia: z.string() }),
    fontes: z.array(z.object({ titulo: z.string(), url: z.string().url() })).default([]),
  }),
});

export const collections = { aparicoes };
