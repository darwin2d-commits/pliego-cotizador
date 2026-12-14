'use strict';

// Un precio se guarda en centavos, una cantidad en centésimas y una tasa en
// centésimas de punto porcentual. El separador de miles no se admite al editar.
const Cotizador = (() => {
  const maximoFilas = 50;
  const limites = {
    cantidad: [1n, 9_999_999n],
    precio: [0n, 99_999_999n],
    descuento: [0n, 10_000n],
    impuesto: [0n, 10_000n]
  };

  function leer(valor, campo) {
    if (typeof valor !== 'string' || !Object.hasOwn(limites, campo)) {
      throw new TypeError('Se esperaba un campo numérico del formulario.');
    }
    const partes = /^(\d{1,9})(?:[.,](\d{1,2}))?$/.exec(valor.trim());
    if (!partes) throw new RangeError('Usa hasta dos decimales y omite el separador de miles.');
    const numero = BigInt(partes[1]) * 100n + BigInt((partes[2] || '').padEnd(2, '0'));
    const [min, max] = limites[campo];
    if (numero < min || numero > max) {
      throw new RangeError('El valor debe estar entre ' + decimal(min) + ' y ' + decimal(max) + '.');
    }
    return numero;
  }

  function decimal(valor) {
    return (valor / 100n).toString() + ',' + (valor % 100n).toString().padStart(2, '0');
  }

  function dinero(centavos) {
    return '$' + decimal(centavos).replace(/\B(?=(\d{3})+,)/g, '.');
  }

  // Todos los operandos son no negativos. Media unidad se redondea hacia arriba.
  function redondear(numerador, divisor) {
    return (numerador + divisor / 2n) / divisor;
  }

  function importe(fila) {
    return redondear(leer(fila.cantidad, 'cantidad') * leer(fila.precio, 'precio'), 100n);
  }

  function calcular({ filas, descuento, impuesto }) {
    if (!Array.isArray(filas) || filas.length < 1 || filas.length > maximoFilas) {
      throw new RangeError('La cotización debe contener entre 1 y 50 servicios.');
    }
    const importes = filas.map(importe);
    const subtotal = importes.reduce((suma, valor) => suma + valor, 0n);
    const rebaja = redondear(subtotal * leer(descuento, 'descuento'), 10_000n);
    const base = subtotal - rebaja;
    const tributo = redondear(base * leer(impuesto, 'impuesto'), 10_000n);
    return { importes, subtotal, rebaja, tributo, total: base + tributo };
  }

  return { maximoFilas, leer, decimal, dinero, importe, calcular };
})();

if (typeof module !== 'undefined') module.exports = Cotizador;
