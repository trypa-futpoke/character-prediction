
const express = require("express");
const session = require("express-session");
require("dotenv").config();
const db = require("./database");

const app = express();
const PORT = 3000;

app.use(express.urlencoded({ extended: true }));
app.use(express.json());


// セッション管理
app.use(session({
    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    cookie: {
        httpOnly: true,
        sameSite: "lax",
        secure: false,
        maxAge: 60 * 60 * 1000
    }
}));

const crypto = require("crypto");

// ユーザー登録API
app.post("/api/users/register", (req, res) => {
    const username = req.body.username?.trim();

    if (!username) {
        return res.status(400).json({
            success: false,
            message: "ユーザー名を入力してください"
        });
    }

    const id = "user_" + crypto.randomUUID();

    const transferCode = crypto
        .randomBytes(6)
        .toString("hex")
        .toUpperCase();

    try {
        const statement = db.prepare(`
            INSERT INTO users (
                id,
                username,
                points,
                transfer_code,
                created_at
            )
            VALUES (?, ?, 0, ?, ?)
        `);

        statement.run(
            id,
            username,
            transferCode,
            new Date().toISOString()
        );

        req.session.userId = id;
        res.json({
            success: true,
            user: {
                id: id,
                username: username,
                points: 0,
                transferCode: transferCode
            }
        });

    } catch (error) {
        console.error(error);

        res.status(500).json({
            success: false,
            message: "ユーザー登録に失敗しました"
        });
    }
});

// 引き継ぎコードによるユーザーログイン
app.post("/api/users/login", (req, res) => {
    const transferCode = req.body.transferCode?.trim();

    if (!transferCode) {
        return res.status(400).json({
            success: false,
            message: "引き継ぎコードを入力してください"
        });
    }

    const user = db.prepare(`
        SELECT id, username, points, transfer_code AS transferCode
        FROM users
        WHERE transfer_code = ?
    `).get(transferCode);

    if (!user) {
        return res.status(401).json({
            success: false,
            message: "引き継ぎコードが正しくありません"
        });
    }

    req.session.userId = user.id;

    res.json({
        success: true,
        user: user
    });
});

// 管理者ログイン
app.post("/admin/login", (req, res) => {
    const password = req.body.password;

    if (!process.env.ADMIN_PASSWORD) {
        return res.status(500).json({
            success: false,
            message: "管理者パスワードが設定されていません"
        });
    }

    if (password !== process.env.ADMIN_PASSWORD) {
        return res.status(401).json({
            success: false,
            message: "パスワードが違います"
        });
    }

    req.session.isAdmin = true;

    res.json({ success: true });
});



 // 登録済みイベント取得API
app.get("/api/events", (req, res) => {
    try {
                const now = new Date();

        const openEvents = db.prepare(`
            SELECT id, deadline
            FROM events
            WHERE status = 'open'
        `).all();

        const closeEvent = db.prepare(`
            UPDATE events
            SET status = 'closed'
            WHERE id = ?
              AND status = 'open'
        `);

        for (const event of openEvents) {
            if (event.deadline && now >= new Date(event.deadline)) {
                closeEvent.run(event.id);
            }
        }
        const events = db.prepare(`
            SELECT
                id,
                title,
                pokemon_name AS pokemonName,
                deadline,
                status,
                created_at AS createdAt
            FROM events
            ORDER BY created_at DESC
        `).all();

        res.json({
            success: true,
            events: events
        });



    } catch (error) {
        console.error(error);

        res.status(500).json({
            success: false,
            message: "イベントの取得に失敗しました"
        });
    }
});

// イベントごとの予想投稿を取得
app.get("/api/events/:eventId/predictions", (req, res) => {
    try {
        const predictions = db.prepare(`
            SELECT
                predictions.id,
                predictions.user_id AS userId,
                users.username,
                predictions.specialty,
                predictions.skill,
                predictions.help_time AS helpTime,
                predictions.capacity,
                predictions.ingredient1,
                predictions.ingredient2,
                predictions.ingredient3,
                predictions.created_at AS date,
                events.pokemon_name AS pokemonName
            FROM predictions
            JOIN users ON predictions.user_id = users.id
            JOIN events ON predictions.event_id = events.id
            WHERE predictions.event_id = ?
            ORDER BY predictions.created_at DESC
        `).all(req.params.eventId);

        res.json({
            success: true,
            predictions: predictions
        });

    } catch (error) {
        console.error(error);
        res.status(500).json({
            success: false,
            message: "予想投稿の取得に失敗しました"
        });
    }
});

// イベント登録API
app.post("/api/events", (req, res) => {
    // 管理者ログイン確認
    if (req.session.isAdmin !== true) {
        return res.status(401).json({
            success: false,
            message: "管理者ログインが必要です"
        });
    }

    const title = req.body.title?.trim();
    const pokemonName = req.body.pokemonName?.trim();
    const deadline = req.body.deadline;

    if (!title || !pokemonName || !deadline) {
        return res.status(400).json({
            success: false,
            message: "イベント名・ポケモン名・受付終了日時を入力してください"
        });
    }

    const id = "event_" + crypto.randomUUID();

    try {
        const statement = db.prepare(`
            INSERT INTO events (
                id,
                title,
                pokemon_name,
                deadline,
                status,
                created_at
            )
            VALUES (?, ?, ?, ?, 'open', ?)
        `);

        statement.run(
            id,
            title,
            pokemonName,
            deadline,
            new Date().toISOString()
        );

        res.json({
            success: true,
            message: "イベントを登録しました",
            event: {
                id,
                title,
                pokemonName,
                deadline,
                status: "open"
            }
        });

    } catch (error) {
        console.error(error);

        res.status(500).json({
            success: false,
            message: "イベント登録に失敗しました"
        });
    }
});

// 総合ランキング取得API
app.get("/api/ranking", (req, res) => {
    try {
        const ranking = db.prepare(`
            SELECT
                id,
                username,
                points
            FROM users
            ORDER BY points DESC, created_at ASC
            LIMIT 9
        `).all();

        res.json({
            success: true,
            ranking: ranking
        });

    } catch (error) {
        console.error(error);

        res.status(500).json({
            success: false,
            message: "総合ランキングの取得に失敗しました"
        });
    }
});

// 過去イベント一覧取得API（直近3件）
app.get("/api/ranking/events", (req, res) => {
    try {
        const events = db.prepare(`
            SELECT
                e.id,
                e.title,
                e.pokemon_name AS pokemonName,
                MAX(ps.scored_at) AS scoredAt
            FROM events e
            JOIN prediction_scores ps
                ON e.id = ps.event_id
            GROUP BY e.id
            ORDER BY scoredAt DESC
            LIMIT 3
        `).all();

        res.json({
            success: true,
            events: events
        });

    } catch (error) {
        console.error(error);

        res.status(500).json({
            success: false,
            message: "過去イベント一覧の取得に失敗しました"
        });
    }
});


// 過去の全イベントランキング一覧取得API
app.get("/api/ranking/history", (req, res) => {
    try {
        const events = db.prepare(`
            SELECT
                e.id,
                e.title,
                e.pokemon_name AS pokemonName,
                MAX(ps.scored_at) AS scoredAt
            FROM events e
            JOIN prediction_scores ps
                ON e.id = ps.event_id
            GROUP BY e.id
            ORDER BY scoredAt DESC
        `).all();

        res.json({
            success: true,
            events: events
        });

    } catch (error) {
        console.error(error);

        res.status(500).json({
            success: false,
            message: "全イベントランキングの取得に失敗しました"
        });
    }
});





// イベント別ランキング取得API
app.get("/api/ranking/events/:eventId", (req, res) => {
    try {
        const ranking = db.prepare(`
            SELECT
                u.id,
                u.username,
                ps.total_score AS points
            FROM prediction_scores ps
            JOIN users u ON ps.user_id = u.id
            WHERE ps.event_id = ?
            ORDER BY ps.total_score DESC, ps.scored_at ASC
        `).all(req.params.eventId);

        res.json({
            success: true,
            ranking: ranking
        });

    } catch (error) {
        console.error(error);

        res.status(500).json({
            success: false,
            message: "イベント別ランキングの取得に失敗しました"
        });
    }
});

// 管理者用ユーザー一覧取得API
app.get("/api/admin/users", (req, res) => {
    // 管理者ログイン確認
    if (req.session.isAdmin !== true) {
        return res.status(401).json({
            success: false,
            message: "管理者ログインが必要です"
        });
    }

    try {
        const users = db.prepare(`
            SELECT
                username,
                transfer_code AS transferCode,
                points,
                created_at AS createdAt
            FROM users
            ORDER BY created_at DESC
        `).all();

        res.json({
            success: true,
            users: users
        });

    } catch (error) {
        console.error(error);

        res.status(500).json({
            success: false,
            message: "ユーザー一覧の取得に失敗しました"
        });
    }
});

// 管理者用：登録済み正解データ取得API
app.get("/api/admin/events/:eventId/answer", (req, res) => {
    if (req.session.isAdmin !== true) {
        return res.status(401).json({
            success: false,
            message: "管理者ログインが必要です"
        });
    }

    try {
        const answer = db.prepare(`
            SELECT
                specialty,
                skill,
                help_time AS helpTime,
                capacity,
                ingredient1,
                ingredient2,
                ingredient3
            FROM event_answers
            WHERE event_id = ?
        `).get(req.params.eventId);

        res.json({
            success: true,
            answer: answer || null
        });

    } catch (error) {
        console.error(error);

        res.status(500).json({
            success: false,
            message: "正解データの取得に失敗しました"
        });
    }
});

// イベントの採点処理
function scoreEvent(eventId, answer) {
    const predictions = db.prepare(`
        SELECT *
        FROM predictions
        WHERE event_id = ?
    `).all(eventId);

    if (predictions.length === 0) {
        throw new Error("採点対象の予想がありません");
    }

    const getPreviousScore = db.prepare(`
        SELECT total_score
        FROM prediction_scores
        WHERE prediction_id = ?
    `);

    const saveScore = db.prepare(`
        INSERT INTO prediction_scores (
            prediction_id,
            user_id,
            event_id,
            specialty_score,
            skill_score,
            ingredient_score,
            help_time_score,
            capacity_score,
            total_score,
            scored_at
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(prediction_id) DO UPDATE SET
            specialty_score = excluded.specialty_score,
            skill_score = excluded.skill_score,
            ingredient_score = excluded.ingredient_score,
            help_time_score = excluded.help_time_score,
            capacity_score = excluded.capacity_score,
            total_score = excluded.total_score,
            scored_at = excluded.scored_at
    `);

    const updatePoints = db.prepare(`
        UPDATE users
        SET points = points + ?
        WHERE id = ?
    `);

    for (const prediction of predictions) {
        const specialtyScore =
            prediction.specialty === answer.specialty ? 10 : 0;

        const skillScore =
            prediction.skill === answer.skill ? 10 : 0;

        const predictedIngredients = [
            prediction.ingredient1,
            prediction.ingredient2,
            prediction.ingredient3
        ];

        const correctIngredients = [
            answer.ingredient1,
            answer.ingredient2,
            answer.ingredient3
        ];

        let ingredientScore = 0;

        predictedIngredients.forEach((ingredient, index) => {
            if (ingredient === correctIngredients[index]) {
                ingredientScore += 10;
            } else if (correctIngredients.includes(ingredient)) {
                ingredientScore += 5;
            }
        });

        const helpTimeDifference = Math.abs(
            prediction.help_time - answer.help_time
        );

        let helpTimeScore = 0;

        if (helpTimeDifference <= 50) {
            helpTimeScore = 30;
        } else if (helpTimeDifference <= 100) {
            helpTimeScore = 25;
        } else if (helpTimeDifference <= 150) {
            helpTimeScore = 20;
        } else if (helpTimeDifference <= 200) {
            helpTimeScore = 15;
        } else if (helpTimeDifference <= 250) {
            helpTimeScore = 10;
        } else if (helpTimeDifference <= 300) {
            helpTimeScore = 5;
        }

        const capacityDifference = Math.abs(
            prediction.capacity - answer.capacity
        );

        let capacityScore = 0;

        if (capacityDifference === 0) {
            capacityScore = 20;
        } else if (capacityDifference === 1) {
            capacityScore = 15;
        } else if (capacityDifference === 2) {
            capacityScore = 10;
        } else if (capacityDifference === 3) {
            capacityScore = 5;
        }

        const totalScore =
            specialtyScore +
            skillScore +
            ingredientScore +
            helpTimeScore +
            capacityScore;

        const previous = getPreviousScore.get(prediction.id);
        const previousScore = previous ? previous.total_score : 0;
        const pointDifference = totalScore - previousScore;

        saveScore.run(
            prediction.id,
            prediction.user_id,
            eventId,
            specialtyScore,
            skillScore,
            ingredientScore,
            helpTimeScore,
            capacityScore,
            totalScore,
            new Date().toISOString()
        );

        if (pointDifference !== 0) {
            updatePoints.run(pointDifference, prediction.user_id);
        }
    }

    return predictions.length;
}

// 管理者用：正解データ登録と採点を同時に行うAPI
app.post("/api/admin/events/:eventId/answer", (req, res) => {
    if (req.session.isAdmin !== true) {
        return res.status(401).json({
            success: false,
            message: "管理者ログインが必要です"
        });
    }

    const eventId = req.params.eventId;

    const {
        specialty,
        skill,
        helpTime,
        capacity,
        ingredient1,
        ingredient2,
        ingredient3
    } = req.body;

    if (
        !specialty ||
        !skill ||
        !Number.isInteger(Number(helpTime)) ||
        Number(helpTime) <= 0 ||
        !Number.isInteger(Number(capacity)) ||
        Number(capacity) <= 0 ||
        !ingredient1 ||
        !ingredient2 ||
        !ingredient3
    ) {
        return res.status(400).json({
            success: false,
            message: "正解データをすべて正しく入力してください"
        });
    }

    try {
        const event = db.prepare(`
            SELECT id, deadline
            FROM events
            WHERE id = ?
        `).get(eventId);

        if (!event) {
            return res.status(404).json({
                success: false,
                message: "イベントが見つかりません"
            });
        }

                const isBeforeDeadline =
            event.deadline && new Date() < new Date(event.deadline);

                const saveAnswer = db.transaction(() => {
            // 正解データを保存（既存データがあれば上書き）
            db.prepare(`
                INSERT INTO event_answers (
                    event_id,
                    specialty,
                    skill,
                    help_time,
                    capacity,
                    ingredient1,
                    ingredient2,
                    ingredient3,
                    updated_at
                )
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
                ON CONFLICT(event_id) DO UPDATE SET
                    specialty = excluded.specialty,
                    skill = excluded.skill,
                    help_time = excluded.help_time,
                    capacity = excluded.capacity,
                    ingredient1 = excluded.ingredient1,
                    ingredient2 = excluded.ingredient2,
                    ingredient3 = excluded.ingredient3,
                    updated_at = excluded.updated_at
            `).run(
                eventId,
                specialty,
                skill,
                Number(helpTime),
                Number(capacity),
                ingredient1,
                ingredient2,
                ingredient3,
                new Date().toISOString()
            );

            // 期限前なら受付中に戻し、保存だけ行う
if (isBeforeDeadline) {
    db.prepare(`
        UPDATE events
        SET status = 'open'
        WHERE id = ?
    `).run(eventId);

    return {
        scoredCount: null,
        savedOnly: true
    };
}

            // 期限後なら採点する
            const answer = db.prepare(`
                SELECT *
                FROM event_answers
                WHERE event_id = ?
            `).get(eventId);

            const predictionCount = db.prepare(`
                SELECT COUNT(*) AS count
                FROM predictions
                WHERE event_id = ?
            `).get(eventId).count;

            if (predictionCount > 0) {
                scoreEvent(eventId, answer);
            }

            // 採点済みに変更
            db.prepare(`
                UPDATE events
                SET status = 'scored'
                WHERE id = ?
            `).run(eventId);

            return {
                scoredCount: predictionCount,
                savedOnly: false
            };
        });

        const result = saveAnswer();

        res.json({
            success: true,
            message: result.savedOnly
                ? "正解データを保存しました。受付終了後に採点できます"
                : "正解データの登録と採点が完了しました",
            scoredCount: result.scoredCount
        });
        
    } catch (error) {
        console.error(error);

        res.status(500).json({
            success: false,
            message: error.message === "採点対象の予想がありません"
                ? error.message
                : "正解データの登録と採点に失敗しました"
        });
    }
});



// イベント削除API
app.delete("/api/events/:eventId", (req, res) => {
    // 管理者ログイン確認
    if (req.session.isAdmin !== true) {
        return res.status(401).json({
            success: false,
            message: "管理者ログインが必要です"
        });
    }

    const eventId = req.params.eventId;

    try {
        const deleteEvent = db.transaction(() => {
            const event = db.prepare(`
                SELECT id FROM events
                WHERE id = ?
            `).get(eventId);

            if (!event) {
                return false;
            }

                        // イベント別得点を総合得点から差し引く
            db.prepare(`
                UPDATE users
                SET points = points - (
                    SELECT COALESCE(SUM(total_score), 0)
                    FROM prediction_scores
                    WHERE prediction_scores.user_id = users.id
                    AND prediction_scores.event_id = ?
                )
                WHERE id IN (
                    SELECT user_id
                    FROM prediction_scores
                    WHERE event_id = ?
                )
            `).run(eventId, eventId);

            // 採点結果を削除
            db.prepare(`
                DELETE FROM prediction_scores
                WHERE event_id = ?
            `).run(eventId);

            // 正解データを削除
            db.prepare(`
                DELETE FROM event_answers
                WHERE event_id = ?
            `).run(eventId);

            // 予想投稿を削除
            db.prepare(`
                DELETE FROM predictions
                WHERE event_id = ?
            `).run(eventId);

            db.prepare(`
                DELETE FROM events
                WHERE id = ?
            `).run(eventId);

            return true;
        });

        const deleted = deleteEvent();

        if (!deleted) {
            return res.status(404).json({
                success: false,
                message: "イベントが見つかりません"
            });
        }

        res.json({
            success: true,
            message: "イベントを削除しました"
        });

    } catch (error) {
        console.error(error);

        res.status(500).json({
            success: false,
            message: "イベントの削除に失敗しました"
        });
    }
});

// 予想投稿登録API
app.post("/api/predictions", (req, res) => {
    const userId = req.session.userId;

    const {
        eventId,
        specialty,
        skill,
        helpTime,
        capacity,
        ingredient1,
        ingredient2,
        ingredient3
    } = req.body;

    if (!userId) {
        return res.status(401).json({
            success: false,
            message: "ログインしてください"
        });
    }

    if (
        !eventId ||
        !specialty ||
        !skill ||
        !helpTime ||
        !capacity ||
        !ingredient1 ||
        !ingredient2 ||
        !ingredient3
    ) {
        return res.status(400).json({
            success: false,
            message: "入力されていない項目があります"
        });
    }

    try {
        // ユーザーの存在確認
        const user = db.prepare(
            "SELECT id FROM users WHERE id = ?"
        ).get(userId);

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "ユーザーが見つかりません"
            });
        }

        // イベントの存在と受付状態を確認
        const event = db.prepare(
            "SELECT * FROM events WHERE id = ?"
        ).get(eventId);

        if (!event) {
            return res.status(404).json({
                success: false,
                message: "イベントが見つかりません"
            });
        }

        if (
            event.status !== "open" ||
            !event.deadline ||
            new Date() > new Date(event.deadline)
        ) {
            return res.status(400).json({
                success: false,
                message: "このイベントの予想受付は終了しています"
            });
        }

        const id = "prediction_" + crypto.randomUUID();

        db.prepare(`
            INSERT INTO predictions (
                id,
                user_id,
                event_id,
                specialty,
                skill,
                help_time,
                capacity,
                ingredient1,
                ingredient2,
                ingredient3,
                created_at
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `).run(
            id,
            userId,
            eventId,
            specialty,
            skill,
            Number(helpTime),
            Number(capacity),
            ingredient1,
            ingredient2,
            ingredient3,
            new Date().toISOString()
        );

        res.json({
            success: true,
            message: "予想を投稿しました"
        });

    } catch (error) {
        console.error(error);

        res.status(500).json({
            success: false,
            message: "予想投稿に失敗しました。同じイベントに投稿済みの可能性があります"
        });
    }
});


// 予想投稿削除API
app.delete("/api/predictions/:predictionId", (req, res) => {
    const userId = req.session.userId;
    const predictionId = req.params.predictionId;

    if (!userId) {
        return res.status(401).json({
            success: false,
            message: "ログインしてください"
        });
    }

    try {
        const prediction = db.prepare(`
    SELECT
        predictions.id,
        predictions.user_id,
        events.deadline,
        events.status
    FROM predictions
    JOIN events ON predictions.event_id = events.id
    WHERE predictions.id = ?
`).get(predictionId);

        if (!prediction) {
            return res.status(404).json({
                success: false,
                message: "予想投稿が見つかりません"
            });
        }

        if (prediction.user_id !== userId) {
            return res.status(403).json({
                success: false,
                message: "自分の投稿だけ削除できます"
            });
        }

        if (
    prediction.status !== "open" ||
    !prediction.deadline ||
    new Date() > new Date(prediction.deadline)
) {
    return res.status(400).json({
        success: false,
        message: "受付終了後は予想を削除できません"
    });
}



        db.prepare(`
            DELETE FROM predictions
            WHERE id = ?
        `).run(predictionId);

        res.json({
            success: true,
            message: "予想を削除しました"
        });

    } catch (error) {
        console.error(error);

        res.status(500).json({
            success: false,
            message: "予想の削除に失敗しました"
        });
    }
});


// ユーザーごとの予想履歴を取得
app.get("/api/users/:userId/predictions", (req, res) => {
    try {
        const userId = req.session.userId;

        if (!userId) {
            return res.status(401).json({
                success: false,
                message: "ログインしてください"
            });
        }

        const predictions = db.prepare(`
            SELECT
                p.id,
                p.user_id AS userId,
                p.event_id AS eventId,
                e.title AS eventTitle,
                e.pokemon_name AS pokemonName,
                p.specialty,
                p.skill,
                p.help_time AS helpTime,
                p.capacity,
                p.ingredient1,
                p.ingredient2,
                p.ingredient3,
                p.created_at AS date,
ps.total_score AS totalScore
            FROM predictions p
JOIN events e ON p.event_id = e.id
LEFT JOIN prediction_scores ps ON p.id = ps.prediction_id
WHERE p.user_id = ?
            ORDER BY p.created_at DESC
        `).all(userId);

        res.json({ predictions });

    } catch (error) {
        console.error(error);
        res.status(500).json({
            message: "予想履歴の取得に失敗しました"
        });
    }
});
// 管理者ログアウト
app.post("/admin/logout", (req, res) => {
    req.session.destroy(() => {
        res.json({ success: true });
    });
});

// ログイン状態の確認
app.get("/admin/status", (req, res) => {
    res.json({ isAdmin: req.session.isAdmin === true });
});

// ユーザーログイン状態の確認
app.get("/api/users/me", (req, res) => {
    if (!req.session.userId) {
        return res.status(401).json({
            success: false,
            message: "ログインしていません"
        });
    }

    const user = db.prepare(`
        SELECT id, username, points
        FROM users
        WHERE id = ?
    `).get(req.session.userId);

    if (!user) {
        return res.status(401).json({
            success: false,
            message: "ユーザーが見つかりません"
        });
    }

    res.json({
        success: true,
        user: user
    });
});

// ユーザーログアウト
app.post("/api/users/logout", (req, res) => {
    delete req.session.userId;

    req.session.save((error) => {
        if (error) {
            console.error(error);

            return res.status(500).json({
                success: false,
                message: "ログアウトに失敗しました"
            });
        }

        res.json({
            success: true,
            message: "ログアウトしました"
        });
    });
});

// トップページをhome.htmlに変更
app.get("/", (req, res) => {
    res.sendFile(__dirname + "/public/home.html");
});
// サイトのファイルを公開
app.use(express.static(__dirname + "/public"));

// サーバー起動
app.listen(PORT, () => {
    console.log(`サーバー起動：http://localhost:${PORT}`);
});
