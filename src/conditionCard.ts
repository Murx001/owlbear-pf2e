import { showCard } from "./cardView";
import { COND_BY_KEY } from "./conditions";
import { aonSearch, fetchCondition } from "./featData";

/**
 * Toque no nome de uma condição: abre o cartão padrão com o texto oficial do Foundry (em inglês),
 * o botão de traduzir e o de mostrar a todos, igual aos talentos e itens.
 */
export async function openConditionCard(key: string) {
  const def = COND_BY_KEY.get(key);
  const pt = def?.pt ?? key;
  const info = await fetchCondition(key).catch(() => null);
  const en = info?.name ?? key.replace(/-/g, " ");
  await showCard({
    kind: "featinfo",
    name: info ? `${pt} (${info.name})` : pt,
    tag: key === "shield-raised" ? "Ação" : key === "shield-spell" ? "Magia" : "Condição",
    info,
    aon: aonSearch(en),
  });
}

/** Nome da condição como botão que abre o cartão (mantém o visual de texto da fichinha). */
export function conditionNameButton(key: string, text: string): HTMLButtonElement {
  const b = document.createElement("button");
  b.type = "button";
  b.className = "cond-name";
  b.textContent = text;
  b.title = "Ler o que esta condição faz";
  b.addEventListener("click", () => void openConditionCard(key));
  return b;
}
