# Accounts

Site de finanças pessoais em português. O acesso usa uma conta com e-mail e senha. Os lançamentos, orçamentos, metas, recorrências e configurações ficam vinculados à conta no Supabase.

Na visão geral, selecione um mês no gráfico para atualizar os indicadores. Use **Ctrl+K** ou **⌘K** para buscar páginas e lançamentos. O botão no topo da barra lateral recolhe e expande o menu.

## Rodar localmente

Na raiz do repositório, execute o comando abaixo com o Python 3.

```bash
python -m http.server 3000
```

Acesse [http://localhost:3000](http://localhost:3000). O site usa HTML, CSS e JavaScript e cada conta começa sem lançamentos de exemplo.

## Se o acesso demorar

Se o serviço de autenticação falhar ou a abertura levar mais de 10 segundos, clique em **Tentar novamente**. O Accounts também tenta renovar a sessão em segundo plano. Uma falha temporária do serviço não exige trocar a senha nem apagar os dados do navegador.

## Configurar o Supabase

1. Aplique a migração em `supabase/migrations` no projeto Supabase do Accounts.
2. Em `supabase-config.js`, informe a URL do projeto e a chave pública `sb_publishable_…`. Use apenas uma chave pública no navegador.
3. Nas configurações de autenticação, defina a URL do site e permita os endereços usados para confirmação de cadastro e recuperação de senha. Mantenha `http://localhost:3000/` autorizado durante o desenvolvimento.
4. Configure SMTP próprio para enviar os e-mails de cadastro e recuperação aos usuários do app. O [serviço de e-mail padrão do Supabase](https://supabase.com/docs/guides/auth/auth-smtp) é destinado a testes com membros da organização.

## Importar dados da versão anterior

Se você já usava o Saldo, abra o app no mesmo navegador e endereço usados anteriormente. Depois de entrar em uma conta sem dados salvos, vá a **Configurações → Minha conta → Importar dados deste navegador**. A importação copia os dados para a conta identificada no diálogo e preserva o armazenamento original no navegador.

## Testes

Execute `node --test tests/account-store.test.cjs` para verificar as consultas por conta e o tratamento de gravações concorrentes.

Para testar o acesso, mantenha o servidor local na porta 3000 e execute os comandos abaixo em outro terminal com Node.js 22 ou superior. Os testes usam Chromium e Playwright com sessões fictícias e respostas simuladas do Supabase.

```bash
npm install --no-save --package-lock=false playwright@1.62.1
npx playwright install chromium
node --test tests/auth.browser.cjs
```
