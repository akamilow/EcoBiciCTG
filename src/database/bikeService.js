import { executeSqlAsync } from "./database";

function rowsToArray(rows) {
  const result = [];
  for (let index = 0; index < rows.length; index += 1) {
    result.push(rows.item(index));
  }
  return result;
}

export async function fetchStations() {
  const result = await executeSqlAsync(
    "SELECT * FROM estaciones WHERE activa = 1;",
  );
  return rowsToArray(result.rows);
}

export async function fetchAvailableBikesByStation(stationId) {
  const result = await executeSqlAsync(
    "SELECT * FROM bicicletas WHERE estacion_id = ? AND estado = ? ORDER BY nivel_bateria DESC;",
    [stationId, "disponible"],
  );
  return rowsToArray(result.rows);
}

export async function getBikeById(id) {
  const result = await executeSqlAsync(
    "SELECT * FROM bicicletas WHERE id = ?;",
    [id],
  );
  if (result.rows.length === 0) {
    return null;
  }
  return result.rows.item(0);
}

export async function updateBikeState(bikeId, state) {
  return executeSqlAsync("UPDATE bicicletas SET estado = ? WHERE id = ?;", [
    state,
    bikeId,
  ]);
}

export async function setBikeLocation(bikeId, latitude, longitude) {
  return executeSqlAsync(
    "UPDATE bicicletas SET latitud_actual = ?, longitud_actual = ? WHERE id = ?;",
    [latitude, longitude, bikeId],
  );
}

export async function countAvailableBikes(stationId) {
  const result = await executeSqlAsync(
    "SELECT COUNT(*) AS count FROM bicicletas WHERE estacion_id = ? AND estado = ?;",
    [stationId, "disponible"],
  );

  return result.rows.item(0).count;
}
