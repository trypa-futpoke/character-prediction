

// ログイン状態に応じて引き継ぎコード欄を表示・非表示にする
async function checkLoginStatus() {
    try {
        const response = await fetch("/api/users/me");

        const loginSection = document.getElementById("user-login");

        if (response.ok) {
            loginSection.style.display = "none";
        } else {
            loginSection.style.display = "block";
        }

    } catch (error) {
        console.error(error);
    }
}

checkLoginStatus();
const registerButton = document.getElementById("register-button");

// 新規ユーザー登録
registerButton.addEventListener("click", async function() {
    const username = document.getElementById("username").value.trim();

    if (username === "") {
        alert("ユーザー名を入力してください");
        return;
    }

    try {
        const response = await fetch("/api/users/register", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                username: username
            })
        });

        const result = await response.json();

        if (!response.ok) {
            alert(result.message || "登録に失敗しました");
            return;
        }

    const user = result.user;

// サーバー側のログイン状態を確認
const loginResponse = await fetch("/api/users/me");

if (!loginResponse.ok) {
    alert("ログイン状態の確認に失敗しました");
    return;
}

localStorage.setItem(
    "pokemon-sleep-user",
    JSON.stringify(user)
);

        alert(
            "登録が完了しました\n\n" +
            "引き継ぎコード：\n" +
            user.transferCode +
            "\n\nこのコードを保存してください。"
        );

        location.reload();

    } catch (error) {
        console.error(error);
        alert("サーバーに接続できませんでした");
    }
});

// 登録済みユーザーの表示
const savedUser = localStorage.getItem("pokemon-sleep-user");

if (savedUser) {
    const user = JSON.parse(savedUser);

    document.getElementById("user-registration").style.display = "none";

    const userInfo = document.createElement("div");
    userInfo.className = "home-user-info";

    userInfo.innerHTML = `
        <h3>ユーザー情報</h3>
        <p>ユーザー名：${user.username}</p>
       <p>ポイント：${user.points}点</p>
<button id="copy-transfer-code" type="button">
            引き継ぎコードをコピー
        </button>
        <button
    id="logout-button"
    type="button"
    style="
        background-color: #dc3545;
        color: white;
        font-size: 12px;
        padding: 5px 12px;
        border: none;
        border-radius: 5px;
        cursor: pointer;
        width: auto;
display: inline-block;
    "
>
    ログアウト
</button>
    `;

    document.getElementById("user-registration").after(userInfo);

    document.getElementById("copy-transfer-code").addEventListener("click", function() {
        navigator.clipboard.writeText(user.transferCode)
            .then(function() {
                alert("引き継ぎコードをコピーしました");
            })
            .catch(function() {
                alert("コピーできませんでした");
            });
    });
    // ログアウト処理
document.getElementById("logout-button").addEventListener("click", async function() {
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
        location.reload();

    } catch (error) {
        console.error(error);
        alert("サーバーとの通信に失敗しました");
    }
});
}

// 引き継ぎコードによるログイン
const loginButton = document.getElementById("login-button");

loginButton.addEventListener("click", async function() {
    const transferCode = document.getElementById("transfer-code").value.trim();

    if (transferCode === "") {
        alert("引き継ぎコードを入力してください");
        return;
    }

    try {
        const response = await fetch("/api/users/login", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                transferCode: transferCode
            })
        });

        const result = await response.json();

        if (!response.ok) {
            alert(result.message || "ログインに失敗しました");
            return;
        }

        localStorage.setItem(
            "pokemon-sleep-user",
            JSON.stringify(result.user)
        );

        alert("ログインしました");
        location.reload();

    } catch (error) {
        console.error(error);
        alert("サーバーに接続できませんでした");
    }
});


// 性能予想メニューのクリック処理
const predictionMenu = document.getElementById("prediction-menu");

predictionMenu.addEventListener("click", async function(event) {
    event.preventDefault();

    try {
        const response = await fetch("/api/users/me");

        if (!response.ok) {
            alert("予想を投稿するにはログインが必要です。");
            location.href = "home.html";
            return;
        }

        location.href = "index.html";

    } catch (error) {
        console.error(error);
        alert("サーバーとの通信に失敗しました");
    }
});


