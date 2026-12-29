# Página de vendas: Skill de NFS-e

Página estática, sem instalação. Para colocar à venda, edite só o `config.js` e cole o link da Kiwify em `linkCompra`.

- Todos os botões usam esse link e repassam `utm_*`, `src` e `sck`.
- O pixel da Meta só carrega com o link preenchido e depois do aceite dos cookies. Envia PageView, ViewContent e AddToCart; InitiateCheckout e Purchase vêm do checkout da Kiwify.
