# Cadastro e autenticação — DubWorks
Substitui o cadastro exclusivamente por convite. O login permite autocadastro por email (magic link), SMS (OTP) ou Google quando habilitados no projeto Supabase. Após autenticação, a pessoa preenche o perfil; não precisa de aprovação para acessar o portal. O campo declared_role é declarativo, sem efeito sobre autorização. Nenhuma senha é armazenada em tabelas da aplicação.
- Portal: vagas publicadas e abertas, próprios testes, projetos vinculados, perfil e permissões próprias.
- Permissões administrativas: module_permissions (módulo, ação, escopo all/linked); somente o servidor pode conceder permissões nesta etapa. member_global_roles deixou de participar da autorização.
- Autocadastro: RLS permite inserir somente o próprio perfil, sem escrever status, permissões ou dados de outro membro.
- A primeira concessão administrativa deve ser feita após verificação do perfil pela direção; o editor administrativo de permissões ainda precisa ser implementado.
- Vagas: portal_vacancies só expõe dados publicados de rodadas abertas. Publicação administrativa e upload privado de testes ainda não estão implementados; a tabela auditions já aceita a referência futura ao armazenamento privado. Não habilitar escrita de testes sem validação de escopo, prazo, propriedade do arquivo e tamanho.
- A demonstração administrativa continua separada e pública, sem dados reais.
## Configuração externa
1. Authentication > URL Configuration: Site URL https://new-dubworks-manager.vercel.app e redirect URL https://new-dubworks-manager.vercel.app/ .
2. Permitir novos cadastros no Supabase, exigir verificação de identidade e configurar SMTP próprio para uso real. Conferir template Magic Link e limites de envio.
3. Habilitar Phone e configurar provedor SMS; avaliar custos antes de ativar.
4. Configurar Google OAuth, callback https://qkribyvopluqcyeklfxb.supabase.co/auth/v1/callback e credenciais no Supabase (nunca no Git).
5. Testar os três métodos, expiração de sessão, revogação, cadastro e controle de abuso. O SDK está fixado por URL na prévia; empacotar e auditar dependências antes da produção real.
## Validação
Migração de autocadastro e permissões aplicada; teste SQL com duas identidades fictícias aprovado e revertido. Ainda não há confirmação de envio real de email/SMS, OAuth, upload ou publicação de vagas pela interface.