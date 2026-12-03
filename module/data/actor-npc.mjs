export default class MightyBladeNpcData extends foundry.abstract.TypeDataModel {

  static defineSchema() {
    const { SchemaField, NumberField, StringField, ArrayField, BooleanField } = foundry.data.fields;
    const int    = (initial = 0, min = 0) => ({ required: true, nullable: false, integer: true, initial, min });
    const num    = (initial = 0, min = 0) => ({ required: true, nullable: false, integer: false, initial, min });
    const signed = (initial = 0)          => ({ required: true, nullable: false, integer: true, initial });

    return {
      // Atributos do NPC: valor direto (sem raça/classe).
      attributes: new SchemaField({
        forca:        new SchemaField({ value: new NumberField(int()) }),
        agilidade:    new SchemaField({ value: new NumberField(int()) }),
        inteligencia: new SchemaField({ value: new NumberField(int()) }),
        vontade:      new SchemaField({ value: new NumberField(int()) }),
      }),

      // PV/PM nos MESMOS caminhos do personagem (as barras de token apontam pra cá).
      resources: new SchemaField({
        vida: new SchemaField({ value: new NumberField(int(10)), max: new NumberField(int(10)) }),
        mana: new SchemaField({ value: new NumberField(int(0)),  max: new NumberField(int(0)) }),
      }),

      details: new SchemaField({
        tipo:               new StringField({ initial: "", blank: true }), // ex.: Besta (Mamífero), Morto-Vivo
        categoria:          new StringField({ initial: "", blank: true }), // ex.: Besta, Demonio, MortoVivo
        subcategoria:       new StringField({ initial: "", blank: true }), // ex.: Mamifero, Aracnideo
        tamanho:            new StringField({ initial: "", blank: true }), // Miúdo, Pequeno, Médio, Grande, Colossal
        nivel:              new NumberField({ required: true, nullable: false, integer: true, initial: 1, min: 0 }),
        ameacaNaoInformada: new BooleanField({ initial: false }),
        rd:                 new NumberField(int(0)),
        esquivaVoo:         new NumberField(int(0)),
        habitat:            new StringField({ initial: "", blank: true }),
        espolio:            new StringField({ initial: "", blank: true }),
        fonte:              new StringField({ initial: "", blank: true }),
        origem:             new StringField({ initial: "", blank: true }),
        propriedades:       new ArrayField(new StringField({ initial: "" })),
        descricao:          new StringField({ initial: "", blank: true }),
        aflicoes:           new ArrayField(new SchemaField({
          id:      new StringField({ required: true }),
          nome:    new StringField({ initial: "" }),
          efeito:  new StringField({ initial: "" }),
          duracao: new StringField({ initial: "" })
        })),
      }),

      // Ajustes manuais de defesa (stat blocks de monstros podem ter bônus/penalidade).
      defesasBonus: new SchemaField({
        bloqueio:     new NumberField(signed()),
        esquiva:      new NumberField(signed()),
        determinacao: new NumberField(signed()),
      }),

      // Overrides opcionais vindos do stat block canônico (0 / "" = calcula pela fórmula).
      movimentacaoOverride: new SchemaField({
        deslocamento: new NumberField(num(0)),
        corrida:      new NumberField(num(0)),
        iniciativa:   new StringField({ initial: "", blank: true }),
      }),

      biography: new StringField({ initial: "", blank: true }),
    };
  }

  prepareDerivedData() {
    const a = this.attributes;
    const b = this.defesasBonus;
    const mov = this.movimentacaoOverride || {};

    this.defesas = {
      bloqueio:     { value: Math.max(0, 5 + a.forca.value     + b.bloqueio) },
      esquiva:      { value: Math.max(0, 5 + a.agilidade.value + b.esquiva) },
      determinacao: { value: Math.max(0, 8 + a.vontade.value   + b.determinacao) },
    };

    const deslFormula = Math.floor(a.agilidade.value / 2) + 5; // GB p.19: ⌊AGI/2⌋ + 5
    const deslocamento = mov.deslocamento > 0 ? mov.deslocamento : deslFormula;
    const corrida = mov.corrida > 0 ? mov.corrida : deslocamento * 4;

    let initVal = Math.min(a.agilidade.value, a.inteligencia.value);
    if (mov.iniciativa) {
      const m = String(mov.iniciativa).match(/([+-]?\d+)\s*$/);
      if (m) initVal = Number(m[1]);
    }

    this.subattributes = {
      iniciativa:   { value: initVal, texto: mov.iniciativa || `2d6 +${initVal}` },
      deslocamento: { value: deslocamento },
      corrida:      { value: corrida },
    };
  }
}
