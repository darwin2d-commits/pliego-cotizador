'use strict';

const porId = id => document.getElementById(id);
const editor = porId('editor');
const filas = porId('filas');
const clave = 'pliego.borrador.v1';
const campos = ['numero', 'emisor', 'cliente', 'contactoEmisor', 'contactoCliente',
  'emision', 'vence', 'notas', 'descuento', 'impuesto'];
const conceptos = ['descripcion', 'cantidad', 'precio'];
const { dinero, decimal, calcular, leer, importe, maximoFilas } = Cotizador;

function fecha(dias) {
  const hoy = new Date();
  hoy.setDate(hoy.getDate() + dias);
  const dos = n => String(n).padStart(2, '0');
  return [hoy.getFullYear(), dos(hoy.getMonth() + 1), dos(hoy.getDate())].join('-');
}

function nueva() {
  return {
    numero: 'COT-001', emisor: '', contactoEmisor: '', cliente: '', contactoCliente: '',
    emision: fecha(0), vence: fecha(15), notas: '', descuento: '0', impuesto: '0',
    filas: [{ descripcion: '', cantidad: '1', precio: '' }]
  };
}

function ejemplo() {
  return {
    ...nueva(), emisor: 'Estudio Nimbo', contactoEmisor: 'hola@nimbo.example',
    cliente: 'Café Ladera', contactoCliente: 'equipo@ladera.example',
    descuento: '10', notas: 'Entrega en 15 días hábiles. Se requiere un anticipo del 50 % para iniciar el proyecto.',
    filas: [
      { descripcion: 'Identidad visual', cantidad: '1', precio: '650,00' },
      { descripcion: 'Diseño de empaques', cantidad: '2', precio: '180,00' },
      { descripcion: 'Plantillas para redes', cantidad: '6', precio: '35,00' }
    ]
  };
}

function borrador() {
  const datos = Object.fromEntries(campos.map(c => [c, editor.elements[c].value]));
  datos.filas = Array.from(filas.children, fila =>
    Object.fromEntries(conceptos.map(c => [c, fila.querySelector('[name=' + c + ']').value])));
  return datos;
}

function estado(texto, error = false) {
  porId('estado').textContent = texto;
  porId('estado').classList.toggle('error', error);
}

function cargar() {
  try {
    const datos = JSON.parse(localStorage.getItem(clave));
    if (!datos) {
      estado('Ejemplo editable');
      return ejemplo();
    }
    if (!campos.every(c => typeof datos[c] === 'string') ||
        !Array.isArray(datos.filas) || !datos.filas.length || datos.filas.length > maximoFilas ||
        !datos.filas.every(f => conceptos.every(c => typeof f[c] === 'string'))) {
      throw new Error('Borrador incompatible');
    }
    estado('Borrador local');
    return datos;
  } catch {
    estado('No se pudo cargar el borrador', true);
    return ejemplo();
  }
}

function agregar(datos) {
  const fila = porId('plantilla').content.firstElementChild.cloneNode(true);
  for (const c of conceptos) fila.querySelector('[name=' + c + ']').value = datos[c];
  filas.append(fila);
  return fila;
}

function mostrar(datos, guardar = false) {
  for (const c of campos) editor.elements[c].value = datos[c];
  filas.replaceChildren();
  datos.filas.forEach(agregar);
  actualizar(guardar);
}

function actualizar(guardar = true) {
  const datos = borrador();
  editor.elements.vence.min = datos.emision || '0001-01-01';
  for (const entrada of editor.querySelectorAll('input')) {
    entrada.setCustomValidity('');
    if (entrada.hasAttribute('data-numerico')) {
      try { leer(entrada.value, entrada.name); }
      catch (error) { entrada.setCustomValidity(error.message); }
    } else if (entrada.required && !entrada.value.trim()) {
      entrada.setCustomValidity('Completa este campo.');
    }
  }
  Array.from(filas.children).forEach((fila, i) => {
    fila.setAttribute('aria-label', 'Servicio ' + (i + 1));
    const quitar = fila.querySelector('button');
    quitar.disabled = datos.filas.length === 1;
    quitar.setAttribute('aria-label', 'Eliminar servicio ' + (i + 1));
    const salida = fila.querySelector('strong');
    try { salida.textContent = dinero(importe(datos.filas[i])); }
    catch { salida.textContent = '—'; }
  });
  porId('agregar').disabled = datos.filas.length >= maximoFilas;
  let resumen;
  try { resumen = calcular(datos); }
  catch { resumen = null; }
  for (const campo of ['subtotal', 'rebaja', 'tributo', 'total']) {
    const signo = campo === 'rebaja' && resumen?.rebaja ? '−' : '';
    porId(campo).textContent = resumen ? signo + dinero(resumen[campo]) : '—';
  }
  porId('total').classList.toggle('largo', porId('total').textContent.length > 11);
  porId('aviso').textContent = !resumen
    ? 'Revisa cantidades, precios y porcentajes. Usa hasta dos decimales, sin separador de miles.'
    : datos.vence < datos.emision ? 'La fecha de vencimiento no puede ser anterior a la emisión.' : '';
  if (guardar) {
    try {
      localStorage.setItem(clave, JSON.stringify(datos));
      estado('Guardado en este navegador');
    } catch {
      estado('No se pudo guardar localmente', true);
    }
  }
}

editor.addEventListener('input', () => actualizar());
editor.addEventListener('submit', evento => evento.preventDefault());
porId('agregar').addEventListener('click', () => {
  if (filas.childElementCount >= maximoFilas) return;
  const fila = agregar({ descripcion: '', cantidad: '1', precio: '' });
  actualizar();
  fila.querySelector('input').focus();
});
filas.addEventListener('click', evento => {
  const boton = evento.target.closest('button');
  if (!boton || filas.childElementCount <= 1) return;
  const fila = boton.closest('.fila');
  const otra = fila.nextElementSibling || fila.previousElementSibling;
  fila.remove();
  actualizar();
  otra.querySelector('input').focus();
});
porId('nueva').addEventListener('click', () => {
  if (!confirm('¿Reemplazar el borrador actual por una cotización en blanco?')) return;
  mostrar(nueva(), true);
  editor.elements.numero.select();
});
porId('ejemplo').addEventListener('click', () => {
  if (confirm('¿Reemplazar el borrador actual por los datos del ejemplo?')) mostrar(ejemplo(), true);
});

// Construir una hoja independiente evita imprimir campos recortados por su ancho.
function prepararImpresion() {
  const hoja = porId('documento');
  hoja.replaceChildren();
  function poner(padre, etiqueta, texto = '') {
    const elemento = document.createElement(etiqueta);
    elemento.textContent = texto;
    padre.append(elemento);
    return elemento;
  }
  if (!editor.checkValidity()) {
    poner(hoja, 'p', 'Cotización incompleta. Revisa los datos del formulario antes de imprimir.');
    return;
  }
  const datos = borrador();
  const totales = calcular(datos);
  const fechaCorta = dia => dia.split('-').reverse().join('/');
  poner(hoja, 'h1', 'Cotización ' + datos.numero);
  poner(hoja, 'p', 'Emitida el ' + fechaCorta(datos.emision) + ' · Válida hasta el ' + fechaCorta(datos.vence));
  const partes = poner(hoja, 'div');
  partes.className = 'partes';
  for (const [titulo, nombre, contacto] of [['Emisor', datos.emisor, datos.contactoEmisor],
                                          ['Cliente', datos.cliente, datos.contactoCliente]]) {
    const grupo = poner(partes, 'div');
    poner(grupo, 'h2', titulo);
    poner(grupo, 'strong', nombre);
    poner(grupo, 'div', contacto);
  }
  const tabla = poner(hoja, 'table');
  const cabecera = poner(poner(tabla, 'thead'), 'tr');
  for (const texto of ['Servicio', 'Cantidad', 'Precio unit.', 'Importe']) poner(cabecera, 'th', texto);
  const cuerpo = poner(tabla, 'tbody');
  datos.filas.forEach((fila, i) => {
    const renglon = poner(cuerpo, 'tr');
    const cantidad = decimal(leer(fila.cantidad, 'cantidad')).replace(/,00$/, '');
    for (const texto of [fila.descripcion, cantidad, dinero(leer(fila.precio, 'precio')), dinero(totales.importes[i])]) {
      poner(renglon, 'td', texto);
    }
  });
  const lista = poner(hoja, 'dl');
  for (const [nombre, valor] of [
    ['Subtotal', dinero(totales.subtotal)],
    ['Descuento (' + datos.descuento + ' %)', (totales.rebaja ? '−' : '') + dinero(totales.rebaja)],
    ['Impuesto (' + datos.impuesto + ' %)', dinero(totales.tributo)],
    ['Total en USD', dinero(totales.total)]
  ]) {
    const linea = poner(lista, 'div');
    poner(linea, 'dt', nombre);
    poner(linea, 'dd', valor);
  }
  if (datos.notas.trim()) {
    poner(hoja, 'h2', 'Notas y condiciones');
    poner(hoja, 'p', datos.notas);
  }
}

window.addEventListener('beforeprint', prepararImpresion);
porId('imprimir').addEventListener('click', () => {
  if (editor.reportValidity()) {
    prepararImpresion();
    window.print();
  }
});
mostrar(cargar());
