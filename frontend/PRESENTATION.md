# Apresentação do JRCA Hub

Melhorias visuais aplicadas ao frontend, preservando os mocks, a arquitetura existente e a configuração do Google AI Studio. Nenhuma alteração no backend, banco, endpoints ou dependências foi feita neste trabalho.

## Roteiro de demonstração

1. Na tela de login, escolha Admin, Gestor ou Colaborador nos cards de acesso.
2. O tour abre automaticamente na primeira visita de cada perfil neste navegador. Use Esc ou Pular tour para dispensar; ele continua disponível no menu do perfil.
3. Use Ctrl+K (ou Cmd+K) para buscar páginas, colaboradores e documentos. Setas selecionam, Enter abre e Esc fecha. Documentos têm uma prévia com acesso à biblioteca.
4. No menu do perfil, ative Cores da minha unidade. A preferência vale para a sessão; não altera a configuração corporativa do CMS.
5. Veja as notificações agrupadas em Hoje, Ontem e Anteriores, com ícones e indicação textual das não lidas.
6. No perfil pessoal, acompanhe a barra de preenchimento de foto, biografia, interesses e competências.
7. No feed, expanda textos longos e experimente as reações por hover ou pelo botão de seleção. No mural, confirme uma leitura para visualizar o feedback.
8. Entre no Dashboard administrativo. Os indicadores têm sparklines; o engajamento aparece em um medidor circular. O mapa de calor apresenta uma distribuição ilustrativa de acessos.
9. No dashboard ou relatórios, use o ícone Modo apresentação no cabeçalho. Ele oculta a navegação e os avisos transitórios. Esc retorna; Imprimir usa o diálogo de impressão do navegador.

## Arquivos desta implementação

| Arquivo | Alteração | Responsabilidade |
|---|---|---|
| `src/components/auth/LoginPage.tsx` | Modificado | Cards demo, apresentação da marca, contagem local de colaboradores e acessibilidade do formulário |
| `src/components/shared/CommandPalette.tsx` | Criado | Busca local, atalhos, seleção por teclado e prévia de documentos respeitando audiência |
| `src/App.tsx` | Modificado | Montagem da busca global dentro do contexto existente |
| `src/components/layout/PortalLayout.tsx` | Modificado | Atalho da busca, grupos de notificações e opção de cores por unidade |
| `src/components/layout/AdminLayout.tsx` | Modificado | Busca, modo apresentação, saída por Esc e impressão |
| `src/components/admin/AdminDashboard.tsx` | Modificado | KPIs responsivos com sparklines e medidor de engajamento |
| `src/components/admin/AccessHeatmap.tsx` | Criado | Tabela de acessos simulados por unidade e horário |
| `src/context/IntranetContext.tsx` | Modificado | Preferência visual de unidade e tour inicial por usuário |
| `src/utils/unitTheme.ts` | Criado | Paleta determinística para as unidades, independente do CMS |
| `src/components/portal/ProfilePage.tsx` | Modificado | Capa, tempo de empresa e progresso de preenchimento |
| `src/components/portal/SocialFeedPage.tsx` | Modificado | Expansão de posts e seletor de reações no hover, mantendo o botão |
| `src/components/portal/MuralPage.tsx` | Modificado | Correção da exibição de confetti após confirmação no modal |
| `src/components/portal/SystemsPage.tsx` | Modificado | Estado sem resultados com limpeza dos filtros |
| `src/components/shared/Skeleton.tsx` | Refinado | Placeholder de publicação e identificação do carregamento |
| `src/components/shared/EmptyState.tsx` | Refinado | Hierarquia visual, legibilidade e ação de limpeza |
| `src/components/shared/SafeImage.tsx` | Modificado | Shimmer durante carregamento real da imagem e alternativa acessível |
| `src/components/shared/Modal.tsx` | Modificado | Contenção do foco, Esc e retorno do foco ao fechar |
| `src/components/shared/OnboardingTour.tsx` | Modificado | Semântica acessível, foco de teclado e saída por Esc |
| `src/components/shared/ToastContainer.tsx` | Modificado | Identificação para ocultar avisos na apresentação e impressão |
| `src/index.css` | Modificado | Foco visível, movimento reduzido, toque, login e impressão |
| `scripts/check-presentation.cjs` | Criado | Verificação dos fluxos em navegador isolado e capturas |

## Validação realizada

- `rtk proxy npm run lint`: passou (`tsc --noEmit`).
- `rtk proxy npm run build`: passou.
- Teste em Chrome headless isolado: passou nos três perfis demo, tour inicial, busca, retorno do foco, filtro do dashboard, apresentação/impressão, perfil, tema, notificações, estado vazio e feed.
- Viewports verificados no teste: desktop de 1440px, portal de 360/390/768px, dashboard de 430px e login mobile de 390px.
- Nenhum erro JavaScript nem chamada a `/api/` foi registrado nos fluxos testados.
- Capturas inspecionadas: login desktop/mobile, dashboard desktop/mobile, perfil e portal mobile. Arquivos em `artifacts/presentation/`.
- `git diff --check` apontou uma linha vazia adicional no final de `src/types/intranet.ts`, arquivo que este trabalho não editou.
- Revisão proporcional pelas [Web Interface Guidelines](https://raw.githubusercontent.com/vercel-labs/web-interface-guidelines/main/command.md), com foco nas novas interações, teclado e movimento reduzido; não constitui auditoria integral do sistema.

O script usa Playwright ou Playwright Core disponível no ambiente, sem adicionar dependências ao projeto:

```text
rtk proxy npm run dev -- --host 127.0.0.1 --port 4173
rtk proxy node scripts/check-presentation.cjs <caminho-do-playwright-core>
```

`DEMO_URL` permite apontar o teste para outra porta. As capturas são regeneradas em cada execução. O teste usa a preferência por movimento reduzido para estabilizar os fluxos e as imagens; as animações em velocidade normal não passaram por comparação visual automatizada.

## Limites preservados

As ações continuam em memória, com as exceções de armazenamento local já existentes e a nova marcação de tour visto por perfil. A busca não chama serviços externos. O mapa de calor é explicitamente ilustrativo, calculado a partir da base mockada; não representa telemetria real. As sparklines usam as séries mockadas gerais do período, enquanto o medidor e o mapa aceitam o recorte de unidades por estado.

As datas fixas do cenário de demonstração foram preservadas. O build ainda avisa sobre bundle acima de 500 kB e uso de `__dirname` na configuração do Vite. Não houve implantação, commit, migração ou execução do backend.
