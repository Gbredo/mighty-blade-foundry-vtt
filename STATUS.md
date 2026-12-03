# STATUS TÁTICO — mighty-blade-foundry-vtt

- Data/Hora: 2026-12-02 — 20:50
- Branch Ativa: main — Bestiário & Monstros integrado (Obsidian + Site)
- Agente Atual: Antigravity (Windows)

## Estado Atual
- **888/888 testes passando** (`npm test`), incluindo o novo Bloco 39 (`tests/39_bestiario_compendio.test.mjs`).
- **Compêndio Bestiário & Monstros (`mighty-blade.bestiario`, tipo `Actor`):** 187 criaturas únicas (100% do cofre Obsidian + 4 exclusivas do site) empacotadas em LevelDB (`packs/bestiario`) e sincronizáveis via botão **Sincronizar Compêndios**.
- **Schema & Ficha de NPC/Monstro:** `MightyBladeNpcData` e `actor-npc-sheet.hbs` enriquecidos com Tamanho, Ameaça, RD, Corrida, Esquiva em Voo, Habitat, Espólio, Fonte e ataques/habilidades embutidos; dropdown de criação de Ator localizado em `lang/en.json` (`Personagem (PJ)` / `Monstro / Criatura / NPC`).
- **Fase 4 (ida e volta com o site):** mergeada na `main` local (`0a604e2`).
- Packs limpos e sincronizados com LevelDB.

## Próximo Passo Imediato
- Recarregar/abrir o mundo no Foundry VTT v14 para visualizar o compêndio **Bestiário & Monstros** na pasta **Mighty Blade**.
- Push da `main` para origin/main após autorização do Bredo.
- Fase 5 (uso em mesa) e Fase 6 (UX/UI da ficha).
