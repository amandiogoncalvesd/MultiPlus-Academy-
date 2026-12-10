# Direção de design — MultiPlus Academy (Dez. 2026)

Documento de trabalho que rege a renovação visual e de interação. Aplica as skills
`frontend-design` (direção estética) e `web-design-guidelines` (conformidade de UI).

---

## 1. O que este produto é

Uma **academia angolana de línguas e competências profissionais**, sede no Huambo, cujo
programa-âncora é *English for the Legal Field in Angola*. O público são advogados,
magistrados e quadros corporativos que vão estudar depois do horário de trabalho, muitas
vezes no telemóvel e com rede instável.

**Trabalho principal da interface:** transmitir credibilidade institucional suficiente para
alguém se candidatar, e depois desaparecer para dar lugar ao estudo.

Concorrente real de percepção: sites de faculdades e de escritórios de advogados — não
SaaS. A interface deve parecer um **prospeto académico bem impresso**, não um painel de
produto.

---

## 2. Sistema de tokens

### Cor — 6 valores base

| Papel | Hex | Uso |
|---|---|---|
| Tinta (navy) | `#101827` | moldura: sidebar, banda do hero, texto máximo |
| Tinta média | `#1B2740` | superfícies escuras elevadas, divisórias sobre navy |
| Papel | `#FBFAF7` | fundo de página (levemente quente, não branco de ecrã) |
| Superfície | `#FFFFFF` | cartões e formulários |
| Ouro institucional | `#A16207` | **uma** ação por ecrã, seleção, valor (4,92:1 em branco — AA) |
| Ouro claro | `#D9B368` | ouro sobre navy (contraste 8:1); nunca sobre branco |

Neutros de texto: `#3F3B37` (corpo), `#6F6A64` (secundário, 5,3:1), `#8C8478` (fronteira de
controlo, ≥3:1). Semânticos: sucesso `#15803D`, aviso `#B45309`, erro `#B91C1C`.

**Regra:** ouro é sinal, não decoração. Se um ecrã tem dois elementos dourados, um deles
está errado. Navy é estrutura; nunca aparece como fundo de um cartão dentro de outro cartão.

### Tipo — 2 famílias + 1 utilitária

- **Fraunces** (serif variável, óptica suave) — títulos e números grandes. Substitui
  Playfair Display, que é o serif previsível de qualquer página gerada. Fraunces tem
  personalidade própria nos extremos de tamanho, o que dá "voz de instituição" ao H1 e
  legibilidade em números de métricas.
- **Manrope** (sans geométrica) — corpo, formulários, tabelas e navegação. Substitui Inter.
- **JetBrains Mono** — apenas **valores de dados** (códigos, IDs, horas, percentagens).
  Nunca em etiquetas longas, nunca em maiúsculas abaixo de 12 px.

Escala (rem): `11 / 12 / 14 / 16 / 18 / 22 / 28 / 36 / 52`. Mínimo de UI: **12 px**;
mínimo de texto de leitura: **14 px**. Maiúsculas só a partir de 12 px e apenas em
etiquetas curtas de estado.

### Espaço, raio, elevação

- Escala 4/8/12/16/20/24/32/48/64/96 (sem valores intermédios inventados).
- Raios: `6px` (badge/chip), `10px` (input/botão), `16px` (cartão), `24px` (banda).
- **Uma** elevação: sombra `0 1px 2px rgba(16,24,39,.06)` em cartões e `0 8px 24px` só em
  overlays. Nada de halos, blurs decorativos ou gradientes de fundo.

---

## 3. Layout

```
PÚBLICO
┌────────────────────────────────────────────────────────┐
│ navbar  · logo · 5 destinos · WhatsApp · [Entrar]      │ 64px
├────────────────────────────────────────────────────────┤
│ BANDA NAVY  (prospecto, não dashboard)                 │
│  Esquerda 2/3                  Direita 1/3             │
│  etiqueta curta                ficha do programa:      │
│  H1 serif, 3 linhas            duração · nível ·       │
│  subtítulo 1 frase             início · modalidade     │
│  [Inscrever-me] [Ver programa] (tabela, não cards)     │
└────────────────────────────────────────────────────────┘
  prova (números com tabular-nums, sobre papel)
  programa (lista de módulos, não 6 cards iguais)
  formadora (retrato + credenciais em coluna)
  como entrar (3 passos numerados — sequência real)
  perguntas frequentes (acordeão)
  fecho com candidatura
┌────────────────────────────────────────────────────────┐
│ footer institucional                                   │
└────────────────────────────────────────────────────────┘
```

Alinhamento à esquerda em todo o conteúdo; centrado só em bandas de fecho. Largura de linha
máxima 68 caracteres no corpo, 80 no serif.

Dashboards mantêm o *shell* (sidebar + topbar) mas com **uma** anatomia de cartão e
**estados** desenhados (carregando / vazio / erro).

---

## 4. Princípios

1. **Moldura silenciosa, conteúdo alto.** O cromo (navbar, sidebar, cartões) não anima,
   não brilha e não compete.
2. **Um movimento orquestrado.** Uma entrada por página, curta. Nada de fade-up em cada
   secção nem hover em cada cartão. `prefers-reduced-motion` desliga tudo, incluindo JS.
3. **Estados são design.** Carregar tem forma (skeleton com a forma do conteúdo), vazio
   convida a agir, erro explica e oferece nova tentativa.
4. **Texto antes de estilo.** Nenhum texto informativo abaixo de 12 px; contraste mínimo
   AA em todo o texto; foco visível em tudo.
5. **Honestidade.** Nada de números inventados, pesquisas falsas, newsletter que não
   subscreve ou datas vencidas.
6. **Mobile é o dispositivo de estudo**, não uma versão reduzida do desktop.

---

## 5. Revisão contra o default genérico

Antes de construir, comparei o plano com o que eu produziria para *qualquer* academia de
línguas e revisei o que era default:

| Elemento inicial (default) | Porque era default | Decisão revista |
|---|---|---|
| Playfair Display + Inter | o par serif/sans de qualquer página gerada | **Fraunces + Manrope** |
| Etiqueta maiúscula mono, tracking `0.18em`, acima de cada título | tell nº 5 da lista da skill | etiqueta em caixa de frase, com regra de ouro fina, sem tracking largo |
| Hero com dois gradientes radiais + logo a pulsar + *StarBorder* animado | ornamento sem função | banda navy sólida com **ficha de programa** (duração/nível/início/modalidade) — informação real |
| 6 cartões idênticos para benefícios | SaaS-card kit | lista de programa com módulos e tópicos (a sequência importa) |
| Glassmorphism no hero | prometido no README antigo, data de 2021 | removido; papel e tinta |
| `text-[9px] uppercase tracking-widest` em 400 sítios | "parece premium" | 12 px mínimo, caixa de frase |

O que **mantive** deliberadamente: navy + ouro (é a identidade da instituição, não um
default), a serif nos títulos (credibilidade editorial) e o mono nos valores de dados
(leitura de números).

---

## 6. Ordem de execução

1. Tokens, tipografia, utilitários (`index.css`) + codemod de tamanhos mínimos.
2. Componentes de estado reutilizáveis (skeleton, vazio, erro) e primitivos (Button, Field, Badge, Modal).
3. Ecrãs públicos: Navbar, Início, Cursos, Footer, Contactos, Verificar, Login.
4. Dashboards: shell unificado + portal do aluno + admin.
5. Acessibilidade, copy, performance, testes.
