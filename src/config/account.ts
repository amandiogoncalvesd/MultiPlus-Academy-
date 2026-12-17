/**
 * Palavra-passe padrão do sistema.
 *
 * A academia decidiu que a administração **não** define palavras-passe à
 * medida nem repõe a de ninguém: ao criar uma conta, entrega esta. A partir
 * daí só o dono da conta a troca, em «A minha conta».
 *
 * Escolhas que valem a pena conhecer:
 *
 * - `Multiplus@2026` é longa, tem maiúsculas, dígito e símbolo, e não muda
 *   com o utilizador — é uma palavra-passe de balcão, dita em voz alta e
 *   escrita num papel. Complexidade alta e comprimento longo sobrevivem a
 *   isso; `Aluno123` não.
 * - Vai no código, portanto é pública para quem abre o bundle. É assumido:
 *   uma palavra-passe partilhada nunca é segredo. O que a torna defensável é
 *   ser trocada na primeira sessão — `users.must_change_password` marca
 *   exactamente isso, e a interface insiste nessa troca.
 * - Se a academia quiser mudá-la, muda-se aqui e no mesmo dia para todas as
 *   contas novas. As antigas não são tocadas.
 */
export const SYSTEM_DEFAULT_PASSWORD = 'Multiplus@2026';

/** Texto único para a interface, para não haver três maneiras de dizer o mesmo. */
export const DEFAULT_PASSWORD_HINT =
  'Palavra-passe padrão do sistema. O utilizador é obrigado a trocá-la na primeira sessão.';
