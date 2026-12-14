
const Database = require("better-sqlite3");
const path = require("path");

// データベースファイルを作成
const dbPath = process.env.RAILWAY_VOLUME_MOUNT_PATH
    ? path.join(process.env.RAILWAY_VOLUME_MOUNT_PATH, "trypa.db")
    : path.join(__dirname, "trypa.db");

const db = new Database(dbPath);

// ユーザー情報を保存するテーブル
db.exec(`
    CREATE TABLE IF NOT EXISTS users (
        id TEXT PRIMARY KEY,
        username TEXT NOT NULL,
        points INTEGER NOT NULL DEFAULT 0,
        transfer_code TEXT NOT NULL UNIQUE,
        created_at TEXT NOT NULL
    );
`);

// 予想イベントを保存するテーブル
db.exec(`
    CREATE TABLE IF NOT EXISTS events (
        id TEXT PRIMARY KEY,
        title TEXT NOT NULL,
        pokemon_name TEXT NOT NULL,
        deadline TEXT,
        status TEXT NOT NULL DEFAULT 'open',
        created_at TEXT NOT NULL
    );
`);


// 予想投稿を保存するテーブル
db.exec(`
    CREATE TABLE IF NOT EXISTS predictions (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        event_id TEXT NOT NULL,
        specialty TEXT NOT NULL,
        skill TEXT NOT NULL,
        help_time INTEGER NOT NULL,
        capacity INTEGER NOT NULL,
        ingredient1 TEXT NOT NULL,
        ingredient2 TEXT NOT NULL,
        ingredient3 TEXT NOT NULL,
        created_at TEXT NOT NULL,
        FOREIGN KEY (user_id) REFERENCES users(id),
        FOREIGN KEY (event_id) REFERENCES events(id),
        UNIQUE (user_id, event_id)
    );
`);


// イベントごとの正解データを保存するテーブル
db.exec(`
    CREATE TABLE IF NOT EXISTS event_answers (
        event_id TEXT PRIMARY KEY,
        specialty TEXT NOT NULL,
        skill TEXT NOT NULL,
        help_time INTEGER NOT NULL,
        capacity INTEGER NOT NULL,
        ingredient1 TEXT NOT NULL,
        ingredient2 TEXT NOT NULL,
        ingredient3 TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        FOREIGN KEY (event_id) REFERENCES events(id)
    );
`);

// 予想ごとの採点結果を保存するテーブル
db.exec(`
    CREATE TABLE IF NOT EXISTS prediction_scores (
        prediction_id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        event_id TEXT NOT NULL,
        specialty_score INTEGER NOT NULL,
        skill_score INTEGER NOT NULL,
        ingredient_score INTEGER NOT NULL,
        help_time_score INTEGER NOT NULL,
        capacity_score INTEGER NOT NULL,
        total_score INTEGER NOT NULL,
        scored_at TEXT NOT NULL,
        FOREIGN KEY (prediction_id) REFERENCES predictions(id),
        FOREIGN KEY (user_id) REFERENCES users(id),
        FOREIGN KEY (event_id) REFERENCES events(id)
    );
`);


console.log("データベースの準備ができました");

module.exports = db;
