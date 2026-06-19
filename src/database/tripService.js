import { executeSqlAsync } from "./database";

function rowsToArray(rows) {
  const result = [];
  for (let index = 0; index < rows.length; index += 1) {
    result.push(rows.item(index));
  }
  return result;
}

export async function completeRide({
  reservationId,
  userId,
  distanciaKm,
  duracionMinutos,
  costoTotal,
  co2AhorradoG,
  puntosGanados,
}) {
  const horaInicio = new Date().toISOString();
  const horaFin = new Date().toISOString();

  const insertResult = await executeSqlAsync(
    "INSERT INTO viajes (reserva_id, hora_inicio, hora_fin, distancia_km, duracion_minutos, costo_total, co2_ahorrado_g, puntos_ganados) VALUES (?, ?, ?, ?, ?, ?, ?, ?);",
    [
      reservationId,
      horaInicio,
      horaFin,
      distanciaKm,
      duracionMinutos,
      costoTotal,
      co2AhorradoG,
      puntosGanados,
    ],
  );

  const viajeId = insertResult.insertId;

  await executeSqlAsync(
    "INSERT INTO pagos (usuario_id, viaje_id, monto, tipo, metodo_pago, estado, fecha_pago) VALUES (?, ?, ?, ?, ?, ?, ?);",
    [userId, viajeId, costoTotal, "tarifa", "Saldo", "completado", horaFin],
  );

  await executeSqlAsync("UPDATE reservas SET estado = ? WHERE id = ?;", [
    "finalizada",
    reservationId,
  ]);

  return viajeId;
}

export async function getTripsByUser(userId) {
  const result = await executeSqlAsync(
    "SELECT viajes.*, reservas.bicicleta_id FROM viajes JOIN reservas ON viajes.reserva_id = reservas.id WHERE reservas.usuario_id = ? ORDER BY viajes.id DESC;",
    [userId],
  );
  return rowsToArray(result.rows);
}
