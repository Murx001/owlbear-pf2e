import OBR from "@owlbear-rodeo/sdk";
import { CARD_SHARE, type CardData } from "./cardData";
import { showCard, slimCard } from "./cardView";

/**
 * Cartões de rolagem aparecem para todos na sala, sem precisar de "Mostrar a todos".
 * O mestre pode ligar "Rolagens secretas" (menu ⋮): as rolagens que ele faz ficam só na tela dele.
 */
const SECRET_KEY = "pf2e.gmSecretRolls";
let gm = false;

function readSecret(): boolean {
  try {
    return localStorage.getItem(SECRET_KEY) === "1";
  } catch {
    return false;
  }
}

export function setGm(isGm: boolean) {
  gm = isGm;
}

/** Rolagens secretas ligadas (só vale para o mestre). */
export const secretRolls = () => gm && readSecret();

export function setSecretRolls(on: boolean) {
  try {
    localStorage.setItem(SECRET_KEY, on ? "1" : "0");
  } catch {
    /* sem armazenamento: vale só até recarregar */
  }
}

/**
 * Mostra o cartão de uma rolagem para quem rolou e, se não for secreta, para todos na sala.
 * `public`: o cartão vai para todos mesmo com as rolagens secretas ligadas (ataques e magias de
 * criaturas mexem nos PV dos jogadores).
 */
export async function showRollCard(card: CardData, opts: { public?: boolean; by?: string } = {}) {
  const secret = !opts.public && secretRolls();
  await showCard({ ...card, audience: secret ? "secret" : "all" });
  if (secret) return;
  const by = opts.by ?? (gm ? "Mestre" : (await OBR.player.getName().catch(() => "")) || "Alguém");
  const copy: Record<string, unknown> = { ...slimCard(card), sharedBy: by };
  delete copy.audience;
  if (card.kind === "spellinfo") delete copy.cast;
  await OBR.broadcast.sendMessage(CARD_SHARE, copy, { destination: "REMOTE" }).catch(() => undefined);
}
