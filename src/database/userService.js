import { executeSqlAsync } from "./database";
import { hashPassword } from "./hash";

export async function findUserByEmail(email) {
  const result = await executeSqlAsync(
    "SELECT * FROM usuarios WHERE email = ?;",
    [email],
  );
  if (result.rows.length === 0) {
    return null;
  }
  return result.rows.item(0);
}

export async function getUserById(id) {
  const result = await executeSqlAsync("SELECT * FROM usuarios WHERE id = ?;", [
    id,
  ]);
  if (result.rows.length === 0) {
    return null;
  }
  return result.rows.item(0);
}

export async function registerUser({
  nombre_completo,
  email,
  password,
  numero_documento,
  telefono,
}) {
  const existingUser = await findUserByEmail(email.trim().toLowerCase());
  if (existingUser) {
    throw new Error("El correo ya está registrado.");
  }

  const password_hash = await hashPassword(password);
  const fecha_registro = new Date().toISOString();

  await executeSqlAsync(
    "INSERT INTO usuarios (nombre_completo, email, password_hash, numero_documento, telefono, fecha_registro, saldo, puntos_ecoverde, activo) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?);",
    [
      nombre_completo,
      email.trim().toLowerCase(),
      password_hash,
      numero_documento,
      telefono,
      fecha_registro,
      0,
      0,
      1,
    ],
  );

  return findUserByEmail(email.trim().toLowerCase());
}

export async function verifyCredentials(email, password) {
  const user = await findUserByEmail(email.trim().toLowerCase());
  if (!user) {
    return null;
  }

  const password_hash = await hashPassword(password);
  if (password_hash !== user.password_hash) {
    return null;
  }

  return user;
}

export async function saveUserSession(userId) {
  return executeSqlAsync(
    "INSERT OR REPLACE INTO app_state (key, value) VALUES (?, ?);",
    ["current_user", userId.toString()],
  );
}

export async function getSavedSessionUserId() {
  const result = await executeSqlAsync(
    "SELECT value FROM app_state WHERE key = ?;",
    ["current_user"],
  );
  if (result.rows.length === 0) {
    return null;
  }
  return Number(result.rows.item(0).value);
}

export async function clearSavedSession() {
  return executeSqlAsync("DELETE FROM app_state WHERE key = ?;", [
    "current_user",
  ]);
}

export async function updateUserBalance(userId, amount) {
  await executeSqlAsync("UPDATE usuarios SET saldo = saldo + ? WHERE id = ?;", [
    amount,
    userId,
  ]);
  return getUserById(userId);
}

export async function addUserPoints(userId, points) {
  await executeSqlAsync(
    "UPDATE usuarios SET puntos_ecoverde = puntos_ecoverde + ? WHERE id = ?;",
    [points, userId],
  );
  return getUserById(userId);
}
