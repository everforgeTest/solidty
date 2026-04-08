const fs = require('fs');
const path = require('path');
const sqlite3 = require('sqlite3').verbose();
const settings = require('../settings.json').settings;
const Tables = require('../Constants/Tables');

class DBInitializer {
  static #db = null;

  static async init() {
    if (!fs.existsSync(settings.dbPath)) {
      this.#db = new sqlite3.Database(settings.dbPath);
      await this.#runQuery('PRAGMA foreign_keys = ON');

      await this.#runQuery(`CREATE TABLE IF NOT EXISTS ${Tables.CONTRACTVERSION} (
        Id INTEGER,
        Version FLOAT NOT NULL,
        Description TEXT,
        CreatedOn DATETIME DEFAULT CURRENT_TIMESTAMP,
        LastUpdatedOn DATETIME DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY("Id" AUTOINCREMENT)
      )`);

      await this.#runQuery(`CREATE TABLE IF NOT EXISTS ${Tables.SQLSCRIPTMIGRATIONS} (
        Id INTEGER,
        Sprint TEXT NOT NULL,
        ScriptName TEXT NOT NULL,
        ExecutedTimestamp TEXT,
        ConcurrencyKey TEXT CHECK (ConcurrencyKey LIKE '0x%' AND length(ConcurrencyKey) = 18),
        PRIMARY KEY("Id" AUTOINCREMENT)
      )`);

      await this.#runQuery(`CREATE TABLE IF NOT EXISTS ${Tables.ACTIVITYLOG} (
        Id INTEGER,
        ActivityType TEXT,
        User TEXT,
        Service TEXT,
        Action TEXT,
        Message TEXT,
        ExceptionMessage TEXT,
        TimeStamp TEXT,
        PRIMARY KEY("Id" AUTOINCREMENT)
      )`);

      await this.#runQuery(`CREATE TABLE IF NOT EXISTS ${Tables.SIMPLESTORAGE} (
        Id INTEGER,
        Number INTEGER DEFAULT 0,
        CreatedOn DATETIME DEFAULT CURRENT_TIMESTAMP,
        LastUpdatedOn DATETIME DEFAULT CURRENT_TIMESTAMP,
        ConcurrencyKey TEXT CHECK (ConcurrencyKey LIKE '0x%' AND length(ConcurrencyKey) = 18),
        PRIMARY KEY("Id" AUTOINCREMENT)
      )`);

      this.#db.close();
    }

    if (fs.existsSync(settings.dbPath)) {
      this.#db = new sqlite3.Database(settings.dbPath);

      const getLastExecutedSprintQuery = 'SELECT Sprint FROM SqlScriptMigrations ORDER BY Sprint DESC LIMIT 1';
      const rc = await this.#getRecord(getLastExecutedSprintQuery);
      const lastExecutedSprint = rc ? rc.Sprint : 'Sprint_00';

      const scriptsFolder = settings.dbScriptsFolderPath;
      if (fs.existsSync(scriptsFolder)) {
        const scriptFolders = fs.readdirSync(scriptsFolder)
          .filter(f => f.startsWith('Sprint_') && f >= lastExecutedSprint)
          .sort();

        for (const sprintFolder of scriptFolders) {
          const sprintFolderPath = path.join(scriptsFolder, sprintFolder);
          const sqlFiles = fs.readdirSync(sprintFolderPath)
            .filter(file => file.match(/^\d+_.+\.sql$/))
            .sort();

          for (const sqlFile of sqlFiles) {
            const scriptPath = path.join(sprintFolderPath, sqlFile);
            const exists = await this.#getRecord('SELECT * FROM SqlScriptMigrations WHERE Sprint = ? AND ScriptName = ?', [sprintFolder, sqlFile]);
            if (!exists) {
              const sqlScript = fs.readFileSync(scriptPath, 'utf8');
              const sqlStatements = sqlScript
                .split(';')
                .map(s => s.split('\
').map(l => l.trim().startsWith('--') ? '' : l).join('\
'))
                .filter(s => s.trim() !== '');
              for (const st of sqlStatements) { await this.#runQuery(st); }
              await this.#runQuery('INSERT INTO SqlScriptMigrations (Sprint, ScriptName, ExecutedTimestamp) VALUES (?, ?, ?)', [sprintFolder, sqlFile, new Date().toISOString()]);
            }
          }
        }
      }

      this.#db.close();
    }
  }

  static #runQuery(query, params = null) {
    return new Promise((resolve, reject) => {
      this.#db.run(query, params ? params : [], function (err) {
        if (err) return reject(err);
        resolve({ lastId: this.lastID, changes: this.changes });
      });
    });
  }

  static #getRecord(query, filters = []) {
    return new Promise((resolve, reject) => {
      if (filters.length > 0) {
        this.#db.get(query, filters, (err, row) => {
          if (err) return reject(err.message);
          resolve(row);
        });
      } else {
        this.#db.get(query, (err, row) => {
          if (err) return reject(err.message);
          resolve(row);
        });
      }
    });
  }
}

module.exports = { DBInitializer };
