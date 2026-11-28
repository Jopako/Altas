import assert from 'node:assert/strict';
import test from 'node:test';
import { formatVerticalTransitionInstruction } from './routeInstructions.js';

test('names the connected stair without assuming whether to go up or down', () => {
  assert.equal(
    formatVerticalTransitionInstruction({
      tipo: 'escada',
      destinationStairName: 'Escada Superior',
      destinationBlockName: 'Bloco 2',
    }),
    'Siga pela Escada Superior.'
  );
});

test('keeps the elevator instruction for elevator transitions', () => {
  assert.equal(
    formatVerticalTransitionInstruction({
      tipo: 'elevador',
      destinationStairName: 'Elevador do Bloco 2',
      destinationBlockName: 'Bloco 2',
    }),
    'Pegue o elevador para Bloco 2.'
  );
});
