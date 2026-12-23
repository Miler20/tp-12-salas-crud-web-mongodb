# TP 12 - Cambio parcial y eliminación de reservas

Continuación del TP 11. Se agregan dos pantallas web: una cambia únicamente el **estado** de una reserva y otra la **elimina** después de confirmar. Ambas usan los mismos servicios que PATCH y DELETE de la API: la aplicación no se llama a sí misma por HTTP y los controladores no ejecutan operaciones MongoDB.

## Preparación

Requiere Node.js 22 o superior y una base en MongoDB Atlas Free (base `reservas_salas_u12`, colección `reservas`).

1. Copiar `.env.example` como `.env` y completar `MONGODB_URI` con los datos propios. `.env` está excluido de Git.
2. Ejecutar:

```bash
npm ci
npm run check
node --env-file=.env scripts/comprobar-conexion.js
node --env-file=.env src/index.js
```

3. Abrir `http://localhost:3000/reservas`.

`npm run check` revisa formato, lint y pruebas automáticas. Las pruebas usan un servicio en memoria y no tocan la base.

### Datos de prueba

Si la base está vacía, crear desde **Nueva reserva**:

| Estudiante | Email | Sala | Fecha | Turno | Personas |
|---|---|---|---|---|---:|
| Ana Ejemplo | ana@example.com | Sala Norte | 2026-11-11 | Mañana | 2 |
| Bruno Ejemplo | bruno@example.com | Sala Sur | 2026-11-11 | Tarde | 3 |

El modelo asigna el estado inicial `pendiente`. Bruno se usa para probar la eliminación.

## Rutas web

| Método | Ruta | Resultado |
|---|---|---|
| GET | `/reservas` | Listado con las acciones de cada reserva. |
| GET | `/reservas/nueva` | Formulario de alta. |
| POST | `/reservas` | Crea una reserva. |
| GET | `/reservas/:id` | Detalle. |
| GET / POST | `/reservas/:id/editar` | Edición completa de siete campos (TP 11). |
| GET | `/reservas/:id/estado` | Muestra el estado actual en un select. No escribe. |
| POST | `/reservas/:id/estado` | Cambia el estado. 303 a `/reservas/:id`. |
| GET | `/reservas/:id/eliminar` | Muestra la reserva y pide confirmación. No borra. |
| POST | `/reservas/:id/eliminar` | Elimina. 303 a `/reservas`. |

Después de cambiar el estado se vuelve al **detalle**, para revisar el resultado. Después de eliminar se vuelve al **listado**, porque el detalle ya no existe. **Cancelar** es un enlace al detalle: no envía el formulario.

## Rutas API

| Método | Ruta | Resultado |
|---|---|---|
| GET | `/api/reservas` | Consulta con `sala`, `orden`, `pagina` y `limite`. |
| GET | `/api/reservas/:id` | 200 con la reserva. |
| POST | `/api/reservas` | 201. |
| PUT | `/api/reservas/:id` | Reemplaza los siete campos. 200. |
| PATCH | `/api/reservas/:id` | Cambia `personas` y/o `estado`. 200. |
| DELETE | `/api/reservas/:id` | 204 sin cuerpo. |

## Campos admitidos

| Operación | Campos |
|---|---|
| POST `/reservas/:id/estado` | Solo `estado`: `pendiente` o `confirmada`. |
| POST `/reservas/:id/eliminar` | Solo `confirmar=si`. |
| PATCH `/api/reservas/:id` | `personas` (entero de 1 a 6) y/o `estado`. |
| Edición completa y PUT | `estudiante`, `email`, `sala`, `fecha`, `turno`, `personas` y `estado`. |

Los campos vacíos, repetidos, desconocidos o con valores inventados se rechazan con 400 y el documento queda intacto.

## Diferencia entre POST web y PATCH/DELETE API

Un formulario HTML solo puede enviar GET o POST; por eso la web usa POST con una ruta que nombra la acción. La API recibe el método HTTP que corresponde.

| | Web | API |
|---|---|---|
| Cambio parcial | POST `/reservas/:id/estado` | PATCH `/api/reservas/:id` |
| Eliminación | POST `/reservas/:id/eliminar` | DELETE `/api/reservas/:id` |
| Cuerpo | `x-www-form-urlencoded` | JSON (DELETE no lleva cuerpo) |
| Éxito | 303 a otra página | 200 con JSON, o 204 |
| Error | Página HTML | JSON |
| Servicio compartido | `modificarReserva` / `eliminarReserva` | `modificarReserva` / `eliminarReserva` |

`modificarReserva` recibe solo los campos que cambian y usa `$set`; por eso los otros seis campos y el ID se conservan. En la consigna estos servicios se mencionan como `actualizar` y `eliminar`.

## Respuestas de error

| Caso | Código |
|---|---|
| Entrada inválida | 400. La web vuelve al mismo formulario con una explicación. |
| ID con formato inválido | 400 |
| ID válido inexistente, o eliminación repetida | 404. No se recrea la reserva. |

Si el esquema de Mongoose rechaza el estado (`ValidationError`), el manejador de errores usa el contexto guardado en `res.locals.cambioEstado` para volver a la pantalla de estado. Las ramas de API, edición completa y creación se mantienen.

La confirmación evita borrados accidentales. El campo oculto no autentica ni protege contra CSRF; la autenticación queda fuera de este TP.

## Repetir las pruebas

### Recorrido automático

Con el servidor iniciado, en otra terminal:

```bash
node scripts/probar-tp12.js
```

El script busca o crea a Ana, Bruno y un registro descartable, recorre las pruebas HTTP de la consigna y muestra cada respuesta con el JSON anterior y posterior. **Elimina a Bruno Ejemplo y a Descartable Ejemplo.** Al final indica el comando para comprobar la persistencia: reiniciar el servidor y ejecutar `node scripts/probar-tp12.js ID_ANA`.

### Postman

En los POST web, desactivar *Automatically follow redirects* para ver el 303.

1. GET `/api/reservas/ID_ANA`: 200. Guardar el JSON.
2. PATCH a la misma URL con `{ "estado": "confirmada" }`: 200, mismo ID y seis campos iguales.
3. PATCH con `{}` y con `{ "estado": "inventado" }`: 400.
4. POST `/reservas/ID_ANA/estado`, `x-www-form-urlencoded`, `estado=pendiente`: 303.
5. El mismo POST vacío, con `estado=inventado`, con `personas=5` agregado o con `estado` repetido: 400.
6. GET `/reservas/ID_BRUNO/eliminar`: 200, y la reserva sigue existiendo.
7. POST a esa URL sin filas, con `confirmar=no` o con una fila extra: 400.
8. El mismo POST con `confirmar=si`: 303. GET por API: 404. Repetir el POST: 404.
9. DELETE `/api/reservas/ID_DESCARTABLE`: 204. Repetir: 404.
10. GET `/reservas/abc/estado`: 400.

### Navegador

1. Abrir **Cambiar estado**, elegir otro valor y pulsar **Cancelar**: el estado no cambia.
2. Abrir **Eliminar**, recargar y pulsar **Cancelar**: la reserva sigue existiendo.
3. Reiniciar el servidor y probar alta, listado y edición completa.

## Archivos principales

- `src/controladores/reservas.js`: pantallas y respuestas.
- `src/rutas/reservas.js` y `src/rutas/reservas-api.js`: rutas web y API.
- `src/servicios/reservas-mongo.js`: operaciones MongoDB compartidas.
- `src/middleware/errores.js`: manejo de errores y contexto de formularios.
- `views/reservas/estado.ejs` y `views/reservas/eliminar.ejs`: pantallas nuevas.
- `tests/web-estado-eliminar.test.js`: pruebas de las pantallas nuevas.

## Evidencias

El registro de las pruebas contra Atlas está en [`evidencias/registro-pruebas.md`](evidencias/registro-pruebas.md).
