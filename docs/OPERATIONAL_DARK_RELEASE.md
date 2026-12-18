# Central operacional e tema sólido
Solicitação de 18/12/2026: fundo mais escuro, sem degradês, e informações imediatamente visíveis.

## Implementação
- Paleta de fundo #090e16, superfície #141e2b e navegação #0f1723; preserva logo, imagens de projeto e azul/ciano da marca.
- Na Home de contas com projects/view/all, central com projetos em andamento, filas de avaliações históricas agrupadas por projeto, filtros de situação e links diretos.
- No catálogo, filtros por situação preservam os cards limpos aprovados; os atalhos por projeto ficam na central da Home.
- Em Entregas, acompanhamento semanal primeiro, com todos os personagens previstos, filtros por episódio/semana/nome, indicadores separados por status e link para o envio original quando disponível.
- O envio histórico exibe o dublador identificado no próprio envio, e não substitui o histórico pelo nome da escala atual.
- Rascunhos, permissões, dados existentes e integração vigente foram preservados. Não há migração de banco, escrita em massa, dados fictícios ou alterações no legado.

## Limites
A central contabiliza os registros históricos disponíveis e diferencia avaliação de falta de entrega. Entregas nativas, integração Drive/Forms, avaliação e aprovação nativa de testes com escalação transacional e substituições futuras dependem de validar os serviços e políticas do Supabase. Não considerar o sistema completo só por esta atualização de interface. A visão semanal não inclui semanas sem escalação suficiente e não confirma vínculos ambíguos. Não afirmar que um personagem deixou de entregar apenas com base em registros não reconciliados.

## Validação
- node --check em todos os módulos JavaScript e script de build.
- npm test: testes de classificação de entregas, conservação do autor histórico e precedência das avaliações.
- Build integral e teste visual autenticado pendentes neste ambiente: dependência Supabase indisponível no cache local e binário Chromium ausente.
- Validar a prévia Vercel, login e as telas de administração e membro com dados reais antes de incorporar em produção.
