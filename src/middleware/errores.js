function crearManejadorErrores() {
  return function manejarErrores(error, req, res, next) {
    if (res.headersSent) return next(error);
    const esValidacion =
      error.name === "ValidationError" || error.name === "CastError";
    const esEntrada =
      esValidacion ||
      error.codigo === "ID_INVALIDO" ||
      error.codigo === "FILTRO_INVALIDO" ||
      error.type === "entity.parse.failed";
    const estado = esEntrada ? 400 : 500;
    const mensaje = esEntrada
      ? "Revisá los datos enviados."
      : "No se pudo completar la operación.";
    console.error("Solicitud fallida:", error.name); // No imprimir URI ni contraseña.
    if (req.path.startsWith("/api/") || req.baseUrl.startsWith("/api/")) {
      return res.status(estado).json({
        error: mensaje,
        campos:
          error.name === "ValidationError" ? Object.keys(error.errors) : [],
      });
    }
    if (res.locals.edicionReserva) {
      const { id, valores } = res.locals.edicionReserva;
      return res.status(estado).render("reservas/editar", {
        titulo: "Editar reserva",
        error: esEntrada
          ? "Los datos no cumplen las reglas de la reserva. Revisá los campos."
          : "No se pudo guardar la reserva. Los datos ingresados se conservaron.",
        id,
        valores,
      });
    }
    // Un ID inválido no tiene formulario al cual volver: sigue a la página de error.
    if (res.locals.cambioEstado && error.codigo !== "ID_INVALIDO") {
      const { id, valores } = res.locals.cambioEstado;
      return res.status(estado).render("reservas/estado", {
        titulo: "Cambiar estado",
        error: esEntrada
          ? "El estado no cumple las reglas de la reserva. Elegí pendiente o confirmada."
          : "No se pudo guardar el estado. Volvé a intentarlo.",
        id,
        valores,
      });
    }
    if (esEntrada && req.method === "POST" && req.path === "/reservas") {
      return res.status(400).render("reservas/nueva", {
        titulo: "Nueva reserva",
        error: mensaje,
        valores: req.body ?? {},
      });
    }
    res.status(estado).render("no-encontrado", {
      titulo: esEntrada ? "Solicitud inválida" : "Error del servidor",
      mensaje,
      codigoEstado: estado,
    });
  };
}
module.exports = { crearManejadorErrores };
