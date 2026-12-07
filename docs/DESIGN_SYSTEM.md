# Design System DubWorks — v1

Adota os fundamentos minimalistas enviados pela direção, **sem trocar a paleta azul e ciano**. A logo oficial, foto do membro no banner e retomada de projeto permanecem. Nenhuma regra de autenticação, permissão ou banco é alterada.

## Fonte de verdade
- `tokens/design.css`: tokens CSS reutilizáveis para tipografia, espaço, raio, borda, sombra, dimensão, grid e cores atuais. Não duplicar em JSON; usar os custom properties diretamente.
- `components/ui.css`: estilos compartilhados de botões, inputs, cards, navegação, grid, formulários e estados de foco. Carregados depois das folhas legadas e da folha mobile.
- `styles/identity.css`: identidade de marca existente, com banner e ativos oficiais. Os estilos anteriores continuam como base; migrar regras legadas gradualmente para os componentes ao desenvolver novas telas.

## Escalas
Tipografia Inter/Roboto/system-ui: 14, 16, 20 px, com 32 px para títulos de página/hero. Pesos 400/500/700. Espaçamentos 4, 8, 16, 24, 32 px. Bordas 1 px; raio 4 px para controles e 8 px para cards; avatar circular por exceção. Sombra leve 0 2px 8px rgba(0,0,0,.08). Botões mínimo 40 px, inputs 44 px; alvos de toque 44 px no mobile. Conteúdo até 1200 px; grade 12 colunas, gutter 16 px; colunas responsivas e sem ocultar conteúdo. Exceções: navegação móvel compacta 12 px e títulos intermediários responsivos. Feedback adaptado à paleta para contraste (não adotar preto/branco da referência).

## Como usar
Usar as classes atuais: `.primary`, `.portal-primary`, `.auth-primary` (ação principal); `.portal-outline`, `.auth-secondary` (secundária); `.panel`, `.portal-card` (card); `.tabs` (navegação local). Manter semântica HTML, rótulos associados a inputs, foco visível, estados disabled e texto de erro. Não inventar números ou ações para módulos sem backend. Evitar sombras decorativas, estilos arbitrários e novas variantes sem necessidade.

## Cobertura
Home, projetos e subabas, membros/perfil, comercial, financeiro, relatórios, configurações, calendário, login, confirmação, cadastro, portal do membro. E-mails mantêm template HTML aprovado, pois clientes de e-mail não suportam a mesma folha CSS. Mudança visual não equivale a conclusão funcional de módulos. Validar visualmente desktop e celular, inclusive autenticação real, antes de abrir o sistema à comunidade.
