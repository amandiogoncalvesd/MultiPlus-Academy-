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
