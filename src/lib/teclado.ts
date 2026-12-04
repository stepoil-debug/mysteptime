import type { KeyboardEvent } from "react";

/**
 * Navegação só por teclado (pedido 2026-12-04): elementos clicáveis que não são <button>/<a>
 * (cards, linhas de tabela, cabeçalhos ordenáveis) recebem foco com TAB e são ativados com
 * Enter ou Espaço, chamando o mesmo onClick.
 * Uso: <Card role="button" tabIndex={0} onKeyDown={ativarComTeclado} onClick={...}>
 */
export function ativarComTeclado(e: KeyboardEvent<HTMLElement>) {
  if (e.key !== "Enter" && e.key !== " ") return;
  // Só quando o foco está no próprio elemento (não num input/botão dentro dele).
  if (e.target !== e.currentTarget) return;
  e.preventDefault();
  e.currentTarget.click();
}
