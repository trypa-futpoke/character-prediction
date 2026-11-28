
// 総合ランキングを取得
async function loadOverallRanking() {
    const topThree = document.getElementById("top-three-ranking");
    const otherRanking = document.getElementById("other-ranking");

    try {
        const response = await fetch("/api/ranking");
        const result = await response.json();

        if (!response.ok || !result.success) {
            throw new Error("ランキングの取得に失敗しました");
        }

        topThree.innerHTML = "";
        otherRanking.innerHTML = "";

        const ranking = result.ranking;

        if (ranking.length === 0) {
            topThree.textContent = "ランキングデータがありません";
            return;
        }

        // 順位を計算
                // 順位を計算
        let previousPoints = null;
        let currentRank = 0;

        const rankedUsers = ranking.map((user, index) => {
            if (user.points !== previousPoints) {
                currentRank = index + 1;
            }

            previousPoints = user.points;

            return {
                ...user,
                rank: currentRank
            };
        });

        // ランキングカードを作成
        function createCard(user, position) {
            const card = document.createElement("div");

            card.className = position
                ? `top-three-card ${position}`
                : "other-ranking-card";

            const rank = document.createElement("div");
            rank.className = position
                ? "top-three-rank"
                : "other-ranking-rank";
            rank.textContent = `${user.rank}位`;

            const name = document.createElement("div");
            name.className = position
                ? "top-three-name"
                : "other-ranking-name";
            name.textContent = user.username;

            const points = document.createElement("div");
            points.className = position
                ? "top-three-points"
                : "other-ranking-points";
            points.textContent = `${user.points} pt`;

            card.append(rank, name, points);

            return card;
        }

        // 1位〜3位：表彰台形式
        const topUsers = rankedUsers.slice(0, 3);

        const podiumOrder = [
            { index: 1, position: "second" },
            { index: 0, position: "first" },
            { index: 2, position: "third" }
        ];

        podiumOrder.forEach(item => {
            const user = topUsers[item.index];

            if (user) {
                topThree.appendChild(
                    createCard(user, item.position)
                );
            }
        });

        // 4位〜9位：3列のグリッド形式
        rankedUsers.slice(3, 9).forEach(user => {
            otherRanking.appendChild(
                createCard(user, null)
            );
        });

    } catch (error) {
        console.error(error);
        topThree.textContent =
            "総合ランキングを取得できませんでした";
    }
}


// 過去イベントランキングを取得
async function loadPastEventRankings() {
    const container = document.getElementById("past-event-ranking-list");

    try {
        const response = await fetch("/api/ranking/events");
        const result = await response.json();

        if (!response.ok || !result.success) {
            throw new Error("過去イベントの取得に失敗しました");
        }

        container.innerHTML = "";

        if (result.events.length === 0) {
            container.textContent = "採点済みの過去イベントはありません";
            return;
        }

        for (const event of result.events) {
            const section = document.createElement("section");

            const heading = document.createElement("h3");
            heading.textContent = `${event.title}（${event.pokemonName}）`;

            const table = document.createElement("table");

            table.innerHTML = `
                <thead>
                    <tr>
                        <th>順位</th>
                        <th>ユーザー名</th>
                        <th>獲得点数</th>
                    </tr>
                </thead>
                <tbody></tbody>
            `;

            const tbody = table.querySelector("tbody");

            const rankingResponse = await fetch(
                `/api/ranking/events/${encodeURIComponent(event.id)}`
            );

            const rankingResult = await rankingResponse.json();

            if (!rankingResponse.ok || !rankingResult.success) {
                throw new Error("イベント別ランキングの取得に失敗しました");
            }

            let previousPoints = null;
            let currentRank = 0;

            rankingResult.ranking.forEach((user, index) => {
                if (user.points !== previousPoints) {
                    currentRank = index + 1;
                }

                const row = document.createElement("tr");

                const rankCell = document.createElement("td");
                rankCell.textContent = `${currentRank}位`;

                const nameCell = document.createElement("td");
                nameCell.textContent = user.username;

                const pointsCell = document.createElement("td");
                pointsCell.textContent = `${user.points} pt`;

                row.append(rankCell, nameCell, pointsCell);
                tbody.appendChild(row);

                previousPoints = user.points;
            });

            if (rankingResult.ranking.length === 0) {
                tbody.innerHTML = `
                    <tr><td colspan="3">ランキングデータがありません</td></tr>
                `;
            }

            section.append(heading, table);
            container.appendChild(section);
        }

    } catch (error) {
        console.error(error);
        container.textContent =
            "過去イベントランキングを取得できませんでした";
    }
}


// ページ読み込み時に実行
loadOverallRanking();
loadPastEventRankings();
