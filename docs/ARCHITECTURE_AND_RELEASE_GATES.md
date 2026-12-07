# Arquitetura e critérios de liberação — DubWorks Manager

## Escopo
Sistema independente do legado. Não reutilizar código, credenciais, IDs de pastas ou registros antigos sem autorização específica. Desktop e mobile têm views independentes e compartilham serviços e banco. A interface publicada continua demonstrativa até autenticação e APIs reais serem verificadas.

## Fonte de verdade
Projeto > temporada > episódio > semana/corte. Números de semanas são locais ao episódio. Escala de personagens e atribuição de dubladores são relacionamentos por UUID, nunca por nome ou número de linha. Uma entrega deve referenciar escala e atribuição compatíveis. Cortes têm início e fim reais.

## Seleção
Separar rodada, vaga, candidatura, avaliação e atribuição. Seleção emergencial exige motivo. Aprovação de teste não conta como entrega. Atribuição permanente e específica por episódio são distintas; não alterar retroativamente atribuições ou entregas. Atribuição manual exige justificativa. Escopo a partir de um episódio, substituições futuras e conflito de escalas precisam de serviço transacional e testes adicionais.

## Integrações
Origem de Forms por episódio e ID externo. Resposta bruta identificada por origem + ID da resposta; não inferir vínculos por nomes. Uma resposta pode gerar entregas por semana/personagem e vários arquivos. Dados ambíguos vão à fila needs_review. A sincronização não escreve avaliações. Implementar importador idempotente, controle de concorrência, retentativas, reconciliação, notificações após commit e validação de acesso a pastas pelo servidor. Não tratar logs de erro como sincronização bem-sucedida.

## Segurança
RLS em todas as tabelas. Nenhuma escrita direta por clientes anon/authenticated nesta fase. Leitura limitada ao catálogo autorizado e ao próprio perfil/vínculos. Papéis globais controlados pelo servidor, sem autoelevação. Não colocar chave service_role no navegador. APIs futuras devem autenticar usuário e verificar a operação e o recurso; service_role não substitui autorização. Criar contas reais apenas pelo fluxo autorizado de Auth. Validar matriz de cargos antes de liberar módulos sensíveis.

## Comercial e financeiro
Clientes, contatos, negociações, propostas versionadas, contratos, parcerias gratuitas e documentos imutáveis. Valores em decimal/centavos; propostas aprovadas e contratos assinados preservados. Numeração de versão transacional. Separar faturamento, contas a pagar/receber, baixas, caixa e competência. Nenhum valor entra no saldo apenas porque existe proposta ou contrato. Validações e políticas financeiras ainda não implementadas.

## Gate de liberação
- Migrações versionadas e reprodução em ambiente isolado.
- Testes negativos de integridade e permissões, inclusive identidade e concorrência.
- Testes de importação repetida, falhas de integração e avaliações preservadas.
- Testes de troca de episódios, substituição, múltiplas semanas e membros em vários projetos.
- Testes de revogação, autorização por recurso e ausência de acesso entre projetos.
- Testes de restauração de backup, rollback e observabilidade.
- Testes de interface desktop e mobile; erros não podem ser apresentados como dados vazios.

## Estado em 07/12/2026
Migração inicial recuperada do histórico do banco e versionada. Migração de reforço aplicada ao projeto novo; 10 assertivas de integridade executadas com fixtures revertidas. Diagnóstico de segurança retornou avisos informativos de RLS sem políticas nas tabelas mantidas fechadas. A autorização completa de operações, testes de RLS por identidades reais, autenticação de usuários, auditoria de atores, serviços de negócio, integrações externas, CRM, financeiro, backups e testes de navegador ainda estão pendentes. Nenhum deploy novo da aplicação nesta etapa.
