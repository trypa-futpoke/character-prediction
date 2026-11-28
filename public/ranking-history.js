
async function loadRankingHistory() {
    const container = document.getElementById("ranking-history-list");

    try {
        const response = await fetch("/api/ranking/history");
        const result = await response.json();

        if (!response.ok || !result.success) {
            throw new Error("ランキング履歴の取得に失敗しました");
        }

        container.innerHTML = "";

        if (result.events.length === 0) {
            container.textContent = "過去のランキングはまだありません";
            return;
        }

        for (const event of result.events) {
            const section = document.createElement("section");

            const heading = document.createElement("h2");
            heading.textContent = `${event.title}（${event.pokemonName}）`;

            const rankingContainer = document.createElement("div");
            rankingContainer.textContent = "読み込み中...";

            section.append(heading, rankingContainer);
            container.appendChild(section);

            const rankingResponse = await fetch(
                `/api/ranking/events/${event.id}`
            );

            const rankingResult = await rankingResponse.json();

            if (!rankingResponse.ok || !rankingResult.success) {
                rankingContainer.textContent =
                    "ランキングを取得できませんでした";
                continue;
            }

            rankingContainer.innerHTML = "";

            const table = document.createElement("table");

            const thead = document.createElement("thead");
            thead.innerHTML = `
                <tr>
                    <th>順位</th>
                    <th>ユーザー名</th>
                    <th>得点</th>
                </tr>
            `;

            const tbody = document.createElement("tbody");

            let previousPoints = null;
            let currentRank = 0;

            rankingResult.ranking.forEach((user, index) => {
                if (user.points !== previousPoints) {
                    currentRank = index + 1;
                }

                previousPoints = user.points;

                const tr = document.createElement("tr");

                const rankCell = document.createElement("td");
                rankCell.textContent = `${currentRank}位`;

                const nameCell = document.createElement("td");
                nameCell.textContent = user.username;

                const pointsCell = document.createElement("td");
                pointsCell.textContent = `${user.points} pt`;

                tr.append(rankCell, nameCell, pointsCell);
                tbody.appendChild(tr);
            });

            table.append(thead, tbody);
            rankingContainer.appendChild(table);
        }

    } catch (error) {
        console.error(error);
        container.textContent =
            "ランキング履歴を取得できませんでした";
    }
}

loadRankingHistory();
