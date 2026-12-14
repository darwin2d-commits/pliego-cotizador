# Pliego

Cotizador de servicios en dólares para profesionales independientes. Funciona sin conexión y sin instalar paquetes. El primer inicio muestra una propuesta ficticia de diseño para una cafetería.

![Vista de la aplicación con datos de ejemplo](vista.png)

## Uso

1. Descarga el repositorio, extrae los archivos y abre **index.html** en un navegador moderno.
2. Edita el ejemplo o pulsa **Nueva** para comenzar en blanco. Asigna el número de la propuesta, las fechas, el emisor y el cliente.
3. Agrega servicios y ajusta los porcentajes. Escribe decimales con coma o punto, sin separadores de miles. El impuesto comienza en 0 %.
4. Pulsa **Imprimir / PDF** y elige una impresora o la opción de guardar como PDF del navegador. La hoja incluye el desglose, los datos de contacto y las condiciones.

Por ejemplo, en la propuesta inicial los tres servicios suman $1.220,00. El descuento del 10 % resta $122,00. Con impuesto del 0 %, el total es **$1.098,00 USD**.

## Cálculo y límites

- Los importes se calculan en centavos con enteros `BigInt`. Cada línea se redondea al centavo más cercano, con los medios centavos hacia arriba. Se descuenta sobre el subtotal y luego se aplica el impuesto al saldo, redondeando en cada paso.
- Se admiten de 1 a 50 líneas, cantidades de 0,01 a 99.999,99, precios de 0 a 999.999,99 y porcentajes de 0 a 100. Los campos numéricos aceptan hasta dos decimales.
- Solo se conserva un borrador en `localStorage` del navegador, sin cifrado ni sincronización. Su disponibilidad al abrir archivos locales depende del navegador, del modo de privacidad y de la ruta del archivo. Guarda una copia PDF antes de reemplazar el borrador.
- El número de cotización se introduce manualmente. La aplicación genera propuestas comerciales y carece de integración con sistemas de facturación.

## Desarrollo

`index.html` y `estilos.css` definen el formulario y la hoja impresa. `app.js` controla la interfaz, las fechas y el almacenamiento. `calculos.js` contiene la aritmética independiente de la página.

Con Node.js 22 o posterior, ejecuta las pruebas desde esta carpeta.

```sh
node --test
```

Para comprobar la interfaz, modifica un precio, recarga y revisa el borrador. Prueba una fecha de vencimiento anterior a la emisión, corrígela y comprueba la vista de impresión con una descripción larga.
