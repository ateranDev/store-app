import test from 'node:test';
import assert from 'node:assert/strict';
import { aCentavos, aPesos, parseMonto, esIdValido, esFechaValida } from './validators.js';

test('aCentavos elimina el residuo de coma flotante del caso reportado', () => {
  assert.equal(aCentavos(30.299999999999997), 3030);
  assert.equal(aCentavos('20.20'), 2020);
  assert.equal(aPesos(3030), 30.3);
});

test('parseMonto acepta montos válidos y rechaza inválidos', () => {
  assert.equal(parseMonto('10.10'), 10.1);
  assert.equal(parseMonto(0.1), 0.1);
  assert.equal(parseMonto('10.001'), null);
  assert.equal(parseMonto(0), null);
  assert.equal(parseMonto(-5), null);
  assert.equal(parseMonto('abc'), null);
  assert.equal(parseMonto(undefined), null);
});

test('esIdValido valida claves primarias', () => {
  assert.equal(esIdValido('5'), true);
  assert.equal(esIdValido(1), true);
  assert.equal(esIdValido('abc'), false);
  assert.equal(esIdValido(0), false);
  assert.equal(esIdValido(1.5), false);
});

test('esFechaValida rechaza fechas imposibles y acepta la opcional', () => {
  assert.equal(esFechaValida('2026-02-28'), true);
  assert.equal(esFechaValida('2026-02-30'), false);
  assert.equal(esFechaValida('26-02-28'), false);
  assert.equal(esFechaValida(undefined), true);
});

test('un pago total cierra TODAS las deudas en 0 (no deja saldo fantasma)', () => {
  const deudas = ['10.10', '20.20'];
  const totalCentavos = deudas.reduce((acc, d) => acc + aCentavos(d), 0);
  const pagoCentavos = aCentavos(30.299999999999997);

  assert.equal(totalCentavos, 3030);
  assert.equal(pagoCentavos, totalCentavos);

  let restante = pagoCentavos;
  const estados = deudas.map((saldo) => {
    const abono = Math.min(restante, aCentavos(saldo));
    restante -= abono;
    return aCentavos(saldo) - abono === 0 ? 'pagada' : 'pendiente';
  });

  assert.deepEqual(estados, ['pagada', 'pagada']);
  assert.equal(restante, 0);
});
