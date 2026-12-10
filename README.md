# DD Admin

Panel privado para administrar los catálogos de TokyoRolls y Cheepa. El código del panel, sus plantillas de cartas y el servicio de lectura pública se conservan juntos. Cada componente tiene su propia configuración de alojamiento.

## Dónde editar

- ui/ contiene las pantallas de administración.
- server/ contiene el control de acceso, la persistencia y las versiones de los catálogos.
- storefronts/ contiene las cartas preparadas para conectarse al panel.
- servicio-cartas/ contiene el servicio que entrega el catálogo publicado.

## Probar y compilar

Desde la raíz ejecutá `python3 scripts/packages.py`, luego `node scripts/build.mjs` y por ultimo `node scripts/test.mjs`. La salida del panel queda en dist/. Para generar el servicio ejecutá `bash servicio-cartas/scripts/build.sh`. Los respaldos de datos de producción y las credenciales de los servicios se administran en el alojamiento.
