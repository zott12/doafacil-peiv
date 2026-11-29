# Responsividade e versão mobile (PWA)

Código: [`app/frontend`](../app/frontend) — React 18 + Vite + React Router + Axios + `vite-plugin-pwa` (Workbox).

## Responsividade (mobile-first)

O CSS ([`src/styles/global.css`](../app/frontend/src/styles/global.css)) é escrito primeiro para o celular; as media queries só acrescentam layout para telas maiores.

| Faixa | Largura | Navegação | Layout |
|---|---|---|---|
| Celular | < 600 px | barra inferior fixa (5 abas) + cabeçalho compacto | 1 coluna; tabelas viram cartões; formulários em coluna; modal abre de baixo ("bottom sheet"); botão "Quero doar" fixo acima da barra |
| Tablet | 600–839 px | barra inferior | grade de 2 colunas; formulários em 2 colunas; modal centralizado |
| Notebook | 840–1099 px | menu no topo, barra inferior some | tabelas reais; página da campanha com painel lateral fixo |
| Desktop | ≥ 1100 px | menu no topo | grade de 3 colunas |

Outros cuidados:

* Viewport com `viewport-fit=cover` e `env(safe-area-inset-*)` para o notch e a barra de gestos do iPhone.
* Áreas de toque de no mínimo 44 px; inputs com fonte de 16 px (o iOS não dá zoom ao focar); `inputMode="numeric"` nos campos de quantidade.
* Tipografia fluida com `clamp()`; grades com `minmax(0, 1fr)` para nada estourar a largura.
* Tabelas responsivas sem duplicar componente: no celular cada `<td>` mostra seu rótulo via `data-rotulo`.
* `prefers-reduced-motion`, foco visível, link "pular para o conteúdo", estilos de impressão.

## PWA

| Requisito | Implementação |
|---|---|
| Manifest | gerado pelo `vite-plugin-pwa` (`vite.config.js`): nome, `display: standalone`, `start_url`, cores, ícones 192/512 + **maskable**, atalhos ("Campanhas", "Minhas doações") e screenshots |
| Service worker | Workbox (`generateSW`) — precache do app shell (HTML, JS, CSS, ícones) |
| Offline | `NetworkFirst` (timeout 4 s) para `GET` públicos de campanhas, instituições e relatórios; imagens em `CacheFirst`; rotas autenticadas e `POST/PATCH` nunca vão para o cache |
| Fallback de navegação | qualquer rota abre o `index.html` do cache (o React Router resolve) |
| Aviso de offline | banner "Você está offline…" e botão de doar desabilitado sem internet |
| Atualização | `registerType: 'prompt'`: quando há versão nova aparece "Nova versão disponível — Atualizar"; verifica a cada 1 h |
| Instalação | botão "Instalar o app" com o evento `beforeinstallprompt` (Android/Chrome/Edge) e instruções para iPhone (Safari → Adicionar à Tela de Início) |
| Modo app | no modo `standalone` o rodapé do site some e o app ocupa a tela toda |
| iOS | `apple-touch-icon`, `apple-mobile-web-app-capable`, `theme-color` |

### Verificação

* Chrome DevTools Protocol `Page.getInstallabilityErrors` → **nenhum erro** (o app é instalável).
* Teste automatizado com o navegador em modo offline: a lista de campanhas e a página da campanha abrem a partir do cache e o banner de offline aparece.
* Prints de celular (390×844), tablet (820×1180) e desktop (1280×800) no PDF da Entrega 2.
