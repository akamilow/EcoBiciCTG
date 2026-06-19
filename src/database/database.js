import { openDatabaseSync } from "expo-sqlite";

const db = openDatabaseSync("ecobicictg.db");

async function executeSqlAsync(sql, params = []) {
  const statement = await db.prepareAsync(sql);
  try {
    const result = await statement.executeAsync(...params);
    const rows = await result.getAllAsync();
    return {
      rows: {
        length: rows.length,
        item: (index) => rows[index],
      },
      rowsAffected: result.changes,
      insertId: result.lastInsertRowId,
    };
  } finally {
    await statement.finalizeAsync();
  }
}

async function executeTransactionAsync(actions) {
  await db.withTransactionAsync(async () => {
    const tx = {
      executeSql: async (sql, params = []) => {
        const statement = await db.prepareAsync(sql);
        try {
          const result = await statement.executeAsync(...params);
          const rows = await result.getAllAsync();
          return {
            rows: {
              length: rows.length,
              item: (index) => rows[index],
            },
            rowsAffected: result.changes,
            insertId: result.lastInsertRowId,
          };
        } finally {
          await statement.finalizeAsync();
        }
      },
    };
    await actions(tx);
  });
}

export async function initDatabase() {
  await executeSqlAsync(
    "CREATE TABLE IF NOT EXISTS app_state (key TEXT PRIMARY KEY, value TEXT);",
  );

  const initialized = await getAppState("db_initialized");
  if (initialized === "1") {
    return;
  }

  await executeTransactionAsync(async (tx) => {
    await tx.executeSql("DROP TABLE IF EXISTS pagos;");
    await tx.executeSql("DROP TABLE IF EXISTS viajes;");
    await tx.executeSql("DROP TABLE IF EXISTS reservas;");
    await tx.executeSql("DROP TABLE IF EXISTS bicicletas;");
    await tx.executeSql("DROP TABLE IF EXISTS estaciones;");
    await tx.executeSql("DROP TABLE IF EXISTS usuarios;");

    await tx.executeSql(
      "CREATE TABLE IF NOT EXISTS usuarios (id INTEGER PRIMARY KEY AUTOINCREMENT, nombre_completo TEXT, email TEXT UNIQUE, password_hash TEXT, numero_documento TEXT, telefono TEXT, saldo REAL DEFAULT 0, puntos_ecoverde INTEGER DEFAULT 0, fecha_registro TEXT, activo INTEGER DEFAULT 1);",
    );

    await tx.executeSql(
      "CREATE TABLE IF NOT EXISTS estaciones (id INTEGER PRIMARY KEY AUTOINCREMENT, nombre TEXT, direccion TEXT, latitud REAL, longitud REAL, total_puestos INTEGER, puestos_disponibles INTEGER, activa INTEGER DEFAULT 1);",
    );
    await tx.executeSql(
      "CREATE TABLE IF NOT EXISTS bicicletas (id INTEGER PRIMARY KEY AUTOINCREMENT, numero_serie TEXT UNIQUE, modelo TEXT, nivel_bateria INTEGER, estado TEXT, estacion_id INTEGER REFERENCES estaciones(id), latitud_actual REAL, longitud_actual REAL);",
    );

    await tx.executeSql(
      "CREATE TABLE IF NOT EXISTS reservas (id INTEGER PRIMARY KEY AUTOINCREMENT, usuario_id INTEGER REFERENCES usuarios(id), bicicleta_id INTEGER REFERENCES bicicletas(id), fecha_reserva TEXT, fecha_expiracion TEXT, estado TEXT);",
    );

    await tx.executeSql(
      "CREATE TABLE IF NOT EXISTS viajes (id INTEGER PRIMARY KEY AUTOINCREMENT, reserva_id INTEGER REFERENCES reservas(id), hora_inicio TEXT, hora_fin TEXT, distancia_km REAL, duracion_minutos INTEGER, costo_total REAL, co2_ahorrado_g REAL, puntos_ganados INTEGER);",
    );

    await tx.executeSql(
      "CREATE TABLE IF NOT EXISTS pagos (id INTEGER PRIMARY KEY AUTOINCREMENT, usuario_id INTEGER, viaje_id INTEGER, monto REAL, tipo TEXT, metodo_pago TEXT, estado TEXT, fecha_pago TEXT);",
    );

    await tx.executeSql(
      "INSERT INTO estaciones (nombre, direccion, latitud, longitud, total_puestos, puestos_disponibles) VALUES (?, ?, ?, ?, ?, ?);",
      ["Centro Histórico", "Calle del Espíritu Santo", 10.4236, -75.5514, 8, 5],
    );
    await tx.executeSql(
      "INSERT INTO estaciones (nombre, direccion, latitud, longitud, total_puestos, puestos_disponibles) VALUES (?, ?, ?, ?, ?, ?);",
      ["Bocagrande", "Carrera 1", 10.3997, -75.5353, 10, 7],
    );
    await tx.executeSql(
      "INSERT INTO estaciones (nombre, direccion, latitud, longitud, total_puestos, puestos_disponibles) VALUES (?, ?, ?, ?, ?, ?);",
      ["Manga", "Avenida Santander", 10.4082, -75.5392, 6, 4],
    );
    await tx.executeSql(
      "INSERT INTO estaciones (nombre, direccion, latitud, longitud, total_puestos, puestos_disponibles) VALUES (?, ?, ?, ?, ?, ?);",
      ["Getsemaní", "Plaza de la Trinidad", 10.4198, -75.5542, 6, 6],
    );

    await tx.executeSql(
      "INSERT INTO bicicletas (numero_serie, modelo, nivel_bateria, estado, estacion_id, latitud_actual, longitud_actual) VALUES (?, ?, ?, ?, ?, ?, ?);",
      ["TREK-CTG-001", "Trek Domane", 95, "disponible", 1, 10.4236, -75.5514],
    );
    await tx.executeSql(
      "INSERT INTO bicicletas (numero_serie, modelo, nivel_bateria, estado, estacion_id, latitud_actual, longitud_actual) VALUES (?, ?, ?, ?, ?, ?, ?);",
      [
        "GIANT-CTG-002",
        "Giant Explore E+",
        80,
        "disponible",
        1,
        10.4236,
        -75.5514,
      ],
    );
    await tx.executeSql(
      "INSERT INTO bicicletas (numero_serie, modelo, nivel_bateria, estado, estacion_id, latitud_actual, longitud_actual) VALUES (?, ?, ?, ?, ?, ?, ?);",
      [
        "XIAOMI-CTG-003",
        "Xiaomi Mi Electric",
        65,
        "disponible",
        2,
        10.3997,
        -75.5353,
      ],
    );
    await tx.executeSql(
      "INSERT INTO bicicletas (numero_serie, modelo, nivel_bateria, estado, estacion_id, latitud_actual, longitud_actual) VALUES (?, ?, ?, ?, ?, ?, ?);",
      ["TREK-CTG-004", "Trek Verve+", 55, "disponible", 2, 10.3997, -75.5353],
    );
    await tx.executeSql(
      "INSERT INTO bicicletas (numero_serie, modelo, nivel_bateria, estado, estacion_id, latitud_actual, longitud_actual) VALUES (?, ?, ?, ?, ?, ?, ?);",
      [
        "GIANT-CTG-005",
        "Giant Quick E+",
        40,
        "disponible",
        2,
        10.3997,
        -75.5353,
      ],
    );
    await tx.executeSql(
      "INSERT INTO bicicletas (numero_serie, modelo, nivel_bateria, estado, estacion_id, latitud_actual, longitud_actual) VALUES (?, ?, ?, ?, ?, ?, ?);",
      [
        "XIAOMI-CTG-006",
        "Xiaomi Mi Electric",
        85,
        "disponible",
        3,
        10.4082,
        -75.5392,
      ],
    );
    await tx.executeSql(
      "INSERT INTO bicicletas (numero_serie, modelo, nivel_bateria, estado, estacion_id, latitud_actual, longitud_actual) VALUES (?, ?, ?, ?, ?, ?, ?);",
      ["TREK-CTG-007", "Trek Domane", 70, "disponible", 3, 10.4082, -75.5392],
    );
    await tx.executeSql(
      "INSERT INTO bicicletas (numero_serie, modelo, nivel_bateria, estado, estacion_id, latitud_actual, longitud_actual) VALUES (?, ?, ?, ?, ?, ?, ?);",
      [
        "GIANT-CTG-008",
        "Giant Explore E+",
        50,
        "disponible",
        4,
        10.4198,
        -75.5542,
      ],
    );
    await tx.executeSql(
      "INSERT INTO bicicletas (numero_serie, modelo, nivel_bateria, estado, estacion_id, latitud_actual, longitud_actual) VALUES (?, ?, ?, ?, ?, ?, ?);",
      [
        "XIAOMI-CTG-009",
        "Xiaomi Mi Electric",
        30,
        "disponible",
        4,
        10.4198,
        -75.5542,
      ],
    );
    await tx.executeSql(
      "INSERT INTO bicicletas (numero_serie, modelo, nivel_bateria, estado, estacion_id, latitud_actual, longitud_actual) VALUES (?, ?, ?, ?, ?, ?, ?);",
      ["TREK-CTG-010", "Trek Verve+", 90, "disponible", 4, 10.4198, -75.5542],
    );
  });

  await executeSqlAsync(
    "INSERT OR REPLACE INTO app_state (key, value) VALUES (?, ?);",
    ["db_initialized", "1"],
  );
}

export async function getAppState(key) {
  const result = await executeSqlAsync(
    "SELECT value FROM app_state WHERE key = ?;",
    [key],
  );
  if (result.rows.length > 0) {
    return result.rows.item(0).value;
  }
  return null;
}

export async function setAppState(key, value) {
  return executeSqlAsync(
    "INSERT OR REPLACE INTO app_state (key, value) VALUES (?, ?);",
    [key, value],
  );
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

  await executeTransactionAsync(async (tx) => {
    for (let index = 0; index < result.rows.length; index += 1) {
      const item = result.rows.item(index);
      await tx.executeSql("UPDATE reservas SET estado = ? WHERE id = ?;", [
        "expirada",
        item.id,
      ]);
      await tx.executeSql("UPDATE bicicletas SET estado = ? WHERE id = ?;", [
        "disponible",
        item.bicicleta_id,
      ]);
    }
  });
}

export { db, executeSqlAsync };

