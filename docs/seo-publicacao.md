# Busca e apresentação do site

O build gera HTML legível sem JavaScript, metadados por rota, sitemap, robots e página 404. As imagens públicas são derivadas dos arquivos originais; `npm run seo:assets` regenera os ícones e as fotos de apresentação. `npm run build && npm run test:seo` valida a publicação. O favicon SVG continua disponível, acompanhado de ICO, PNG e Apple Touch Icon.

## Configuração

`seo.config.json` define identidade, domínio, imagens e modo. `official` exige domínio HTTPS definitivo, sem barra final; `demo` sempre produz `noindex, follow`, inclusive na página inicial. O domínio da demonstração deve ser informado em `origin` quando estiver disponível. Sem domínio conhecido, seus cartões usam caminhos relativos e precisam dessa configuração para máxima compatibilidade. Não use domínios temporários em `origin` nos sites oficiais: previews devem apontar canonicamente ao domínio oficial e receber noindex na hospedagem.

As rotas e o conteúdo vêm de `src/entry-seo.tsx`, que renderiza os mesmos componentes usados pela aplicação. O cliente mantém createRoot: após o carregamento, React substitui o HTML estático e inicializa as interações, sem hidratar relógios e preferências gerados no build. Não incluir estado de visitantes, segredos ou dados privados na pré-renderização. Os dados estruturados usam microdata Schema.org, preservando a CSP sem scripts inline adicionais.

## Publicação

Publicar somente `dist/`. A Vercel usa arquivos estáticos e clean URLs; não adicionar fallback global para index.html. No Cloudflare Pages, a existência de `404.html` desativa o fallback automático de SPA, preservando status 404 para endereços desconhecidos; arquivos .html atendem as rotas existentes. Validar `/`, rotas de serviço, assets e uma URL inexistente após publicar. O Vite preview não reproduz necessariamente o status 404 da hospedagem.

No domínio oficial, redirecionar variantes www/sem www e HTTP para o endereço canônico com redirecionamento permanente, preservando caminho e consulta. No Cloudflare, essa regra deve ser configurada no domínio; `vercel.json` não configura o Cloudflare. Previews e domínios pages.dev devem receber noindex ou redirecionamento para o domínio oficial conforme a função da publicação, sem bloquear o rastreamento do noindex.

## Cadastro nos buscadores

Verificar a propriedade do domínio no Google Search Console e Bing Webmaster Tools, preferindo DNS. Enviar `/sitemap.xml` e inspecionar as páginas principais. A verificação depende de acesso às contas/DNS; nenhum token deve entrar em Git ou VITE_*. Não enviar a demonstração. Brave e outros buscadores podem descobrir o site por links públicos; não há cadastro universal nem garantia de posição, favicon ou miniatura. Open Graph configura compartilhamentos; a miniatura de pesquisa também depende das imagens e do conteúdo escolhidos pelo buscador.

Após publicar, solicitar nova inspeção e acompanhar indexação e erros. Mudanças em ícones e imagens dependem do cache dos serviços. Não considerar um teste local como comprovação de reindexação.

## Próximos sites

1. Copiar `scripts/seo.mjs`, `scripts/check-seo.mjs`, `seo.config.json` e `.github/workflows/seo.yml` para o novo projeto Vite/React.
2. Instalar sharp como devDependency e criar `src/entry-seo.tsx` exportando `pages()` com path, title, description e render() para cada rota e `/404`.
3. Definir identidade real, domínio, tipo Schema.org, ícone SVG e retrato original; usar modo demo até existir publicação oficial. Ajustar o gerador de cartão à marca do novo site, sem reutilizar dados ou foto da Iara.
4. Gerar os assets, acrescentar `node scripts/seo.mjs` ao final do build e registrar `test:seo`. Adaptar a lista de rotas no verificador à aplicação.
5. Conferir CSP, hospedagem e cabeçalhos; executar as verificações, revisar as imagens e cadastrar o novo domínio nos buscadores.

Esse padrão requer adoção em cada novo repositório; não monitora projetos futuros automaticamente. A CI impede aceitar alterações com metadados incompletos quando configurada como verificação obrigatória nas regras do repositório.

## Domínio oficial do portfólio

O domínio principal é `https://www.andsonrocha.com.br/`, confirmado pelo proprietário. Cadastre `andsonrocha.com.br` como propriedade de domínio no Search Console, verificando o DNS por TXT. Sitemap: `https://www.andsonrocha.com.br/sitemap.xml`. Na Vercel, confirme que esse domínio serve produção e configure as variantes sem www e andsonrocha.vercel.app para redirecionar ao domínio principal, preservando caminho e consulta. Metadados, canônicos, microdata e sitemap são gerados com o domínio próprio.
