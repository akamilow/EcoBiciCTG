import customOpenDatabase from "@expo/websql/custom";
import { requireNativeModule } from "expo-modules-core";
import { Platform } from "react-native";

const ExpoSQLite = requireNativeModule("ExpoSQLite");

function zipObject(keys, values) {
  const result = {};
  for (let i = 0; i < keys.length; i += 1) {
    result[keys[i]] = values[i];
  }
  return result;
}

/** The database returned by `openDatabase()` */
export class SQLiteDatabase {
  _name;
  _closed = false;

  constructor(name) {
    this._name = name;
  }

  exec(queries, readOnly, callback) {
    if (this._closed) {
      throw new Error(`The SQLite database is closed`);
    }
    ExpoSQLite.exec(this._name, queries.map(_serializeQuery), readOnly).then(
      (nativeResultSets) => {
        callback(null, nativeResultSets.map(_deserializeResultSet));
      },
      (error) => {
        callback(error instanceof Error ? error : new Error(error));
      },
    );
  }

  execRawQuery(queries, readOnly, callback) {
    if (Platform.OS === "ios") {
      return this.exec(queries, readOnly, callback);
    }
    ExpoSQLite.execRawQuery(
      this._name,
      queries.map(_serializeQuery),
      readOnly,
    ).then(
      (nativeResultSets) => {
        callback(null, nativeResultSets.map(_deserializeResultSet));
      },
      (error) => {
        callback(error instanceof Error ? error : new Error(error));
      },
    );
  }

  async execAsync(queries, readOnly) {
    if (this._closed) {
      throw new Error(`The SQLite database is closed`);
    }
    const nativeResultSets = await ExpoSQLite.exec(
      this._name,
      queries.map(_serializeQuery),
      readOnly,
    );
    return nativeResultSets.map(_deserializeResultSet);
  }

  close = this.closeAsync;

  closeAsync() {
    this._closed = true;
    return ExpoSQLite.close(this._name);
  }

  closeSync() {
    this._closed = true;
    return ExpoSQLite.closeSync(this._name);
  }

  deleteAsync() {
    if (!this._closed) {
      throw new Error(
        `Unable to delete '${this._name}' database that is currently open. Close it prior to deletion.`,
      );
    }
    return ExpoSQLite.deleteAsync(this._name);
  }

  async transactionAsync(asyncCallback, readOnly = false) {
    await this.execAsync([{ sql: "BEGIN;", args: [] }], false);
    try {
      const transaction = new ExpoSQLTransactionAsync(this, readOnly);
      await asyncCallback(transaction);
      await this.execAsync([{ sql: "END;", args: [] }], false);
    } catch (e) {
      await this.execAsync([{ sql: "ROLLBACK;", args: [] }], false);
      throw e;
    }
  }
}

function _serializeQuery(query) {
  return Platform.OS === "android"
    ? {
        sql: query.sql,
        args: query.args.map(_escapeBlob),
      }
    : [query.sql, query.args];
}

function _deserializeResultSet(nativeResult) {
  const [errorMessage, insertId, rowsAffected, columns, rows] = nativeResult;
  if (errorMessage !== null) {
    return { error: new Error(errorMessage) };
  }
  return {
    insertId,
    rowsAffected,
    rows: rows.map((row) => zipObject(columns, row)),
  };
}

function _escapeBlob(data) {
  if (typeof data === "string") {
    return data
      .replace(/\u0002/g, "\u0002\u0002")
      .replace(/\u0001/g, "\u0001\u0002")
      .replace(/\u0000/g, "\u0001\u0001");
  }
  return data;
}

const _openExpoSQLiteDatabase = customOpenDatabase(SQLiteDatabase);

export function openDatabase(
  name,
  version = "1.0",
  description = name,
  size = 1,
  callback,
) {
  if (name === undefined) {
    throw new TypeError(`The database name must not be undefined`);
  }
  const db = _openExpoSQLiteDatabase(
    name,
    version,
    description,
    size,
    callback,
  );
  db.exec = db._db.exec.bind(db._db);
  db.execRawQuery = db._db.execRawQuery.bind(db._db);
  db.execAsync = db._db.execAsync.bind(db._db);
  db.closeAsync = db._db.closeAsync.bind(db._db);
  db.closeSync = db._db.closeSync.bind(db._db);
  db.deleteAsync = db._db.deleteAsync.bind(db._db);
  db.transactionAsync = db._db.transactionAsync.bind(db._db);
  return db;
}

export class ExpoSQLTransactionAsync {
  db;
  readOnly;

  constructor(db, readOnly) {
    this.db = db;
    this.readOnly = readOnly;
  }

  async executeSqlAsync(sqlStatement, args) {
    const resultSets = await this.db.execAsync(
      [{ sql: sqlStatement, args: args ?? [] }],
      this.readOnly,
    );
    const result = resultSets[0];
    if ("error" in result) {
      throw result.error;
    }
    return result;
  }
}
