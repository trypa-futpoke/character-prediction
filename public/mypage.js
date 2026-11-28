
let user = null;

async function loadUser() {
    try {
        const response = await fetch("/api/users/me");

        if (!response.ok) {
            alert("ログインが必要です");
            location.href = "home.html";
            return;
        }

        const result = await response.json();

        const savedUser = JSON.parse(
            localStorage.getItem("pokemon-sleep-user")
        );

        user = {
            ...result.user,
            transferCode: savedUser ? savedUser.transferCode : ""
        };

    } catch (error) {
        console.error(error);
        alert("ユーザー情報を取得できませんでした");
        location.href = "home.html";
    }
}

loadUser().then(function() {
    if (user) {
        document.getElementById("mypage-username").textContent = user.username;
    document.getElementById("mypage-userid").textContent = user.id;
    document.getElementById("mypage-points").textContent = user.points + "点";
    document.getElementById("mypage-transfercode").textContent = user.transferCode;
} else {
    alert("ユーザー登録が必要です");
    location.href = "home.html";
}

if (user) {
document.getElementById("copy-transfer-code").addEventListener("click", function() {
    navigator.clipboard.writeText(user.transferCode)
        .then(function() {
            alert("引き継ぎコードをコピーしました");
        })
        .catch(function() {
            alert("コピーできませんでした");
        });
});


// SQLiteから自分の予想履歴を取得
(async function() {
    const predictionList = document.getElementById("mypage-prediction-list");

    try {
        const response = await fetch(
            `/api/users/${user.id}/predictions`
        );

        const result = await response.json();

        if (!response.ok) {
            predictionList.textContent = "予想履歴を取得できませんでした";
            return;
        }

        const myPredictions = result.predictions;

        document.getElementById("mypage-prediction-count").textContent =
            `投稿数：${myPredictions.length}件`;

        if (myPredictions.length === 0) {
            predictionList.textContent = "まだ予想を投稿していません";
            return;
        }

        myPredictions.forEach(function(data) {
            const prediction = document.createElement("div");
            prediction.className = "mypage-prediction-card";

            prediction.innerHTML = `
                <h3>${data.pokemonName}の予想</h3>
                <small>投稿日時：${new Date(data.date).toLocaleString("ja-JP")}</small>
                <p>イベント：${data.eventTitle}</p>
                                <p>このイベントの得点：${
                    data.totalScore !== null && data.totalScore !== undefined
                        ? data.totalScore + "点"
                        : "未採点"
                }</p>
                <p>得意：${data.specialty}</p>
                <p>メインスキル：${data.skill}</p>
                <p>おてつだい時間：${data.helpTime}秒</p>
                <p>最大所持数：${data.capacity}</p>

                <div class="mypage-ingredients">
                    <div>
                        <p>Lv.1</p>
                        <img src="image/${data.ingredient1}.png" class="mypage-ingredient-image">
                    </div>
                    <div>
                        <p>Lv.30</p>
                        <img src="image/${data.ingredient2}.png" class="mypage-ingredient-image">
                    </div>
                    <div>
                        <p>Lv.60</p>
                        <img src="image/${data.ingredient3}.png" class="mypage-ingredient-image">
                    </div>
                </div>
            `;

            predictionList.appendChild(prediction);
        });

    } catch (error) {
        console.error(error);
        predictionList.textContent = "サーバーとの通信に失敗しました";
    }
})();
}
});

// ユーザーログアウト
document.getElementById("user-logout-button").addEventListener("click", async function() {
    const confirmed = confirm("ログアウトしますか？");

    if (!confirmed) {
        return;
    }

    try {
        const response = await fetch("/api/users/logout", {
            method: "POST"
        });

        const result = await response.json();

        if (!response.ok) {
            alert(result.message || "ログアウトに失敗しました");
            return;
        }

        localStorage.removeItem("pokemon-sleep-user");

        alert("ログアウトしました");
        location.href = "home.html";

    } catch (error) {
        console.error(error);
        alert("サーバーとの通信に失敗しました");
    }
});