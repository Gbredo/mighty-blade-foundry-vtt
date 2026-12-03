const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const FOUNDRY_DIR = path.resolve(__dirname, "..");
const WEBSITE_DIR = path.resolve(__dirname, "../../MightyBlade3eWebsite");

// Load compiled rules-core data
const { RACAS } = require(path.join(WEBSITE_DIR, "packages/rules-core/dist/data/racas.js"));
const { CLASSES } = require(path.join(WEBSITE_DIR, "packages/rules-core/dist/data/classes.js"));
const { HABILIDADES } = require(path.join(WEBSITE_DIR, "packages/rules-core/dist/data/habilidades.js"));
const { EQUIPAMENTOS } = require(path.join(WEBSITE_DIR, "packages/rules-core/dist/data/equipamentos.js"));
const { CAMINHOS } = require(path.join(WEBSITE_DIR, "packages/rules-core/dist/data/caminhos.js"));
const { ORGANIZACOES } = require(path.join(WEBSITE_DIR, "packages/rules-core/dist/data/organizacoes.js"));
const { BESTIARIO } = require(path.join(WEBSITE_DIR, "packages/rules-core/dist/data/bestiario.js"));
const { HABILIDADES_GERAIS, beneficiosDoNivel, ALIASES_HABILIDADES, HABILIDADES_RETIRADAS, ANTECEDENTES, ALIASES_EQUIPAMENTOS, DESTINO_CAMPOS_FICHA, tabelaDeMovimentoPorCondicao } = require(path.join(WEBSITE_DIR, "packages/rules-core/dist/index.js"));

function slugify(s) {
  return String(s ?? "")
    .toLowerCase()
    .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function deterministicId(prefix, slug) {
  return crypto.createHash("md5").update(prefix + ":" + slug).digest("hex").substring(0, 16);
}

function mdToHtml(md) {
  if (!md) return "";
  let html = String(md)
    .replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>")
    .replace(/\*(.*?)\*/g, "<em>$1</em>")
    .replace(/^\s*\*\s+(.*)$/gm, "<li>$1</li>")
    .replace(/(<li>.*<\/li>)/s, "<ul>$1</ul>")
    .replace(/\n\n/g, "</p><p>")
    .replace(/\n/g, "<br>");
  return "<p>" + html + "</p>";
}

const RACAS_FORJA_MAP = {
  anao: "anao.png",
  elfo: "elfo.png",
  humano: "humano.png",
  levent: "levent.png",
  dragano: "dragano.png",
  faen: "faen.png",
  fauno: "fauno.png",
  fira: "fira.png",
  gnoll: "gnoll.png",
  hamelin: "hamelin.png",
  juban: "juban.png",
  mahok: "mahok.png",
  metadilio: "metadilio.png",
  naga: "naga.png",
  "naga-m": "naga.png",
  "naga-f": "naga.png",
  "naga-macho": "naga.png",
  "naga-femea": "naga.png",
  orc: "orc.png",
  tailox: "tailox.png",
  centauro: "centauro.png",
  aesir: "aesir.png",
  asterio: "asterio.png",
  asteria: "asterio.png",
  "asterio-m": "asterio.png",
  "asteria-f": "asterio.png",
  raca: "asterio.png",
};

const CLASSES_FORJA_MAP = {
  bardo: "bardo2.png",
  dracomante: "dracomante.png",
  druida: "druida2.png",
  espadachim: "espadachim2.png",
  feiticeiro: "feiticeiro2.png",
  guerreiro: "guerreiro1.png",
  ladino: "ladino2.png",
  necromante: "necromante.png",
  paladino: "paladino2.png",
  patrulheiro: "patrulheiro2.png",
  runico: "runico2.png",
  sacerdote: "sacerdote2.png",
  senescal: "senescal.png",
  xama: "xama1.png",
  menestrel: "bardo2.png",
  ilusionista: "ilusionista.png",
  artifice: "artifice.png",
};

const CAMINHOS_FORJA_SLUGS = new Set([
  "amoque", "arconte", "assassino", "avantesma", "aziago", "alquimista",
  "argenteo", "arqueiro", "artifice", "cultista", "cruzado", "domador",
  "escriba", "estrige", "ilusionista", "invocador", "lanceiro", "oraculo",
  "sanguineo", "tohunga", "senescal",
]);

const ORGANIZACOES_FORJA_MAP = {
  "irmandade-do-anel-de-bronze": "org_anel.png",
  "anel-de-bronze": "org_anel.png",
  "anel": "org_anel.png",
  "espada-de-mirah": "org_espada.png",
  "mirah": "org_espada.png",
  "forjas-de-hou": "org_forja.png",
  "forja": "org_forja.png",
  "hou": "org_forja.png",
  "iris-de-maltas": "org_iris.png",
  "maltas": "org_iris.png",
  "o-arpao": "org_arpao.png",
  "arpao": "org_arpao.png",
  "capuzes-negros": "org_capuz.png",
  "capuz": "org_capuz.png",
  "cesto-de-adagas": "org_cesto.png",
  "cesto": "org_cesto.png",
  "corvos-negros": "org_corvo.png",
  "corvo": "org_corvo.png",
  "cranios-vermelhos": "org_cranio.png",
  "cranio": "org_cranio.png",
  "lobos-dos-mares": "org_lobo.png",
  "lobo": "org_lobo.png",
  "hoste-de-hadorn": "org_hoste.png",
  "hoste": "org_hoste.png",
  "hadorn": "org_hoste.png",
  "guarda-das-fronteiras-rochosas": "org_guarda.png",
  "guarda": "org_guarda.png",
  "fronteiras-rochosas": "org_guarda.png",
};

function buildRaceItem(raca) {
  const autoHabId = raca.habilidadeAutomatica;
  const autoHab = HABILIDADES[autoHabId];
  const slug = slugify(raca.id);
  const autoSlug = autoHab ? slugify(autoHab.nome) : slugify(autoHabId);
  const diarioId = deterministicId("diario-raca", slug);

  const imgFile = RACAS_FORJA_MAP[slug] || "raca.png";
  const imgPath = "systems/mighty-blade/assets/forja/" + imgFile;

  let shortIntro = "";
  if (raca.descricao) {
    shortIntro = raca.descricao.split("\n\n")[0] || raca.descricao;
  }

  let descHtml = '<div class="mb-item-summary">';
  if (shortIntro) {
    descHtml += '<p class="mb-lead-lore">' + shortIntro + '</p>';
  } else {
    descHtml += '<p>Raça ' + raca.nome + ' de Mighty Blade 3e.</p>';
  }

  descHtml += '<div class="mb-journal-link-card" style="margin: 10px 0; padding: 10px; background: rgba(217, 119, 6, 0.12); border: 1px solid rgba(217, 119, 6, 0.4); border-radius: 6px; display: flex; align-items: center; justify-content: space-between;">';
  descHtml += '<span style="font-weight: bold; color: #f59e0b; font-size: 0.95rem;"><i class="fas fa-book-open"></i> Biologia, Cultura e Nomes</span>';
  descHtml += '<a class="content-link open-lore-journal-btn" draggable="true" data-uuid="Compendium.mighty-blade.diarios.' + diarioId + '" data-slug="' + slug + '" data-type="JournalEntry" style="background:#d97706;color:#1e1e2d;padding:4px 10px;border-radius:4px;font-weight:bold;text-decoration:none;cursor:pointer;"><i class="fas fa-book"></i> Abrir Diário</a>';
  descHtml += '</div>';

  if (raca.classesComuns) {
    const cc = Array.isArray(raca.classesComuns) ? raca.classesComuns.join(", ") : raca.classesComuns;
    descHtml += '<div class="classes-comuns" style="margin-top:6px; font-size:0.85rem; color:#94a3b8;"><strong>Classes Comuns:</strong> ' + cc + '</div>';
  }
  descHtml += '</div>';

  const concessoes = [];
  if (raca.id === "humano") {
    concessoes.push({
      tipo: "escolhaAtributo",
      ref: autoSlug,
      valor: 1,
      titulo: "Adaptabilidade",
      descricao: "Você recebe +1 em qualquer um dos seus Atributos à sua escolha.",
    });
  } else if (raca.id === "dragano" || raca.escolhaDraconica) {
    concessoes.push({
      tipo: "origemDraconica",
      ref: autoSlug,
      titulo: "Linhagem & Características Dracônicas",
      escolhaDraconica: true,
      escolhasRaciais: raca.escolhasRaciais || [],
    });
  } else {
    concessoes.push({ tipo: "habilidade", ref: autoSlug });
  }

  return {
    name: raca.nome,
    type: "raca",
    img: imgPath,
    system: {
      atributos: {
        forca: Number(raca.atributos?.forca) || 0,
        agilidade: Number(raca.atributos?.agilidade) || 0,
        inteligencia: Number(raca.atributos?.inteligencia) || 0,
        vontade: Number(raca.atributos?.vontade) || 0,
      },
      habilidadeUuid: "",
      habilidadeAutomatica: {
        nome: autoHab?.nome || raca.habilidadeAutomatica || "",
        descricao: autoHab?.descricao || "",
        tipo: (autoHab?.tipo || "suporte").toLowerCase(),
        categoria: (autoHab?.categoria || "caracteristica").toLowerCase(),
        custo: Number(autoHab?.custoMana ?? autoHab?.custo) || 0,
      },
      concessoes,
      classesComuns: Array.isArray(raca.classesComuns) ? raca.classesComuns.join(", ") : (raca.classesComuns || ""),
      description: descHtml,
    },
    flags: {
      "mighty-blade": {
        slug,
        diarioId,
        lore: {
          biologia: raca.biologia || "",
          cultura: raca.cultura || "",
          faixasEtarias: raca.faixasEtarias || null,
          nomes: raca.nomes || null,
        },
      },
    },
  };
}

function buildClassItem(classe) {
  const slug = slugify(classe.id);
  const diarioId = deterministicId("diario-classe", slug);
  const imgFile = CLASSES_FORJA_MAP[slug] || "guerreiro1.png";
  const imgPath = "systems/mighty-blade/assets/forja/" + imgFile;

  let shortIntro = "";
  if (classe.descricao) {
    shortIntro = classe.descricao.split("\n\n")[0] || classe.descricao;
  }

  let descHtml = '<div class="mb-item-summary">';
  if (shortIntro) {
    descHtml += '<p class="mb-lead-lore">' + shortIntro + '</p>';
  } else {
    descHtml += '<p>Classe ' + classe.nome + ' de Mighty Blade 3e.</p>';
  }

  descHtml += '<div class="mb-journal-link-card" style="margin: 10px 0; padding: 10px; background: rgba(217, 119, 6, 0.12); border: 1px solid rgba(217, 119, 6, 0.4); border-radius: 6px; display: flex; align-items: center; justify-content: space-between;">';
  descHtml += '<span style="font-weight: bold; color: #f59e0b; font-size: 0.95rem;"><i class="fas fa-book-open"></i> História e Tradição da Classe</span>';
  descHtml += '<a class="content-link open-lore-journal-btn" draggable="true" data-uuid="Compendium.mighty-blade.diarios.' + diarioId + '" data-slug="' + slug + '" data-type="JournalEntry" style="background:#d97706;color:#1e1e2d;padding:4px 10px;border-radius:4px;font-weight:bold;text-decoration:none;cursor:pointer;"><i class="fas fa-book"></i> Abrir Diário</a>';
  descHtml += '</div>';

  if (classe.racasComuns) {
    descHtml += '<div style="margin-top:6px; font-size:0.85rem; color:#94a3b8;"><strong>Raças Comuns:</strong> ' + classe.racasComuns + '</div>';
  }

  if (classe.listaHabilidades?.length) {
    descHtml += '<div style="margin-top:6px; font-size:0.85rem; color:#94a3b8;"><strong>Arsenal (' + classe.listaHabilidades.length + ' Habilidades):</strong> ' + classe.listaHabilidades.slice(0, 8).join(", ") + '...</div>';
  }
  descHtml += '</div>';

  const concessoes = (classe.habilidadesAutomaticas || []).map((habId) => {
    const habDoc = HABILIDADES[habId];
    return {
      tipo: "habilidade",
      ref: habDoc ? slugify(habDoc.nome) : slugify(habId),
    };
  });

  return {
    name: classe.nome,
    type: "classe",
    img: imgPath,
    system: {
      atributos: {
        forca: Number(classe.bonusAtributos?.forca) || 0,
        agilidade: Number(classe.bonusAtributos?.agilidade) || 0,
        inteligencia: Number(classe.bonusAtributos?.inteligencia) || 0,
        vontade: Number(classe.bonusAtributos?.vontade) || 0,
      },
      habilidadeUuid: "",
      concessoes,
      vida: 60,
      mana: 60,
      equipamentoInicial: "",
      description: descHtml,
      listaHabilidades: Array.isArray(classe.listaHabilidades) ? classe.listaHabilidades : [],
    },
    flags: {
      "mighty-blade": {
        slug,
        diarioId,
        conjurador: !!classe.conjurador,
      },
    },
  };
}

function buildCaminhoItem(caminho) {
  const slug = slugify(caminho.id);
  const diarioId = deterministicId("diario-caminho", slug);
  const imgFile = CAMINHOS_FORJA_SLUGS.has(slug) ? slug + ".png" : (CLASSES_FORJA_MAP[slug] || "caminho.png");
  const imgPath = "systems/mighty-blade/assets/forja/" + imgFile;

  let shortIntro = "";
  if (caminho.descricao) {
    shortIntro = caminho.descricao.split("\n\n")[0] || caminho.descricao;
  }

  let descHtml = '<div class="mb-item-summary">';
  if (shortIntro) {
    descHtml += '<p class="mb-lead-lore">' + shortIntro + '</p>';
  } else {
    descHtml += '<p>Caminho ' + caminho.nome + ' de Mighty Blade 3e.</p>';
  }

  descHtml += '<div class="mb-journal-link-card" style="margin: 10px 0; padding: 10px; background: rgba(217, 119, 6, 0.12); border: 1px solid rgba(217, 119, 6, 0.4); border-radius: 6px; display: flex; align-items: center; justify-content: space-between;">';
  descHtml += '<span style="font-weight: bold; color: #f59e0b; font-size: 0.95rem;"><i class="fas fa-book-open"></i> Tradição e Segredos do Caminho</span>';
  descHtml += '<a class="content-link open-lore-journal-btn" draggable="true" data-uuid="Compendium.mighty-blade.diarios.' + diarioId + '" data-slug="' + slug + '" data-type="JournalEntry" style="background:#d97706;color:#1e1e2d;padding:4px 10px;border-radius:4px;font-weight:bold;text-decoration:none;cursor:pointer;"><i class="fas fa-book"></i> Abrir Diário</a>';
  descHtml += '</div>';

  if (caminho.requisitosTexto) {
    descHtml += '<div style="margin-top:6px; font-size:0.85rem; color:#f59e0b;"><strong>Pré-Requisitos:</strong> ' + caminho.requisitosTexto + '</div>';
  }

  if (caminho.racasComuns) {
    descHtml += '<div style="margin-top:4px; font-size:0.85rem; color:#94a3b8;"><strong>Raças Comuns:</strong> ' + caminho.racasComuns + '</div>';
  }
  descHtml += '</div>';

  return {
    name: caminho.nome,
    type: "caminho",
    img: imgPath,
    system: {
      requisitos: caminho.requisitosTexto || "",
      habilidadeAutomatica: caminho.habilidadeAutomatica || "",
      racasComuns: caminho.racasComuns || "",
      description: descHtml,
      listaHabilidades: Array.isArray(caminho.listaHabilidades) ? caminho.listaHabilidades : (Array.isArray(caminho.habilidades) ? caminho.habilidades : []),
    },
    flags: {
      "mighty-blade": {
        slug,
        diarioId,
      },
    },
  };
}

function buildOrganizacaoItem(org) {
  const slug = slugify(org.id);
  const diarioId = deterministicId("diario-org", slug);
  const imgFile = ORGANIZACOES_FORJA_MAP[slug] || "org_" + slug + ".png";
  const imgPath = "systems/mighty-blade/assets/forja/" + imgFile;

  let shortIntro = "";
  if (org.descricao) {
    shortIntro = org.descricao.split("\n\n")[0] || org.descricao;
  }

  let descHtml = '<div class="mb-item-summary">';
  if (shortIntro) {
    descHtml += '<p class="mb-lead-lore">' + shortIntro + '</p>';
  } else {
    descHtml += '<p>Organização ' + org.nome + ' de Mighty Blade 3e.</p>';
  }

  descHtml += '<div class="mb-journal-link-card" style="margin: 10px 0; padding: 10px; background: rgba(217, 119, 6, 0.12); border: 1px solid rgba(217, 119, 6, 0.4); border-radius: 6px; display: flex; align-items: center; justify-content: space-between;">';
  descHtml += '<span style="font-weight: bold; color: #f59e0b; font-size: 0.95rem;"><i class="fas fa-book-open"></i> Crônicas e Estatuto Oficial</span>';
  descHtml += '<a class="content-link open-lore-journal-btn" draggable="true" data-uuid="Compendium.mighty-blade.diarios.' + diarioId + '" data-slug="' + slug + '" data-type="JournalEntry" style="background:#d97706;color:#1e1e2d;padding:4px 10px;border-radius:4px;font-weight:bold;text-decoration:none;cursor:pointer;"><i class="fas fa-book"></i> Abrir Diário</a>';
  descHtml += '</div>';

  if (org.tipo) {
    descHtml += '<div style="margin-top:6px; font-size:0.85rem; color:#94a3b8;"><strong>Tipo:</strong> ' + org.tipo + '</div>';
  }
  if (org.sede) {
    descHtml += '<div style="margin-top:4px; font-size:0.85rem; color:#94a3b8;"><strong>Sede:</strong> ' + org.sede + '</div>';
  }
  if (org.lideranca) {
    descHtml += '<div style="margin-top:4px; font-size:0.85rem; color:#94a3b8;"><strong>Liderança:</strong> ' + org.lideranca + '</div>';
  }
  if (org.ingresso) {
    descHtml += '<div style="margin-top:4px; font-size:0.85rem; color:#94a3b8;"><strong>Ingresso:</strong> ' + org.ingresso + '</div>';
  }
  descHtml += '</div>';

  return {
    name: org.nome,
    type: "organizacao",
    img: imgPath,
    system: {
      tipo: org.tipo || "Ordem",
      sede: org.sede || "",
      lideranca: org.lideranca || "",
      ingresso: org.ingresso || "",
      description: descHtml,
      listaHabilidades: Array.isArray(org.listaHabilidades) ? org.listaHabilidades : Object.values(HABILIDADES).filter(h => h.organizacao && h.organizacao.includes(org.nome)).map(h => h.id),
    },
    flags: {
      "mighty-blade": {
        slug,
        diarioId,
      },
    },
  };
}

const OBSIDIAN_HABILIDADES_DIR = "D:\\ArquivosObsidian\\Cofre Obsidian Principal\\RPG\\MB\\banco de dados\\notas das bases mb\\Habilidades";
const OBSIDIAN_MONSTROS_DIR = "D:\\ArquivosObsidian\\Cofre Obsidian Principal\\RPG\\MB\\banco de dados\\notas das bases mb\\Monstros";
const OBSIDIAN_MONSTROS_HOMEBREW_DIR = "D:\\ArquivosObsidian\\Cofre Obsidian Principal\\RPG\\MB\\banco de dados\\homebrew\\Monstros";

function cleanObsidianWikilinks(str) {
  if (!str) return "";
  return String(str)
    .replace(/\[\[([^\]|]+)\|([^\]]+)\]\]/g, "$2")
    .replace(/\[\[([^\]]+)\]\]/g, "$1")
    .trim();
}

function parseObsidianFrontmatterAndBody(content, fallbackTitle) {
  const fmMatch = content.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
  const fm = {};
  let body = content;
  if (fmMatch) {
    const lines = fmMatch[1].split(/\r?\n/);
    body = fmMatch[2] || "";
    let currentKey = null;
    for (const line of lines) {
      const kv = line.match(/^([a-zA-Z0-9_]+):\s*(.*)$/);
      if (kv) {
        currentKey = kv[1];
        const val = kv[2].trim();
        if (val === "") {
          fm[currentKey] = [];
        } else {
          fm[currentKey] = val.replace(/^["']|["']$/g, "");
        }
      } else if (currentKey && /^\s+-\s+/.test(line)) {
        if (!Array.isArray(fm[currentKey])) {
          fm[currentKey] = fm[currentKey] ? [fm[currentKey]] : [];
        }
        fm[currentKey].push(line.replace(/^\s+-\s+/, "").replace(/^["']|["']$/g, "").trim());
      }
    }
  }

  const titleMatch = body.match(/^#\s+(.+)$/m);
  const nome = titleMatch ? titleMatch[1].trim() : fallbackTitle;

  const descMatch = body.match(/###\s*Descri[çc][ãa]o\s*\r?\n([\s\S]*?)(?=\r?\n###\s|$)/i);
  const regrasMatch = body.match(/###\s*Regras Adicionais\s*\r?\n([\s\S]*?)(?=\r?\n###\s|$)/i);

  const descricaoMd = descMatch ? cleanObsidianWikilinks(descMatch[1].trim()) : cleanObsidianWikilinks(body.replace(/^#\s+.+$/m, "").trim());
  const regrasMd = regrasMatch ? cleanObsidianWikilinks(regrasMatch[1].trim()) : "";

  return { fm, nome, descricaoMd, regrasMd, rawBody: body };
}

function loadObsidianHabilidades() {
  if (!fs.existsSync(OBSIDIAN_HABILIDADES_DIR)) {
    throw new Error("Diretório SSOT do Obsidian não encontrado: " + OBSIDIAN_HABILIDADES_DIR);
  }
  const files = fs.readdirSync(OBSIDIAN_HABILIDADES_DIR).filter((f) => f.endsWith(".md")).sort((a, b) => a.localeCompare(b, "pt-BR"));
  const rulesCoreByNorm = new Map();
  for (const rc of Object.values(HABILIDADES || {})) {
    const k = (rc.nome || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/\s+/g, " ").trim();
    if (k) rulesCoreByNorm.set(k, rc);
    if (rc.id) rulesCoreByNorm.set(rc.id, rc);
  }

  const result = [];
  for (const file of files) {
    const fullPath = path.join(OBSIDIAN_HABILIDADES_DIR, file);
    const content = fs.readFileSync(fullPath, "utf-8");
    const fallbackTitle = file.replace(/\.md$/i, "");
    const { fm, nome, descricaoMd, regrasMd, rawBody } = parseObsidianFrontmatterAndBody(content, fallbackTitle);

    const status = String(fm.status || "").trim().toLowerCase();
    if (status === "substituida" || status === "substituído" || status === "substituido" || status === "legado-gb" || status === "inventada" || status === "inventado") {
      continue;
    }

    const categoria = cleanObsidianWikilinks(fm.categoria || "Técnica");
    const tipo = cleanObsidianWikilinks(fm.tipo || "Suporte");
    const rawAcesso = Array.isArray(fm.acesso) ? fm.acesso : (fm.acesso ? [fm.acesso] : []);
    const acesso = rawAcesso.map((a) => cleanObsidianWikilinks(a)).filter(Boolean);
    const tipoAcesso = cleanObsidianWikilinks(fm.tipo_acesso || "");
    const nivel = cleanObsidianWikilinks(fm.nivel || "Nv1");

    const rawCusto = String(fm.custo ?? "0").trim();
    const custoNum = parseInt(rawCusto, 10);
    const custo = Number.isNaN(custoNum) ? 0 : custoNum;
    const custoVariavel = /[xX\/\+]|vari[áa]vel/i.test(rawCusto);

    const rawDif = String(fm.dificuldade ?? "N/A").trim();
    const difNum = /^\d+$/.test(rawDif) ? parseInt(rawDif, 10) : 0;
    const dificuldadeTexto = rawDif && rawDif.toUpperCase() !== "N/A" ? cleanObsidianWikilinks(rawDif) : "";

    const rawReq = Array.isArray(fm.requisito) ? fm.requisito.join(", ") : String(fm.requisito || "");
    const reqCleaned = cleanObsidianWikilinks(rawReq);
    const requisitos = reqCleaned && reqCleaned.toUpperCase() !== "N/A" && reqCleaned.toLowerCase() !== "nenhum" ? reqCleaned : "";

    const rawExcl = Array.isArray(fm.exclusivo_com) ? fm.exclusivo_com : (fm.exclusivo_com ? [fm.exclusivo_com] : []);
    const exclusivoCom = rawExcl.map((e) => cleanObsidianWikilinks(e)).filter(Boolean);

    const rawSub = Array.isArray(fm.sub_escolhas) ? fm.sub_escolhas : (fm.sub_escolhas ? [fm.sub_escolhas] : []);
    const subEscolhas = rawSub.map((s) => cleanObsidianWikilinks(s)).filter(Boolean);

    const rawAliases = Array.isArray(fm.aliases) ? fm.aliases : (fm.aliases ? [fm.aliases] : []);
    const aliases = rawAliases.map((a) => cleanObsidianWikilinks(a)).filter(Boolean);

    const rawRacasExcl = fm.racas_excluidas || fm.racasExcluidas || [];
    const racasExcluidas = (Array.isArray(rawRacasExcl) ? rawRacasExcl : (rawRacasExcl ? [rawRacasExcl] : []))
      .map((r) => slugify(cleanObsidianWikilinks(r)))
      .filter(Boolean);

    const rawIdiomasReq = fm.idiomas_requeridos || fm.idiomasRequeridos || [];
    const idiomasRequeridos = (Array.isArray(rawIdiomasReq) ? rawIdiomasReq : (rawIdiomasReq ? [rawIdiomasReq] : []))
      .map((i) => {
        const s = slugify(cleanObsidianWikilinks(i));
        if (s === "track-kar-a" || s === "trackkara") return "trackkara";
        return s;
      })
      .filter(Boolean);

    const fonteLivro = cleanObsidianWikilinks(fm.fonte || "");

    const normKey = nome.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/\s+/g, " ").trim();
    let rcMatch = rulesCoreByNorm.get(normKey) || rulesCoreByNorm.get(slugify(nome));
    if (!rcMatch) {
      for (const al of aliases) {
        const ak = al.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/\s+/g, " ").trim();
        if (rulesCoreByNorm.has(ak)) {
          rcMatch = rulesCoreByNorm.get(ak);
          break;
        }
      }
    }

    const rawTipoMusica = fm.tipo_musica || fm.tipoMusica || rcMatch?.tipoMusica;
    let tipoMusica;
    if (Array.isArray(rawTipoMusica)) {
      tipoMusica = rawTipoMusica.map(cleanObsidianWikilinks).filter(Boolean);
    } else if (rawTipoMusica) {
      tipoMusica = cleanObsidianWikilinks(rawTipoMusica);
    }
    const concedeMusicas = rcMatch?.concedeMusicas || undefined;

    result.push({
      nome,
      categoria,
      tipo,
      acesso,
      tipoAcesso,
      nivel,
      custo,
      custoTexto: rawCusto,
      custoVariavel,
      dificuldade: difNum,
      dificuldadeTexto,
      requisitos,
      exclusivoCom,
      subEscolhas,
      aliases,
      fonteLivro,
      descricaoMd,
      regrasMd,
      rawBody,
      tipoMusica,
      concedeMusicas,
      racasExcluidas: racasExcluidas.length > 0 ? racasExcluidas : (rcMatch?.racasExcluidas || []),
      idiomasRequeridos: idiomasRequeridos.length > 0 ? idiomasRequeridos : (rcMatch?.idiomasRequeridos || []),
      sobrescreve: Array.isArray(rcMatch?.sobrescreve) ? rcMatch.sobrescreve : (rcMatch?.sobrescreve ? [rcMatch.sobrescreve] : []),
      efeitos: rcMatch?.efeitos || [],
      opcoes: subEscolhas.length > 0 ? subEscolhas : (rcMatch?.opcoes || []),
      automatica: nivel.toLowerCase() === "automática" || nivel.toLowerCase() === "automatica" || !!rcMatch?.automatica,
    });
  }
  return result;
}

function buildAbilityOrSpellItem(hab) {
  const isMagia = hab.categoria === "Magia" || hab.tipo === "Magia";
  const slug = slugify(hab.nome || hab.id);

  const reqStr = Array.isArray(hab.requisitos) ? hab.requisitos.join(", ") : (hab.requisitos || "");
  let descHtml = mdToHtml(hab.descricaoMd || hab.descricao || "");
  if (hab.regrasMd && hab.regrasMd.toLowerCase() !== "nenhuma." && hab.regrasMd.toLowerCase() !== "nenhum.") {
    descHtml += '<div class="mb-regras-adicionais" style="margin-top:8px;padding-top:6px;border-top:1px solid rgba(255,255,255,0.1);"><p><strong>Regras Adicionais:</strong> ' + hab.regrasMd.replace(/\r?\n/g, "<br>") + "</p></div>";
  }

  const tipoLower = (hab.tipo || "suporte").toLowerCase();
  let tipoFoundry = "suporte";
  if (tipoLower.includes("reacao") || tipoLower.includes("reação")) tipoFoundry = "reacao";
  else if (tipoLower.includes("acao") || tipoLower.includes("ação")) tipoFoundry = "acao";

  const acesso = Array.isArray(hab.acesso) ? hab.acesso : [];
  const tipoAcesso = hab.tipoAcesso || "";
  const nivel = hab.nivel || "Nv1";
  const fonteLivro = hab.fonteLivro || "";
  const exclusivoCom = Array.isArray(hab.exclusivoCom) ? hab.exclusivoCom : [];

  if (isMagia) {
    const bodyText = (hab.descricaoMd || "") + " " + (hab.regrasMd || "");
    const hasSelo = /Selos?\s+M[íi]sticos?/i.test(bodyText);
    const hasRuna = /Runas?\s+Arcanas?/i.test(bodyText);
    let fonte = "arcana";
    if (hasSelo && !hasRuna) {
      fonte = "mistica";
    } else if (hasRuna && !hasSelo) {
      fonte = "arcana";
    } else if (/desenhando um selo m[íi]stico/i.test(bodyText)) {
      fonte = "mistica";
    } else if (/desenhando uma runa arcana/i.test(bodyText)) {
      fonte = "arcana";
    } else if (acesso.some((a) => ["Sacerdote", "Druida", "Oráculo", "Dracomante"].includes(a)) && !acesso.includes("Feiticeiro")) {
      fonte = "mistica";
    }

    let circulo = 1;
    if (nivel === "Nv3") circulo = 3;
    else if (nivel === "Nv2") circulo = 2;

    return {
      isMagia: true,
      data: {
        name: hab.nome,
        type: "magia",
        img: "icons/magic/symbols/rune-sigil-horned-blue.webp",
        system: {
          tipo: tipoFoundry,
          fonte,
          custo: Number(hab.custo) || 0,
          custoVariavel: !!hab.custoVariavel,
          dificuldade: Number(hab.dificuldade) || 0,
          dificuldadeTexto: hab.dificuldadeTexto || (hab.dificuldade ? String(hab.dificuldade) : ""),
          circulo,
          nivel,
          requisitos: reqStr,
          acesso,
          tipoAcesso,
          fonteLivro,
          exclusivoCom,
          racasExcluidas: hab.racasExcluidas || [],
          idiomasRequeridos: hab.idiomasRequeridos || [],
          sobrescreve: hab.sobrescreve || [],
          description: reqStr ? "<p><strong>Requisitos:</strong> " + reqStr + "</p>" + descHtml : descHtml,
        },
        flags: {
          "mighty-blade": {
            slug,
            tipo: hab.tipo || "Ação",
            acesso,
            tipoAcesso,
            nivel,
            aliases: hab.aliases || [],
            racasExcluidas: hab.racasExcluidas || [],
            idiomasRequeridos: hab.idiomasRequeridos || [],
            sobrescreve: hab.sobrescreve || [],
          },
        },
      },
    };
  }

  const catLower = (hab.categoria || "tecnica").toLowerCase();
  let catFoundry = "tecnica";
  if (catLower.includes("caracteristica") || catLower.includes("característica")) catFoundry = "caracteristica";
  else if (catLower.includes("padrao") || catLower.includes("padrão")) catFoundry = "padrao";
  else if (catLower.includes("musica") || catLower.includes("música")) catFoundry = "musica";
  else if (catLower.includes("especial")) catFoundry = "especial";

  let bonusAtributo = { atributo: "", valor: 0 };
  const attrEfeito = hab.efeitos?.find((e) => e.tipo === "bonusAtributo");
  if (attrEfeito) {
    bonusAtributo = { atributo: attrEfeito.atributo, valor: Number(attrEfeito.valor) || 0 };
  }

  const somenteCriacao = /comprada durante a cria[çc][ãa]o do personagem|apenas na cria[çc][ãa]o do personagem/i.test(
    (hab.descricaoMd || "") + " " + (hab.regrasMd || "")
  );

  const concessoes = [];
  const mbFlags = {
    slug,
    automatica: !!hab.automatica,
    acesso,
    tipoAcesso,
    nivel,
    aliases: hab.aliases || [],
    opcoes: hab.opcoes || [],
    racasExcluidas: hab.racasExcluidas || [],
    idiomasRequeridos: hab.idiomasRequeridos || [],
    sobrescreve: hab.sobrescreve || [],
    tipoMusica: hab.tipoMusica,
    concedeMusicas: hab.concedeMusicas,
  };

  if (slug === "adaptabilidade") {
    concessoes.push({
      tipo: "escolhaAtributo",
      valor: 1,
      titulo: "Adaptabilidade",
      descricao: "Escolha 1 dos seus Atributos para receber +1 de bônus permanente.",
    });
    mbFlags.hasAdvancement = true;
    mbFlags.advancementType = "escolhaAtributo";
  } else if (slug === "diversidade") {
    concessoes.push({
      tipo: "escolhaAtributo",
      valor: 1,
      titulo: "Diversidade",
      excluirDeHabilidade: "Adaptabilidade",
      descricao: "Escolha um Atributo diferente do selecionado em Adaptabilidade para receber +1 permanente.",
    });
    mbFlags.hasAdvancement = true;
    mbFlags.advancementType = "escolhaAtributo";
    mbFlags.excluirDeHabilidade = "Adaptabilidade";
  } else if (slug === "linhagem-draconica") {
    const racaDragano = RACAS?.dragano || Object.values(RACAS || {}).find((r) => r.id === "dragano");
    concessoes.push({
      tipo: "origemDraconica",
      ref: "linhagem-draconica",
      titulo: "Linhagem & Características Dracônicas",
      escolhaDraconica: true,
      escolhasRaciais: racaDragano?.escolhasRaciais || [],
    });
    mbFlags.hasAdvancement = true;
    mbFlags.advancementType = "origemDraconica";
  }

  return {
    isMagia: false,
    data: {
      name: hab.nome,
      type: "habilidade",
      img: "icons/svg/aura.svg",
      system: {
        tipo: tipoFoundry,
        categoria: catFoundry,
        custo: Number(hab.custo) || 0,
        custoVariavel: !!hab.custoVariavel,
        dificuldade: Number(hab.dificuldade) || 0,
        dificuldadeTexto: hab.dificuldadeTexto || "",
        requisitos: reqStr,
        acesso,
        tipoAcesso,
        nivel,
        fonteLivro,
        exclusivoCom,
        racasExcluidas: hab.racasExcluidas || [],
        idiomasRequeridos: hab.idiomasRequeridos || [],
        sobrescreve: hab.sobrescreve || [],
        tipoMusica: hab.tipoMusica,
        concedeMusicas: hab.concedeMusicas,
        somenteCriacao,
        bonusAtributo,
        efeitos: hab.efeitos || [],
        concessoes,
        description: descHtml,
      },
      flags: {
        "mighty-blade": mbFlags,
      },
    },
  };
}

function buildDraconicSubFeatures() {
  const subFeatures = [
    {
      id: "asas",
      slug: "carac-draconica-asas",
      name: "Asas",
      tipo: "suporte",
      img: "icons/svg/wing.svg",
      descricao:
        "<p><strong>Característica Dracônica (Origem Dracônica):</strong> Suas asas permitem amenizar quedas (você é <strong>Imune a dano de queda</strong>) e realizar planeios curtos. Pré-requisito para a habilidade <em>Asas Pesadas</em>.</p>",
      efeitos: [
        { tipo: "imunidadeSituacional", situacao: "dano de queda" },
        { tipo: "imunidade", dano: "queda" },
      ],
    },
    {
      id: "barbatanas",
      slug: "carac-draconica-barbatanas",
      name: "Barbatanas",
      tipo: "suporte",
      img: "icons/svg/aura.svg",
      descricao:
        "<p><strong>Característica Dracônica (Origem Dracônica):</strong> Concede <strong>+1d6</strong> em testes para nadar, equilibrar-se e evitar ser derrubado. Pré-requisito para a habilidade <em>Anfíbio</em>.</p>",
      efeitos: [
        { tipo: "bonusDadoTeste", valor: 1, contexto: "nadar, se equilibrar e evitar ser derrubado" },
      ],
    },
    {
      id: "cauda",
      slug: "carac-draconica-cauda",
      name: "Cauda",
      tipo: "acao",
      img: "icons/svg/sword.svg",
      descricao:
        "<p><strong>Característica Dracônica (Origem Dracônica):</strong> Você possui uma cauda longa e musculosa capaz de realizar ataques desarmados corporais (<strong>Dano: Força / Contusão</strong>). Pré-requisito para a habilidade <em>Reflexos Dracônicos</em>.</p>",
      efeitos: [
        { tipo: "ataqueNatural", parte: "cauda", dano: "Forca", tipoDano: "Contusao" },
      ],
    },
    {
      id: "garras",
      slug: "carac-draconica-garras",
      name: "Chifres, Garras e Presas",
      tipo: "suporte",
      img: "icons/svg/pawprint.svg",
      descricao:
        "<p><strong>Característica Dracônica (Origem Dracônica):</strong> Concede <strong>+1d6</strong> em ataques desarmados e em testes para agarrar e escalar. Pré-requisito para a habilidade <em>Armas Naturais</em>.</p>",
      efeitos: [
        { tipo: "bonusDadoTeste", valor: 1, contexto: "ataques desarmados, agarrar e escalar" },
      ],
    },
    {
      id: "escamas",
      slug: "carac-draconica-escamas",
      name: "Escamas",
      tipo: "suporte",
      img: "icons/svg/shield.svg",
      descricao:
        "<p><strong>Característica Dracônica (Origem Dracônica):</strong> Seu corpo é recoberto por escamas queratinosas que oferecem Bônus de Armadura na Defesa de <strong>+2</strong> (+2 Bloqueio e +2 Esquiva). Pré-requisito para a habilidade <em>Escamas Pesadas</em>.</p>",
      efeitos: [
        { tipo: "bonusDefesa", defesa: "bloqueio", valor: 2 },
        { tipo: "bonusDefesa", defesa: "esquiva", valor: 2 },
      ],
    },
    {
      id: "olhos",
      slug: "carac-draconica-olhos",
      name: "Olhos Dracônicos",
      tipo: "suporte",
      img: "icons/svg/eye.svg",
      descricao:
        "<p><strong>Característica Dracônica (Origem Dracônica):</strong> Concede <strong>+1d6</strong> em testes de percepção visual e em ataques à distância. Pré-requisito para a habilidade <em>Membrana Nictitante</em>.</p>",
      efeitos: [
        { tipo: "bonusDadoTeste", valor: 1, contexto: "testes visuais e ataques à distância" },
      ],
    },
  ];

  return subFeatures.map((sf) => ({
    name: sf.name,
    type: "habilidade",
    img: sf.img,
    system: {
      tipo: sf.tipo,
      categoria: "caracteristica",
      custo: 0,
      custoVariavel: false,
      dificuldade: 0,
      dificuldadeTexto: "",
      requisitos: "Dragano (Origem Dracônica)",
      acesso: ["Dragano"],
      tipoAcesso: "Raça",
      nivel: "Automática",
      fonteLivro: "Guia Básico - 3ª Edição",
      exclusivoCom: [],
      racasExcluidas: [],
      idiomasRequeridos: [],
      sobrescreve: [],
      bonusAtributo: { atributo: "", valor: 0 },
      efeitos: sf.efeitos,
      concessoes: [],
      description: sf.descricao,
    },
    flags: {
      "mighty-blade": {
        slug: sf.slug,
        subFeatureId: sf.id,
        parentSlug: "linhagem-draconica",
        originLabel: "Origem Dracônica",
        isSubFeature: true,
        automatica: true,
        acesso: ["Dragano"],
        tipoAcesso: "Raça",
        nivel: "Automática",
        opcoes: [],
        racasExcluidas: [],
        idiomasRequeridos: [],
        sobrescreve: [],
      },
    },
  }));
}

// Itens renomeados para o nome do livro (Fase 2, 11/11/2026): o _id do Foundry vem do slug do nome, então
// estes usam o id do site (= slug do nome antigo) para manter o mesmo _id e não quebrar links do compêndio.
const EQUIP_SLUG_PELO_ID = new Set([
  "prod", "tabarda", "hurd-guli", "arco-de-ghlasaglais-1", "espada-vingadora-1",
  "lanca-matadora-de-dragoes-1", "machado-do-gelo-1", "extrato-da-res-a-eletricidade",
]);

// Itens unificados cujo id e nome mudaram (Fase 2B, 16/11/2026): mapeiam para o slug anterior para manter o _id.
const EQUIP_SLUG_ESTAVEL = {
  "elixir-de-vida": "elixir-de-cura",
};

function buildEquipmentItem(eqp) {
  const slug = EQUIP_SLUG_ESTAVEL[eqp.id] || (EQUIP_SLUG_PELO_ID.has(eqp.id) ? eqp.id : slugify(eqp.nome || eqp.id));
  const cat = eqp.categoria;
  const obs = eqp.observacoes ? "<p>" + eqp.observacoes + "</p>" : "";

  if (cat === "Arma" || cat === "Projetil" || (cat === "Conjuracao" && (eqp.danoBonusFor || eqp.danoFixo))) {
    const danoStr = eqp.danoBonusFor
      ? "FOR+" + eqp.danoBonusFor
      : eqp.danoFixo
      ? "" + eqp.danoFixo
      : "0";

    return {
      name: eqp.nome,
      type: "arma",
      img: cat === "Projetil" ? "icons/weapons/bows/bow-short-wood.webp" :
           cat === "Conjuracao" ? "icons/weapons/staves/staff-simple.webp" :
           "icons/svg/sword.svg",
      system: {
        dano: danoStr,
        tipoDano: Array.isArray(eqp.tipoDano) ? eqp.tipoDano : [],
        fn: Number(eqp.fn) || 0,
        alcance: eqp.alcance || "Adjacente (1m)",
        propriedades: Array.isArray(eqp.propriedades) ? eqp.propriedades : [],
        equipado: false,
        efeitos: [],
        peso: Number(eqp.pesoKg) || 0,
        quantidade: 1,
        custo: Number(eqp.custo) || 0,
        description: obs,
      },
      flags: {
        "mighty-blade": {
          slug,
          siteId: eqp.id, // id do item no site: a ida e volta acha o item por ele (Fase 4)
          categoria: cat,
          ...(eqp.origem ? { origem: eqp.origem } : {}),
        },
      },
    };
  }

  if (cat === "Defesa") {
    const isEscudo = !!eqp.isEscudo;
    const isPesada = (eqp.propriedades && eqp.propriedades.includes("Pesada")) || (Number(eqp.pesoKg) >= 20);
    const isRigida = eqp.propriedades && eqp.propriedades.includes("Rigida");

    return {
      name: eqp.nome,
      type: "armadura",
      img: isEscudo ? "icons/equipment/shield/heater-wooden-brown.webp" : "icons/equipment/chest/breastplate-leather-brown.webp",
      system: {
        defesa: Number(eqp.defesa) || 0,
        fn: Number(eqp.fn) || 0,
        subtipo: isEscudo ? "escudo" : "armadura",
        pesada: !!isPesada,
        rigida: !!isRigida,
        equipado: false,
        efeitos: [],
        peso: Number(eqp.pesoKg) || 0,
        quantidade: 1,
        custo: Number(eqp.custo) || 0,
        description: obs,
      },
      flags: {
        "mighty-blade": {
          slug,
          siteId: eqp.id, // id do item no site: a ida e volta acha o item por ele (Fase 4)
          categoria: cat,
          ...(eqp.origem ? { origem: eqp.origem } : {}),
        },
      },
    };
  }

  const isCanalizador = eqp.propriedades && eqp.propriedades.includes("Canalizador");
  let img = "icons/svg/item-bag.svg";
  if (cat === "Pocao") img = "icons/consumables/potions/potion-flask-corked-red.webp";
  else if (cat === "Municao") img = "icons/weapons/ammunition/arrow-head-steel.webp";
  else if (cat === "Conjuracao") img = "icons/weapons/staves/staff-simple.webp";

  return {
    name: eqp.nome,
    type: "equipamento",
    img,
    system: {
      canalizador: !!isCanalizador,
      equipado: false,
      efeitos: [],
      peso: Number(eqp.pesoKg) || 0,
      quantidade: 1,
      custo: Number(eqp.custo) || 0,
      description: obs,
    },
    flags: {
      "mighty-blade": {
        slug,
        siteId: eqp.id, // id do item no site: a ida e volta acha o item por ele (Fase 4)
        categoria: cat,
        ...(eqp.origem ? { origem: eqp.origem } : {}),
      },
    },
  };
}

function buildRaceLorePageHtml(raca) {
  const slug = slugify(raca.id);
  const imgFile = RACAS_FORJA_MAP[slug] || "raca.png";
  const imgPath = "systems/mighty-blade/assets/forja/" + imgFile;

  let html = '<div style="text-align:center;margin-bottom:18px;">' +
    '<img src="' + imgPath + '" alt="' + raca.nome + '" style="max-height:280px;border-radius:8px;background:#ffffff;padding:8px;box-shadow:0 4px 14px rgba(0,0,0,0.5);border:2px solid #30363d;display:inline-block;" />' +
    '</div>';

  if (raca.faixasEtarias) {
    const f = raca.faixasEtarias;
    html += '<h2>Faixas Etárias & Ciclo de Vida</h2><ul>' +
      '<li><strong>Filhote:</strong> ' + f.filhote + ' anos</li>' +
      (f.crianca ? '<li><strong>Criança:</strong> ' + f.crianca + ' anos</li>' : '') +
      (f.adolescente ? '<li><strong>Adolescente:</strong> ' + f.adolescente + ' anos</li>' : '') +
      '<li><strong>Adulto:</strong> ' + f.adulto + ' anos</li>' +
      '<li><strong>Idoso:</strong> ' + f.idoso + ' anos</li>' +
      '<li><strong>Ancião:</strong> ' + f.anciao + ' anos</li>' +
      '</ul><hr>';
  }

  if (raca.biologia || raca.descricao) {
    html += '<h2>Biologia & Fisiologia</h2>' +
      (raca.biologia ? mdToHtml(raca.biologia) : mdToHtml(raca.descricao || "")) +
      '<hr>';
  }

  if (raca.cultura) {
    html += '<h2>Cultura & Sociedade</h2>' +
      mdToHtml(raca.cultura) +
      '<hr>';
  }

  if (raca.nomes) {
    html += '<h2>Nomes & Tradições</h2>';
    if (raca.nomes.lore) {
      html += mdToHtml(raca.nomes.lore);
    }
    if (raca.nomes.masculinos?.length) {
      html += '<h4>Nomes Masculinos</h4><p>' + raca.nomes.masculinos.join(", ") + '</p>';
    }
    if (raca.nomes.femininos?.length) {
      html += '<h4>Nomes Femininos</h4><p>' + raca.nomes.femininos.join(", ") + '</p>';
    }
    if (raca.nomes.sobrenomes?.length) {
      html += '<h4>Sobrenomes e Clãs</h4><p>' + raca.nomes.sobrenomes.join(", ") + '</p>';
    }
  }

  return html;
}

function buildJournalEntryForRace(raca) {
  const slug = slugify(raca.id);
  const diarioId = deterministicId("diario-raca", slug);
  const imgFile = RACAS_FORJA_MAP[slug] || "raca.png";
  const imgPath = "systems/mighty-blade/assets/forja/" + imgFile;

  return {
    _id: diarioId,
    name: "Diário: " + raca.nome,
    pages: [
      {
        _id: deterministicId("p1-lore", slug),
        name: raca.nome + " — Biologia, Cultura e Nomes",
        type: "text",
        title: { show: true, level: 1 },
        text: { content: buildRaceLorePageHtml(raca), format: 1 },
      },
    ],
    img: imgPath,
    flags: {
      "mighty-blade": {
        slug,
        tipo: "raca",
      },
    },
  };
}

function buildMasterRacasJournal(racasList) {
  const masterId = deterministicId("master-diario", "bio-e-cultura");
  const pages = racasList.map((raca) => {
    const slug = slugify(raca.id);
    return {
      _id: deterministicId("p-master-raca", slug),
      name: raca.nome.toLowerCase(),
      type: "text",
      title: { show: true, level: 1 },
      text: { content: buildRaceLorePageHtml(raca), format: 1 },
      flags: {
        "mighty-blade": {
          slug,
        },
      },
    };
  });

  return {
    _id: masterId,
    name: "bio e cultura",
    pages,
    img: "systems/mighty-blade/assets/forja/aesir.png",
    flags: {
      "mighty-blade": {
        slug: "bio-e-cultura",
        master: true,
      },
    },
  };
}

function buildJournalEntryForClass(classe) {
  const slug = slugify(classe.id);
  const diarioId = deterministicId("diario-classe", slug);
  const imgFile = CLASSES_FORJA_MAP[slug] || "guerreiro1.png";
  const imgPath = "systems/mighty-blade/assets/forja/" + imgFile;

  const pages = [
    {
      _id: deterministicId("p1-cls", slug),
      name: "História e Papel no Mundo",
      type: "text",
      title: { show: true, level: 1 },
      text: {
        content: '<div style="text-align:center;margin-bottom:16px;">' +
          '<img src="' + imgPath + '" alt="' + classe.nome + '" style="max-height:300px;border-radius:8px;background:#ffffff;padding:8px;box-shadow:0 4px 12px rgba(0,0,0,0.5);border:2px solid #30363d;" />' +
          '</div>' +
          '<h2>História e Papel no Mundo</h2>' +
          mdToHtml(classe.descricao || "") +
          (classe.racasComuns ? '<p><strong>Raças Mais Frequentes:</strong> ' + classe.racasComuns + '</p>' : ''),
        format: 1,
      },
    },
  ];

  if (classe.listaHabilidades?.length) {
    pages.push({
      _id: deterministicId("p2-cls", slug),
      name: "Arsenal & Habilidades",
      type: "text",
      title: { show: true, level: 1 },
      text: {
        content: '<h2>Arsenal da Classe (' + classe.listaHabilidades.length + ' Habilidades)</h2>' +
          '<p>Esta classe tem acesso às seguintes habilidades oficiais de treinamento:</p>' +
          '<ul>' + classe.listaHabilidades.map((h) => '<li><strong>' + h + '</strong></li>').join("") + '</ul>',
        format: 1,
      },
    });
  }

  return {
    _id: diarioId,
    name: "Diário: " + classe.nome,
    pages,
    img: imgPath,
    flags: {
      "mighty-blade": {
        slug,
        tipo: "classe",
      },
    },
  };
}

function buildJournalEntryForCaminho(caminho) {
  const slug = slugify(caminho.id);
  const diarioId = deterministicId("diario-caminho", slug);
  const imgFile = CAMINHOS_FORJA_SLUGS.has(slug) ? slug + ".png" : (CLASSES_FORJA_MAP[slug] || "caminho.png");
  const imgPath = "systems/mighty-blade/assets/forja/" + imgFile;

  const pages = [
    {
      _id: deterministicId("p1-cam", slug),
      name: "Tradição e Práticas",
      type: "text",
      title: { show: true, level: 1 },
      text: {
        content: '<div style="text-align:center;margin-bottom:16px;">' +
          '<img src="' + imgPath + '" alt="' + caminho.nome + '" style="max-height:300px;border-radius:8px;background:#ffffff;padding:8px;box-shadow:0 4px 12px rgba(0,0,0,0.5);border:2px solid #30363d;" />' +
          '</div>' +
          '<h2>Tradição do Caminho</h2>' +
          mdToHtml(caminho.descricao || "") +
          '<hr>' +
          '<p><strong>Pré-Requisitos de Acesso:</strong> ' + (caminho.requisitosTexto || "Nenhum") + '</p>' +
          (caminho.racasComuns ? '<p><strong>Raças Comuns:</strong> ' + caminho.racasComuns + '</p>' : ''),
        format: 1,
      },
    },
  ];

  return {
    _id: diarioId,
    name: "Diário: " + caminho.nome,
    pages,
    img: imgPath,
    flags: {
      "mighty-blade": {
        slug,
        tipo: "caminho",
      },
    },
  };
}

function buildJournalEntryForOrg(org) {
  const slug = slugify(org.id);
  const diarioId = deterministicId("diario-org", slug);
  const imgFile = ORGANIZACOES_FORJA_MAP[slug] || "org_" + slug + ".png";
  const imgPath = "systems/mighty-blade/assets/forja/" + imgFile;

  const pages = [
    {
      _id: deterministicId("p1-org", slug),
      name: "Crônicas e Estatuto",
      type: "text",
      title: { show: true, level: 1 },
      text: {
        content: '<div style="text-align:center;margin-bottom:16px;">' +
          '<img src="' + imgPath + '" alt="' + org.nome + '" style="max-height:220px;border-radius:8px;background:#ffffff;padding:8px;box-shadow:0 4px 12px rgba(0,0,0,0.5);border:2px solid #30363d;" />' +
          '</div>' +
          '<h2>Crônicas e História</h2>' +
          mdToHtml(org.descricao || "") +
          '<hr>' +
          '<h3>Estatuto da Organização</h3>' +
          '<ul>' +
          '<li><strong>Tipo:</strong> ' + org.tipo + '</li>' +
          '<li><strong>Sede Oficial:</strong> ' + (org.sede || "Não especificada") + '</li>' +
          '<li><strong>Liderança:</strong> ' + (org.lideranca || "Não especificada") + '</li>' +
          '<li><strong>Condições de Ingresso:</strong> ' + (org.ingresso || "Não especificado") + '</li>' +
          '</ul>',
        format: 1,
      },
    },
  ];

  return {
    _id: diarioId,
    name: "Diário: " + org.nome,
    pages,
    img: imgPath,
    flags: {
      "mighty-blade": {
        slug,
        tipo: "organizacao",
      },
    },
  };
}

function loadObsidianMonstrosMap() {
  const map = new Map();
  const norm = (s) => String(s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/\s+/g, " ").trim();

  for (const dir of [OBSIDIAN_MONSTROS_DIR, OBSIDIAN_MONSTROS_HOMEBREW_DIR]) {
    if (!fs.existsSync(dir)) continue;
    const isHomebrew = dir === OBSIDIAN_MONSTROS_HOMEBREW_DIR;
    const files = fs.readdirSync(dir).filter((f) => f.endsWith(".md")).sort((a, b) => a.localeCompare(b, "pt-BR"));
    for (const file of files) {
      const fullPath = path.join(dir, file);
      const content = fs.readFileSync(fullPath, "utf-8");
      const fallbackTitle = file.replace(/\.md$/i, "");
      const { fm, nome, rawBody } = parseObsidianFrontmatterAndBody(content, fallbackTitle);

      // Extrair resumo ecológico do callout > [!abstract] se existir
      let ecologia = "";
      const ecoMatch = rawBody.match(/>\s*\[!abstract\][^\r\n]*\r?\n((?:>.*\r?\n?)*)/i);
      if (ecoMatch) {
        ecologia = cleanObsidianWikilinks(
          ecoMatch[1].replace(/^>\s?/gm, "").replace(/^\*|\*$/g, "").trim()
        );
      }

      const rawRec = Array.isArray(fm.recompensas) ? fm.recompensas : (fm.recompensas ? [fm.recompensas] : []);
      const recompensas = rawRec.map((r) => cleanObsidianWikilinks(r)).filter(Boolean);
      const rawHabs = Array.isArray(fm.habilidades) ? fm.habilidades : (fm.habilidades ? [fm.habilidades] : []);
      const habilidades = rawHabs.map((h) => cleanObsidianWikilinks(h)).filter(Boolean);

      const entry = {
        nome: fm.nome || nome,
        categoria: cleanObsidianWikilinks(fm.categoria || ""),
        subcategoria: cleanObsidianWikilinks(fm.subcategoria || ""),
        tamanho: cleanObsidianWikilinks(fm.tamanho || ""),
        ameaca: fm.ameaca !== undefined && fm.ameaca !== "" ? Number(fm.ameaca) : undefined,
        habitat: cleanObsidianWikilinks(fm.habitat || ""),
        forca: fm.forca !== undefined ? Number(fm.forca) : undefined,
        agilidade: fm.agilidade !== undefined ? Number(fm.agilidade) : undefined,
        inteligencia: fm.inteligencia !== undefined ? Number(fm.inteligencia) : undefined,
        vontade: fm.vontade !== undefined ? Number(fm.vontade) : undefined,
        pv: fm.pv !== undefined ? Number(fm.pv) : undefined,
        pm: fm.pm !== undefined ? Number(fm.pm) : undefined,
        esquiva: fm.esquiva !== undefined ? Number(fm.esquiva) : undefined,
        determinacao: fm.determinacao !== undefined ? Number(fm.determinacao) : undefined,
        bloqueio: fm.bloqueio !== undefined ? Number(fm.bloqueio) : undefined,
        rd: fm.rd !== undefined ? Number(fm.rd) : undefined,
        deslocamento: fm.deslocamento !== undefined ? Number(fm.deslocamento) : undefined,
        corrida: fm.corrida !== undefined ? Number(fm.corrida) : undefined,
        iniciativa: fm.iniciativa ? String(fm.iniciativa).trim() : "",
        recompensas,
        habilidades,
        fonte: cleanObsidianWikilinks(fm.fonte || ""),
        origem: cleanObsidianWikilinks(fm.origem || (isHomebrew ? "homebrew" : "")),
        ecologia,
      };
      map.set(norm(entry.nome), entry);
    }
  }
  return map;
}

const CATEGORIA_LABELS = {
  Besta: "Besta",
  Demonio: "Demônio",
  MortoVivo: "Morto-Vivo",
  Elemental: "Elemental",
  Primordial: "Primordial",
  Humanoide: "Humanoide",
  Constructo: "Constructo",
  Espirito: "Espírito",
};

const SUBCATEGORIA_LABELS = {
  Mamifero: "Mamífero",
  Ave: "Ave",
  Reptil: "Réptil",
  Anfibio: "Anfíbio",
  Peixe: "Peixe",
  Aracnideo: "Aracnídeo",
  Insectoide: "Insectoide",
  Verme: "Verme",
  Enxame: "Enxame",
  Fogo: "Fogo",
  Gelo: "Gelo",
  Relampago: "Relâmpago",
  Lama: "Lama",
  Madeira: "Madeira",
  Pedra: "Pedra",
  Esqueleto: "Esqueleto",
  Zumbi: "Zumbi",
  Espectro: "Espectro",
  Sombra: "Sombra",
};

function resolveMonsterImg(categoria, subcategoria) {
  if (categoria === "Demonio") return "icons/creatures/unholy/demon-fanged-horned-yellow.webp";
  if (categoria === "MortoVivo") return "icons/svg/bones.svg";
  if (categoria === "Elemental") return "icons/svg/aura.svg";
  if (categoria === "Constructo") return "icons/creatures/magical/construct-gargoyle-stone-gray.webp";
  if (categoria === "Espirito") return "icons/svg/cowled.svg";
  if (categoria === "Humanoide") return "icons/svg/cowled.svg";
  const subMap = {
    Mamifero: "icons/creatures/claws/claw-bear-paw-swipe-brown.webp",
    Ave: "icons/creatures/birds/birds-flock-fly-yellow.webp",
    Reptil: "icons/creatures/reptiles/dragon-horned-blue.webp",
    Anfibio: "icons/creatures/amphibians/bullfrog-glass-teal.webp",
    Peixe: "icons/creatures/fish/deepsea-creature-glowing-blue.webp",
    Aracnideo: "icons/creatures/webs/web-clumped-blue.webp",
    Insectoide: "icons/creatures/invertebrates/ant-strength-green.webp",
    Verme: "icons/creatures/tentacles/tentacle-earth-green.webp",
    Enxame: "icons/creatures/invertebrates/bee-simple-green.webp",
  };
  return subMap[subcategoria] || "icons/creatures/abilities/bear-roar-bite-brown.webp";
}

function buildBestiarioActors(canonicalHabilidades, canonicalMagias) {
  const norm = (s) => String(s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/\s+/g, " ").trim();
  const obsMap = loadObsidianMonstrosMap();

  // Índice de habilidades/magias canônicas para enriquecer descrições placeholder dos monstros
  const habLookup = new Map();
  for (const h of [...canonicalHabilidades, ...canonicalMagias]) {
    const k = norm(h.name);
    if (k && !habLookup.has(k)) habLookup.set(k, h);
    const aliases = h.flags?.["mighty-blade"]?.aliases || [];
    for (const al of aliases) {
      const ak = norm(al);
      if (ak && !habLookup.has(ak)) habLookup.set(ak, h);
    }
  }

  const rawSiteList = Array.isArray(BESTIARIO) ? BESTIARIO : Object.values(BESTIARIO || {});
  const seenNames = new Map();
  const mergedList = [];

  for (const m of rawSiteList) {
    const k = norm(m.nome);
    if (seenNames.has(k)) {
      // Se já vimos esse nome, manter o que tiver mais informações (ex: ataques/habilidades/fonte)
      const prevIdx = seenNames.get(k);
      const prev = mergedList[prevIdx];
      const prevScore = (prev.ataques?.length || 0) + (prev.habilidades?.length || 0) + (prev.fonte ? 1 : 0);
      const currScore = (m.ataques?.length || 0) + (m.habilidades?.length || 0) + (m.fonte ? 1 : 0);
      if (currScore > prevScore) mergedList[prevIdx] = m;
      continue;
    }
    seenNames.set(k, mergedList.length);
    mergedList.push(m);
  }

  // Incluir eventuais monstros que existam apenas no Obsidian (ex.: homebrew futuro)
  for (const [k, obs] of obsMap.entries()) {
    if (!seenNames.has(k)) {
      seenNames.set(k, mergedList.length);
      mergedList.push({
        id: slugify(obs.nome),
        nome: obs.nome,
        categoria: obs.categoria || "Besta",
        subcategoria: obs.subcategoria || "Mamifero",
        ameaca: obs.ameaca ?? 1,
        origem: obs.origem || "homebrew",
        atributos: {
          forca: obs.forca ?? 2,
          agilidade: obs.agilidade ?? 2,
          inteligencia: obs.inteligencia ?? 2,
          vontade: obs.vontade ?? 2,
        },
        pv: obs.pv ?? 30,
        pm: obs.pm ?? 10,
        defesas: {
          bloqueio: obs.bloqueio || 0,
          esquiva: obs.esquiva ?? (5 + (obs.agilidade ?? 2)),
          determinacao: obs.determinacao ?? (8 + (obs.vontade ?? 2)),
        },
        movimentacao: {
          deslocamento: obs.deslocamento ?? 6,
          corrida: obs.corrida ?? 24,
          iniciativa: obs.iniciativa || "",
        },
        habilidades: (obs.habilidades || []).map((nome) => ({
          nome,
          categoria: "Característica",
          tipo: "Suporte",
          descricao: "",
        })),
        ataques: [],
        tamanho: obs.tamanho,
        habitat: obs.habitat,
        fonte: obs.fonte,
      });
    }
  }

  // Ordenar alfabeticamente por nome (pt-BR)
  mergedList.sort((a, b) => String(a.nome || "").localeCompare(String(b.nome || ""), "pt-BR"));

  return mergedList.map((m) => {
    const slug = slugify(m.id || m.nome);
    const actorId = deterministicId("bestiario", slug);
    const obs = obsMap.get(norm(m.nome)) || {};

    const forca = Number(m.atributos?.forca ?? obs.forca ?? 0) || 0;
    const agilidade = Number(m.atributos?.agilidade ?? obs.agilidade ?? 0) || 0;
    const inteligencia = Number(m.atributos?.inteligencia ?? obs.inteligencia ?? 0) || 0;
    const vontade = Number(m.atributos?.vontade ?? obs.vontade ?? 0) || 0;
    const pv = Math.max(1, Number(m.pv ?? obs.pv ?? 10) || 10);
    const pm = Math.max(0, Number(m.pm ?? obs.pm ?? 0) || 0);

    const esquivaTarget = Number(m.defesas?.esquiva ?? obs.esquiva ?? (5 + agilidade));
    const detTarget = Number(m.defesas?.determinacao ?? obs.determinacao ?? (8 + vontade));
    const blqRaw = m.defesas?.bloqueio ?? obs.bloqueio;
    const blqBonus = (blqRaw !== undefined && Number(blqRaw) > 0) ? (Number(blqRaw) - (5 + forca)) : 0;
    const esqBonus = esquivaTarget - (5 + agilidade);
    const detBonus = detTarget - (8 + vontade);
    const esquivaVoo = Number(m.defesas?.esquivaVoo) || 0;

    // Extrair RD de Obsidian ou de propriedades ["RD 2", "RD2"]
    let rd = Number(obs.rd) || 0;
    const props = Array.isArray(m.propriedades) ? [...m.propriedades] : [];
    if (!rd) {
      for (const p of props) {
        const rdMatch = String(p).match(/RD\s*(\d+)/i);
        if (rdMatch) {
          rd = Number(rdMatch[1]) || 0;
          break;
        }
      }
    }

    const deslocamento = Number(m.movimentacao?.deslocamento ?? obs.deslocamento ?? 0) || 0;
    const corrida = Number(m.movimentacao?.corrida ?? obs.corrida ?? 0) || 0;
    const iniciativa = String(m.movimentacao?.iniciativa || obs.iniciativa || "").trim();

    const catLabel = CATEGORIA_LABELS[m.categoria] || m.categoria || obs.categoria || "Besta";
    const subLabel = SUBCATEGORIA_LABELS[m.subcategoria] || m.subcategoria || obs.subcategoria || "";
    const tipoDisplay = subLabel ? `${catLabel} (${subLabel})` : catLabel;
    const tamanho = m.tamanho || obs.tamanho || "Médio";
    const habitat = m.habitat || obs.habitat || "";
    const espolio = m.espolio || (obs.recompensas?.length ? obs.recompensas.join(", ") : "");
    const fonte = m.fonte || obs.fonte || "";
    const origem = m.origem || obs.origem || "oficial-3e";

    // Descrição limpa em texto simples para o textarea e HTML para biography
    const descParts = [];
    if (obs.ecologia) descParts.push(obs.ecologia);
    else if (m.descricao && !m.descricao.trim().startsWith("#")) descParts.push(cleanObsidianWikilinks(m.descricao));
    if (m.temperamento) descParts.push(`Temperamento: ${m.temperamento}`);
    if (m.dieta) descParts.push(`Dieta: ${m.dieta}`);
    if (m.organizacao) descParts.push(`Organização: ${m.organizacao}`);
    if (props.length) descParts.push(`Propriedades: ${props.join(", ")}`);
    const descricaoTexto = descParts.join("\n");

    // Itens embutidos: Ataques (arma) + Habilidades/Magias
    const embeddedItems = [];
    let itemIdx = 0;

    for (const atk of (m.ataques || [])) {
      itemIdx++;
      const atkSlug = slugify(`${slug}-atk-${atk.nome}-${itemIdx}`);
      const atkId = deterministicId("bestiario-item", atkSlug);
      const danoStr = atk.extra ? `${atk.dano} (${atk.extra})` : String(atk.dano || "0");
      const bonusNote = atk.bonusExtra !== undefined ? `Teste de Ataque com +${atk.bonusExtra}.` : "";
      const extraNote = atk.extra ? ` Efeito adicional: ${atk.extra}.` : "";
      embeddedItems.push({
        _id: atkId,
        name: atk.nome || "Ataque Natural",
        type: "arma",
        img: "icons/svg/sword.svg",
        system: {
          dano: String(atk.dano || "0"),
          tipoDano: Array.isArray(atk.tipoDano) ? atk.tipoDano : [],
          fn: 0,
          alcance: atk.alcance || "CaC",
          propriedades: atk.extra ? [atk.extra] : [],
          equipado: true,
          efeitos: [],
          peso: 0,
          quantidade: 1,
          custo: 0,
          description: `<p><strong>${atk.nome}:</strong> Dano ${danoStr}. ${bonusNote}${extraNote}</p>`,
        },
        flags: {
          "mighty-blade": {
            slug: atkSlug,
            bonusAtaque: atk.bonusExtra ?? null,
            ataqueNatural: true,
          },
        },
      });
    }

    for (const hab of (m.habilidades || [])) {
      itemIdx++;
      const habNome = cleanObsidianWikilinks(hab.nome || "");
      if (!habNome) continue;
      const habSlug = slugify(`${slug}-hab-${habNome}-${itemIdx}`);
      const habId = deterministicId("bestiario-item", habSlug);
      const canon = habLookup.get(norm(habNome));

      const rawDesc = String(hab.descricao || "").trim();
      const isPlaceholder = !rawDesc || /^Habilidade natural .* da criatura\.?$/i.test(rawDesc);
      const finalDesc = (!isPlaceholder ? mdToHtml(rawDesc) : (canon?.system?.description || `<p>Habilidade natural <strong>${habNome}</strong>.</p>`));

      const isMagia = hab.categoria === "Magia" || canon?.type === "magia";
      const tipoLower = String(hab.tipo || canon?.system?.tipo || "suporte").toLowerCase();
      let tipoFoundry = "suporte";
      if (tipoLower.includes("reacao") || tipoLower.includes("reação")) tipoFoundry = "reacao";
      else if (tipoLower.includes("acao") || tipoLower.includes("ação")) tipoFoundry = "acao";

      const custo = Number(hab.mana ?? canon?.system?.custo ?? 0) || 0;

      if (isMagia) {
        embeddedItems.push({
          _id: habId,
          name: habNome,
          type: "magia",
          img: canon?.img || "icons/magic/symbols/rune-sigil-horned-blue.webp",
          system: {
            tipo: tipoFoundry,
            fonte: canon?.system?.fonte || "arcana",
            custo,
            custoVariavel: !!canon?.system?.custoVariavel,
            dificuldade: Number(canon?.system?.dificuldade) || 0,
            dificuldadeTexto: canon?.system?.dificuldadeTexto || "",
            circulo: Number(canon?.system?.circulo) || 1,
            nivel: canon?.system?.nivel || "Nv1",
            requisitos: hab.requisito || canon?.system?.requisitos || "",
            acesso: [],
            tipoAcesso: "Monstro",
            fonteLivro: fonte,
            exclusivoCom: [],
            description: finalDesc,
          },
          flags: { "mighty-blade": { slug: slugify(habNome) } },
        });
      } else {
        const catLower = String(hab.categoria || canon?.system?.categoria || "caracteristica").toLowerCase();
        let catFoundry = "caracteristica";
        if (catLower.includes("tecnica") || catLower.includes("técnica")) catFoundry = "tecnica";
        else if (catLower.includes("especial")) catFoundry = "especial";

        embeddedItems.push({
          _id: habId,
          name: habNome,
          type: "habilidade",
          img: canon?.img || "icons/svg/aura.svg",
          system: {
            tipo: tipoFoundry,
            categoria: catFoundry,
            custo,
            custoVariavel: !!canon?.system?.custoVariavel,
            dificuldade: Number(canon?.system?.dificuldade) || 0,
            dificuldadeTexto: canon?.system?.dificuldadeTexto || "",
            requisitos: hab.requisito || canon?.system?.requisitos || "",
            acesso: [],
            tipoAcesso: "Monstro",
            nivel: canon?.system?.nivel || "Nv1",
            fonteLivro: fonte,
            exclusivoCom: [],
            bonusAtributo: { atributo: "", valor: 0 },
            efeitos: canon?.system?.efeitos || [],
            description: finalDesc,
          },
          flags: { "mighty-blade": { slug: slugify(habNome) } },
        });
      }
    }

    const tamLower = String(tamanho).toLowerCase();
    const tokenSize = tamLower.includes("colossal") ? 3 : tamLower.includes("grande") ? 2 : 1;
    const img = resolveMonsterImg(m.categoria, m.subcategoria);

    return {
      _id: actorId,
      name: m.nome,
      type: "npc",
      img,
      system: {
        attributes: {
          forca: { value: forca },
          agilidade: { value: agilidade },
          inteligencia: { value: inteligencia },
          vontade: { value: vontade },
        },
        resources: {
          vida: { value: pv, max: pv },
          mana: { value: pm, max: pm },
        },
        details: {
          tipo: tipoDisplay,
          categoria: m.categoria || "Besta",
          subcategoria: m.subcategoria || "",
          tamanho,
          nivel: Number(m.ameaca) || 0,
          ameacaNaoInformada: !!m.ameacaNaoInformada,
          rd,
          esquivaVoo,
          habitat,
          espolio,
          fonte,
          origem,
          propriedades: props,
          descricao: descricaoTexto,
          aflicoes: [],
        },
        defesasBonus: {
          bloqueio: blqBonus,
          esquiva: esqBonus,
          determinacao: detBonus,
        },
        movimentacaoOverride: {
          deslocamento,
          corrida,
          iniciativa,
        },
        biography: mdToHtml(descricaoTexto),
      },
      prototypeToken: {
        name: m.nome,
        displayName: 20,
        actorLink: false,
        width: tokenSize,
        height: tokenSize,
        texture: { src: img },
        disposition: -1,
        displayBars: 20,
        bar1: { attribute: "resources.vida" },
        bar2: { attribute: "resources.mana" },
      },
      items: embeddedItems,
      flags: {
        "mighty-blade": {
          slug,
          siteId: m.id || slug,
          categoria: m.categoria || "Besta",
          subcategoria: m.subcategoria || "",
          ameaca: Number(m.ameaca) || 0,
          origem,
        },
      },
    };
  });
}

async function run() {
  console.log("=== EXPORTADOR DE CONTEÚDO CANÔNICO MIGHTY BLADE 3e ===");

  const racasList = Object.values(RACAS);
  const canonicalRacas = racasList.map(buildRaceItem);
  console.log("✓ Raças processadas: " + canonicalRacas.length);

  const classesList = Object.values(CLASSES);
  const canonicalClasses = classesList.map(buildClassItem);
  console.log("✓ Classes processadas: " + canonicalClasses.length);

  const caminhosList = Object.values(CAMINHOS);
  const canonicalCaminhos = caminhosList.map(buildCaminhoItem);
  console.log("✓ Caminhos processados: " + canonicalCaminhos.length);

  const orgsList = Object.values(ORGANIZACOES);
  const canonicalOrganizacoes = orgsList.map(buildOrganizacaoItem);
  console.log("✓ Organizações processadas: " + canonicalOrganizacoes.length);

  const habsList = loadObsidianHabilidades();
  const canonicalHabilidades = [];
  const canonicalMagias = [];

  for (const hab of habsList) {
    const res = buildAbilityOrSpellItem(hab);
    if (res.isMagia) {
      canonicalMagias.push(res.data);
    } else {
      canonicalHabilidades.push(res.data);
    }
  }
  canonicalHabilidades.push(...buildDraconicSubFeatures());
  console.log("✓ Habilidades processadas do Obsidian SSOT (incluindo sub-features dracônicas): " + canonicalHabilidades.length);
  console.log("✓ Magias processadas do Obsidian SSOT: " + canonicalMagias.length);

  const equipList = Object.values(EQUIPAMENTOS);
  const canonicalEquipamentos = equipList.map(buildEquipmentItem);
  console.log("✓ Equipamentos processados: " + canonicalEquipamentos.length);

  const canonicalBestiario = buildBestiarioActors(canonicalHabilidades, canonicalMagias);
  console.log("✓ Bestiário (Monstros & Criaturas) processados (Site + Obsidian): " + canonicalBestiario.length);

  const canonicalDiarios = [
    buildMasterRacasJournal(racasList),
    ...racasList.map(buildJournalEntryForRace),
    ...classesList.map(buildJournalEntryForClass),
    ...caminhosList.map(buildJournalEntryForCaminho),
    ...orgsList.map(buildJournalEntryForOrg),
  ];
  console.log("✓ Diários (JournalEntry) processados: " + canonicalDiarios.length);

  const packsMap = {
    racas: canonicalRacas,
    classes: canonicalClasses,
    caminhos: canonicalCaminhos,
    organizacoes: canonicalOrganizacoes,
    habilidades: canonicalHabilidades,
    magias: canonicalMagias,
    equipamentos: canonicalEquipamentos,
    bestiario: canonicalBestiario,
    diarios: canonicalDiarios,
  };

  // Garante _id e _key padronizados em todos os itens, atores e diários
  for (const [packName, items] of Object.entries(packsMap)) {
    for (const item of items) {
      const itemSlug = item.flags?.["mighty-blade"]?.slug || slugify(item.name || item.id || "");
      if (!item._id) {
        item._id = deterministicId(packName, itemSlug);
      }
      if (!item._key) {
        if (packName === "diarios") item._key = `!journal!${item._id}`;
        else if (packName === "bestiario") item._key = `!actors!${item._id}`;
        else item._key = `!items!${item._id}`;
      }
      if (Array.isArray(item.pages)) {
        for (const page of item.pages) {
          if (!page._id) {
            page._id = deterministicId("page", slugify(page.name || ""));
          }
          if (!page._key) {
            page._key = `!journal.pages!${item._id}.${page._id}`;
          }
        }
      }
      if (packName === "bestiario" && Array.isArray(item.items)) {
        for (const emb of item.items) {
          if (!emb._id) {
            emb._id = deterministicId("bestiario-item", slugify(`${item._id}-${emb.name || ""}`));
          }
          if (!emb._key) {
            emb._key = `!actors.items!${item._id}.${emb._id}`;
          }
        }
      }
    }
  }

  const dataOutputDir = path.join(FOUNDRY_DIR, "module", "data");
  if (!fs.existsSync(dataOutputDir)) fs.mkdirSync(dataOutputDir, { recursive: true });

  const totalItems =
    canonicalRacas.length +
    canonicalClasses.length +
    canonicalCaminhos.length +
    canonicalOrganizacoes.length +
    canonicalHabilidades.length +
    canonicalMagias.length +
    canonicalEquipamentos.length;

  const canonicalHabilidadesGeraisIds = canonicalHabilidades
    .filter((h) => {
      const acesso = Array.isArray(h.system?.acesso) ? h.system.acesso : [];
      return acesso.some((a) => String(a).trim().toLowerCase() === "geral");
    })
    .map((h) => h.flags?.["mighty-blade"]?.slug || slugify(h.name || ""))
    .filter(Boolean);

  const canonicalHabilidadesPorNivel = {};
  let habAcumulada = 3; // Nível 1 = 3
  for (let n = 1; n <= 20; n++) {
    if (n > 1 && beneficiosDoNivel(n).habilidade) {
      habAcumulada++;
    }
    canonicalHabilidadesPorNivel[n] = habAcumulada;
  }

  const mjsContent = '/**\n' +
    ' * CANONICAL CONTENT PACK DATA\n' +
    ' * Gerado automaticamente a partir de @mighty-blade/rules-core.\n' +
    ' * Total de itens: ' + totalItems + ' | Diários: ' + canonicalDiarios.length + '\n' +
    ' */\n\n' +
    'export const CANONICAL_RACAS = ' + JSON.stringify(canonicalRacas, null, 2) + ';\n\n' +
    'export const CANONICAL_CLASSES = ' + JSON.stringify(canonicalClasses, null, 2) + ';\n\n' +
    'export const CANONICAL_CAMINHOS = ' + JSON.stringify(canonicalCaminhos, null, 2) + ';\n\n' +
    'export const CANONICAL_ORGANIZACOES = ' + JSON.stringify(canonicalOrganizacoes, null, 2) + ';\n\n' +
    'export const CANONICAL_HABILIDADES = ' + JSON.stringify(canonicalHabilidades, null, 2) + ';\n\n' +
    'export const CANONICAL_MAGIAS = ' + JSON.stringify(canonicalMagias, null, 2) + ';\n\n' +
    'export const CANONICAL_EQUIPAMENTOS = ' + JSON.stringify(canonicalEquipamentos, null, 2) + ';\n\n' +
    'export const CANONICAL_BESTIARIO = ' + JSON.stringify(canonicalBestiario, null, 2) + ';\n\n' +
    'export const CANONICAL_DIARIOS = ' + JSON.stringify(canonicalDiarios, null, 2) + ';\n\n' +
    'export const CANONICAL_HABILIDADES_GERAIS_IDS = ' + JSON.stringify(canonicalHabilidadesGeraisIds, null, 2) + ';\n\n' +
    'export const CANONICAL_HABILIDADES_POR_NIVEL = ' + JSON.stringify(canonicalHabilidadesPorNivel, null, 2) + ';\n\n' +
    'export const CANONICAL_ALIASES_HABILIDADES = ' + JSON.stringify(ALIASES_HABILIDADES, null, 2) + ';\n\n' +
    'export const CANONICAL_HABILIDADES_RETIRADAS = ' + JSON.stringify(HABILIDADES_RETIRADAS, null, 2) + ';\n\n' +
    'export const CANONICAL_ANTECEDENTES = ' + JSON.stringify(Object.values(ANTECEDENTES || {}), null, 2) + ';\n\n' +
    'export const CANONICAL_ALIASES_EQUIPAMENTOS = ' + JSON.stringify(ALIASES_EQUIPAMENTOS || {}, null, 2) + ';\n\n' +
    '// Contrato v1.2 (Fase 4): para onde vai cada campo da ficha do site. Cópia de rules-core/src/schema/contrato-foundry.ts\n' +
    'export const CANONICAL_CONTRATO_SITE = ' + JSON.stringify(DESTINO_CAMPOS_FICHA || {}, null, 2) + ';\n\n' +
    '// Movimento por condição (Fase 4): Guia Básico e Manual do Combatente. Cópia de rules-core tabelaDeMovimentoPorCondicao\n' +
    'export const CANONICAL_CONDICOES_MOVIMENTO = ' + JSON.stringify({ gb: tabelaDeMovimentoPorCondicao({ usarManualDoCombatente: false }), mc: tabelaDeMovimentoPorCondicao({ usarManualDoCombatente: true }) }, null, 2) + ';\n';

  const mjsPath = path.join(dataOutputDir, "canonical-packs-data.mjs");
  fs.writeFileSync(mjsPath, mjsContent, "utf-8");
  console.log("\n🎉 Arquivo ES Module gerado com sucesso: " + mjsPath);

  const { execSync } = require("child_process");

  for (const [packName, items] of Object.entries(packsMap)) {
    const packSrcDir = path.join(FOUNDRY_DIR, "packs", packName + "_src");
    if (fs.existsSync(packSrcDir)) fs.rmSync(packSrcDir, { recursive: true, force: true });
    fs.mkdirSync(packSrcDir, { recursive: true });

    for (const item of items) {
      const itemSlug = item.flags?.["mighty-blade"]?.slug || slugify(item.name || item.id || "");
      const safeName = (item.name || itemSlug).normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-zA-Z0-9_-]/g, "_");
      const itemPath = path.join(packSrcDir, `${safeName}_${item._id}.json`);
      fs.writeFileSync(itemPath, JSON.stringify(item, null, 2), "utf-8");
    }
    console.log("📁 Exportados " + items.length + " itens para packs/" + packName + "_src");

    try {
      console.log("📦 Empacotando LevelDB para packs/" + packName + "...");
      execSync(`node "./node_modules/@foundryvtt/foundryvtt-cli/fvtt.mjs" package pack -n ${packName} --in packs/${packName}_src --out packs`, {
        cwd: FOUNDRY_DIR,
        stdio: "inherit",
      });
      console.log("✅ Compêndio " + packName + " empacotado com sucesso!");
    } catch (e) {
      console.error("⚠️ Erro ao empacotar " + packName + ":", e.message);
    }
  }

  console.log("\n✅ SUCESSO: Todos os " + totalItems + " itens e " + canonicalDiarios.length + " diários canônicos foram compilados e empacotados no LevelDB!");
}

run().catch((err) => {
  console.error("❌ Erro fatal na exportação:", err);
  process.exit(1);
});
