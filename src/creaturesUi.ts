import {
  applyBackup,
  lastBackupAt,
  makeBackup,
  markBackupDone,
  parseBackup,
  saveCreatures,
  creatureAc,
  creaturePerception,
  creatureSave,
  featuresOf,
  getCreature,
  spellEntriesOf,
  spellUseKey,
  type CreatureFeature,
  type CreatureSpell,
  type CreatureSpellEntry,
  damageCreature,
  isInstance,
  loadCreatures,
  makeInstances,
  loadScenes,
  getTargetScene,
  setTargetScene,
  saveScenes,
  removeCreature,
  statusOf,
  publicLink,
  showOf,
  upsertCreature,
  type Creature,
  type CreatureAbility,
  type CreatureAttack,
} from "./creatures";
import OBR from "@owlbear-rodeo/sdk";
import { isPhone, whenTokenTapped } from "./tokenTap";
import { revealSoon } from "./reveal";
import {
  NO_GROUP,
  allGroups,
  allTraits,
  duplicateCreature,
  filterTemplates,
  findFoundryCreature,
  groupOf,
  importFoundryEntry,
  loadFoundryIndex,
  searchFoundry,
  type BestiaryFilter,
  type FoundryEntry,
} from "./bestiary";
import { addCombatant, loadCombat, saveCombat } from "./combat";
import { COND_BY_KEY, CONDITIONS, condTags } from "./conditions";
import { durationLabel, pruneDurations } from "./durations";
import { showCard } from "./cardView";
import { secretRolls, showRollCard } from "./share";
import { conditionNameButton } from "./conditionCard";
import { aonSearch } from "./featData";
import { damageParts, fetchSpell } from "./spellData";
import { prefetchFixes } from "./spellFixes";
import type { SpellCast } from "./saveSpell";
import { BESTIARY_LINK, closeBestiary, openBestiary } from "./bestiaryView";
import {
  attacksMade,
  beginCreatureAttack,
  cancelCreatureAttack,
  creatureAttackActive,
  creatureMapPenalty,
  resetCreatureMap,
} from "./creatureAttack";
import { parseDamage } from "./damage";
import { abilityLabel } from "./creatureAbility";
import { formulaText, publishRoll, rollDie, signed } from "./roll";
import {
  CREATURE_KEY,
  creatureOfToken,
  isCreatureLink,
  linkCreatureTokens,
  selectedTokenIds,
  unlinkCreatureEverywhere,
  type CreatureLink,
} from "./token";

function el<K extends keyof HTMLElementTagNameMap>(tag: K, cls?: string, text?: string) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  return e;
}

function button(text: string, onClick: () => void | Promise<void>, cls?: string) {
  const b = el("button", cls, text);
  b.type = "button";
  b.addEventListener("click", () => void onClick());
  return b;
}

/** Ícone de lixeira (SVG) para os botões de remover. */
function trashSvg(): SVGElement {
  const ns = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(ns, "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("aria-hidden", "true");
  const path = document.createElementNS(ns, "path");
  path.setAttribute("d", "M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3");
  svg.append(path);
  return svg;
}

function trashButton(title: string, onClick: () => void | Promise<void>, inSummary = false): HTMLButtonElement {
  const b = el("button", "trash");
  b.type = "button";
  b.title = title;
  b.setAttribute("aria-label", title);
  b.append(trashSvg());
  b.addEventListener("click", (ev) => {
    if (inSummary) {
      ev.preventDefault();
      ev.stopPropagation();
    }
    void onClick();
  });
  return b;
}

/** Botão dentro de um <summary>: não pode abrir/fechar o cartão ao ser tocado. */
function summaryButton(text: string, onClick: () => void | Promise<void>, cls?: string) {
  const b = el("button", cls, text);
  b.type = "button";
  b.addEventListener("click", (ev) => {
    ev.preventDefault();
    ev.stopPropagation();
    void onClick();
  });
  return b;
}

const FIELDS: { key: keyof Creature; label: string; type: "text" | "number" }[] = [
  { key: "name", label: "Nome", type: "text" },
  { key: "level", label: "Nível", type: "number" },
  { key: "ac", label: "CA", type: "number" },
  { key: "hpMax", label: "PV", type: "number" },
  { key: "fort", label: "Fort.", type: "number" },
  { key: "ref", label: "Ref.", type: "number" },
  { key: "will", label: "Vont.", type: "number" },
  { key: "perception", label: "Percep.", type: "number" },
  { key: "speed", label: "Desl. (pés)", type: "number" },
];

const byName = (a: Creature, b: Creature) =>
  a.name.localeCompare(b.name, "pt-BR", { numeric: true });

/**
 * Bestiário e aba do mestre. Cada **modelo** (ficha da criatura) pode ser ligado a vários tokens:
 * cada token ganha a sua própria **instância**, com PV e condições próprios, resolvida
 * separadamente. Os modelos podem ser buscados, filtrados, agrupados em pastas, marcados como
 * favoritos, duplicados e importados do Foundry. Os dados ficam só neste navegador.
 */
/**
 * `part`: "play" = criaturas em jogo, iniciativa e backup (painel do mestre); "bestiary" = busca,
 * importação do Foundry e modelos (janela grande no meio da tela); "all" = tudo junto.
 */
export type CreaturesPart = "play" | "bestiary" | "all";

export function initCreatures(
  root: HTMLElement,
  onRender?: () => void,
  part: CreaturesPart = "all",
  /** Mestre: usar uma habilidade pelo mesmo sistema de alvos dos jogadores (faixa de alvos no mapa). */
  onUseAbility?: (c: Creature, a: CreatureAbility) => void,
  /** Mestre: conjurar uma magia da criatura pelo mesmo sistema de alvos e áreas dos jogadores. */
  onCastSpell?: (c: Creature, cast: SpellCast, mode: "save" | "auto" | "heal" | "temp", consume: () => void) => void,
) {
  const showBestiary = part !== "play";
  const showPlay = part !== "bestiary";
  let editing: Creature | null = null;
  let message = "";
  let showForm = false;
  let showImport = false;
  const view: BestiaryFilter = { text: "", group: "", trait: "", favorites: false, sort: "name" };
  const openCards = new Set<string>(); // modelos com a ficha aberta
  const closedGroups = new Set<string>(); // pastas fechadas
  const openSheets = new Set<string>(); // instâncias com a ficha completa aberta

  const say = (text: string) => {
    message = text;
    render();
  };

  /* ---------- formulário do modelo ---------- */
  function form(): HTMLElement | null {
    if (!showForm && !editing) return null;
    const box = el("section", "block");
    box.append(el("h4", undefined, editing ? `Editando ${editing.name}` : "Nova criatura"));

    const inputs = new Map<keyof Creature, HTMLInputElement>();
    const grid = el("div", "fields wrap");
    for (const f of FIELDS) {
      const label = el("label", undefined, f.label);
      const input = el("input");
      input.type = f.type;
      if (f.type === "number") input.inputMode = "numeric";
      const v = editing ? editing[f.key] : "";
      input.value = v === undefined ? "" : String(v);
      inputs.set(f.key, input);
      label.append(input);
      grid.append(label);
    }

    const groups = allGroups(loadCreatures().filter((c) => !isInstance(c)));
    const list = el("datalist");
    list.id = "bestiary-groups";
    for (const g of groups) if (g !== NO_GROUP) list.append(new Option(g));
    const group = el("input");
    group.placeholder = "Pasta / grupo (ex.: Estrada do Norte)";
    group.setAttribute("list", "bestiary-groups");
    group.value = editing?.group ?? "";
    const traits = el("input");
    traits.placeholder = "Traços, separados por vírgula (ex.: undead, skeleton)";
    traits.value = (editing?.traits ?? []).join(", ");
    const notes = el("input");
    notes.placeholder = "Notas (opcional)";
    notes.value = editing?.notes ?? "";

    // Defesas: textos separados por vírgula (mesmo formato do Foundry: "fire 5", "physical 10 (except silver)").
    const listInput = (placeholder: string, value: string[] | undefined) => {
      const i = el("input");
      i.placeholder = placeholder;
      i.value = (value ?? []).join(", ");
      return i;
    };
    const splitList = (v: string) => v.split(",").map((t) => t.trim()).filter(Boolean);
    const imm = listInput("Imunidades (ex.: poison, paralyzed)", editing?.immunities);
    const res = listInput("Resistências (ex.: fire 5, physical 10)", editing?.resistances);
    const weak = listInput("Fraquezas (ex.: cold 5, cold iron 3)", editing?.weaknesses);

    // Ataques e habilidades em edição (rascunho): só vão para a criatura ao salvar.
    const draftAttacks: CreatureAttack[] = [...(editing?.attacks ?? [])];
    const draftAbilities: CreatureAbility[] = [...(editing?.abilities ?? [])];
    const attackBox = el("div", "visibility");
    const abilityBox = el("div", "visibility");
    const attackMsg = el("p", "sub");

    const renderAttacks = () => {
      attackBox.replaceChildren(el("strong", undefined, "Ataques"));
      if (draftAttacks.length === 0) attackBox.append(el("p", "sub", "Nenhum ainda. Adicione abaixo (nome, bônus, dano e traços)."));
      draftAttacks.forEach((a, i) => {
        const r = el("div", "import");
        const info = el("span", "sub", `${a.name} ${signed(a.bonus)}${a.damage ? ` (${a.damage})` : ""}${a.traits.length ? ` [${a.traits.join(", ")}]` : ""}`);
        info.style.flex = "1";
        r.append(info, button("×", () => {
          draftAttacks.splice(i, 1);
          renderAttacks();
        }, "mini"));
        attackBox.append(r);
      });
      const n = el("input");
      n.placeholder = "Nome (ex.: Mandíbula)";
      const b = el("input");
      b.type = "number";
      b.placeholder = "Bônus";
      b.style.width = "70px";
      const d = el("input");
      d.placeholder = "Dano (ex.: 2d8+6 piercing)";
      const t = el("input");
      t.placeholder = "Traços (ex.: reach 10 feet)";
      attackBox.append(
        n,
        b,
        d,
        t,
        button("+ Adicionar ataque", () => {
          const name = n.value.trim();
          const bonus = parseInt(b.value, 10);
          const dmg = d.value.trim();
          if (!name || !Number.isFinite(bonus)) {
            attackMsg.textContent = "Dê um nome e o bônus de ataque.";
            return;
          }
          if (dmg && !parseDamage(dmg)) {
            attackMsg.textContent = "Dano não entendido. Use algo como 2d8+6 piercing.";
            return;
          }
          attackMsg.textContent = "";
          draftAttacks.push({ name, bonus, damage: dmg, traits: splitList(t.value.toLowerCase()) });
          renderAttacks();
        }),
        attackMsg,
      );
    };

    const renderAbilities = () => {
      abilityBox.replaceChildren(el("strong", undefined, "Habilidades (automáticas)"));
      if (draftAbilities.length === 0) abilityBox.append(el("p", "sub", "Nenhuma ainda. Cadastre abaixo (CD, salvaguarda, dano, área e condição)."));
      draftAbilities.forEach((a, i) => {
        const r = el("div", "import");
        const info = el("span", "sub", `${a.name}: ${abilityLabel(a)}`);
        info.style.flex = "1";
        r.append(info, button("×", () => {
          draftAbilities.splice(i, 1);
          renderAbilities();
        }, "mini"));
        abilityBox.append(r);
      });
      abilityBox.append(
        abilityForm((ab) => {
          draftAbilities.push(ab);
          renderAbilities();
        }),
      );
    };
    renderAttacks();
    renderAbilities();

    const save = button(editing ? "Salvar alterações" : "Cadastrar", () => {
      const num = (k: keyof Creature) => parseInt(inputs.get(k)!.value, 10);
      const name = inputs.get("name")!.value.trim();
      const ac = num("ac");
      const hpMax = num("hpMax");
      if (!name || !Number.isFinite(ac) || !Number.isFinite(hpMax) || hpMax <= 0) {
        return say("Informe pelo menos nome, CA e PV (maior que zero).");
      }
      const or0 = (n: number) => (Number.isFinite(n) ? n : 0);
      const level = num("level");
      const speed = num("speed");
      const c: Creature = {
        ...(editing ?? {}), // mantém ataques, defesas e origem de uma criatura importada
        id: editing?.id ?? `cr-${crypto.randomUUID()}`,
        name,
        ac,
        hpMax,
        hp: hpMax,
        temp: 0,
        fort: or0(num("fort")),
        ref: or0(num("ref")),
        will: or0(num("will")),
        perception: or0(num("perception")),
        notes: notes.value.trim(),
        level: Number.isFinite(level) ? level : undefined,
        speed: Number.isFinite(speed) && speed > 0 ? speed : undefined,
        group: group.value.trim() || undefined,
        traits: traits.value
          .split(",")
          .map((t) => t.trim().toLowerCase())
          .filter(Boolean),
        immunities: splitList(imm.value),
        resistances: splitList(res.value),
        weaknesses: splitList(weak.value),
        attacks: draftAttacks,
        abilities: draftAbilities,
      };
      for (const k of ["immunities", "resistances", "weaknesses", "attacks", "abilities"] as const) {
        if (c[k]?.length === 0) delete c[k];
      }
      upsertCreature(c);
      openCards.add(c.id);
      editing = null;
      showForm = false;
      say(`${c.name} salva. Instâncias já criadas não mudam.`);
    });
    const row = el("div", "import");
    row.append(save);
    row.append(
      button("Cancelar", () => {
        editing = null;
        showForm = false;
        render();
      }),
    );
    box.append(grid, group, list, traits, imm, res, weak, attackBox, abilityBox, notes, row);
    return box;
  }

  /* ---------- importar do Foundry ---------- */
  // A pesquisa e a lista baixada sobrevivem a redesenhos do painel (no celular o campo perde o foco ao tocar na lista).
  let importQuery = "";
  let foundryIndex: FoundryEntry[] | null = null;

  function importBox(): HTMLElement | null {
    if (!showImport) {
      importQuery = "";
      return null;
    }
    const box = el("section", "block");
    box.append(
      el("h4", undefined, "Importar do Foundry"),
      el(
        "p",
        "sub",
        "Pesquise pelo nome em inglês (ex.: goblin, skeleton, wolf) e toque no resultado para adicionar. Traz nível, CA, PV, salvaguardas, Percepção, traços, ataques e defesas.",
      ),
    );
    const name = el("input");
    name.placeholder = "Nome da criatura em inglês";
    name.value = importQuery;
    const go = button("Buscar e adicionar", async () => {
      const wanted = name.value.trim();
      if (!wanted) return;
      message = `Buscando ${wanted}…`;
      go.disabled = true;
      const found = await findFoundryCreature(wanted, () => `cr-${crypto.randomUUID()}`);
      if (!found) {
        return say(
          `Não achei "${wanted}" nos pacotes do Foundry. Confira o nome em inglês (por exemplo "Giant Rat").`,
        );
      }
      const c = found.creature;
      upsertCreature(c);
      openCards.add(c.id);
      showImport = false;
      say(`${c.name} importado (${found.pack}): nível ${c.level}, CA ${c.ac}, PV ${c.hpMax}. Pasta: ${c.group}.`);
    });
    name.addEventListener("keydown", (e) => {
      if (e.key === "Enter") go.click();
    });
    const row = el("div", "import");
    row.append(name, go);
    box.append(row);

    // Pesquisa: ao digitar, lista as criaturas dos pacotes (a lista é baixada uma vez e guardada).
    const results = el("div", "import-results");
    const hint = el("p", "sub", "Carregando a lista de criaturas do Foundry…");
    results.append(hint);
    box.append(results);
    let index: FoundryEntry[] | null = foundryIndex;
    const show = () => {
      results.replaceChildren();
      const q = name.value.trim();
      if (!index) return results.append(hint);
      if (!q) return results.append(el("p", "sub", `${index.length} criaturas disponíveis. Digite para pesquisar (em inglês).`));
      const found = searchFoundry(index, q);
      if (found.length === 0) return results.append(el("p", "sub", "Nada encontrado. Tente outra palavra (em inglês)."));
      for (const e of found) {
        const b = el("button", "result");
        b.type = "button";
        b.append(el("strong", undefined, e.name), el("span", "sub", ` · ${e.label}`));
        b.addEventListener("click", async () => {
          b.disabled = true;
          try {
            const c = await importFoundryEntry(e, () => `cr-${crypto.randomUUID()}`);
            upsertCreature(c);
            openCards.add(c.id);
            showImport = false;
            say(`${c.name} importado (${e.label}): nível ${c.level}, CA ${c.ac}, PV ${c.hpMax}. Pasta: ${c.group}.`);
          } catch (err) {
            b.disabled = false;
            say(err instanceof Error ? err.message : "Não foi possível importar.");
          }
        });
        results.append(b);
      }
    };
    name.addEventListener("input", () => {
      importQuery = name.value;
      show();
    });
    if (index) show();
    loadFoundryIndex().then(
      (list) => {
        index = foundryIndex = list;
        show();
      },
      (err) => {
        hint.textContent = err instanceof Error ? err.message : "Não foi possível carregar a lista.";
      },
    );
    return box;
  }

  /* ---------- vincular a tokens ---------- */
  /** Botão Vincular. No bestiário (celular) quem espera o toque é o painel: manda o pedido e fecha a janela. */
  async function linkAction(c: Creature) {
    if (part === "bestiary" && (await isPhone())) {
      await OBR.broadcast.sendMessage(BESTIARY_LINK, { creatureId: c.id }, { destination: "LOCAL" });
      closeBestiary();
      return;
    }
    await whenTokenTapped(() => linkSelected(c));
  }

  async function linkSelected(c: Creature) {
    try {
      const ids = await selectedTokenIds();
      if (ids.length === 0) return say("Selecione um ou mais tokens no mapa primeiro.");

      // Token que já era uma criatura é substituído pela nova instância.
      for (const id of ids) {
        const old = await creatureOfToken(id);
        if (old) removeCreature(old.id);
      }
      const made = makeInstances(c, loadCreatures(), ids);
      // Entra na cena escolhida no "+ Criatura" (se não houver, fica sem cena).
      const to = getTargetScene();
      for (const inst of made) upsertCreature(to ? { ...inst, scene: to } : inst);
      await linkCreatureTokens(
        made.map((inst) => {
          return {
            tokenId: inst.tokenId!,
            link: publicLink(inst),
            visible: showOf(inst).token,
          };
        }),
      );
      say(`${made.length} token(s) vinculado(s): ${made.map((m) => m.name).join(", ")}.`);
    } catch (e) {
      say(e instanceof Error ? e.message : "Não foi possível vincular.");
    }
  }

  /** Tudo sobre a criatura: traços, números, defesas, ataques, notas e origem. */
  function statBlock(c: Creature, withFeats = true): HTMLElement {
    const body = el("div", "stat-block");
    if (c.traits?.length) {
      const chips = el("div", "traits");
      for (const t of c.traits) chips.append(el("span", "trait", t));
      body.append(chips);
    }
    const line = (label: string, text: string) => {
      const p = el("div", "sub");
      p.append(el("strong", undefined, `${label}: `), text);
      body.append(p);
    };
    line(
      "Números",
      `CA ${c.ac} · PV ${c.hpMax} · Fort ${signed(c.fort)} · Ref ${signed(c.ref)} · Vont ${signed(c.will)} · Percep. ${signed(c.perception)}${
        c.speed ? ` · Desl. ${c.speed} pés` : ""
      }${c.size ? ` · Tamanho ${c.size}` : ""}${c.level !== undefined ? ` · Nível ${c.level}` : ""}`,
    );
    if (c.immunities?.length) line("Imunidades", c.immunities.join(", "));
    if (c.resistances?.length) line("Resistências", c.resistances.join(", "));
    if (c.weaknesses?.length) line("Fraquezas", c.weaknesses.join(", "));
    for (const a of c.attacks ?? []) {
      line(
        "Ataque",
        `${a.name} ${signed(a.bonus)}${a.damage ? ` (${a.damage})` : ""}${a.traits.length ? ` [${a.traits.join(", ")}]` : ""}`,
      );
    }
    const chips = withFeats ? featureChips(c) : null;
    if (chips) body.append(chips);
    // Com os cartões, o texto "Habilidades: ..." das notas fica repetido.
    const notes = featuresOf(c).length > 0 ? c.notes.replace(/^Habilidades:[^.]*.s*/, "") : c.notes;
    if (notes) line("Notas", notes);
    if (c.source) body.append(el("div", "sub", `Origem: ${c.source}`));
    return body;
  }

  /** Botões das habilidades (um cartão por habilidade), como na ficha do jogador; `null` se não há texto guardado. */
  function featureChips(c: Creature): HTMLElement | null {
    const list = featuresOf(c);
    if (list.length === 0) return null;
    const g = el("div", "feat-group");
    g.append(el("div", "feat-title", "Habilidades"));
    const wrap = el("div", "chips");
    for (const f of list) {
      const b = el("button", "spell", f.actions ? `${f.name} ${f.actions.split(" ")[0]}` : f.name);
      b.type = "button";
      b.title = "Ler, traduzir e mostrar a todos";
      b.addEventListener("click", () => void openFeatureCard(f));
      wrap.append(b);
    }
    g.append(wrap);
    return g;
  }

  /**
   * Habilidades e características da criatura (passivas, reações, ações) com o texto do Foundry: cada
   * uma abre um cartão com a descrição, o botão de traduzir e o de mostrar a todos. Criaturas
   * importadas antes disso não têm o texto guardado; o botão busca de novo no Foundry.
   */
  function featureBlock(c: Creature): HTMLElement {
    const box = el("div", "visibility");
    const list = featuresOf(c);
    const owner = c.templateId ? (getCreature(c.templateId) ?? c) : c; // o texto fica no modelo
    const fromFoundry = (owner.source ?? "").startsWith("Foundry");
    if (list.length === 0) {
      box.append(el("p", "sub", fromFoundry ? "O texto das habilidades ainda não foi guardado." : "Nenhuma habilidade com texto."));
    } else {
      box.append(el("p", "sub", "Toque numa habilidade para ler, traduzir e mostrar a todos."));
      const wrap = el("div", "chips");
      for (const f of list) {
        const b = el("button", "spell", f.actions ? `${f.name} ${f.actions.split(" ")[0]}` : f.name);
        b.type = "button";
        b.title = "Ver a descrição";
        b.addEventListener("click", () => void openFeatureCard(f));
        wrap.append(b);
      }
      box.append(wrap);
    }
    if (fromFoundry) {
      const label = list.length ? "Atualizar do Foundry" : "Buscar do Foundry";
      box.append(
        button(label, async () => {
          say(`Buscando ${owner.name} no Foundry…`);
          const found = await findFoundryCreature(owner.name, () => owner.id).catch(() => null);
          const feats = found?.creature.features;
          if (!feats?.length) return say(`Não achei habilidades de "${owner.name}" no Foundry.`);
          upsertCreature({
            ...owner,
            features: feats,
            spellEntries: found?.creature.spellEntries,
            abilities: owner.abilities?.length ? owner.abilities : found?.creature.abilities,
          });
          say(`${feats.length} habilidades guardadas em ${owner.name}.`);
          render();
        }),
      );
    }
    return box;
  }

  /** Conta um uso da magia (só as que têm limite por dia, como as inatas). */
  function spendSpell(c: Creature, e: CreatureSpellEntry, sp: CreatureSpell) {
    if (!sp.maxUses) return;
    const fresh = getCreature(c.id) ?? c;
    const key = spellUseKey(e.name, sp.name);
    upsertCreature({ ...fresh, spellUses: { ...fresh.spellUses, [key]: (fresh.spellUses?.[key] ?? 0) + 1 } });
    render();
  }

  /**
   * Conjura uma magia da criatura: busca as regras no Foundry e usa o sistema dos jogadores (alvos no
   * mapa, área, salvaguarda de cada alvo, dano e condições). Magia de ataque usa o ataque da criatura.
   */
  async function castCreatureSpell(c: Creature, e: CreatureSpellEntry, sp: CreatureSpell) {
    say(`Buscando as regras de ${sp.name}…`);
    await prefetchFixes([sp.name]);
    const data = await fetchSpell(sp.name, sp.cantrip ? 0 : sp.rank, "", false).catch(() => null);
    if (!data) return say(`Não achei as regras de "${sp.name}" no Foundry.`);
    const cast: SpellCast = {
      casterName: publicLink(c).name,
      casterId: c.id,
      casterColor: await OBR.player.getColor(),
      spell: data,
      rank: sp.rank,
      dc: e.dc,
      abilityMod: 0,
    };
    const consume = () => spendSpell(c, e, sp);
    const parts = damageParts(data, sp.rank, 0);
    say("");
    if (data.save) return void onCastSpell?.(c, cast, "save", consume);
    if (data.tempHp) return void onCastSpell?.(c, cast, "temp", consume);
    if (parts && parts.length > 0) {
      if (data.healing) return void onCastSpell?.(c, cast, "heal", consume);
      if (data.attack) {
        const p = parts[0];
        const bonus = p.bonus ? (p.bonus > 0 ? `+${p.bonus}` : String(p.bonus)) : "";
        const attack: CreatureAttack = { name: sp.name, bonus: e.attack, damage: `${p.count}d${p.die}${bonus} ${p.type}`.trim(), traits: ["spell"] };
        beginCreatureAttack(c, attack, { extra: 0, flanked: false }, (t) => say(t), () => {
          consume();
          render();
        });
        return render();
      }
      return void onCastSpell?.(c, cast, "auto", consume);
    }
    consume();
    say(`${sp.name} conjurada. Sem dano nem salvaguarda automáticos: aplique o efeito à mão.`);
  }

  /** Listas de magia da criatura (do Foundry): um botão Conjurar por magia, com os usos por dia. */
  function spellBlock(c: Creature): HTMLElement {
    const box = el("div", "visibility");
    const entries = spellEntriesOf(c);
    if (entries.length === 0) {
      box.append(el("p", "sub", "Sem magias guardadas. Em criaturas do Foundry, use Buscar do Foundry em Habilidades (texto)."));
      return box;
    }
    for (const e of entries) {
      box.append(el("div", "feat-title", `${e.name} · CD ${e.dc} · ataque ${signed(e.attack)}`));
      for (const sp of e.spells) {
        const used = c.spellUses?.[spellUseKey(e.name, sp.name)] ?? 0;
        const left = sp.maxUses ? sp.maxUses - used : undefined;
        const tag = sp.cantrip ? "truque" : `rank ${sp.rank}`;
        const b = button(`Conjurar: ${sp.name} (${tag})${left !== undefined ? ` · ${left}/${sp.maxUses}` : ""}`, () => void castCreatureSpell(c, e, sp));
        b.disabled = left !== undefined && left <= 0;
        b.title = left !== undefined && left <= 0 ? "Sem usos restantes" : "Escolha o alvo ou a área no mapa";
        const row = el("div", "import");
        row.append(b);
        box.append(row);
      }
    }
    if (Object.values(c.spellUses ?? {}).some((n) => n > 0)) {
      box.append(
        button("Restaurar usos", () => {
          upsertCreature({ ...c, spellUses: {} });
          render();
        }),
      );
    }
    return box;
  }

  async function openFeatureCard(f: CreatureFeature) {
    await showCard({
      kind: "featinfo",
      name: f.name,
      tag: "Habilidade da criatura",
      info: { name: f.name, actions: f.actions, traits: f.traits, prerequisites: [], description: f.description },
      aon: aonSearch(f.name),
    });
  }

  /* ---------- modelo (ficha do bestiário) ---------- */
  function templateCard(c: Creature): HTMLElement {
    const d = el("details", "creature template");
    d.open = openCards.has(c.id);
    d.addEventListener("toggle", () => {
      if (d.open) openCards.add(c.id);
      else openCards.delete(c.id);
    });

    // Linha resumo: favorito, nome, nível, números e o botão de vincular.
    const sum = el("summary", "tpl-sum");
    const star = summaryButton(c.favorite ? "★" : "☆", () => {
      upsertCreature({ ...c, favorite: !c.favorite });
      render();
    }, "star");
    star.title = c.favorite ? "Tirar dos favoritos" : "Marcar como favorita";
    star.setAttribute("aria-label", star.title);
    const name = el("span", "tpl-name");
    name.append(
      el("strong", undefined, c.name),
      el("span", "sub", `${c.level !== undefined ? `Nv ${c.level} · ` : ""}CA ${c.ac} · PV ${c.hpMax}`),
    );
    sum.append(
      star,
      name,
      summaryButton("Vincular", () => linkAction(c), "link"),
      trashButton(
        "Remover do bestiário",
        () => {
          if (confirm(`Remover o modelo ${c.name} do bestiário? As criaturas em jogo continuam.`)) {
            removeCreature(c.id);
            render();
          }
        },
        true,
      ),
    );
    d.append(sum);

    // Corpo: a ficha completa e as ações.
    const body = el("div", "tpl-body");
    body.append(statBlock(c));
    body.append(fold(c, "feat", "Habilidades (texto)", featureBlock(c), featuresOf(c).length));
    const actions = el("div", "import wrap");
    actions.append(
      button("Vincular aos tokens selecionados", () => linkAction(c)),
      button("Editar", () => {
        editing = c;
        render();
      }),
      button("Duplicar", () => {
        const copy = duplicateCreature(c, `cr-${crypto.randomUUID()}`);
        upsertCreature(copy);
        openCards.add(copy.id);
        say(`Criada ${copy.name}. Use Editar para ajustar.`);
      }),
      button("Remover", () => {
        if (confirm(`Remover o modelo ${c.name}? As instâncias em jogo continuam.`)) {
          removeCreature(c.id);
          render();
        }
      }),
    );
    body.append(actions);
    d.append(body);
    return d;
  }

  /** Lista de modelos filtrada, agrupada por pasta. */
  function templateList(): HTMLElement {
    const all = loadCreatures().filter((c) => !isInstance(c));
    const shown = filterTemplates(all, view);
    const box = el("div", "bestiary-list");
    box.append(
      el(
        "p",
        "sub",
        all.length === 0
          ? "Nenhuma criatura no bestiário ainda. Use “Nova criatura” ou “Importar do Foundry”."
          : `${shown.length} de ${all.length} criatura(s)`,
      ),
    );

    const groups = new Map<string, Creature[]>();
    for (const c of shown) groups.set(groupOf(c), [...(groups.get(groupOf(c)) ?? []), c]);
    const names = [...groups.keys()].sort((a, b) =>
      a === NO_GROUP ? 1 : b === NO_GROUP ? -1 : a.localeCompare(b, "pt-BR"),
    );
    for (const g of names) {
      const det = el("details", "grp");
      det.open = !closedGroups.has(g);
      det.addEventListener("toggle", () => {
        if (det.open) closedGroups.delete(g);
        else closedGroups.add(g);
      });
      det.append(el("summary", "grp-sum", `${g} (${groups.get(g)!.length})`));
      const ul = el("ul", "creatures");
      for (const c of groups.get(g)!) {
        const li = el("li");
        li.append(templateCard(c));
        ul.append(li);
      }
      det.append(ul);
      box.append(det);
    }
    return box;
  }

  /** Busca e filtros. Digitar na busca só refaz a lista (o campo não perde o foco). */
  function toolbar(): HTMLElement {
    const box = el("section", "block");
    box.append(el("h4", undefined, "Bestiário"));
    const all = loadCreatures().filter((c) => !isInstance(c));

    let listEl: HTMLElement;
    const refreshList = () => {
      const fresh = templateList();
      listEl.replaceWith(fresh);
      listEl = fresh;
    };

    const search = el("input");
    search.type = "search";
    search.placeholder = "Buscar por nome, traço, pasta ou nota…";
    search.value = view.text;
    search.addEventListener("input", () => {
      view.text = search.value;
      refreshList();
    });

    const select = (label: string, options: [string, string][], current: string, set: (v: string) => void) => {
      const s = el("select");
      s.setAttribute("aria-label", label);
      for (const [v, t] of options) s.append(new Option(t, v, false, v === current));
      s.addEventListener("change", () => {
        set(s.value);
        refreshList();
      });
      return s;
    };
    const row = el("div", "import wrap");
    row.append(
      select("Ordenar", [["name", "Nome"], ["level", "Nível"]], view.sort, (v) => (view.sort = v as BestiaryFilter["sort"])),
      select("Pasta", [["", "Todas as pastas"], ...allGroups(all).map((g): [string, string] => [g, g])], view.group, (v) => (view.group = v)),
      select("Traço", [["", "Todos os traços"], ...allTraits(all).map((t): [string, string] => [t, t])], view.trait, (v) => (view.trait = v)),
    );
    const fav = el("button", view.favorites ? "fav on" : "fav", view.favorites ? "★ Favoritas" : "☆ Favoritas");
    fav.type = "button";
    fav.addEventListener("click", () => {
      view.favorites = !view.favorites;
      render();
    });
    row.append(fav);

    const actions = el("div", "import wrap");
    actions.append(
      button(showForm || editing ? "Fechar formulário" : "+ Nova criatura", () => {
        editing = null;
        showForm = !showForm;
        render();
      }),
      button(showImport ? "Fechar importação" : "Importar do Foundry", () => {
        showImport = !showImport;
        render();
      }),
    );

    listEl = templateList();
    box.append(search, row, actions, listEl);
    return box;
  }

  /* ---------- ataques automáticos da criatura ---------- */

  /** Botões de ataque: toca, escolhe o token do alvo no mapa e o sistema rola e aplica o dano. */
  function attackBlock(c: Creature): HTMLElement {
    const box = el("div", "visibility");
    const attacks = c.attacks ?? [];
    if (attacks.length === 0) return box;
    const n = attacksMade(c.id);
    const head = el("div", "import");
    const info = el("span", "sub", `Ataque nº ${n + 1}`);
    info.style.flex = "1";
    head.append(
      info,
      button("Novo turno", () => {
        resetCreatureMap(c.id);
        render();
      }),
    );
    box.append(head);

    for (const a of attacks) {
      const pen = creatureMapPenalty(n, a);
      const dmg = parseDamage(a.damage);
      const row = el("div", "attack");
      row.append(el("span", "aname", a.name));
      const atk = el("button", "stat");
      atk.type = "button";
      atk.append(el("span", "lbl", "Ataque"), el("span", "n", signed(a.bonus - pen)));
      atk.title = "Escolha o alvo no mapa; o sistema pergunta, rola contra a CA e aplica o dano";
      atk.addEventListener("click", () => {
        beginCreatureAttack(c, a, { extra: 0, flanked: false }, (t) => say(t), () => render());
        render();
      });
      const hit = el("button", "stat");
      hit.type = "button";
      hit.append(el("span", "lbl", "Dano"), el("span", "n", dmg ? formulaText(dmg.dice, dmg.die, dmg.bonus) : a.damage || "—"));
      hit.title = dmg ? "Rola só o dano (sem alvo)" : "Dano não lido: role à mão";
      hit.disabled = !dmg;
      hit.addEventListener("click", async () => {
        if (!dmg) return;
        await publishRoll({
          title: `${a.name} (dano)`,
          count: dmg.dice,
          sides: dmg.die,
          mod: dmg.bonus,
          as: { name: publicLink(c).name, color: await OBR.player.getColor() },
          secret: secretRolls(),
        });
      });
      row.append(atk, hit);
      box.append(row);
    }
    if (creatureAttackActive(c.id)) {
      const wait = el("div", "import");
      wait.append(
        el("span", "sub", "Selecione no mapa o token do alvo…"),
        button("Cancelar", () => {
          cancelCreatureAttack();
          render();
        }),
      );
      box.append(wait);
    }
    return box;
  }

  /* ---------- habilidades da criatura ---------- */
  const abilityFormOpen = new Set<string>();

  /**
   * Habilidades com salvaguarda (Sopro, Presença Aterradora…): vêm do Foundry ou o mestre cadastra.
   * Selecione os alvos no mapa e toque em Usar: o sistema rola a salvaguarda de cada um contra a CD,
   * aplica o dano (básica: ×0, ×½, ×1, ×2) e as condições na falha.
   */
  function abilityBlock(c: Creature): HTMLElement {
    const box = el("div", "visibility");
    const list = c.abilities ?? [];
    if (list.length === 0) box.append(el("p", "sub", "Nenhuma ainda."));
    list.forEach((a, i) => {
      const row = el("div", "import");
      const use = el("button", undefined, `Usar: ${a.name}`);
      use.type = "button";
      use.title = abilityLabel(a);
      use.addEventListener("click", () => onUseAbility?.(c, a));
      const info = el("span", "sub", abilityLabel(a));
      info.style.flex = "1";
      row.append(use);
      row.append(info, button("×", () => {
        upsertCreature({ ...c, abilities: list.filter((_, k) => k !== i) });
        render();
      }, "mini"));
      box.append(row);
    });
    const open = abilityFormOpen.has(c.id);
    box.append(
      button(open ? "Fechar cadastro" : "+ Nova habilidade", () => {
        open ? abilityFormOpen.delete(c.id) : abilityFormOpen.add(c.id);
        render();
      }),
    );
    if (!open) return box;

    box.append(
      abilityForm((ab) => {
        upsertCreature({ ...c, abilities: [...(c.abilities ?? []), ab] });
        abilityFormOpen.delete(c.id);
        render();
      }),
    );
    return box;
  }

  /**
   * Formulário de uma habilidade (CD, salvaguarda, dano, área, condição). Usado na ficha em jogo e no
   * cadastro/edição do modelo; devolve a habilidade pronta por `onSave`. Erros aparecem no próprio formulário.
   */
  function abilityForm(onSave: (a: CreatureAbility) => void): HTMLElement {
    const field = (label: string, input: HTMLElement) => {
      const lab = el("label", "target", `${label} `);
      lab.append(input);
      return lab;
    };
    const name = el("input");
    name.placeholder = "Nome (ex.: Sopro de Ácido)";
    const dc = el("input");
    dc.type = "number";
    dc.placeholder = "CD";
    dc.style.width = "64px";
    const save = el("select");
    for (const [k, t] of [["reflex", "Reflexos"], ["fortitude", "Fortitude"], ["will", "Vontade"]]) save.append(new Option(t, k));
    const basic = el("input");
    basic.type = "checkbox";
    basic.checked = true;
    const basicLab = el("label", "manual-toggle");
    basicLab.append(basic, " Básica (dano ×0/×½/×1/×2)");
    const dmg = el("input");
    dmg.placeholder = "Dano (ex.: 12d6 acid)";
    const areaKind = el("select");
    areaKind.append(new Option("Sem área", ""));
    for (const [k, t] of [["cone", "Cone"], ["line", "Linha"], ["burst", "Explosão"], ["emanation", "Emanação"]]) areaKind.append(new Option(t, k));
    const areaFeet = el("input");
    areaFeet.type = "number";
    areaFeet.placeholder = "pés";
    areaFeet.style.width = "64px";
    const cond = el("select");
    cond.append(new Option("Sem condição", ""));
    for (const d of CONDITIONS) cond.append(new Option(d.pt, d.key));
    const cval = el("input");
    cval.type = "number";
    cval.min = "1";
    cval.value = "1";
    cval.style.width = "56px";
    cval.title = "Valor da condição";
    const crounds = el("input");
    crounds.type = "number";
    crounds.min = "1";
    crounds.placeholder = "rodadas";
    crounds.style.width = "76px";

    const err = el("p", "sub");
    const form = el("div", "visibility");
    form.append(
      field("Nome", name),
      field("Salvaguarda", save),
      field("CD", dc),
      basicLab,
      field("Dano", dmg),
      field("Área", areaKind),
      field("Alcance da área (pés)", areaFeet),
      field("Condição na falha", cond),
      field("Valor", cval),
      field("Duração (rodadas)", crounds),
      button("Salvar habilidade", () => {
        const n = name.value.trim();
        const cd = parseInt(dc.value, 10);
        if (!n || !Number.isFinite(cd)) { err.textContent = "Dê um nome e a CD da habilidade."; return; }
        const d = dmg.value.trim();
        const parsed = d ? parseDamage(d) : null;
        if (d && !parsed) { err.textContent = "Dano não entendido. Use algo como 12d6 acid."; return; }
        const ab: CreatureAbility = {
          name: n,
          save: save.value as CreatureAbility["save"],
          dc: cd,
          basic: basic.checked,
          ...(parsed
            ? { damage: `${parsed.dice}d${parsed.die}${parsed.bonus ? (parsed.bonus > 0 ? `+${parsed.bonus}` : String(parsed.bonus)) : ""}`, damageType: parsed.type }
            : {}),
          ...(areaKind.value && parseInt(areaFeet.value, 10) > 0
            ? { area: { kind: areaKind.value as "cone" | "line" | "burst" | "emanation", feet: parseInt(areaFeet.value, 10) } }
            : {}),
          ...(cond.value
            ? { conditions: [{ key: cond.value, value: Math.max(1, parseInt(cval.value, 10) || 1), ...(parseInt(crounds.value, 10) > 0 ? { rounds: parseInt(crounds.value, 10) } : {}) }] }
            : {}),
        };
        onSave(ab);
      }),
      err,
    );
    return form;
  }

  /* ---------- condição à mão ---------- */
  /** O mestre aplica uma condição (e o valor) quando precisa; o valor pode cair 1 por rodada. */
  function conditionAdder(c: Creature): HTMLElement {
    const box = el("div", "import wrap");
    const pick = el("select");
    for (const d of CONDITIONS) pick.append(new Option(d.pt, d.key));
    const value = el("input");
    value.type = "number";
    value.min = "1";
    value.value = "1";
    value.title = "Valor da condição (as sem valor ignoram)";
    value.style.width = "56px";
    const rounds = el("input");
    rounds.type = "number";
    rounds.min = "1";
    rounds.placeholder = "rodadas";
    rounds.title = "Duração em rodadas (opcional)";
    rounds.style.width = "76px";
    const decayLabel = el("label", "manual-toggle");
    const decay = el("input");
    decay.type = "checkbox";
    const decayText = el("span", undefined, " Valor −1 por rodada");
    decayLabel.append(decay, decayText);

    const sync = () => {
      const def = COND_BY_KEY.get(pick.value);
      const builtIn = pick.value === "frightened"; // já cai 1 no fim do turno, sozinho
      value.disabled = !def?.valued;
      decay.disabled = !def?.valued || builtIn;
      decay.checked = !!def?.valued && !builtIn;
      decayText.textContent = builtIn ? " Cai 1 por rodada sozinho" : " Valor −1 por rodada";
    };
    pick.addEventListener("change", sync);
    sync();

    box.append(
      pick,
      value,
      rounds,
      decayLabel,
      button("+ Condição", () => {
        const key = pick.value;
        const def = COND_BY_KEY.get(key);
        const v = def?.valued ? Math.max(1, parseInt(value.value, 10) || 1) : 1;
        const conditions = { ...(c.conditions ?? {}), [key]: Math.max(c.conditions?.[key] ?? 0, v) };
        const durations = { ...(c.durations ?? {}) };
        const n = parseInt(rounds.value, 10) || 0;
        if (def?.valued && decay.checked && !decay.disabled) {
          durations[key] = { mode: "decay", remaining: 0, text: "−1 por rodada" };
        } else if (n > 0) {
          durations[key] = { mode: "self-start", remaining: n, text: `${n} rodada${n > 1 ? "s" : ""}` };
        } else delete durations[key];
        upsertCreature({ ...c, conditions, durations: Object.keys(durations).length > 0 ? durations : undefined });
        render();
      }),
    );
    return box;
  }

  /* ---------- instância (um token) ---------- */
  const gearOpen = new Set<string>();

  type ShowKey = keyof NonNullable<Creature["show"]>;

  /** Liga ou desliga uma opção de visibilidade de uma criatura; o token some/aparece no mapa na hora. */
  async function setShow(c: Creature, key: ShowKey, on: boolean) {
    const fresh = loadCreatures().find((x) => x.id === c.id) ?? c;
    upsertCreature({ ...fresh, show: { ...(fresh.show ?? {}), [key]: on } });
    if (key === "token" && c.tokenId) {
      await OBR.scene.items.updateItems([c.tokenId], (items) => {
        for (const it of items) it.visible = on;
      });
    }
  }

  const VIS_ROWS: [string, ShowKey][] = [
    ["O token no mapa", "token"],
    ["O nome (desligado: \"Criatura\")", "name"],
    ["A barra e o estado de PV (sem números)", "bar"],
    ["Os PV em números", "numbers"],
    ["A CA (escudinho no token)", "ac"],
    ["As condições nas fichinhas", "conditions"],
  ];

  /** As mesmas opções da engrenagem, aplicadas de uma vez às criaturas marcadas. */
  function bulkVisibility(marked: Creature[]): HTMLElement {
    // Parece botão (antes era uma linha de texto que ninguém via).
    const d = el("details", "fold bulk-vis");
    d.open = foldsOpen.has("bulk:vis");
    d.addEventListener("toggle", () => {
      if (d.open) foldsOpen.add("bulk:vis");
      else foldsOpen.delete("bulk:vis");
    });
    d.append(el("summary", undefined, `Visibilidade das ${marked.length} marcada(s)`));
    const box = el("div", "visibility");
    for (const [label, key] of VIS_ROWS) {
      const lab = el("label", "manual-toggle");
      const cb = el("input");
      cb.type = "checkbox";
      const on = marked.filter((c) => showOf(c)[key]).length;
      cb.checked = on === marked.length;
      cb.indeterminate = on > 0 && on < marked.length; // algumas já mostram, outras não
      cb.addEventListener("change", () => {
        void Promise.all(marked.map((c) => setShow(c, key, cb.checked)))
          .catch((e) => say(e instanceof Error ? e.message : "Não foi possível mudar."))
          .finally(() => render());
      });
      lab.append(cb, " " + label);
      box.append(lab);
    }
    d.append(box);
    return d;
  }

  /** Engrenagem: o que os jogadores enxergam desta criatura. */
  function visibilityPanel(c: Creature): HTMLElement {
    const box = el("div", "visibility");
    box.append(el("strong", undefined, "Visível aos jogadores"));
    for (const [label, key] of VIS_ROWS) {
      const lab = el("label", "manual-toggle");
      const cb = el("input");
      cb.type = "checkbox";
      cb.checked = showOf(c)[key];
      cb.addEventListener("change", () => {
        void setShow(c, key, cb.checked).catch((e) => say(e instanceof Error ? e.message : "Não foi possível mudar."));
        render();
      });
      lab.append(cb, " " + label);
      box.append(lab);
    }
    return box;
  }

  const NO_SCENE = "__sem-cena__";
  const openScenes = new Set<string>(); // cartões de cena abertos
  const sceneGear = new Set<string>(); // cenas com a edição (renomear/excluir) aberta
  let newScene = false;
  const initSel = new Set<string>(); // criaturas marcadas para a iniciativa (valem entre cenas)
  const initVal = new Map<string, string>(); // iniciativa digitada (vazio = rolar)
  /** Valor da iniciativa: o digitado, ou d20 + Percepção (com as condições). */
  const initiativeOf = (c: Creature) => {
    const typed = parseInt(initVal.get(c.id) ?? "", 10);
    return Number.isFinite(typed) ? typed : rollDie(20) + creaturePerception(c).value;
  };
  const openCreatures = new Set<string>(); // cartões abertos (os outros ficam numa linha só)
  const foldsOpen = new Set<string>(); // grupos abertos dentro do cartão

  /** Grupo recolhível dentro do cartão: o mestre abre só o que precisa. */
  function fold(c: Creature, key: string, title: string, body: HTMLElement, count?: number): HTMLElement {
    const d = el("details", "fold");
    const id = `${c.id}:${key}`;
    d.open = foldsOpen.has(id);
    d.addEventListener("toggle", () => {
      if (d.open) foldsOpen.add(id);
      else foldsOpen.delete(id);
    });
    d.append(el("summary", "sub", count === undefined ? title : `${title} (${count})`), body);
    return d;
  }

  /** Cartão de uma cena: mesmo desenho dos cartões das criaturas; ao abrir, mostra as criaturas dela. */
  function sceneCard(name: string, members: Creature[], sceneNames: string[]): HTMLElement {
    const loose = name === NO_SCENE;
    const li = el("li", "creature scene-card");
    li.dataset.scene = name;
    const card = el("details", "cr-card");
    card.open = openScenes.has(name);
    card.addEventListener("toggle", () => {
      if (card.open) openScenes.add(name);
      else openScenes.delete(name);
    });

    const sum = el("summary", "tpl-sum");
    // A caixinha marca/desmarca a cena inteira (junta salas que entraram em contato).
    const on = members.filter((c) => initSel.has(c.id)).length;
    const mark = el("input");
    mark.type = "checkbox";
    mark.checked = members.length > 0 && on === members.length;
    mark.indeterminate = on > 0 && on < members.length;
    mark.title = "Marcar todas as criaturas desta cena";
    mark.addEventListener("click", (ev) => ev.stopPropagation());
    mark.addEventListener("change", () => {
      for (const c of members) mark.checked ? initSel.add(c.id) : initSel.delete(c.id);
      render();
    });
    const names = el("span", "tpl-name cr-main");
    names.append(
      el("strong", undefined, loose ? "Sem cena" : name),
      el("span", "sub", `${members.length} criatura(s)${on > 0 ? ` · ${on} marcada(s)` : ""}`),
    );
    // Prévia dos nomes (uma linha, corta com "…"): dá para saber o que tem na cena sem abrir.
    if (members.length > 0) names.append(el("span", "sub scene-preview", members.map((c) => c.name).join(", ")));
    const count = el("div", "hud-ac cr-ac");
    count.append(el("strong", undefined, String(members.length)), el("span", undefined, "CRIAT."));
    sum.append(mark, names, count);
    if (!loose) {
      // Abre o bestiário já apontado para esta cena: o que for vinculado lá entra aqui (inclusive a horda).
      const add = summaryButton("+", () => { setTargetScene(name); void openBestiary(); }, "gear scene-add");
      add.title = "Adicionar criatura a esta cena";
      add.setAttribute("aria-label", `Adicionar criatura à cena ${name}`);
      sum.append(add);
      sum.append(summaryButton("⚙", () => {
        const opening = !sceneGear.has(name);
        if (opening) sceneGear.add(name);
        else sceneGear.delete(name);
        openScenes.add(name);
        render();
        if (opening) revealSoon(() => document.querySelector(`li[data-scene="${CSS.escape(name)}"]`));
      }, "gear"));
    }
    card.append(sum);

    const body = el("div", "cr-body");
    if (!loose && sceneGear.has(name)) {
      const row = el("div", "import wrap scene-edit");
      const input = el("input");
      input.type = "text";
      input.value = name;
      input.addEventListener("keydown", (ev) => ev.stopPropagation());
      row.append(
        input,
        button("Renomear", () => {
          const to = input.value.trim();
          if (!to || to === name) return;
          if (sceneNames.includes(to)) return say("Já existe uma cena com esse nome.");
          saveScenes(sceneNames.map((s) => (s === name ? to : s)));
          saveCreatures(loadCreatures().map((c) => (c.scene === name ? { ...c, scene: to } : c)));
          openScenes.delete(name);
          openScenes.add(to);
          sceneGear.delete(name);
          render();
        }),
        button("Excluir cena", () => {
          // As criaturas não somem: vão para "Sem cena".
          saveScenes(sceneNames.filter((s) => s !== name));
          saveCreatures(loadCreatures().map((c) => (c.scene === name ? { ...c, scene: undefined } : c)));
          openScenes.delete(name);
          sceneGear.delete(name);
          render();
        }),
      );
      body.append(row);
    }
    const ul = el("ul", "creatures");
    if (members.length === 0) ul.append(el("li", "sub", "Cena vazia. Use “+ Criatura” ou marque criaturas e “Mover marcadas para…”."));
    for (const c of members) ul.append(instanceCard(c));
    body.append(ul);
    card.append(body);
    li.append(card);
    return li;
  }

  /** Troca a cena de uma criatura (na engrenagem do cartão). */
  function sceneSelect(c: Creature): HTMLElement {
    const row = el("div", "import wrap");
    const sel = el("select");
    sel.append(new Option("Sem cena", ""));
    for (const s of loadScenes()) sel.append(new Option(s, s));
    if (c.scene && !loadScenes().includes(c.scene)) sel.append(new Option(c.scene, c.scene));
    sel.value = c.scene ?? "";
    sel.addEventListener("change", () => {
      upsertCreature({ ...(getCreature(c.id) ?? c), scene: sel.value || undefined });
      if (sel.value) openScenes.add(sel.value);
      render();
    });
    row.append(el("span", "sub", "Cena:"), sel);
    return row;
  }

  /** Nome da criatura em jogo: clicar troca por um campo de texto e salva ao confirmar. */
  function creatureNameButton(c: Creature, onRenamed: () => void): HTMLElement {
    const nameButton = el("button", "hud-name-button");
    nameButton.type = "button";
    nameButton.title = "clique para editar o nome";
    nameButton.append(el("strong", undefined, c.name));
    nameButton.addEventListener("click", (event) => {
      event.stopPropagation();
      event.preventDefault();
      const input = document.createElement("input");
      input.type = "text";
      input.value = c.name;
      input.maxLength = 60;
      input.addEventListener("click", (inputEvent) => inputEvent.stopPropagation());
      input.addEventListener("keydown", (inputEvent) => inputEvent.stopPropagation());

      let finished = false;
      const finish = (save: boolean) => {
        if (finished) return;
        finished = true;
        const newName = input.value.trim();
        if (save && newName && newName !== c.name) {
          upsertCreature({ ...c, name: newName });
        }
        onRenamed();
      };

      input.addEventListener("keydown", (event) => {
        if (event.key === "Enter") {
          event.preventDefault();
          input.blur();
        } else if (event.key === "Escape") {
          event.preventDefault();
          finish(false);
        }
      });
      input.addEventListener("blur", () => finish(true));

      nameButton.replaceWith(input);
      input.focus();
      input.select();
    });
    return nameButton;
  }

  function instanceCard(c: Creature): HTMLElement {
    const s = statusOf(c);
    const li = el("li", "creature");
    li.dataset.cid = c.id; // para achar o cartão ao tocar no token
    const ac = creatureAc(c);
    const card = el("details", "cr-card");
    card.open = openCreatures.has(c.id);
    card.addEventListener("toggle", () => {
      if (card.open) openCreatures.add(c.id);
      else openCreatures.delete(c.id);
    });

    // Uma linha só: nome, CA, PV e estado. O resto aparece ao abrir.
    const sum = el("summary", "tpl-sum");
    const mark = el("input");
    mark.type = "checkbox";
    mark.checked = initSel.has(c.id);
    mark.title = "Marcar para a iniciativa";
    mark.setAttribute("aria-label", `Marcar ${c.name} para a iniciativa`);
    mark.addEventListener("click", (ev) => ev.stopPropagation());
    mark.addEventListener("change", () => {
      if (mark.checked) initSel.add(c.id);
      else initSel.delete(c.id);
      render();
    });
    // Mesmo desenho do cabeçalho da ficha do jogador: nome em dourado, barra de PV e CA em escudo.
    const names = el("span", "tpl-name cr-main");
    const scale = Math.max(c.hpMax, c.hp + c.temp, 1);
    const bar = el("div", "hp-bar");
    const fill = el("div", "hp-fill");
    fill.style.width = `${(Math.max(0, c.hp) / scale) * 100}%`;
    bar.append(fill);
    if (c.temp > 0) {
      const t = el("div", "hp-temp");
      t.style.width = `${(c.temp / scale) * 100}%`;
      bar.append(t);
    }
    names.append(
      creatureNameButton(c, () => render()),
      el("span", "sub", `${c.hp}/${c.hpMax} PV${c.temp ? ` (+${c.temp})` : ""} · ${s.label}`),
      bar,
    );
    const tags = condTags(c.conditions, c.durations);
    if (tags.length > 0) {
      const row = el("div", "hud-tags");
      for (const t of tags.slice(0, 3)) {
        const chip = el("span", "hud-tag", t.text);
        chip.style.background = t.color;
        row.append(chip);
      }
      if (tags.length > 3) row.append(el("span", "hud-tag", `+${tags.length - 3}`));
      names.append(row);
    }
    const acBox = el("div", `hud-ac cr-ac${ac.penalty > 0 ? " penalized" : ""}`);
    acBox.append(el("strong", undefined, String(ac.value)), el("span", undefined, "CA"));
    sum.append(mark, names, acBox);
    if (initSel.has(c.id)) {
      const iv = el("input", "init-val");
      iv.type = "number";
      iv.placeholder = "rolar";
      iv.title = "Iniciativa: deixe vazio para rolar (d20 + Percepção)";
      iv.value = initVal.get(c.id) ?? "";
      iv.addEventListener("click", (ev) => ev.stopPropagation());
      iv.addEventListener("keydown", (ev) => ev.stopPropagation());
      iv.addEventListener("input", () => initVal.set(c.id, iv.value));
      sum.append(iv);
    }
    sum.append(
      summaryButton("⚙", () => {
        const opening = !gearOpen.has(c.id);
        if (opening) gearOpen.add(c.id);
        else gearOpen.delete(c.id);
        openCreatures.add(c.id);
        render();
        // Ao abrir, o painel já rola até a criatura (sem precisar rolar à mão).
        if (opening) revealSoon(() => document.querySelector(`li[data-cid="${c.id}"]`));
      }, "gear"),
      trashButton(
        "Desvincular do token e remover",
        async () => {
          if (confirm(`Remover ${c.name}? O vínculo com o token também será desfeito.`)) {
            removeCreature(c.id);
            await unlinkCreatureEverywhere(c.id).catch(() => undefined);
            render();
          }
        },
        true,
      ),
    );
    card.append(sum);

    const body = el("div", "cr-body");
    if (gearOpen.has(c.id)) body.append(sceneSelect(c), visibilityPanel(c));

    // Salvaguardas e Percepção já com as condições; o que mudou fica destacado.
    const eff = el("div", "sub");
    const part = (label: string, r: { value: number; penalty: number }) => {
      const sp = el("span", r.penalty > 0 ? "penalized" : undefined, `${label} ${signed(r.value)}`);
      eff.append(sp, " · ");
    };
    part("Fort", creatureSave(c, "fortitude"));
    part("Ref", creatureSave(c, "reflex"));
    part("Vont", creatureSave(c, "will"));
    part("Percep.", creaturePerception(c));
    eff.lastChild?.remove(); // tira o último " · "
    body.append(eff);

    const conds = Object.entries(c.conditions ?? {});
    if (conds.length > 0) {
      const chips = el("div", "chips");
      for (const [key, val] of conds) {
        const chip = el("span", "chip");
        chip.append(
          conditionNameButton(
            key,
            `${COND_BY_KEY.get(key)?.pt ?? key}${val > 1 ? ` ${val}` : ""}${c.durations?.[key] ? ` · ${durationLabel(c.durations[key])}` : ""}`,
          ),
          button(
            "×",
            () => {
              const next = { ...(c.conditions ?? {}) };
              delete next[key];
              upsertCreature({ ...c, conditions: next, durations: pruneDurations(next, c.durations) });
              render();
            },
            "mini",
          ),
        );
        chips.append(chip);
      }
      body.append(chips);
    }

    const amount = el("input");
    amount.type = "number";
    amount.min = "0";
    amount.placeholder = "valor";
    const read = () => Math.max(0, parseInt(amount.value, 10) || 0);
    const hpRow = el("div", "import wrap hp-row");
    hpRow.append(
      amount,
      button("Dano", () => {
        const n = read();
        if (!n) return;
        upsertCreature(damageCreature(c, n).creature);
        render();
      }),
      button("Cura", () => {
        const n = read();
        if (!n) return;
        upsertCreature({ ...c, hp: Math.min(c.hpMax, c.hp + n) });
        render();
      }),
      button("Temp.", () => {
        const n = read();
        if (!n) return;
        upsertCreature({ ...c, temp: Math.max(c.temp, n) });
        render();
      }),
      button("Iniciativa", async () => {
        const typed = parseInt(initVal.get(c.id) ?? "", 10);
        if (Number.isFinite(typed)) {
          await saveCombat(addCombatant(await loadCombat(), { id: c.id, name: publicLink(c).name, value: typed }));
          say(`${c.name} entrou na iniciativa com ${typed}.`);
          return;
        }
        const msg = await publishRoll({
          title: `Iniciativa (${c.name})`,
          count: 1,
          sides: 20,
          mod: creaturePerception(c).value, // com as condições
          as: { name: publicLink(c).name, color: await OBR.player.getColor() },
          secret: secretRolls(),
        });
        void showRollCard({ kind: "check", msg });
        await saveCombat(
          addCombatant(await loadCombat(), { id: c.id, name: publicLink(c).name, value: msg.total }),
        );
      }),
      button("Ver no mapa", async () => {
        if (c.tokenId) await OBR.player.select([c.tokenId]);
      }),
    );
    body.append(hpRow);

    // Grupos recolhidos: só abrem quando o mestre precisa.
    if ((c.attacks ?? []).length > 0) body.append(fold(c, "atk", "Ataques", attackBlock(c), c.attacks!.length));
    body.append(fold(c, "abil", "Usar com salvaguarda", abilityBlock(c), (c.abilities ?? []).length));
    const featsOut = featureChips(c);
    if (featsOut) body.append(featsOut);
    else body.append(fold(c, "feat", "Habilidades (texto)", featureBlock(c), 0));
    if (spellEntriesOf(c).length > 0) body.append(fold(c, "spells", "Magias", spellBlock(c), spellEntriesOf(c).reduce((n, e) => n + e.spells.length, 0)));
    body.append(fold(c, "cond", "Aplicar condição", conditionAdder(c)));

    // Ficha completa (traços, defesas, ataques, notas), como a do bestiário.
    const sheet = el("details", "inst-sheet");
    sheet.open = openSheets.has(c.id);
    sheet.addEventListener("toggle", () => {
      if (sheet.open) openSheets.add(c.id);
      else openSheets.delete(c.id);
    });
    sheet.append(el("summary", "sub", "Ficha completa"), statBlock(c, false));
    body.append(sheet);
    card.append(body);
    li.append(card);
    return li;
  }

  /* ---------- backup ---------- */
  let backupText = ""; // texto do backup mostrado/colado na caixa (alternativa ao arquivo)

  function download(name: string, text: string) {
    const blob = new Blob([text], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = name;
    document.body.append(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 2000);
  }

  function importText(text: string, mode: "merge" | "replace") {
    try {
      const { creatures, ignored } = parseBackup(text);
      const current = loadCreatures();
      if (mode === "replace") {
        const ok = confirm(
          `Substituir TODAS as ${current.length} criatura(s) atuais pelas ${creatures.length} do arquivo? Uma cópia das atuais fica guardada como segurança.`,
        );
        if (!ok) return;
        try {
          localStorage.setItem("pf2e.creatures.beforeImport", JSON.stringify(current));
        } catch {
          /* sem armazenamento para a cópia de segurança */
        }
      }
      saveCreatures(applyBackup(current, creatures, mode));
      backupText = "";
      say(
        `${creatures.length} criatura(s) importada(s)${mode === "replace" ? " (substituindo tudo)" : " (mesclando)"}${
          ignored ? `; ${ignored} item(ns) inválido(s) ignorado(s)` : ""
        }. Os tokens já vinculados voltam a funcionar se o mapa for o mesmo.`,
      );
    } catch (e) {
      say(e instanceof Error ? e.message : "Não foi possível importar o backup.");
    }
  }

  function backupSection(): HTMLElement {
    const box = el("section", "block");
    const count = loadCreatures().length;
    const last = lastBackupAt();
    const days = last ? (Date.now() - last.getTime()) / 86_400_000 : Infinity;
    box.append(
      el(
        "p",
        "sub",
        `As criaturas ficam só neste navegador (${count} cadastrada(s)). ${
          last ? `Último backup: ${last.toLocaleString("pt-BR")}.` : "Nenhum backup feito ainda."
        }`,
      ),
    );
    if (count > 0 && days > 7) {
      box.append(
        el(
          "p",
          "status error",
          last
            ? "Faz mais de 7 dias do último backup: exporte de novo."
            : "Exporte um backup agora: se os dados do navegador forem apagados, as criaturas se perdem.",
        ),
      );
    }

    const text = () => JSON.stringify(makeBackup(loadCreatures()), null, 2);
    const stamp = new Date().toISOString().slice(0, 10);

    const row = el("div", "import wrap");
    row.append(
      button("Exportar arquivo", () => {
        try {
          download(`criaturas-pf2e-${stamp}.json`, text());
          markBackupDone();
          say("Backup exportado. Se o download não começar, use Copiar backup.");
        } catch {
          backupText = text();
          say("Não foi possível baixar o arquivo. Copie o texto da caixa abaixo e salve num arquivo.");
        }
      }),
      button("Copiar backup", async () => {
        const t = text();
        try {
          await navigator.clipboard.writeText(t);
          markBackupDone();
          say("Backup copiado. Cole num arquivo de texto e guarde.");
        } catch {
          backupText = t;
          markBackupDone();
          say("O navegador não deixou copiar. O texto está na caixa abaixo: selecione e copie.");
        }
      }),
    );
    box.append(row);

    const file = el("input");
    file.type = "file";
    file.accept = ".json,application/json";
    file.hidden = true;
    let mode: "merge" | "replace" = "merge";
    file.addEventListener("change", async () => {
      const f = file.files?.[0];
      file.value = "";
      if (f) importText(await f.text(), mode);
    });
    const importRow = el("div", "import wrap");
    importRow.append(
      button("Importar arquivo (mesclar)", () => {
        mode = "merge";
        file.click();
      }),
      button("Importar arquivo (substituir tudo)", () => {
        mode = "replace";
        file.click();
      }),
    );
    box.append(importRow, file);

    // Alternativa sem arquivo: ver, copiar ou colar o texto do backup.
    const details = el("details");
    details.open = backupText !== "";
    details.append(el("summary", "sub", "Ver ou colar o texto do backup"));
    const area = el("textarea");
    area.rows = 5;
    area.value = backupText;
    area.placeholder = "Cole aqui o texto de um backup para importar";
    area.style.width = "100%";
    area.addEventListener("input", () => {
      backupText = area.value;
    });
    const pasteRow = el("div", "import wrap");
    pasteRow.append(
      button("Importar texto (mesclar)", () => importText(area.value, "merge")),
      button("Importar texto (substituir tudo)", () => importText(area.value, "replace")),
    );
    details.append(area, pasteRow);
    box.append(details);
    return box;
  }

  /** Tokens ligados a criaturas que este navegador não tem: os ataques contra eles falham. */
  function orphanNotice(): HTMLElement {
    const box = el("div");
    void (async () => {
      try {
        const known = new Set(loadCreatures().map((c) => c.id));
        const tokens = await OBR.scene.items.getItems((i) => isCreatureLink(i.metadata[CREATURE_KEY]));
        const orphans = tokens.filter((t) => !known.has((t.metadata[CREATURE_KEY] as CreatureLink).id));
        if (orphans.length === 0) return;
        // Selo pequeno; os detalhes só aparecem ao tocar.
        const detail = el("div");
        detail.hidden = true;
        const chip = button(`${orphans.length} token(s) sem criatura`, () => {
          detail.hidden = !detail.hidden;
        }, "orphan-chip");
        box.append(chip, detail);
        detail.append(
          el(
            "p",
            "status error",
            "Esses tokens do mapa estão ligados a criaturas que não existem neste navegador, então ataques e magias contra eles dão \"sem dados\". Vincule-os de novo (a partir do bestiário) ou importe o backup das criaturas.",
          ),
          button("Desvincular esses tokens", async () => {
            await OBR.scene.items.updateItems(
              orphans.map((t) => t.id),
              (items) => {
                for (const it of items) delete it.metadata[CREATURE_KEY];
              },
            );
            render();
          }),
        );
      } catch {
        /* sem cena pronta */
      }
    })();
    return box;
  }

  function render() {
    root.replaceChildren();
    if (showPlay) {
      // Sem texto de ajuda: a linha de ações vem primeiro (o resto está em grupos recolhidos).
    } else {
      root.append(
        el(
          "p",
          "sub",
          "Selecione os tokens no mapa e toque em Vincular na criatura escolhida. Fechar esta janela não perde nada.",
        ),
      );
    }
    if (showBestiary) {
      const f = form();
      const imp = importBox();
      if (f) root.append(f);
      if (imp) root.append(imp);
    }
    if (message) root.append(el("p", "status", message));
    const target = getTargetScene();
    if (showBestiary && target) {
      const row = el("div", "import wrap scene-target");
      row.append(el("span", "sub", `Vinculando na cena: ${target}`), button("Sem cena", () => { setTargetScene(""); render(); }, "mini"));
      root.append(row);
    }
    if (showBestiary) root.append(toolbar());
    if (!showPlay) {
      onRender?.();
      return;
    }

    const all = loadCreatures().filter(isInstance).sort(byName);
    // Cenas: as criadas pelo mestre + as que ainda têm criaturas (caso a lista tenha se perdido).
    const sceneNames = [...new Set([...loadScenes(), ...all.map((c) => c.scene ?? "").filter(Boolean)])];
    const marked = all.filter((c) => initSel.has(c.id)); // marcadas em qualquer cena

    const inst = el("section", "block");
    inst.append(el("h4", undefined, `Em jogo (${all.length})`));
    // Barra fixa: ações valem para as marcadas, de qualquer cena.
    const head = el("div", "scene-head");
    const bar = el("div", "import wrap");
    bar.append(button("Abrir bestiário", () => { setTargetScene(""); void openBestiary(); }));
    if (all.length > 0) {
      const allMarked = marked.length === all.length;
      bar.append(
        button(allMarked ? "Desmarcar todas" : "Marcar todas", () => {
          if (allMarked) initSel.clear();
          else for (const c of all) initSel.add(c.id);
          render();
        }),
        button(`Iniciativa das marcadas (${marked.length})`, async () => {
          if (marked.length === 0) return say("Marque as criaturas (caixinha à esquerda) que entram na iniciativa.");
          let combat = await loadCombat();
          for (const c of marked) combat = addCombatant(combat, { id: c.id, name: publicLink(c).name, value: initiativeOf(c) });
          await saveCombat(combat);
          say(`${marked.length} criatura(s) entraram na iniciativa.`);
        }),
      );
    }
    bar.append(button("+ Cena", () => { newScene = !newScene; render(); }));
    head.append(bar);
    const extra = el("div", "scene-extra"); // fora da barra fixa, para ela não ocupar a tela
    if (newScene) {
      const row = el("div", "import wrap scene-edit");
      const input = el("input");
      input.type = "text";
      input.placeholder = "Nome da cena (ex.: Sala 2)";
      const create = () => {
        const name = input.value.trim();
        if (!name) return;
        if (!sceneNames.includes(name)) saveScenes([...sceneNames, name]);
        openScenes.add(name);
        newScene = false;
        render();
      };
      input.addEventListener("keydown", (ev) => { ev.stopPropagation(); if (ev.key === "Enter") create(); });
      row.append(input, button("Criar", create));
      extra.append(row);
    }
    if (marked.length > 0 && sceneNames.length > 0) {
      // Mover as marcadas (de qualquer cena) para uma cena.
      const mv = el("select");
      mv.append(new Option(`Mover ${marked.length} marcada(s) para…`, ""));
      for (const s of sceneNames) mv.append(new Option(s, s));
      mv.append(new Option("Sem cena", NO_SCENE));
      mv.addEventListener("change", () => {
        if (!mv.value) return;
        const to = mv.value === NO_SCENE ? undefined : mv.value;
        const ids = new Set(marked.map((c) => c.id));
        saveCreatures(loadCreatures().map((c) => (ids.has(c.id) ? { ...c, scene: to } : c)));
        if (to) openScenes.add(to);
        render();
      });
      extra.append(mv);
    }
    inst.append(head, extra);
    if (all.length > 0 && marked.length === 0) inst.append(el("p", "sub", "Marque as criaturas (caixinha à esquerda), mesmo de cenas diferentes: a iniciativa e a visibilidade valem para as marcadas. Na iniciativa você pode digitar o valor de cada uma; vazio rola d20 + Percepção."));
    if (marked.length > 0) inst.append(bulkVisibility(marked));
    const iul = el("ul", "creatures");
    if (all.length === 0 && sceneNames.length === 0) {
      iul.append(el("li", "sub", "Nenhuma criatura em jogo. Abra o bestiário, selecione tokens no mapa e use Vincular."));
    }
    if (sceneNames.length === 0) {
      for (const c of all) iul.append(instanceCard(c)); // sem cenas: lista simples
    } else {
      for (const s of sceneNames) iul.append(sceneCard(s, all.filter((c) => c.scene === s), sceneNames));
      const loose = all.filter((c) => !c.scene);
      if (loose.length > 0) iul.append(sceneCard(NO_SCENE, loose, sceneNames));
    }
    inst.append(iul);
    inst.append(orphanNotice());

    const backup = el("details", "fold");
    backup.append(el("summary", "sub", "Backup das criaturas"), backupSection());
    root.append(inst, backup);
    onRender?.();
  }

  /** Tocou no token de uma criatura: rola até a linha dela e destaca, sem abrir a ficha. */
  function focus(id: string) {
    render();
    const node = root.querySelector<HTMLElement>(`[data-cid="${id}"]`);
    if (!node) return;
    // Se o cartão está dentro de uma seção recolhida (Em jogo), abre para a criatura aparecer.
    for (let d = node.closest("details"); d; d = d.parentElement?.closest("details") ?? null) d.open = true;
    node.scrollIntoView({ block: "center", behavior: "smooth" });
    node.classList.add("focus");
    window.setTimeout(() => node.classList.remove("focus"), 2500);
  }

  render();
  // Mudanças feitas pela página de fundo (ataques e magias dos jogadores) aparecem aqui.
  window.addEventListener("storage", () => {
    // Importando do Foundry: refazer o painel agora faria a lista sumir debaixo do dedo (celular).
    if (showImport) return;
    // Não apaga o que o mestre está digitando.
    if (
      (document.activeElement instanceof HTMLInputElement || document.activeElement instanceof HTMLTextAreaElement) &&
      root.contains(document.activeElement)
    )
      return;
    render();
  });
  /** Pedido vindo do bestiário (celular): espera o toque no token e vincula; depois reabre o bestiário. */
  function linkCreature(id: string) {
    const c = loadCreatures().find((x) => x.id === id);
    if (c) void whenTokenTapped(() => linkSelected(c), { reopen: openBestiary });
  }
  return { render, focus, linkCreature };
}
