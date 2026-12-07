export const statusInfo = {
  aprovada: {
    rotulo: 'Aprovada',
    longo: 'Reconhecida · culto público aprovado',
    descricao:
      'A autoridade competente reconheceu o fato e autorizou o culto público: santuário, peregrinações e liturgia.',
  },
  permitida: {
    rotulo: 'Devoção permitida',
    longo: 'Devoção autorizada, sem juízo definitivo',
    descricao:
      'A Igreja permite a devoção dos fiéis (nihil obstat ou autorização do bispo), sem declarar a origem sobrenatural do fenômeno.',
  },
  'nao-analisada': {
    rotulo: 'Não analisada',
    longo: 'Sem pronunciamento oficial',
    descricao:
      'Ainda não há juízo da autoridade eclesiástica. Recomenda-se prudência e fidelidade ao bispo local.',
  },
  'nao-reconhecida': {
    rotulo: 'Não reconhecida',
    longo: 'Juízo negativo da autoridade',
    descricao: 'A autoridade competente concluiu que não se trata de fenômeno sobrenatural.',
  },
} as const;

export type Status = keyof typeof statusInfo;
