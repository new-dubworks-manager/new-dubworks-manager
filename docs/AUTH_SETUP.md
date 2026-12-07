# Login — configuração necessária
A aplicação usa Supabase Auth, PKCE e chave publicável. E-mail: magic link (template padrão com ConfirmationURL). SMS: OTP; requer provedor configurado e pode gerar custos. Google: OAuth com credenciais próprias no Supabase e callback autorizado no Google Cloud. Nenhuma senha é armazenada em tabelas da aplicação. O login sem senha por e-mail/SMS usa shouldCreateUser:false; OAuth pode criar conta Auth conforme configurações do projeto, mas não concede perfil ou papel. A aplicação verifica sessão no Auth e perfil ativo em members antes de confirmar autorização. Nenhum dado real é exibido até os módulos autorizados estarem prontos. O modo demonstração é público e não contém dados reais.

## Configurar no painel
1. Authentication > URL Configuration: Site URL https://new-dubworks-manager.vercel.app e redirect URL https://new-dubworks-manager.vercel.app/ . Adicionar outros hosts somente se realmente necessários.
2. E-mail: configurar SMTP próprio para uso real, conferir template Magic Link, limites e envio para usuários autorizados.
3. SMS: habilitar Phone e configurar provedor/credenciais; avaliar custos e limites antes de ativar.
4. Google: criar OAuth Client no Google Cloud, registrar callback https://qkribyvopluqcyeklfxb.supabase.co/auth/v1/callback e configurar Client ID/Secret no Supabase. Não colocar segredos no Git.
5. Provisionar contas Auth e associar UUID Auth a perfil ativo members pelo fluxo administrativo; nunca conceder cargos automaticamente por e-mail ou nome.
6. Testar cada método com conta autorizada e não autorizada, revogação, erro de rede, expiração, logout e redirects. Validar RLS por identidade e revisar política de cadastro OAuth antes de liberar produção real.
O frontend inicial consulta os provedores habilitados e mantém métodos indisponíveis desativados. O SDK é carregado por URL com versão fixada nesta prévia; para produção real, empacotar e auditar dependências com lockfile. Não há validação de envio real neste commit.
