import { getBikeById, updateBikeState } from "./bikeService";
import { executeSqlAsync } from "./database";

export async function getActiveReservationByUser(userId) {
  const result = await executeSqlAsync(
    "SELECT * FROM reservas WHERE usuario_id = ? AND estado IN (?, ?) ORDER BY id DESC LIMIT 1;",
    [userId, "reservada", "activa"],
  );
  if (result.rows.length === 0) {
    return null;
  }
  return result.rows.item(0);
}

export async function getActiveReservationWithBikeByUser(userId) {
  const result = await executeSqlAsync(
    `SELECT r.*, b.modelo AS bike_modelo, b.numero_serie AS bike_serie, b.nivel_bateria AS bike_bateria
     FROM reservas r
     JOIN bicicletas b ON r.bicicleta_id = b.id
     WHERE r.usuario_id = ? AND r.estado IN (?, ?)
     ORDER BY r.id DESC LIMIT 1;`,
    [userId, "reservada", "activa"],
  );
  if (result.rows.length === 0) {
    return null;
  }
  return result.rows.item(0);
}

export async function getReservationById(reservationId) {
  const result = await executeSqlAsync("SELECT * FROM reservas WHERE id = ?;", [
    reservationId,
  ]);
  if (result.rows.length === 0) {
    return null;
  }
  return result.rows.item(0);
}

export async function createBikeReservation(userId, bikeId) {
  const bike = await getBikeById(bikeId);
  if (!bike || bike.estado !== "disponible") {
    throw new Error("La bicicleta no está disponible.");
  }

  const active = await getActiveReservationByUser(userId);
  if (active) {
    throw new Error("Ya tienes una reserva activa o en curso.");
  }

  await updateBikeState(bikeId, "reservada");

  const fechaReserva = new Date().toISOString();
  const fechaExpiracion = new Date(Date.now() + 15 * 60 * 1000).toISOString();

  await executeSqlAsync(
    "INSERT INTO reservas (usuario_id, bicicleta_id, fecha_reserva, fecha_expiracion, estado) VALUES (?, ?, ?, ?, ?);",
    [userId, bikeId, fechaReserva, fechaExpiracion, "reservada"],
  );

  return getActiveReservationByUser(userId);
}

export async function activateReservation(reservationId) {
  const reservation = await getReservationById(reservationId);
  if (!reservation || reservation.estado !== "reservada") {
    throw new Error("No hay una reserva válida para iniciar.");
  }

  await executeSqlAsync("UPDATE reservas SET estado = ? WHERE id = ?;", [
    "activa",
    reservationId,
  ]);
  await updateBikeState(reservation.bicicleta_id, "en_uso");
  return getReservationById(reservationId);
}

export async function cancelReservation(reservationId) {
  const reservation = await getReservationById(reservationId);
  if (!reservation) {
    return null;
  }

  await executeSqlAsync("UPDATE reservas SET estado = ? WHERE id = ?;", [
    "cancelada",
    reservationId,
  ]);
  await updateBikeState(reservation.bicicleta_id, "disponible");
  return reservation;
}

export async function expireReservation(reservationId) {
  const reservation = await getReservationById(reservationId);
  if (!reservation) {
    return null;
  }

  await executeSqlAsync("UPDATE reservas SET estado = ? WHERE id = ?;", [
    "expirada",
    reservationId,
  ]);
  await updateBikeState(reservation.bicicleta_id, "disponible");
  return reservation;
}

export async function cleanExpiredReservations() {
  const now = new Date().toISOString();
  const result = await executeSqlAsync(
    "SELECT id, bicicleta_id FROM reservas WHERE estado = ? AND fecha_expiracion <= ?;",
    ["reservada", now],
  );

  if (result.rows.length === 0) {
    return;
  }

  for (let index = 0; index < result.rows.length; index += 1) {
    const item = result.rows.item(index);
    await executeSqlAsync("UPDATE reservas SET estado = ? WHERE id = ?;", [
      "expirada",
      item.id,
    ]);
    await updateBikeState(item.bicicleta_id, "disponible");
  }
}
