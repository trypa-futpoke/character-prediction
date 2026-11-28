

const adminLoginButton = document.getElementById("admin-login-button");
const adminLogoutButton = document.getElementById("admin-logout-button");
const adminControls = document.getElementById("admin-controls");
const adminLogin = document.getElementById("admin-login");
const loginMessage = document.getElementById("login-message");


const createEventButton = document.getElementById("create-event-button");

// 新しいイベントを登録
createEventButton.addEventListener("click", async function() {
    const title = document.getElementById("create-event-title").value.trim();
    const pokemonName = document.getElementById("create-event-pokemon").value.trim();
    const deadline = document.getElementById("create-event-deadline").value;

    if (!title || !pokemonName || !deadline) {
        alert("イベント名・ポケモン名・受付終了日時を入力してください");
        return;
    }

    try {
        const response = await fetch("/api/events", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                title: title,
                pokemonName: pokemonName,
                deadline: deadline
            })
        });

        const data = await response.json();

        if (!response.ok) {
            alert(data.message || "イベント登録に失敗しました");
            return;
        }

        alert("イベントを登録しました！");
        await loadAdminEvents();

        document.getElementById("create-event-title").value = "";
        document.getElementById("create-event-pokemon").value = "";
        document.getElementById("create-event-deadline").value = "";

    } catch (error) {
        console.error(error);
        alert("サーバーとの通信に失敗しました");
    }
});


// ログイン状態を画面に反映
function updateAdminDisplay(isAdmin) {
    adminControls.style.display = isAdmin ? "block" : "none";
    adminLogin.style.display = isAdmin ? "none" : "block";
}

async function checkAdminStatus() {
    try {
        const response = await fetch("/admin/status");
        const data = await response.json();

        updateAdminDisplay(data.isAdmin);

        if (data.isAdmin) {
            await loadAdminUsers();
        }

    } catch (error) {
        loginMessage.textContent = "サーバーとの通信に失敗しました";
    }
}

// 管理者ログイン
adminLoginButton.addEventListener("click", async function() {
    const password = document.getElementById("admin-password").value;

    try {
        const response = await fetch("/admin/login", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({ password })
        });

        const data = await response.json();

      if (data.success) {
    updateAdminDisplay(true);
    document.getElementById("admin-password").value = "";
    loginMessage.textContent = "";

    await loadAdminUsers();

    alert("管理者ログイン成功");
}
    } catch (error) {
        loginMessage.textContent = "サーバーとの通信に失敗しました";
    }
});

// 管理者ログアウト
adminLogoutButton.addEventListener("click", async function() {
    try {
        const response = await fetch("/admin/logout", {
            method: "POST"
        });

        if (!response.ok) {
            throw new Error("ログアウトに失敗しました");
        }

        updateAdminDisplay(false);
document.getElementById("admin-password").value = "";
loginMessage.textContent = "";

document.getElementById("admin-user-list").textContent =
    "管理者ログインしてください";

alert("ログアウトしました");
    } catch (error) {
        alert("ログアウトできませんでした");
    }
});



// 登録済みイベント一覧を表示
async function loadAdminEvents() {
    const eventList = document.getElementById("admin-event-list");

    try {
        const response = await fetch("/api/events");
        const data = await response.json();

        if (!response.ok) {
            eventList.textContent = "イベントを取得できませんでした";
            return;
        }

        eventList.innerHTML = "";

        if (data.events.length === 0) {
            eventList.textContent = "登録済みイベントはありません";
            return;
        }

        data.events.forEach(async function(event) {
            const item = document.createElement("div");

            const title = document.createElement("h4");
            title.textContent = event.title;

            const pokemon = document.createElement("p");
            pokemon.textContent = "対象ポケモン：" + event.pokemonName;

            const deadline = document.createElement("p");
            deadline.textContent =
                "受付終了：" + new Date(event.deadline).toLocaleString("ja-JP");

            const status = document.createElement("p");
status.textContent = "状態：" + event.status;

// 正解データ登録欄
const answerArea = document.createElement("div");
// 受付中のイベントでは正解データ設定を非表示にする
if (event.status === "open") {
    answerArea.style.display = "none";
}
answerArea.style.marginTop = "15px";
answerArea.style.padding = "10px";
answerArea.style.backgroundColor = "#f5f5f5";

// 登録済み正解データを取得
let savedAnswer = null;

if (event.status !== "open") {
    try {
        const response = await fetch(
            `/api/admin/events/${event.id}/answer`
        );

        const result = await response.json();

        if (result.success) {
            savedAnswer = result.answer;
        }
    } catch (error) {
        console.error("正解データの取得に失敗しました", error);
    }
}

// 正解データ設定欄の開閉ボタン
const answerToggleButton = document.createElement("button");
answerToggleButton.textContent = savedAnswer
    ? "登録済み／変更"
    : "正解データを設定";
answerToggleButton.style.display =
    event.status === "open" ? "none" : "block";
answerToggleButton.style.display =
    event.status === "open" ? "none" : "block";

answerArea.style.display = "none";

answerToggleButton.addEventListener("click", function() {
    const isHidden = answerArea.style.display === "none";

    answerArea.style.display = isHidden ? "block" : "none";

answerToggleButton.textContent = isHidden
    ? "正解データ設定を閉じる"
    : (savedAnswer ? "登録済み／変更" : "正解データを設定");
});

const answerTitle = document.createElement("h4");
answerTitle.textContent = "正解データ設定";

answerArea.appendChild(answerTitle);


// 得意・メインスキルの選択欄
const answerFields = [
    {
        id: "specialty",
        label: "得意",
        options: ["きのみ", "食材", "スキル"]
    },
    {
        id: "skill",
        label: "メインスキル",
        options: [
            "エナジーチャージS",
            "エナジーチャージM",
            "げんきオールS",
            "げんきエールS",
            "げんきチャージS",
            "食材ゲットS",
            "食材セレクトS",
            "料理パワーアップS",
            "料理チャンスS",
            "ゆめのかけらゲットS",
            "おてつだいサポートS",
            "おてつだいブースト",
            "きのみバースト",
            "ゆびをふる",
            "スキルコピー",
            "その他・新スキル"
        ]
    }
];

answerFields.forEach(function(field) {
    const label = document.createElement("label");
    label.textContent = field.label;
    label.style.display = "block";

    const select = document.createElement("select");
    select.id = "answer-" + field.id + "-" + event.id;
    select.required = true;

    const placeholder = document.createElement("option");
    placeholder.value = "";
    placeholder.textContent = "選択してください";
    select.appendChild(placeholder);

    field.options.forEach(function(option) {
        const optionElement = document.createElement("option");
        optionElement.value = option;
        optionElement.textContent = option;
        select.appendChild(optionElement);
    });

    // 登録済みデータを選択欄に反映
if (savedAnswer) {
    select.value = savedAnswer[field.id] || "";
}

    answerArea.appendChild(label);
    answerArea.appendChild(select);
});

// 食材選択ボタン
const ingredients = [
    "とくせんリンゴ",
    "モーモーミルク",
    "ワカクサ大豆",
    "あまいミツ",
    "マメミート",
    "あったかジンジャー",
    "あんみんトマト",
    "とくせんエッグ",
    "ピュアなオイル",
    "ほっこりポテト",
    "げきからハーブ",
    "ワカクサコーン",
    "リラックスカカオ",
    "めざましコーヒー",
    "つやつやアボカド",
    "あじわいキノコ",
    "ふといながねぎ",
    "ずっしりカボチャ",
    "おいしいシッポ",
    "ひとくちナッツ"
];

[1, 2, 3].forEach(function(number) {
    const level = number === 1 ? 1 : number === 2 ? 30 : 60;

    const label = document.createElement("label");
    label.textContent = "Lv." + level + "食材";
    label.style.display = "block";

    const buttonsArea = document.createElement("div");
    buttonsArea.className = "ingredient-buttons";

    const ingredientInput = document.createElement("input");
    ingredientInput.type = "hidden";
    ingredientInput.id = "answer-ingredient" + number + "-" + event.id;

// 登録済み食材を反映
if (savedAnswer) {
    ingredientInput.value = savedAnswer["ingredient" + number] || "";
}

    ingredients.forEach(function(ingredient) {
        const button = document.createElement("button");
        button.type = "button";
        button.className = "ingredient-button";

        const image = document.createElement("img");
        image.src = "image/" + ingredient + ".png";
        image.alt = ingredient;
        image.className = "ingredient-image";

        const name = document.createElement("span");
        name.textContent = ingredient;

        button.appendChild(image);
        button.appendChild(name);

        button.addEventListener("click", function() {
            ingredientInput.value = ingredient;

            buttonsArea.querySelectorAll(".ingredient-button").forEach(function(item) {
                item.classList.remove("selected");
            });

            button.classList.add("selected");
        });
// 登録済み食材なら選択状態にする
if (ingredientInput.value === ingredient) {
    button.classList.add("selected");
}
        buttonsArea.appendChild(button);
    });

    answerArea.appendChild(label);
    answerArea.appendChild(buttonsArea);
    answerArea.appendChild(ingredientInput);
});

const timeLabel = document.createElement("label");
timeLabel.textContent = "おてつだい時間（秒）";
timeLabel.style.display = "block";

const timeInput = document.createElement("input");
timeInput.type = "number";
timeInput.id = "answer-helpTime-" + event.id;
timeInput.min = "50";
timeInput.step = "50";
timeInput.value = "2000";
timeInput.required = true;
timeInput.placeholder = "例：3000";

answerArea.appendChild(timeLabel);
answerArea.appendChild(timeInput);

const capacityLabel = document.createElement("label");
capacityLabel.textContent = "最大所持数";
capacityLabel.style.display = "block";

const capacityInput = document.createElement("input");
capacityInput.type = "number";
capacityInput.id = "answer-capacity-" + event.id;
capacityInput.min = "1";
capacityInput.required = true;
capacityInput.placeholder = "例：15";

answerArea.appendChild(capacityLabel);
answerArea.appendChild(capacityInput);

const saveAnswerButton = document.createElement("button");
saveAnswerButton.textContent = "正解データを登録";

saveAnswerButton.addEventListener("click", async function() {
    const answer = {
        specialty: document.getElementById("answer-specialty-" + event.id).value.trim(),
        skill: document.getElementById("answer-skill-" + event.id).value.trim(),
        helpTime: document.getElementById("answer-helpTime-" + event.id).value,
        capacity: document.getElementById("answer-capacity-" + event.id).value,
        ingredient1: document.getElementById("answer-ingredient1-" + event.id).value.trim(),
        ingredient2: document.getElementById("answer-ingredient2-" + event.id).value.trim(),
        ingredient3: document.getElementById("answer-ingredient3-" + event.id).value.trim()
    };

    if (Object.values(answer).some(value => !value)) {
        alert("正解データをすべて入力してください");
        return;
    }

    const confirmMessage = event.status === "scored"
        ? "この内容で正解データを変更し、再採点しますか？\n既存の得点との差額がポイントに反映されます。"
        : "この内容で正解データを登録し、採点しますか？";

    if (!confirm(confirmMessage)) {
        return;
    }

    try {
        const response = await fetch(
            "/api/admin/events/" + encodeURIComponent(event.id) + "/answer",
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(answer)
            }
        );

        const data = await response.json();

        if (!response.ok) {
            alert(data.message || "正解データの登録と採点に失敗しました");
            return;
        }

        alert(
            data.message +
            "\n採点人数：" + data.scoredCount
        );

        await loadAdminEvents();

    } catch (error) {
        console.error(error);
        alert("サーバーとの通信に失敗しました");
    }
});

answerArea.appendChild(saveAnswerButton);



            // イベント削除ボタン
const deleteButton = document.createElement("button");
deleteButton.textContent = "イベントを削除";
deleteButton.style.backgroundColor = "#dc3545";
deleteButton.style.color = "white";

deleteButton.addEventListener("click", async function() {
    const confirmed = confirm(
        "このイベントと投稿された予想をすべて削除します。\n本当に削除しますか？"
    );

    if (!confirmed) {
        return;
    }

    try {
        const response = await fetch(
            "/api/events/" + encodeURIComponent(event.id),
            {
                method: "DELETE"
            }
        );

        const data = await response.json();

        if (!response.ok) {
            alert(data.message || "イベントの削除に失敗しました");
            return;
        }

        alert("イベントを削除しました");
        await loadAdminEvents();

    } catch (error) {
        console.error(error);
        alert("サーバーとの通信に失敗しました");
    }
});

            item.appendChild(title);
            item.appendChild(pokemon);
            item.appendChild(deadline);
            item.appendChild(status);
            item.appendChild(answerToggleButton);
            item.appendChild(answerArea);
            item.appendChild(deleteButton);

            item.style.border = "1px solid #ccc";
            item.style.padding = "10px";
            item.style.marginBottom = "10px";

            eventList.appendChild(item);
        });

    } catch (error) {
        console.error(error);
        eventList.textContent = "サーバーとの通信に失敗しました";
    }
}


// ページを開いたときにログイン状態を確認
checkAdminStatus();

// 登録済みイベントを読み込む
loadAdminEvents();

// 登録済みユーザー一覧を表示
async function loadAdminUsers() {
    const userList = document.getElementById("admin-user-list");

    try {
        const response = await fetch("/api/admin/users");
        const data = await response.json();

        if (!response.ok) {
            userList.textContent = "ユーザー情報を取得できませんでした";
            return;
        }

        userList.innerHTML = "";

        if (data.users.length === 0) {
            userList.textContent = "登録済みユーザーはいません";
            return;
        }

        data.users.forEach(function(user) {
            const item = document.createElement("div");

            const username = document.createElement("p");
            username.textContent = "ユーザー名：" + user.username;

            const transferCode = document.createElement("p");
            transferCode.textContent = "引き継ぎコード：" + user.transferCode;

            const points = document.createElement("p");
            points.textContent = "ポイント：" + user.points + "点";

            item.appendChild(username);
            item.appendChild(transferCode);
            item.appendChild(points);

            item.style.border = "1px solid #ccc";
            item.style.padding = "10px";
            item.style.marginBottom = "10px";

            userList.appendChild(item);
        });

    } catch (error) {
        console.error(error);
        userList.textContent = "サーバーとの通信に失敗しました";
    }
}