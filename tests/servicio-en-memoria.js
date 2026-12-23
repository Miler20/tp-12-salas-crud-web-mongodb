// Doble del servicio MongoDB: permite probar las rutas sin tocar la base real.
function crearServicioEnMemoria() {
  const reservas = new Map();
  const llamadas = [];
  let siguiente = 1;

  function validarId(id) {
    if (!/^[0-9a-f]{24}$/i.test(id)) {
      const error = new Error("ID inválido");
      error.codigo = "ID_INVALIDO";
      throw error;
    }
  }

  async function buscarReservaPorId(id) {
    validarId(id);
    const reserva = reservas.get(id);
    return reserva ? { ...reserva } : null;
  }

  async function guardar(nombre, id, datos) {
    llamadas.push({ nombre, datos });
    const actual = await buscarReservaPorId(id);
    if (!actual) return null;
    reservas.set(id, { ...actual, ...datos });
    return buscarReservaPorId(id);
  }

  return {
    llamadas,
    buscarReservaPorId,
    listarReservas: async () => [...reservas.values()],
    contarReservas: async () => reservas.size,
    consultar: async (sala, orden, pagina, limite) => {
      const datos = [...reservas.values()].filter(
        (reserva) => !sala || reserva.sala === sala.trim(),
      );
      const salto = (pagina - 1) * limite;
      return {
        datos: datos.slice(salto, salto + limite),
        pagina,
        limite,
        total: datos.length,
        paginas: Math.ceil(datos.length / limite),
      };
    },
    crearReserva: async (datos) => {
      const id = String(siguiente++).padStart(24, "0");
      reservas.set(id, { id, ...datos, estado: "pendiente" });
      return buscarReservaPorId(id);
    },
    reemplazarReserva: (id, datos) => guardar("reemplazar", id, datos),
    modificarReserva: (id, datos) => guardar("modificar", id, datos),
    eliminarReserva: async (id) => {
      const reserva = await buscarReservaPorId(id);
      reservas.delete(id);
      return reserva;
    },
  };
}

module.exports = { crearServicioEnMemoria };
