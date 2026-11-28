

const form = document.getElementById("prediction-form");
const predictionList = document.getElementById("prediction-list");
const submitButton = document.getElementById("submit-prediction");
// X共有ボタン
const xShareArea = document.getElementById("x-share-area");
const xShareButton = document.getElementById("x-share-button");

// 共有する予想データ
let lastPostedPrediction = null;
const predictionCount = document.getElementById("prediction-count");
// 現在の予想対象ポケモン
let targetPokemon = localStorage.getItem("targetPokemon") || "";
// 現在選択している予想イベント
let selectedEvent = null;
// 現在の予想イベント名
let eventTitle = localStorage.getItem("eventTitle") || "ピカチュウ性能予想";
// 保存済みの受付終了日時を読み込む
document.getElementById("event-title").textContent =
    "イベントを選択してください";

document.getElementById("target-pokemon").textContent = "";

document.getElementById("deadline-display").textContent =
    "予想受付終了日時：未選択";


let predictions = [];
// サーバー側のログインユーザー情報
let currentUser = null;

async function loadCurrentUser() {
    try {
        const response = await fetch("/api/users/me");

        if (!response.ok) {
            currentUser = null;
            return;
        }

        const data = await response.json();
        currentUser = data.user;

    } catch (error) {
        console.error(error);
        currentUser = null;
    }
}

// 投稿ボタンの状態を更新
function updateSubmitButton() {
    if (!selectedEvent) {
        submitButton.disabled = true;
        submitButton.textContent = "イベントを選択してください";
        return;
    }

    const deadline = selectedEvent.deadline;

    if (deadline && new Date() > new Date(deadline)) {
        submitButton.disabled = true;
        submitButton.textContent = "受付終了";
    } else {
        submitButton.disabled = false;
        submitButton.textContent = "予想を投稿する";
    }
}

// 投稿数を更新する関数
function updatePredictionCount() {
    predictionCount.textContent = `投稿数：${predictions.length}件`;
}
// 予想を画面に表示する関数
function displayPrediction(data) {
    const date = new Date(data.date).toLocaleString("ja-JP");
    const prediction = document.createElement("div");
    prediction.className = "prediction-item";

    prediction.innerHTML = `
        <h3>投稿された予想</h3>
        <p>予想対象：${data.pokemonName || "未設定"}</p>
        <p>投稿日時：${date}</p>
        <p>得意：${data.specialty}</p>
        <p>メインスキル：${data.skill}</p>
        <p>おてつだい時間：${data.helpTime}秒</p>
        <p>最大所持数：${data.capacity}</p>
        <p>Lv.1食材：${data.ingredient1}</p>
        <p>Lv.30食材：${data.ingredient2}</p>
        <p>Lv.60食材：${data.ingredient3}</p>
    `;

    // 自分の投稿だけ削除ボタンを表示
if (currentUser && currentUser.id === data.userId) {

    
    const deleteButton = document.createElement("button");
    deleteButton.textContent = "この予想を削除";
    deleteButton.className = "delete-button";

    deleteButton.addEventListener("click", async function() {
        if (!confirm("この予想を削除しますか？")) {
            return;
        }

        try {
            const response = await fetch(
                `/api/predictions/${data.id}`,
                {
                    method: "DELETE",
                    headers: {
                        "Content-Type": "application/json"
                    },
                
                }
            );

            const result = await response.json();

            if (!response.ok) {
                alert(result.message || "削除に失敗しました");
                return;
            }

            await loadEventPredictions(selectedEvent.id);
            alert("予想を削除しました");

        } catch (error) {
            console.error(error);
            alert("サーバーとの通信に失敗しました");
        }
    });

    prediction.appendChild(deleteButton);
}

    predictionList.appendChild(prediction);
}

// 保存済みの予想をすべて表示
predictions.forEach(displayPrediction);
updatePredictionCount();
updateSubmitButton();

// 投稿処理
form.addEventListener("submit", async function(event) {
    event.preventDefault();
    if (!selectedEvent) {
    alert("先に予想イベントを選択してください。");
    return;
}

        // 未登録ユーザーの投稿を制限
if (!currentUser) {
    alert("予想を投稿するにはログインが必要です。");
    return;
}

// 選択中イベントの受付終了日時を確認
const deadline = selectedEvent.deadline;

if (deadline && new Date() > new Date(deadline)) {
    alert("予想受付は終了しました");
    return;
}

if (
    !document.getElementById("ingredient1").value ||
    !document.getElementById("ingredient2").value ||
    !document.getElementById("ingredient3").value
) {
    alert("Lv.1・Lv.30・Lv.60の食材をすべて選択してください");
    return;
}
    const data = {
        date: new Date().toISOString(),
        pokemonName: targetPokemon,
        specialty: document.getElementById("specialty").value,
        skill: document.getElementById("skill").value,
        helpTime: document.getElementById("help-time").value,
        capacity: document.getElementById("capacity").value,
        ingredient1: document.getElementById("ingredient1").value,
        ingredient2: document.getElementById("ingredient2").value,
        ingredient3: document.getElementById("ingredient3").value
    };

    // サーバーに予想を送信
try {
    const response = await fetch("/api/predictions", {
        method: "POST",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify({
            eventId: selectedEvent.id,
            specialty: data.specialty,
            skill: data.skill,
            helpTime: data.helpTime,
            capacity: data.capacity,
            ingredient1: data.ingredient1,
            ingredient2: data.ingredient2,
            ingredient3: data.ingredient3
        })
    });

    const result = await response.json();

    if (!response.ok) {
        alert(result.message || "予想の投稿に失敗しました");
        return;
    }

    // 投稿一覧を再取得
    await loadEventPredictions(selectedEvent.id);

    // Xで共有する予想内容を保存
    lastPostedPrediction = {
        ...data,
        eventTitle: selectedEvent.title,
        pokemonName: targetPokemon
    };

    // X共有ボタンを表示
    xShareArea.style.display = "block";

    alert("予想を投稿しました！");

} catch (error) {
    console.error(error);
    alert("サーバーとの通信に失敗しました");
}
});


// X共有ボタンを押したときの処理
xShareButton.addEventListener("click", function() {
    if (!lastPostedPrediction) {
        alert("共有する予想がありません");
        return;
    }

    const postText =
        `${lastPostedPrediction.pokemonName}の性能を予想しました！\n` +
        `これに決めた！！\n\n` +
        `#とりぱのツール\n` +
        `${window.location.origin}`;

    const shareUrl = new URL("https://twitter.com/intent/tweet");
    shareUrl.searchParams.set("text", postText);

    window.open(shareUrl.toString(), "_blank", "noopener,noreferrer");
});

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


function createIngredientButtons(number) {
    const buttonsArea = document.getElementById(`ingredient${number}-buttons`);
    const ingredientInput = document.getElementById(`ingredient${number}`);

    ingredients.forEach(function(ingredient) {
        const button = document.createElement("button");
        button.type = "button";
        button.className = "ingredient-button";

        const image = document.createElement("img");
        image.src = `image/${ingredient}.png`;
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

        buttonsArea.appendChild(button);
    });
}

createIngredientButtons(1);
createIngredientButtons(2);
createIngredientButtons(3);

// イベント一覧を取得して表示
async function loadEvents() {
    const eventList = document.getElementById("event-selection-list");

    try {
        const response = await fetch("/api/events");
        const data = await response.json();

        if (!response.ok) {
            eventList.textContent = "イベントを取得できませんでした";
            return;
        }

        eventList.innerHTML = "";

        const openEvents = data.events.filter(function(event) {
            return event.status === "open" &&
                new Date(event.deadline) > new Date();
        });

        if (openEvents.length === 0) {
            eventList.textContent = "現在開催中のイベントはありません";
            return;
        }

openEvents.forEach(function(event) {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = event.title + "（" + event.pokemonName + "）";

    button.addEventListener("click", async function() {
        // 選択したイベントを保存
        selectedEvent = event;

        // 対象ポケモンを更新
        targetPokemon = event.pokemonName;

        // イベント情報を表示
        document.getElementById("event-title").textContent = event.title;
        document.getElementById("target-pokemon").textContent =
            "現在の予想対象：" + event.pokemonName;
        document.getElementById("deadline-display").textContent =
            "予想受付終了日時：" +
            new Date(event.deadline).toLocaleString("ja-JP");

        // 投稿フォームを有効にする
        form.classList.remove("event-disabled");

        // 前のイベントの予想を消して、選択したイベントの予想を読み込む
        predictionList.innerHTML = "";
        predictions = [];
        updatePredictionCount();
        updateSubmitButton();

        await loadEventPredictions(event.id);
    });

    eventList.appendChild(button);
});


    } catch (error) {
        console.error(error);
        eventList.textContent = "サーバーとの通信に失敗しました";
    }
}

// 選択したイベントの予想投稿を取得
async function loadEventPredictions(eventId) {
    try {
        const response = await fetch(
            `/api/events/${eventId}/predictions`
        );

        const data = await response.json();

        if (!response.ok) {
            alert("予想投稿を取得できませんでした");
            return;
        }

        predictions = data.predictions;

        predictionList.innerHTML = "";

        predictions.forEach(function(prediction) {
            displayPrediction(prediction);
        });

 

        updatePredictionCount();

    } catch (error) {
        console.error(error);
        alert("サーバーとの通信に失敗しました");
    }
}

loadCurrentUser().then(function() {
    loadEvents();
});




