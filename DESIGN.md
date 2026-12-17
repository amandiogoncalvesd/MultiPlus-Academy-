# DESIGN.md — MultiPlus Academy

Sistema visual do site público. Escrito a partir do que está implementado em
`src/index.css` e `src/components/public/`. Antes de alterar UI, leia isto.

## O que o produto é

Uma academia de **ensino de língua inglesa** no Huambo. A plataforma serve
duas coisas ao mesmo tempo:

1. **Alunos** — via digital para aulas que também acontecem presencialmente.
2. **Novos utilizadores** — marketplace de apresentação, para quem viu
   publicidade e quer inscrever-se.

Na página inicial, o objetivo número um é **convencer a inscrever-se**. Não é
documentar a academia. Qualquer linha que não ajude a decidir ou a inscrever-se
sai.

## Cores

A marca tem três cores confirmadas — navy, ouro e papel. As três primeiras não
são as únicas: um sistema precisa de papéis, não de três amostras.

**Estratégia: Cometida.** O navy ocupa regiões inteiras (o campo da abertura e
o rodapé), não é um acento espalhado sobre neutro. O ouro é a única cor de
ação. O papel é o silêncio entre os dois.

| Papel | Token | Valor | Uso |
|---|---|---|---|
| Campo da marca | `--color-ink-900` | `#101827` | Fundo do hero e do fecho. Nunca como "acento". |
| Superfície elevada sobre navy | `--color-ink-800` | `#1B2740` | Cartões dentro do hero. |
| Papel (canvas) | `--color-cream-200` | `#FBFAF7` | Fundo do corpo da página. |
| Papel quente | `--color-cream-150` | `#F4F1EB` | Camada secundária, cartões sobre papel. |
| Tinta | `--color-ink-900` | `#101827` | Texto principal sobre papel. |
| Tinta secundária | `--color-muted-strong` | `#6F6A64` | Metadados, legendas. 5,3:1 em papel. |
| Ação | `--color-accent` | `#A16207` | Preenchimento do botão principal. 4,92:1 com branco. |
| Ouro sobre navy | `--color-gold-400` | `#D9B368` | Texto e ícones sobre o campo navy. 8:1. |

**Cores removidas** — eram específicas de um programa, não da academia:
`#3b82f6`, `#ff66cf`, `#22c55e` (stickers), `#ff6f1e` (laranja de marcador),
`#11ee92` (menta), gradientes roxo→azul. Nenhuma pertence a esta marca. Ficam
registadas aqui só para não voltarem por engano.

**Modo escuro:** o site público é claro. O navy do hero é o momento escuro da
página, não um tema alternativo.

## Tipografia

Duas famílias, papéis distintos — nunca trocar.

- **Manrope** (`--font-sans`) — UI, botões, metadados, corpo curto. Pesos 400/600/700.
- **Fraunces** (`--font-serif`) — títulos, nomes de programa, números grandes.

Regra da casa: `font-serif` só em display. Nunca em etiquetas, botões ou tabelas.
Título de secção: 28–36px, `leading-tight`, `text-balance`. Nunca todo em maiúsculas.

## Forma

- Botões e campos: raio de 10px (`--radius-control`).
- Cartões: raio 16px (`--radius-card`).
- Faixas de marca: raio 24px (`--radius-band`).
- Sombras: `--shadow-card` para elevar, `--shadow-card-hover` para interação.
  Nunca sombras duras com deslocamento.
- Sem gradientes decorativos, sem vidro, sem contornos coloridos de um lado só.

## Movimento

Uma única curva: `--ease-out-soft` (`cubic-bezier(0.16, 1, 0.3, 1)`).
Durações: 140ms (estado), 200ms (transição), 260ms (saída).
`prefers-reduced-motion` desliga tudo. Nunca animar ações de teclado.
Entradas usam `ease-out`; nada escala a partir de zero.

## Conteúdo

- Nenhum programa, número ou turma escrito no front-end. Tudo vem de `courses`
  e das tabelas académicas. Sem dados, mostra-se um estado vazio honesto.
- Programas são criados e geridos pela administração. O front-end só lê.
- Copy de interface diz o que acontece: "Candidatar-me", não "Submeter".
- Erros dizem o problema e a saída. Vazios convidam a agir.
- Sem "inglês jurídico" e sem outros nomes de programa na página inicial — isso
  é um programa entre muitos, não a identidade da academia.

## Época de Natal — página inicial

Vigora de **12 de dezembro a 15 de janeiro**, ambos inclusive. Fora desse
intervalo as mesmas peças apresentam-se sem a pele de Natal (ver
«Fora da época»). A época é decidida por `isChristmasSeason()` em
`src/components/season/useChristmas.ts` — nunca por uma constante escrita à
mão no JSX.

### Papel da página

A página inicial não é um folheto. É uma **montra**: recebe, mostra a estação,
desaparece do caminho. Regras que se aplicam a toda a página:

1. **Nenhuma informação da academia.** Nada de descrições, números, programas ou
   chamadas de marketing. A administração escreve o que quiser em
   `institution_settings`; o código não põe lá nada por ela.
2. **Quase nenhuma palavra.** Saudação, uma linha de fecho, e os rótulos
   estritamente necessários para navegar. Se um bloco precisar de um parágrafo
   para se explicar, o bloco está errado.
3. **Uma acção.** "Inscrever-me". Aparece na abertura e no fecho, sempre no
   mesmo sítio da narrativa. "Ver programas" é a saída da dúvida, não uma
   segunda acção.
4. **Beldade sobre texto.** A hierarquia é feita por imagem, escala e espaço —
   não por títulos a explicar o que a imagem já mostra.

### Paleta da época

| Papel | Valor | Uso |
| --- | --- | --- |
| Campo | `#0C1424` | Fundo da página; azul-noite, não preto |
| Campo profundo | `#070D18` | Véus, vinhetas, cabeçalho |
| Campo elevado | `#16203A` | Fundo das molduras de imagem |
| Ouro | `#D9B368` | Fio de luzes, filetes, itálico da saudação |
| Ouro claro | `#EFDFB6` | Texto sobre campo escuro |
| Papel | `#FBFAF7` | Só fora da época |

O ouro **é sinal, não preenchimento**: sobre navy ilumina; sobre papel nunca é
texto (a acção é `#101827`). Contraste dos pares usados: **12,3:1** (`#EFDFB6`
sobre `#0C1424`), **8,1:1** (`#D9B368` sobre `#101827`), **4,9:1**
(`#A16207` sobre `#FBFAF7`), **11,8:1** (`#3F3B37` sobre `#FBFAF7`).

Nada de vermelho de Pai Natal, verde de abeto ou glitter: a estação lê-se pela
luz, pela neve e pelo ritual, não pelo cliché.

### Movimento

- **A rolagem é nativa.** O `html` usa `scroll-behavior: auto` (nunca
  `smooth`, que prolonga cada salto e faz o gesto parecer preso) e nenhuma
  página tem `overflow-x: hidden` na raiz — esse utilitário cria um scroller
  aninhado e é a causa directa da rolagem que «trava».
- O **parallax** lê `scrollY` num `scroll` passivo, processa em
  `requestAnimationFrame` e escreve só `transform`. Nunca toca em `scrollTop`,
  nunca altera a altura do documento, nunca chama `preventDefault`.
- A **neve** são duas camadas de gradientes repetidos numa única `<div>`
  decorativa (não há um elemento por floco). As **luzes** são um SVG de 11
  lâmpadas com uma animação escalonada por índice.
- Com `prefers-reduced-motion: reduce` não há neve, nem luzes a piscar, nem
  parallax, nem zoom no hover. A página fica estática e mantém a hierarquia.

### Peças (todas em `src/components/season/`)

| Ficheiro | O que faz |
| --- | --- |
| `useChristmas.ts` | Janela da época, contagem até 25/12, «já passou o Natal», meia-noite. Datas por `Date`, nunca literais. |
| `CountdownClock.tsx` | Um prazo alinhado com a viragem do segundo; rótulos legíveis; `role="timer"`. |
| `Snow.tsx` | Textura decorativa, uma `<div>`, `aria-hidden`. |
| `FairyLights.tsx` | Fio de luzes em SVG inline, uma animação, sem `<animate>`. |
| `seasonContent.ts` | Leitura de `public_season_content`. Nunca lança: erro ou vista em falta devolvem vazio. |

### Conteúdo escrito pela administração

Cinco campos, todos opcionais, com limite de tamanho na base de dados:

| Campo | Onde aparece | Vazio significa |
| --- | --- | --- |
| `season_greeting` | Título da abertura | "Feliz Natal" (ou "Foi Natal" a partir de 26/12) |
| `season_lead` | Frase sob a saudação | Nenhuma frase |
| `season_cta_label` | Rótulo da acção | "Inscrever-me" |
| `season_cta_href` | Destino: rota interna ou URL | Abre o formulário de candidatura |
| `season_closing` | Frase sobre a janela acesa | "A próxima turma tem lugar para si" (só até 25/12) |

Os campos são lidos por uma **vista estreita** (`public_season_content`,
migração `016`), a única superfície aberta a visitantes anónimos. A tabela
`institution_settings` guarda também `contacto` e `dominio`, que não são
públicos; abrir a tabela para poupar uma vista exporia esses campos.

### Fora da época

De 16 de janeiro a 11 de dezembro a página não tem arte de inverno. Fica papel,
a saudação publicada (ou o nome da casa) e o caminho para os programas — sem
neve, sem contagem, sem véus. O fecho animado só existe enquanto a época
verbal fizer sentido (`showClosing`); a partir de 26 de dezembro sem fecho
publicado, a imagem fica e os controlos saem.

### Arte

Cinco imagens originais em `public/season/`, criadas para esta página e para
esta paleta (navy, ouro, marfim): `hero-snow`, `pine-bough`, `ornaments`,
`bauble-macro`, `window-light`. Não são de banco de imagens — não há licença de
terceiros a atribuir nem a expirar. Qualquer imagem nova segue as mesmas
regras: campo navy, uma única fonte de luz quente, nada de vermelho.

## Botões importados do Uiverse

Três peças trazidas com o seu próprio vestido — cores e tipografia incluídas. Estão em
`src/components/ui/` (`SweepButton`, `BarRevealButton`, `TrackedButton`), com o CSS no fim
de `index.css`.

**A regra:** não são da casa e não devem ser "corrigidas" para a paleta. Foram pedidas com
o desenho original e é isso que as torna reconhecíveis. Quem mexer nelas está a apagar o
motivo por que foram trazidas.

| Peça | Onde vive | Porquê ali |
|---|---|---|
| `SweepButton` — lavagem amarela/navy | Formulário do rodapé | Tem o lado esquerdo recto e o direito arredondado: nasceu para encostar a um campo |
| `BarRevealButton` — barra branca, serifa | Faixa escura dos formadores | Texto branco sobre transparente — só existe sobre superfície escura |
| `TrackedButton` — pílula, letras que abrem | Cartão do catálogo | Pede rótulo curto em maiúsculas: "Inscrever-me" é o limite |

Duas notas que valem para as três: nenhuma regra usa o seletor `button` nu — todas vivem em
classes `mp-`, para não contaminarem o resto; e os tempos de transição (350 ms, 650 ms,
175 ms, 100 ms no clique) são a peça, não decoração. Encurtá-los estraga-as.

## Modo claro e escuro

**O modo claro é o padrão e não se negocia.** Não se lê `prefers-color-scheme`: quem chega vê a
aplicação clara e só muda se pedir. A escolha guarda-se em `localStorage` (`multiplus_theme`) e é
aplicada em `index.html` **antes do primeiro paint** — sem esse script, quem escolheu escuro via a
página abrir clara e piscar.

| Peça | Onde | Regra |
|---|---|---|
| `ThemeProvider` | `src/contexts/ThemeContext.tsx` | Claro por omissão; lixo no armazenamento lê-se como claro |
| `ThemeToggle` | `src/components/ui/ThemeToggle.tsx` | Um só, em todo o lado. Ícone diz o que **vai** acontecer |
| Fundo da aplicação | `index.css`, `.dark body` | `#0A111C` (`ink-950`), não o navy de estrutura |
| Superfícies | `--color-surface-raised` (`#131C2C`) | Um degrau por cima do fundo, nunca dois |
| Hover e chrome | `ink-900` e `ink-800` | Barra lateral em `900`; hover em `800` |
| Arestas no escuro | `--color-border-dark` (`#27334B`) | Todas as bordas, uma só definição |
| Acento no escuro | `--color-gold-400` | O ocre `#A16207` morre sobre navy |

**Uma escada, não quatro tintas.** Havia quatro azuis quase iguais espalhados em hexadecimais
avulsos — página, painel, campo e menu diferiam 2% sem que ninguém o tivesse decidido, e o painel
parecia sujo. Os dois degraus que faltavam passaram a tokens (`--color-surface-raised`,
`--color-border-dark`) e todos os valores soltos foram substituídos. Regra: em modo escuro não se
escreve um hexadecimal; usa-se o degrau que corresponde ao papel da superfície.

**Pastilhas de estado.** Um chip claro (`emerald-50`, `cream-150`) dentro de um painel escuro fica
uma etiqueta branca a flutuar. Todo o chip leva variante `dark:` própria — fundo escuro tingido e
texto na cor da família.

Nas páginas públicas o escuro é aplicado de uma vez, em `index.css`, sobre os `-panel-root` — as
páginas foram escritas com a paleta semântica (papel, tinta, corpo, contorno) e não levam variantes
`dark:` em cada elemento. As regras estão fechadas nesses âmbitos para não tocarem nos painéis, que
têm o seu próprio escuro.

**Excepção declarada:** a página inicial dentro da época de Natal é escura por natureza — é uma
fotografia nocturna, não um modo. O interruptor não a torna clara; muda a barra, o rodapé e o resto
da aplicação à volta dela.

### Cabeçalho

As acções do cabeçalho vivem num grupo com caixa própria (`mp-navdock`), em três degraus:
interruptor de tema (silencioso) → entrada (fantasma) → acção principal (preenchida). Sobre a
fotografia o grupo ganha véu escuro e contorno claro; a acção principal passa ao ouro da casa,
porque o ocre fica lamacento sobre navy.

**Regra:** nenhum controlo do cabeçalho flutua sem caixa. Um botão solto sobre uma fotografia lê-se
como legenda.

## Conta e perfil

Duas regras institucionais que a interface tem de respeitar:

1. **A administração não toca em palavras-passe alheias.** Cria a conta, entrega a palavra-passe
   padrão do sistema (`src/config/account.ts`) e a conta nasce marcada com `must_change_password`.
   A partir daí só o dono a troca. Não existe, e não deve existir, um ecrã de «repor palavra-passe».
2. **O perfil é do dono.** Nome, telefone, estado, descrição e fotografia editam-se em «A minha
   conta» e em mais lado nenhum. A administração cria a conta; não escreve a identidade de ninguém.

Consequência de desenho: a página `/conta` é uma só para os três papéis. Não há uma versão de aluno,
uma de professor e uma de administração — há campos que só se editam ali e um papel que não os edita.

A palavra-passe padrão vive no código, portanto é pública para quem abre o bundle. É assumido: uma
palavra-passe partilhada nunca é segredo. O que a torna defensável é ser trocada na primeira sessão,
e a interface insiste nisso com um aviso no topo da página.
