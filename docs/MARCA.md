# Marca — MultiPlus English Academy

O logotipo oficial é um **lockup vertical**: símbolo (letra "M" que se abre num
livro com folhas douradas, dentro de um balão de fala) + `MULTIPLUS` +
`ENGLISH ACADEMY`.

- **Fonte de verdade:** `public/brand/multiplus-logo.svg` (1024 × 559).
- **Cores:** navy `#051D49`, dourado `#BC9D57`. Sem branco embutido — o fundo do
  ficheiro original era um `<rect fill="#ffffff">` que foi removido para o
  logotipo poder viver sobre papel, creme ou navy.

## Ficheiros e onde são usados

| Ficheiro | Formato | Onde |
| --- | --- | --- |
| `brand/multiplus-logo.svg` | SVG vertical, transparente | fonte; qualquer uso novo |
| `brand/multiplus-lockup.png` | horizontal 951 × 240 (2× de 476 × 120) | navbar (h-10/h-11) e rodapé (h-14) |
| `brand/multiplus-symbol.png` | símbolo 512 × 512 | avatares, fallbacks |
| `brand/multiplus-symbol-white.png` | símbolo com o navy trocado por branco | sidebars navy (aluno, professor, admin) |
| `brand/multiplus-emblem.png` | símbolo 256 × 256 em quadrado | ecrã de entrada, mensagens |
| `brand/multiplus-og.jpg` | 1200 × 630 sobre papel | `og:image` |
| `icons/multiplus-192.png`, `-512.png` | fundo papel, margem 16 % | manifest PWA (any + maskable) |
| `icons/multiplus-emblem-{32,64,128}.png` | símbolo centrado | favicon e atalhos |

## Regras

1. **Não repetir o nome.** O lockup já contém `MULTIPLUS`; ao lado dele não se
   escreve "MultiPlus" nem "Academia de Línguas" em HTML.
2. **Fundo navy → versão branca.** O símbolo navy desaparece sobre `ink-900`;
   usar `multiplus-symbol-white.png`, que mantém o dourado.
3. **Altura mínima.** Abaixo de ~40 px de altura o descritivo `ENGLISH ACADEMY`
   fica com menos de 7 px: nesse caso usar apenas o símbolo.
4. **Não esticar.** Manter a proporção (o horizontal é 3,96:1).
5. **Área de respiro.** Margem livre equivalente à altura do "M" do símbolo.

## Como regenerar

O SVG é a fonte; os PNG foram derivados dele. Se o logotipo mudar, substituir
`multiplus-logo.svg` e regenerar com `resvg` (rasterização fiel) mantendo os
mesmos nomes de ficheiro — nenhum componente precisa de ser alterado.
