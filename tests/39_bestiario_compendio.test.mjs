import { describe, it } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { CANONICAL_BESTIARIO } from "../module/data/canonical-packs-data.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const OBSIDIAN_MONSTROS_DIR =
  "D:\\ArquivosObsidian\\Cofre Obsidian Principal\\RPG\\MB\\banco de dados\\notas das bases mb\\Monstros";

function norm(s) {
  return String(s || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function deriveNpc(actorData) {
  const a = actorData.system.attributes;
  const b = actorData.system.defesasBonus;
  const mov = actorData.system.movimentacaoOverride || {};
  const defesas = {
    bloqueio: Math.max(0, 5 + a.forca.value + b.bloqueio),
    esquiva: Math.max(0, 5 + a.agilidade.value + b.esquiva),
    determinacao: Math.max(0, 8 + a.vontade.value + b.determinacao),
  };
  const deslFormula = Math.floor(a.agilidade.value / 2) + 5;
  const deslocamento = mov.deslocamento > 0 ? mov.deslocamento : deslFormula;
  const corrida = mov.corrida > 0 ? mov.corrida : deslocamento * 4;
  return { defesas, deslocamento, corrida };
}

describe("Bloco 39 — Compêndio Bestiário & Monstros (Site + Obsidian)", () => {
  it("system.json declara o compêndio bestiario (Actor) dentro da pasta Mighty Blade", () => {
    const sys = JSON.parse(fs.readFileSync(path.join(ROOT, "system.json"), "utf-8"));
    const pack = sys.packs.find((p) => p.name === "bestiario");
    assert.ok(pack, "Pack 'bestiario' deve existir em system.json");
    assert.equal(pack.type, "Actor");
    assert.equal(pack.path, "packs/bestiario");
    const folder = sys.packFolders.find((f) => f.name === "Mighty Blade");
    assert.ok(folder?.packs?.includes("bestiario"), "Pasta 'Mighty Blade' deve incluir 'bestiario'");
  });

  it("LevelDB packs/bestiario foi empacotado e está presente em disco", () => {
    const dbDir = path.join(ROOT, "packs", "bestiario");
    assert.ok(fs.existsSync(dbDir), "Diretório packs/bestiario deve existir");
    const files = fs.readdirSync(dbDir);
    assert.ok(files.includes("CURRENT"), "packs/bestiario deve conter arquivo CURRENT do LevelDB");
  });

  it("CANONICAL_BESTIARIO contém todas as criaturas únicas sem duplicatas de _id ou nome", () => {
    assert.ok(Array.isArray(CANONICAL_BESTIARIO));
    assert.ok(CANONICAL_BESTIARIO.length >= 187, `Esperado >= 187 criaturas, obtido ${CANONICAL_BESTIARIO.length}`);

    const ids = new Set();
    const names = new Set();
    for (const m of CANONICAL_BESTIARIO) {
      assert.equal(m.type, "npc");
      assert.ok(m._id && m._id.length === 16, `Criatura ${m.name} sem _id válido`);
      assert.equal(m._key, `!actors!${m._id}`);
      assert.ok(!ids.has(m._id), `ID duplicado: ${m._id} (${m.name})`);
      ids.add(m._id);
      const nk = norm(m.name);
      assert.ok(!names.has(nk), `Nome duplicado: ${m.name}`);
      names.add(nk);

      // Validar itens embutidos
      for (const item of m.items || []) {
        assert.ok(item._id && item._id.length === 16);
        assert.equal(item._key, `!actors.items!${m._id}.${item._id}`);
      }
    }
  });

  it("100% dos monstros do cofre Obsidian estão presentes no Bestiário do Foundry", () => {
    if (!fs.existsSync(OBSIDIAN_MONSTROS_DIR)) return;
    const obsFiles = fs.readdirSync(OBSIDIAN_MONSTROS_DIR).filter((f) => f.endsWith(".md"));
    const foundryNames = new Set(CANONICAL_BESTIARIO.map((m) => norm(m.name)));
    const faltando = obsFiles
      .map((f) => f.replace(/\.md$/i, ""))
      .filter((nome) => !foundryNames.has(norm(nome)));
    assert.deepEqual(faltando, [], `Monstros do Obsidian faltando no Foundry: ${faltando.join(", ")}`);
  });

  it("paridade de ficha: Lobo Bestial, Aranha Gigante Adulta e Cão Infernal Grande", () => {
    const lobo = CANONICAL_BESTIARIO.find((m) => m.name === "Lobo Bestial");
    assert.ok(lobo, "Lobo Bestial deve existir");
    assert.equal(lobo.system.attributes.forca.value, 6);
    assert.equal(lobo.system.attributes.agilidade.value, 5);
    assert.equal(lobo.system.resources.vida.max, 50);
    assert.equal(lobo.system.resources.mana.max, 50);
    const loboDer = deriveNpc(lobo);
    assert.equal(loboDer.defesas.esquiva, 10);
    assert.equal(loboDer.defesas.determinacao, 14);
    assert.equal(loboDer.deslocamento, 7.5);
    assert.equal(loboDer.corrida, 30);
    assert.ok(lobo.items.some((i) => i.type === "arma" && i.name === "Mordida"));
    assert.ok(lobo.items.some((i) => i.type === "habilidade" && i.name === "Quadrúpede"));

    const aranha = CANONICAL_BESTIARIO.find((m) => m.name === "Aranha Gigante Adulta");
    assert.ok(aranha, "Aranha Gigante Adulta deve existir");
    assert.equal(aranha.system.details.rd, 2);
    assert.equal(aranha.prototypeToken.width, 2);
    assert.equal(aranha.prototypeToken.height, 2);
    const aranhaDer = deriveNpc(aranha);
    assert.equal(aranhaDer.defesas.esquiva, 13);
    assert.equal(aranhaDer.defesas.determinacao, 12);

    const cao = CANONICAL_BESTIARIO.find((m) => m.name === "Cão Infernal Grande");
    assert.ok(cao, "Cão Infernal Grande deve existir");
    assert.equal(cao.system.details.categoria, "Demonio");
    assert.equal(cao.system.details.rd, 1);
    const caoDer = deriveNpc(cao);
    assert.equal(caoDer.defesas.esquiva, 10);
    assert.equal(caoDer.defesas.determinacao, 15);
  });
});
