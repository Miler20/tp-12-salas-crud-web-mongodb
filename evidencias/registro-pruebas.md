# Evidencias del TP 12

Registro del 23/12/2026 contra MongoDB Atlas, base `reservas_salas_u12`. Todos los datos son ficticios.

## 1. Pruebas HTTP

Salida de `node scripts/probar-tp12.js`. Incluye el JSON anterior y posterior del mismo ID, los 400 con el documento intacto, el GET de confirmación sin borrado, el 303 con GET posterior 404 y el DELETE por API.

```text
## Datos
- POST /api/reservas [{"estudiante":"Ana Ejemplo","email":"ana@example.com","sala":"Sala Norte","fecha":"2026-11-11","turno":"Mañana","personas":2}] -> 201 (Location: /api/reservas/6b2b58b56b0ea6b9540ade11)
- POST /api/reservas [{"estudiante":"Bruno Ejemplo","email":"bruno@example.com","sala":"Sala Sur","fecha":"2026-11-11","turno":"Tarde","personas":3}] -> 201 (Location: /api/reservas/6b2b58b56b0ea6b9540ade15)
- PATCH /api/reservas/6b2b58b56b0ea6b9540ade11 [{"estado":"pendiente"}] -> 200

## Cambio parcial API
- GET /api/reservas/6b2b58b56b0ea6b9540ade11 -> 200
  Antes:   {"id":"6b2b58b56b0ea6b9540ade11","estudiante":"Ana Ejemplo","email":"ana@example.com","sala":"Sala Norte","fecha":"2026-11-11","turno":"Mañana","personas":2,"estado":"pendiente"}
- PATCH /api/reservas/6b2b58b56b0ea6b9540ade11 [{"estado":"confirmada"}] -> 200
- GET /api/reservas/6b2b58b56b0ea6b9540ade11 -> 200
  Después: {"id":"6b2b58b56b0ea6b9540ade11","estudiante":"Ana Ejemplo","email":"ana@example.com","sala":"Sala Norte","fecha":"2026-11-11","turno":"Mañana","personas":2,"estado":"confirmada"}
  Mismo ID y seis campos conservados.
- PATCH /api/reservas/6b2b58b56b0ea6b9540ade11 [{}] -> 400
- PATCH /api/reservas/6b2b58b56b0ea6b9540ade11 [{"estado":"inventado"}] -> 400
- GET /api/reservas/6b2b58b56b0ea6b9540ade11 -> 200
  Documento intacto después de los 400.

## Cambio parcial web
- GET /reservas/6b2b58b56b0ea6b9540ade11/estado -> 200
- GET /api/reservas/6b2b58b56b0ea6b9540ade11 -> 200
- POST /reservas/6b2b58b56b0ea6b9540ade11/estado [estado=pendiente] -> 303 (Location: /reservas/6b2b58b56b0ea6b9540ade11)
- GET /api/reservas/6b2b58b56b0ea6b9540ade11 -> 200
  Mismo ID y seis campos conservados.
- POST /reservas/6b2b58b56b0ea6b9540ade11/estado [estado=inventado] -> 400
- POST /reservas/6b2b58b56b0ea6b9540ade11/estado -> 400
- POST /reservas/6b2b58b56b0ea6b9540ade11/estado [estado=confirmada&personas=5] -> 400
- POST /reservas/6b2b58b56b0ea6b9540ade11/estado [estado=confirmada&estado=pendiente] -> 400
- GET /api/reservas/6b2b58b56b0ea6b9540ade11 -> 200
  Documento intacto después de los 400.
- POST /reservas/6b2b58b56b0ea6b9540ade11/estado [estado=confirmada] -> 303 (Location: /reservas/6b2b58b56b0ea6b9540ade11)

## Eliminación web
- GET /reservas/6b2b58b56b0ea6b9540ade15/eliminar -> 200
- GET /api/reservas/6b2b58b56b0ea6b9540ade15 -> 200
- POST /reservas/6b2b58b56b0ea6b9540ade15/eliminar -> 400
- POST /reservas/6b2b58b56b0ea6b9540ade15/eliminar [confirmar=no] -> 400
- POST /reservas/6b2b58b56b0ea6b9540ade15/eliminar [confirmar=si&otro=1] -> 400
- GET /api/reservas/6b2b58b56b0ea6b9540ade15 -> 200
- POST /reservas/6b2b58b56b0ea6b9540ade15/eliminar [confirmar=si] -> 303 (Location: /reservas)
- GET /api/reservas/6b2b58b56b0ea6b9540ade15 -> 404
- POST /reservas/6b2b58b56b0ea6b9540ade15/eliminar [confirmar=si] -> 404
- GET /api/reservas/6b2b58b56b0ea6b9540ade11 -> 200

## Eliminación API y formulario abierto
- POST /api/reservas [{"estudiante":"Descartable Ejemplo","email":"descartable@example.com","sala":"Sala Sur","fecha":"2026-11-11","turno":"Tarde","personas":3}] -> 201 (Location: /api/reservas/6b2b58b76b0ea6b9540ade2e)
- GET /reservas/6b2b58b76b0ea6b9540ade2e/estado -> 200
- DELETE /api/reservas/6b2b58b76b0ea6b9540ade2e -> 204
- DELETE /api/reservas/6b2b58b76b0ea6b9540ade2e -> 404
- POST /reservas/6b2b58b76b0ea6b9540ade2e/estado [estado=confirmada] -> 404
- GET /api/reservas/6b2b58b76b0ea6b9540ade2e -> 404

## Identificadores
- GET /reservas/abc/estado -> 400
- GET /reservas/abc/eliminar -> 400

Todo correcto. Reiniciá el servidor y ejecutá:
node scripts/probar-tp12.js 6b2b58b56b0ea6b9540ade11
```

## 2. Después de reiniciar el servidor

Se detuvo el proceso, se inició otro con la misma base y se ejecutó `node scripts/probar-tp12.js ID_ANA`.

```text
## Después de reiniciar
- GET /api/reservas/6b2b58b56b0ea6b9540ade11 -> 200
  El cambio de estado persiste.
- GET /reservas -> 200
- GET /reservas/6b2b58b56b0ea6b9540ade11/editar -> 200
- POST /reservas/6b2b58b56b0ea6b9540ade11/editar [estudiante=Ana+Ejemplo&email=ana%40example.com&sala=Sala+Norte&fecha=2026-11-11&turno=Ma%C3%B1ana&personas=4&estado=confirmada] -> 303 (Location: /reservas/6b2b58b56b0ea6b9540ade11)
- GET /api/reservas/6b2b58b56b0ea6b9540ade11 -> 200
  Edición completa web operativa.
- PUT /api/reservas/6b2b58b56b0ea6b9540ade11 [{"estudiante":"Ana Ejemplo","email":"ana@example.com","sala":"Sala Norte","fecha":"2026-11-11","turno":"Mañana","personas":2,"estado":"confirmada"}] -> 200
- GET /api/reservas/6b2b58b56b0ea6b9540ade11 -> 200
  PUT operativo; se restauraron los datos.
- GET /api/reservas?sala=Sala%20Norte&orden=personas-asc -> 200

Todo correcto.
```

## 3. Navegador

| Acción | Resultado |
|---|---|
| Cambiar estado de Ana: elegir `pendiente` y pulsar **Cancelar** | Vuelve al detalle. GET por API: sigue `confirmada`. |
| Alta de Carla Ejemplo desde **Nueva reserva** | Aparece en el listado. |
| Abrir **Eliminar** en Carla, recargar y pulsar **Cancelar** | GET por API: 200, sigue existiendo. |
| Abrir **Eliminar** en Carla y confirmar | Vuelve a `/reservas`. GET por API: 404. |
| Reservas restantes | Solo Ana Ejemplo. |
