import { sha256 } from "js-sha256";

export async function hashPassword(password) {
  return sha256(password);
}
