// Repite por HTTP las pruebas de la consigna contra el servidor ya iniciado.
// Uso: node scripts/probar-tp12.js            (recorrido completo)
//      node scripts/probar-tp12.js ID_ANA     (después de reiniciar)
// Usa registros ficticios: elimina a Bruno Ejemplo y a Descartable Ejemplo.
const assert = require("node:assert/strict");

const base = `http://localhost:${process.env.PORT ?? 3000}`;
const seis = ["estudiante", "email", "sala", "fecha", "turno", "personas"];
const ana = {
  estudiante: "Ana Ejemplo",
  email: "ana@example.com",
  sala: "Sala Norte",
  fecha: "2026-11-11",
  turno: "Mañana",
  personas: 2,
};
const bruno = {
  estudiante: "Bruno Ejemplo",
  email: "bruno@example.com",
  sala: "Sala Sur",
  fecha: "2026-11-11",
  turno: "Tarde",
  personas: 3,
};
const descartable = {
  ...bruno,
  estudiante: "Descartable Ejemplo",
  email: "descartable@example.com",
};

async function pedir(metodo, ruta, esperado, { json, form } = {}) {
  const opciones = { method: metodo, redirect: "manual" };
  if (json) {
    opciones.headers = { "Content-Type": "application/json" };
    opciones.body = JSON.stringify(json);
  }
  if (form !== undefined) opciones.body = new URLSearchParams(form);
  const respuesta = await fetch(base + ruta, opciones);
  const texto = await respuesta.text();
  const cuerpo = json ? JSON.stringify(json) : String(opciones.body ?? "");
  const destino = respuesta.headers.get("location");
  console.log(
    `- ${metodo} ${ruta} ${cuerpo && `[${cuerpo}] `}-> ${respuesta.status}` +
      (destino ? ` (Location: ${destino})` : ""),
  );
  assert.equal(respuesta.status, esperado, `${metodo} ${ruta}`);
  const esJson = respuesta.headers.get("content-type")?.includes("json");
  return { datos: esJson ? JSON.parse(texto) : texto, destino };
}

const api = (id) => `/api/reservas/${id}`;
const leer = async (id) => (await pedir("GET", api(id), 200)).datos;

async function buscarOCrear(datos) {
  for (let pagina = 1; ; pagina += 1) {
    const respuesta = await fetch(
      `${base}/api/reservas?limite=20&pagina=${pagina}`,
    );
    assert.equal(respuesta.status, 200, "consultar reservas");
    const resultado = await respuesta.json();
    const existente = resultado.datos.find((reserva) =>
      seis.every((campo) => reserva[campo] === datos[campo]),
    );
    if (existente) return existente;
    if (pagina >= resultado.paginas) break;
  }
  return (await pedir("POST", "/api/reservas", 201, { json: datos })).datos;
}

function comprobarConservacion(antes, despues, estado) {
  assert.deepEqual(despues, { ...antes, estado });
  console.log("  Mismo ID y seis campos conservados.");
}

async function recorridoCompleto() {
  console.log("\n## Datos");
  const reservaAna = await buscarOCrear(ana);
  const reservaBruno = await buscarOCrear(bruno);
  const { id } = reservaAna;
  await pedir("PATCH", api(id), 200, { json: { estado: "pendiente" } });

  console.log("\n## Cambio parcial API");
  const antes = await leer(id);
  console.log("  Antes:  ", JSON.stringify(antes));
  await pedir("PATCH", api(id), 200, { json: { estado: "confirmada" } });
  let actual = await leer(id);
  console.log("  Después:", JSON.stringify(actual));
  comprobarConservacion(antes, actual, "confirmada");
  await pedir("PATCH", api(id), 400, { json: {} });
  await pedir("PATCH", api(id), 400, { json: { estado: "inventado" } });
  assert.deepEqual(await leer(id), actual);
  console.log("  Documento intacto después de los 400.");

  console.log("\n## Cambio parcial web");
  const estado = `/reservas/${id}/estado`;
  await pedir("GET", estado, 200);
  assert.deepEqual(await leer(id), actual);
  await pedir("POST", estado, 303, { form: "estado=pendiente" });
  actual = await leer(id);
  comprobarConservacion(antes, actual, "pendiente");
  for (const form of [
    "estado=inventado",
    "",
    "estado=confirmada&personas=5",
    "estado=confirmada&estado=pendiente",
  ]) {
    const { datos } = await pedir("POST", estado, 400, { form });
    assert.ok(datos.includes(`action="${estado}"`));
  }
  assert.deepEqual(await leer(id), actual);
  console.log("  Documento intacto después de los 400.");
  await pedir("POST", estado, 303, { form: "estado=confirmada" });

  console.log("\n## Eliminación web");
  const eliminar = `/reservas/${reservaBruno.id}/eliminar`;
  await pedir("GET", eliminar, 200);
  await leer(reservaBruno.id);
  for (const form of ["", "confirmar=no", "confirmar=si&otro=1"]) {
    await pedir("POST", eliminar, 400, { form });
  }
  assert.deepEqual(await leer(reservaBruno.id), reservaBruno);
  const { destino } = await pedir("POST", eliminar, 303, {
    form: "confirmar=si",
  });
  assert.equal(destino, "/reservas");
  await pedir("GET", api(reservaBruno.id), 404);
  await pedir("POST", eliminar, 404, { form: "confirmar=si" });
  await leer(id);

  console.log("\n## Eliminación API y formulario abierto");
  const tercero = await buscarOCrear(descartable);
  await pedir("GET", `/reservas/${tercero.id}/estado`, 200);
  await pedir("DELETE", api(tercero.id), 204);
  await pedir("DELETE", api(tercero.id), 404);
  await pedir("POST", `/reservas/${tercero.id}/estado`, 404, {
    form: "estado=confirmada",
  });
  await pedir("GET", api(tercero.id), 404);

  console.log("\n## Identificadores");
  await pedir("GET", "/reservas/abc/estado", 400);
  await pedir("GET", "/reservas/abc/eliminar", 400);

  console.log("\nTodo correcto. Reiniciá el servidor y ejecutá:");
  console.log(`node scripts/probar-tp12.js ${id}`);
}

async function despuesDeReiniciar(id) {
  console.log("\n## Después de reiniciar");
  const reserva = await leer(id);
  assert.equal(reserva.estado, "confirmada");
  console.log("  El cambio de estado persiste.");

  const listado = await pedir("GET", "/reservas", 200);
  assert.ok(listado.datos.includes(id));
  assert.ok(!listado.datos.includes("Descartable Ejemplo"));

  const { id: _id, ...campos } = reserva;
  const editar = `/reservas/${_id}/editar`;
  await pedir("GET", editar, 200);
  const editados = { ...campos, personas: "4" };
  await pedir("POST", editar, 303, { form: editados });
  assert.equal((await leer(id)).personas, 4);
  console.log("  Edición completa web operativa.");
  await pedir("PUT", api(id), 200, { json: campos });
  assert.deepEqual(await leer(id), reserva);
  console.log("  PUT operativo; se restauraron los datos.");
  await pedir("GET", "/api/reservas?sala=Sala%20Norte&orden=personas-asc", 200);
  console.log("\nTodo correcto.");
}

const idAna = process.argv[2];
(idAna ? despuesDeReiniciar(idAna) : recorridoCompleto()).catch((error) => {
  console.error("\nFALLÓ:", error.message);
  process.exitCode = 1;
});
