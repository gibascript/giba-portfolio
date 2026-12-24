# Arquitetura

Portfólio de Gilberto Alves, implementado a partir do protótipo **"Portfolio A -
Workbench"** do Claude Design. O site imita um editor de código: um hero em tela
cheia que, ao rolar, dá lugar a um workbench com explorer, abas, editor, paleta
de comandos e barra de status. Cada seção do portfólio é um "arquivo".

> Este documento descreve o que existe no código e o roteiro das próximas
> etapas. Itens marcados como _planejado_ ainda não foram implementados.

## Composição da tela

```mermaid
flowchart TD
  App["app.tsx"] --> Locale["LocaleProvider (pt-BR | en)"]
  Locale --> Workbench["WorkbenchProvider (arquivo ativo, estágio, clipboard)"]
  Workbench --> Stage["features/stage (camadas, rolagem, foco)"]
  Stage --> Hero["features/hero"]
  Stage --> Shell["features/workbench (barra de título, explorer, abas, editor)"]
  Workbench --> Palette["features/command-palette"]
  Workbench --> Status["features/app-status (barra de status)"]
  Shell --> Files["about · experience · projects · certifications · stack · education · testimonials · contact"]
```

O workbench não importa as features das seções: recebe do `app.tsx` a prop
`files`, um `Record<WorkbenchFileId, ComponentType>`, mantendo a regra de que
uma feature nunca importa outra. O tipo exige as 8 seções.

### Workbench (`features/workbench`)

```
┌ header: ☰ (só < md) · gilberto-alves. · arquivo — portfolio · Baixar currículo ┐
├ nav explorer (260px) ┬ abas (Arquivos abertos) ─────────────────────────────┤
│ PORTFOLIO            │ portfolio › arquivo                                 │
│   arquivos…          ├━━━━━━━━━ progresso ━━━━━━━━━───────────────────────┤
│ LINKS                │ 1  │ sobre.md (até 980px)                          │
│   GitHub ↗           │ 2  │ [ ← contato.sh     experiencia.ts → ]         │
│   LinkedIn ↗         │ …  │ experiencia.ts                                │
│   Baixar currículo ↓ │    │ … os 8 arquivos, em uma só rolagem (main)     │
└──────────────────────┴────┴───────────────────────────────────────────────┘
```

- Abaixo de `md` (860px) o explorer vira gaveta sobre o editor, aberta pelo ☰
  (`aria-expanded`/`aria-controls`). Abrir qualquer arquivo fecha a gaveta.
- A barra de abas mostra sempre os 8 arquivos. Quando não cabem, a aba ativa é
  mantida à vista movendo só o `scrollLeft` da própria barra
  (`scrollIntoView` rolaria também os ancestrais e, no Chrome, cancelaria a
  rolagem do editor).
- A numeração de linhas acompanha a altura do conteúdo inteiro
  (`ResizeObserver`, uma linha a cada 20px) e é `aria-hidden`.
- Cada arquivo termina com o próprio pager (um `group` nomeado pelo arquivo),
  que leva aos vizinhos **daquele** arquivo, com volta nas pontas.

### Rolagem contínua do editor (`useReel`)

O `main` é um único contêiner de rolagem nativa (sem scroll-snap, sem
interceptar a roda, sem biblioteca) com os 8 arquivos empilhados na ordem de
`workbenchFileIds`, cada um em um elemento `data-chapter`.

```mermaid
flowchart LR
  Open["openFile / stepFile / URL"] -->|"visit + 1"| Jump["useReelJump: rola até o arquivo"]
  Jump --> Lock["useJumpLock: ignora os arquivos no caminho"]
  Lock -->|"chegou, parou ou foi interrompido"| Follow
  Scroll["scroll (1 por quadro)"] --> Follow["useReelPlace: arquivo no meio da tela"]
  Follow -->|"só se mudou"| Reach["reachFile (URL: replaceState)"]
  Scroll --> Paint["--reel-progress (linha do topo)"]
```

- **Arquivo ativo:** é o que cruza o meio do `main`. Cada arquivo tem pelo
  menos 70% da altura do `main` (`min-h-chapter`) e o último, 100%
  (`min-h-chapter-last`), então todo arquivo aberto alcança o topo e continua
  ativo ali, em qualquer tela. As medidas usam `cqh`: o `main` é um _size
  container_.
- **Salto:** abrir um arquivo o ativa na hora e trava o acompanhamento até a
  rolagem terminar. A trava observa a posição a cada quadro e solta ao chegar
  ou após 20 quadros parados; não depende de `scrollend`. Roda, toque ou tecla
  de rolagem cancelam o salto onde ele estiver; um novo salto substitui o
  anterior.
- O salto é suave com o workbench à vista, e instantâneo vindo do hero, em um
  link direto e com `prefers-reduced-motion`.
- **Lugar do leitor:** quando o layout muda (idioma, tamanho da janela, fonte
  que chega depois), a rolagem volta ao mesmo ponto do mesmo arquivo. A
  ancoragem do navegador fica desligada, porque nem todos a têm.
- **Por quadro** só muda a variável CSS `--reel-progress`; o React renderiza
  apenas quando o arquivo ativo muda.
- **Bordas:** a utilidade `reel` esmaece o topo (24px) e o fim (48px) com
  `mask-image`. O respiro de cada arquivo é maior que o esmaecimento, e o
  `scroll-padding` mantém o foco do teclado fora dele. A linha de progresso
  fica fora do `main`, sem máscara. Não há barra de rolagem no `main`, no hero
  nem nas abas (`no-scrollbar`).
- **Entrada das seções:** `Section` surge uma única vez, ao ser vista
  (`IntersectionObserver` com `threshold` 0, pois no celular uma seção tem
  várias telas de altura). Com movimento reduzido o conteúdo nunca é escondido.

### Barra de status (`features/app-status`)

Esquerda: arquivo ativo e um `role="status"` com "Pronto" ou "✓ E-mail
copiado" (o feedback do clipboard do contexto, venha a cópia de onde vier).
Direita: "Brasil ·" (só a partir de `md`), a hora de Brasília (`HH:mm:ss`,
atualizada a cada segundo) e o botão `PT-BR | EN`.

### Estágios (`features/stage` + `features/hero`)

```
 hero ──(rolar ↓, "Abrir workbench", arquivo do explorer do hero)──▶ workbench
   ▲                                                                  │
   └──────────(rolar ↑ no topo do editor, logo, arquivo na barra de status)
```

- O `Stage` empilha as duas telas (recebidas do `app.tsx` como `heroScreen` e
  `workbenchScreen`). A tela que não é a atual fica `inert` e, quando
  totalmente coberta, `invisible`.
- O motor (`useStageMotion`, no `WorkbenchProvider`) guarda alvo e progresso
  (0 = hero, 1 = workbench) e escreve o progresso, linear, na variável CSS
  `--stage-progress` da raiz a cada quadro: **não há render do React por
  quadro**; o React só atualiza ao trocar de estágio ou de visibilidade. Quem
  precisa de cada valor (a dissolução) se inscreve com `followStage`.
- **Ritmo** (`utils/stage-motion`), sempre por tempo decorrido, igual em
  qualquer taxa de quadros:
  - botão, atalho, paleta, logo e arquivos do explorer: 1,2s para o caminho
    inteiro (`durations.stageTrip`), com aceleração e freada; um trecho leva a
    parte proporcional;
  - rolagem: 35% da distância até o alvo a cada 1/60s, só para suavizar os
    degraus da roda.
- **Interrupção:** durante a animação, rolar no sentido contrário assume do
  ponto em que ela está, e pedir o outro estágio volta dali. Rolar no mesmo
  sentido (o embalo do trackpad depois do clique) ou pedir de novo o mesmo
  estágio não muda nada: ela segue até o fim, no mesmo tempo. Enquanto ela dura,
  nenhuma rolagem chega ao conteúdo do hero ou do editor.
- **Rolagem livre:** roda do mouse e toque movem o alvo na proporção da
  própria altura da tela (rolar uma altura = transição inteira), como o
  conteúdo de uma página, e a transição **fica onde a rolagem parar**, sem
  encaixe. Parada no meio, a tela atual é a que passou da metade. Nas pontas,
  a rolagem primeiro rola o conteúdo que ainda tem para onde ir (o hero para
  baixo; o editor para cima).
- A URL só muda quando a página repousa num estágio (só uma tela visível);
  parada no meio, mantém o último hash.
- Com `prefers-reduced-motion`, qualquer movimento vai direto ao estágio.
- Foco: se a troca deixa o foco na tela que ficou `inert` (ou no `body`), ele
  vai para a tela nova: no workbench, para o `main`, que assim rola com as
  setas, PageDown e espaço. Um link direto para um arquivo também começa com o
  foco ali.
- O hero (`features/hero`) tem o nome como `h1`, os papéis digitados (leitores
  de tela recebem só o primeiro; com movimento reduzido ele aparece inteiro), a
  headline, o botão "Abrir workbench" e um explorer que abre cada arquivo.

#### Dissolução (`StageDissolve`)

Entre o hero e o workbench passa uma frente de areia soprada, do canto inferior
direito ao superior esquerdo. As duas telas ficam paradas, cada uma recortada
(`clip-path`) no seu lado da linha da frente, e a areia, opaca ali, esconde o
corte. É função pura do progresso: vai, volta e fica bem parada em qualquer
ponto. Em 0 e em 1 não há nada sobre a página.

```mermaid
flowchart LR
  Motion["useStageMotion: followStage"] -->|"progresso, no mesmo quadro"| Front["useFront"]
  Front --> Style["styleStage: data-dissolve e recortes na raiz"]
  Front --> Draw["useSandCanvas: draw"]
  Clock["useSandClock: 20 quadros/s"] -->|"parada no meio"| Front
```

- O canvas é do `features/stage`, fica sobre as duas telas e não cobre a barra
  de status. É decorativo: `aria-hidden`, sem clique, foco nem rolagem.
- **Clique com a transição parada:** o recorte vale também para o clique, então
  ele cai na tela que se vê naquele ponto; se ela é a `inert`, nada acontece.
- O atributo `data-dissolve` só existe na raiz enquanto a areia está desenhada, e as utilidades `stage-hero` e `stage-workbench` só trocam o deslize pela dissolução com ele. **Sem WebGL 2, com WebGL por software ou com o contexto perdido**, vale o deslize, no mesmo progresso: o hero some, sobe e encolhe à metade, e o workbench sobe de baixo.
- O contexto WebGL é aberto depois da primeira pintura do hero. Em um link
  direto para um arquivo, só na primeira volta ao hero. Com
  `prefers-reduced-motion` não há canvas.

### Fundo do hero (`HeroSwell`)

Três ondas de grão grosso sobre preto puro, desenhadas por um fragment shader
próprio em WebGL 2, sem biblioteca. É decorativo: `aria-hidden`, não recebe
clique nem foco e não aumenta a área de rolagem do hero.

```mermaid
flowchart LR
  Scene["swell-scene: shader e caixas data-quiet"] --> Canvas["useSandCanvas: canvas, tamanho, tons, contexto"]
  Clock["useSandClock: 20 quadros/s"] --> Canvas
```

- **Grão:** cada célula (cerca de 1,5px, sempre pixels inteiros da tela) sorteia
  um número que arredonda a luz para preto ou para um de três tons, e sorteia de
  novo a cada 2,6s. Sem luz, o pixel é `#000`.
- **Cores:** só as variáveis `--swell-*` da utilidade `sand-canvas`, que apontam
  para a paleta (dourado, laranja e azul da sintaxe) e valem também para a
  dissolução. Precisam resultar em cor
  hexadecimal, pois são lidas e entregues ao WebGL.
- **Texto sempre sobre preto:** todo texto de leitura do hero leva `data-quiet`
  (`data-quiet="content"` usa a caixa do conteúdo, não a do elemento). A luz é
  zero nessas caixas, e as ondas passam por baixo delas seguindo uma linha
  suave (`utils/shoreline`). Texto novo no hero precisa do atributo. O shader
  aceita 12 caixas; além disso, as mais próximas são unidas
  (`utils/quiet-boxes`), e nenhuma perde a proteção.
- **Medidas:** o layout só é lido quando o hero ou uma caixa muda de tamanho
  (janela, idioma, fonte que chega depois) ou quando a janela vai para uma tela
  com outra densidade. Nenhum quadro lê o layout.
- **Quando se move:** com o hero visível, a página visível e sem
  `prefers-reduced-motion`. Fora disso o quadro atual fica parado e nada é
  agendado; ao voltar, continua de onde estava.
- **Carregamento:** o WebGL só começa depois da primeira pintura, e o canvas
  aparece com um fade de 600ms (sem fade com movimento reduzido). Em um link
  direto para um arquivo, só começa quando o hero aparece pela primeira vez.
- **Sem WebGL 2, só com WebGL por software ou com o contexto perdido** (`data-state="missing"`): um brilho pontilhado em CSS, no canto que nenhum texto alcança. Quando o navegador devolve o contexto, a onda volta no mesmo instante em que parou.
- **WebGL por software:** o shader sairia caro na CPU, então o contexto é recusado, aqui e na dissolução. Além de `failIfMajorPerformanceCaveat`, que nem todo navegador cumpre, o nome do renderizador é conferido (`utils/webgl-renderer`): SwiftShader, llvmpipe, softpipe e Microsoft Basic Render Driver são software; um nome oculto ou desconhecido conta como GPU. O contexto recusado é liberado e não é pedido de volta.

## Estado compartilhado

| Contexto (`src/context/`) | Responsabilidade | Status |
| --- | --- | --- |
| `locale/` | idioma ativo (`pt` padrão, `en`), persistência em `localStorage` (`gb-portfolio-lang`), `<html lang>`, `toggleLocale` | implementado |
| `workbench/` | arquivo ativo: `openFile` e `stepFile` navegam (contam uma `visit`), `reachFile` registra o arquivo alcançado pela rolagem; clipboard compartilhado | implementado |
| `workbench/` (estágio) | `stage`, visibilidade das telas, `showStage`, `moveStageBy`, `followStage` (ver Estágios) | implementado |
| `workbench/` (paleta) | `paletteOpen`, `openPalette`, `closePalette`, `togglePalette` | implementado |
| `workbench/` (atalhos) | `shortcutsEnabled`, `toggleShortcuts` (`localStorage` `gb-portfolio-shortcuts`) | implementado |

### URL

O hash segue a tela pelo `id` do arquivo, que não muda com o idioma:
`#/projects` no workbench, nenhum hash no hero (`useHashSync`).

- Um link com `#/contact` abre direto no workbench, com o arquivo aberto e sem
  animação.
- Abrir um arquivo ou trocar de estágio cria uma entrada no histórico; mudar de
  arquivo rolando só atualiza a entrada atual (`replaceState`).
- Voltar e avançar do navegador passeiam pelos arquivos abertos e pelo hero,
  rolando até o arquivo, sem criar entradas.
- Um hash desconhecido é descartado na primeira sincronização (sem criar
  entrada).

### Infraestrutura compartilhada

| Onde | O quê |
| --- | --- |
| `constants/workbench-files.ts` | os 8 arquivos por `id` (ícone, nome e título por idioma) e a ordem deles (`workbenchFileIds`) |
| `constants/links.ts` | e-mail, GitHub, LinkedIn e o CV (`src/assets/gilberto-alves-cv.pdf`) |
| `constants/ui-text.ts` | rótulos usados por 2+ features (Explorer, Seções, Links, Comandos, Baixar currículo, Copiar e-mail, E-mail copiado) |
| `constants/storage-keys.ts`, `media-queries.ts`, `durations.ts` | chaves de `localStorage`, consultas de mídia (`wide` = 860px, reduced motion), duração do feedback de cópia e da troca de estágio |
| `hooks/use-media-query` | segue uma media query (`useSyncExternalStore`) |
| `hooks/use-document-visible` | se a página está à vista (não em aba de fundo) |
| `hooks/use-sand-canvas` | canvas WebGL de areia: abre, ajusta ao tamanho e à densidade da tela, trata contexto perdido e devolvido (hero e dissolução) |
| `hooks/use-sand-clock` | instante da areia, 20 vezes por segundo, sem saltos ao pausar |
| `hooks/use-local-storage` | preferência em JSON; valor inválido ou storage bloqueado não quebram |
| `hooks/use-clipboard` | copia e marca `copied` por 2,2 s; cópia recusada não é anunciada |
| `utils/locale` | `Locale`, `Localized<T>`, `isLocale`, `htmlLangs` |
| `utils/cyclic-step` | passo circular para arquivo anterior/próximo |
| `utils/sand-shader`, `sand-grain`, `sand-tones`, `sand-clock` | o que os shaders de areia têm em comum: luz em grão, tamanho do grão, cores, relógio |
| `utils/webgl-renderer` | reconhece, pelo nome do renderizador, o WebGL emulado em software |

## Design tokens

Os tokens vêm do **giba-ds** (tema Back to Black + ayu) e ficam em
`src/styles/`:

```
global.css ─┬─ tailwindcss
            ├─ fonts.css    Iosevka (woff2, subset latino, ~220 KB no total)
            ├─ tokens.css   paleta crua: --gray-*, --ink-*, --syn-*, --ayu-*
            ├─ theme.css    @theme: tokens semânticos do Tailwind
            ├─ base.css     padrões de elementos (foco, links, scrollbar, reduced motion)
            └─ utilities.css  @utility próprias (stage-*, reel, section-reveal, no-scrollbar, sand-canvas, hero-swell)
```

Princípios do giba-ds aplicados no tema:

- **Fundo preto puro**; contraste vem da opacidade do branco, não do matiz:
  `text-strong` (100%), `text-body` (62%), `text-muted` (47%), `text-faint`
  (23%), `text-ghost` (8%).
- **Cor só como sintaxe esmaecida** (`text-syn-keyword`, `text-syn-tag`…) e um
  único acento dourado (`bg-accent`, `text-accent`).
- **Bordas em vez de sombras**: `border-subtle`, `border-default`,
  `border-strong`; sombras só em sobreposições (`shadow-popup`, `shadow-lift`).
- **Tipografia**: Iosevka para display e código; sans do sistema para a
  interface. Escala de UI 10/11/12/13/18px (`text-xs` … `text-xl`), prosa
  14/15px (`text-prose`, `text-prose-lg`) e títulos fluidos
  (`text-display-xs` … `text-display-hero`), cada um com sua altura de linha e
  tracking.
- **Medidas do editor**: `h-title-bar` (38px), `h-tab-bar` (36px),
  `h-status-bar` (24px), `w-sidebar` (260px), `w-gutter` (64px, numeração de
  linhas).
- **Movimento** curto e ease-out: `animate-reveal-fast` (120ms, paleta),
  `animate-blink` (cursor do hero). A exceção é a entrada das seções
  (`section-reveal`), que assenta em cerca de 1s com `--ease-reveal`, a troca de
  estágio (1,2s) e o fundo do hero, que se move devagar o tempo todo.

As escalas padrão do Tailwind substituídas são zeradas, então classes fora do
design system (`bg-red-500`, `text-base`) não geram CSS.

## Componentes globais

Ficam em `src/components/`, um por pasta, todos com teste. Os do giba-ds foram
reescritos com Tailwind e HTML semântico (o protótipo usava `div` clicável e
estado de hover em JavaScript).

| Componente | Partes | Uso |
| --- | --- | --- |
| `Button` | — | `primary`, `secondary`, `ghost`; `md`, `sm`; `as="a"` para links |
| `Kbd` | — | teclas: `⌘`, `K`, `esc`, `[`, `]` |
| `FileIcon` | — | ícones de tipo de arquivo (`markdown`, `typescript`, `react`, `json`, `yaml`, `shell`, `folder-open`), decorativos |
| `ListItem` | — | linhas do explorer: `icon`, `nested`, `chevron`; selecionada via `aria-current="page"` |
| `Tabs` | `Tab`, `TabTrigger` | abas de arquivos (`icon` no `TabTrigger`) |
| `StatusBar` | `StatusBarGroup`, `StatusBarItem`, `StatusBarButton` | rodapé (`contentinfo`) com textos e ações |
| `Code` | `CodeToken` | linhas de código em Iosevka; `CodeToken` colore por `kind` (`comment`, `keyword`, `function`, `property`, `string`, `punctuation`) |
| `Section` | `SectionTitle` | cada arquivo do portfólio; a seção é rotulada pelo título e surge ao ser vista |
| `Timeline` | `TimelineItem`, `TimelinePeriod`, `TimelineBody`, `TimelineTitle` | experiência e formação |
| `Overline` | — | rótulo de painel em caixa alta, 10px ("EXPLORER", "LINKS"); polimórfico (`as="h2"`) |

`Button`, `ListItem`, `Code` e `Overline` são polimórficos (`as`), tipados por
`GenericTag` (`src/utils/generic-tag`). O `EmptyState` do giba-ds ficou de
fora: o único uso no protótipo era em depoimentos, que agora tem um depoimento mock.

## Paleta de comandos (`features/command-palette`)

- Abre com `⌘K` (Apple) / `Ctrl K` (demais), pelo botão "⌘K Comandos" da barra
  de título ou pelo `⌘K` da barra de status. O rótulo e o
  `aria-keyshortcuts` seguem o dispositivo (`constants/keyboard.ts`).
- É um `<dialog>` modal nativo: prende o foco, deixa o resto da página inerte,
  fecha com Esc, clique fora ou ao executar um comando. O painel é montado a
  cada abertura, então a busca começa vazia.
- Campo como combobox ARIA (`aria-activedescendant`); `↓`/`↑` movem a seleção
  (param nas pontas), Enter executa, passar o mouse seleciona.
- Busca sem acento e sem caixa em rótulo, dica e grupo
  (`utils/command-search`).
- Comandos (`utils/palette-commands`): as 8 seções; ações (trocar idioma — o
  rótulo vem no idioma de destino —, copiar e-mail, baixar CV, ir ao início);
  links (GitHub, LinkedIn em nova aba).

## Seções

Cada arquivo do workbench é uma feature com `content/` tipado por idioma,
tipos em `utils/<tema>/<tema>.types.ts` e o visual de "código" do protótipo.
Todas usam `Section` + `SectionTitle`, então cada uma é uma região nomeada pelo
título; as linhas de código decorativas (`export const experience = [`) são
`aria-hidden`.

| Feature | Arquivo | Forma |
| --- | --- | --- |
| `about` | `sobre.md` | frase de abertura como título, parágrafos e fatos em `dl` |
| `experience` | `experiencia.ts` | `Timeline` de empregos, com selo "Atual" no atual |
| `projects` | `projetos.tsx` | grade `grid-cols-cards` de `ProjectCard` numerados |
| `certifications` | `certificacoes.json` | comentário `// certificacoes.json` (ausente no protótipo) e lista `"name"`/`"issuer"`; nomes iguais nos dois idiomas |
| `stack` | `stack.yaml` | grade `grid-cols-stack` de grupos (`h3`) e itens |
| `education` | `formacao.md` | `Timeline` de cursos |
| `testimonials` | `depoimentos.md` | citação (`figure`/`blockquote`); **conteúdo mock** em `content/testimonials.ts`, a substituir pelas recomendações reais |
| `contact` | `contato.sh` | `ContactRow`s: `$ mail` copia o e-mail, `$ open` abre LinkedIn/GitHub em nova aba, `$ curl -O` baixa o CV |

## Idiomas

Todo texto de produto existe em pt-BR (padrão) e inglês. O conteúdo de cada
feature fica em `content/` como `Record<Locale, T>`; uma tradução faltando
quebra o `tsc`.

## Teclado e acessibilidade

| Atalho | Ação | Onde |
| --- | --- | --- |
| `⌘K` / `Ctrl K` | abre e fecha a paleta de comandos | sempre |
| `Enter` | abre o workbench (exceto com foco em botão ou link) | hero |
| `1`–`8` | abre o arquivo correspondente | hero e workbench |
| `[` / `]` | arquivo anterior / próximo | workbench |
| `Esc` | volta ao hero (ou fecha a paleta) | workbench |
| `L` | alterna o idioma | sempre |

- Atalhos de uma tecla ignoram teclas digitadas em campos ou com modificador,
  e não escutam com a paleta aberta (`utils/single-key-shortcuts`).
- Podem ser desativados e reativados pela paleta ("Desativar atalhos de uma
  tecla"), com a escolha salva em `localStorage` (WCAG 2.1.4). Desativados,
  somem as teclas da paleta, do pager e o `↵` da dica do hero.
- Botões com atalho expõem `aria-keyshortcuts`.
- A paleta segue o padrão combobox (`aria-activedescendant`) e prende o foco;
  ao trocar de estágio, o foco vai para o estágio visível.

### Auditoria (Lighthouse 12, desktop, build de produção)

| Tela | Performance | Acessibilidade | Boas práticas | SEO |
| --- | --- | --- | --- | --- |
| hero (`/`) | 100 | 96 | 100 | 100 |
| workbench (`/#/projects`) | 100 | 96 | 100 | 100 |

Ajustes de acessibilidade sobre o protótipo:

- **Contraste:** `text-muted` subiu de branco 44% para 47% (`--ink-47`,
  `#787878` no preto), 4,76:1, acima dos 4,5:1 do WCAG 1.4.3. `text-faint`,
  `text-ghost` e o comentário do hero continuam abaixo, mas são decorativos
  (numeração de linhas, números dos projetos). A exceção é o idioma inativo do
  botão da barra de status (`EN` em `text-faint`, 1,87:1), texto real que segue
  pendente.
- **Tamanho de alvo:** as linhas do explorer têm 24px de altura (o VS Code usa
  22px) (WCAG 2.5.8).

## Roteiro

| # | Etapa | Status |
| --- | --- | --- |
| 1 | Fundação: Tailwind + tokens, fontes, `cn`, alias `@/`, Vitest | concluída |
| 2 | Componentes globais: `Button`, `Kbd`, `FileIcon`, `ListItem`, `Tabs`, `StatusBar`, `Code`, `Section`, `Timeline` | concluída |
| 3 | Infraestrutura: contexto de idioma, tipos de conteúdo, `constants/`, hooks globais | concluída |
| 4 | Shell do workbench: navegação, barra de título, explorer, abas, trilha, numeração de linhas, paginação, barra de status | concluída |
| 5 | Seções (depoimentos com um mock por enquanto) e composição no `app.tsx` | concluída |
| 6 | Hero e transição por rolagem (o logo e o arquivo da barra de status voltam ao hero) | concluída |
| 7 | Paleta de comandos | concluída |
| 8 | Atalhos globais, hash da URL e acabamento (a11y, SEO, Lighthouse) | concluída |
| 9 | Deploy | a definir |

## Referência do protótipo

O pacote exportado do Claude Design fica em `developer-portfolio-design/`
(ignorado pelo git). O arquivo principal é
`project/Portfolio A - Workbench.dc.html`; o conteúdo bilíngue está em
`project/portfolio-content.js` e o design system em `project/_ds/`.
