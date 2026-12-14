'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { calcular, dinero, importe, leer } = require('./calculos');

test('convierte punto o coma a centavos exactos', () => {
  assert.equal(leer(' 19.90 ', 'precio'), 1990n);
  assert.equal(leer('19,9', 'precio'), 1990n);
  assert.equal(dinero(123456789n), '$1.234.567,89');
  assert.equal(dinero(5n), '$0,05');
});

test('reproduce el ejemplo de diseño y empaques', () => {
  const datos = {
    filas: [
      { cantidad: '1', precio: '650,00' },
      { cantidad: '2', precio: '180,00' },
      { cantidad: '6', precio: '35,00' }
    ],
    descuento: '10', impuesto: '0'
  };
  assert.deepEqual(calcular(datos), {
    importes: [65000n, 36000n, 21000n], subtotal: 122000n,
    rebaja: 12200n, tributo: 0n, total: 109800n
  });
});

test('redondea por línea y aplica el impuesto después del descuento', () => {
  const fila = { cantidad: '0,5', precio: '1,01' };
  const resultado = calcular({ filas: [fila, fila], descuento: '25', impuesto: '12,5' });
  assert.deepEqual(resultado, {
    importes: [51n, 51n], subtotal: 102n, rebaja: 26n, tributo: 10n, total: 86n
  });
});

test('descuento completo y servicios sin costo', () => {
  assert.equal(importe({ cantidad: '0,01', precio: '0' }), 0n);
  const filas = [{ cantidad: '1', precio: '0,05' }];
  assert.equal(calcular({ filas, descuento: '100', impuesto: '100' }).total, 0n);
});

test('rechaza datos ambiguos, fuera de rango o incompletos', () => {
  for (const entrada of ['1,000', '1.001', '-1', '1e5', '2,0.1', '', '1000000']) {
    assert.throws(() => leer(entrada, 'precio'), RangeError);
  }
  assert.throws(() => leer('0', 'cantidad'), RangeError);
  assert.throws(() => leer('100.01', 'impuesto'), RangeError);
  assert.throws(() => calcular({ filas: [] }), RangeError);
  assert.throws(() => calcular({ filas: Array(51) }), RangeError);
});

test('conserva la precisión en el máximo permitido', () => {
  const filas = Array(50).fill({ cantidad: '99999,99', precio: '999999,99' });
  const resultado = calcular({ filas, descuento: '0', impuesto: '100' });
  assert.equal(dinero(resultado.total), '$9.999.998.900.000,00');
});
