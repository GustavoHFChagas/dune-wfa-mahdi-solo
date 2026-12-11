import { describe, expect, it } from 'vitest';
import {
  SPECIAL_RULES_CATALOG,
  WIZARD_ENTRY_NODES,
  WIZARD_NODES,
  getWizardEntryNode,
} from './wizard_engine';

describe('wizard_engine (Integridade dos Fluxogramas Mahdi)', () => {
  it('possui todos os nós de entrada válidos e todas as transições apontam para nós existentes', () => {
    for (const entryId of Object.values(WIZARD_ENTRY_NODES)) {
      expect(WIZARD_NODES[entryId]).toBeDefined();
    }

    for (const node of Object.values(WIZARD_NODES)) {
      if (!node.isTerminal) {
        expect(node.options && node.options.length > 0).toBe(true);
      }
      for (const option of node.options ?? []) {
        expect(WIZARD_NODES[option.nextNodeId]).toBeDefined();
      }
    }
  });

  it('inicia corretamente o fluxo de Leadership/Strategy em A1', () => {
    const start = getWizardEntryNode('A_LEADERSHIP_STRATEGY');
    expect(start.id).toBe('a1-start');
    expect(start.badge).toContain('A1');
  });

  it('expõe o catálogo de Regras Especiais cobrindo BG Tokens, Landsraad Ban e Truthtrance', () => {
    const ids = SPECIAL_RULES_CATALOG.map((r) => r.id);
    expect(ids).toContain('bg-tokens');
    expect(ids).toContain('landsraad-ban');
    expect(ids).toContain('truthtrance-card');
    expect(ids).toContain('hawat-scheming-card');
  });
});
