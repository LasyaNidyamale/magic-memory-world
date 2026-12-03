
const $ = id => document.getElementById(id);

const screens = [
    "home-screen", "difficulty-screen", "instructions-screen",
    "game-screen", "levels-screen", "history-screen", "win-screen"
];

const symbols = [
    "🐱", "🐶", "🦊", "🐼", "🦁", "🐸", "🐵", "🐯",
    "🌸", "🌻", "🌹", "🌷", "🌺", "🌼", "🌵", "🍀",
    "🦋", "🐝", "🐞", "🦄", "⭐", "🌙", "☀️", "🌈",
    "💎", "❤️", "💜", "💛", "🍄", "🍓", "🍉", "🍒",
    "🎈", "🎀", "👑", "🔮", "🪄", "🎁", "🧸", "🚀"
];

let player = "";
let difficulty = "Easy";
let currentLevel = 1;
let unlockedLevel = Number(localStorage.getItem("mmwUnlocked") || 1);
let moves = 0;
let score = 0;
let seconds = 0;
let matchedPairs = 0;
let firstCard = null;
let lockBoard = false;
let timerInterval = null;
let cards = [];
let history = JSON.parse(localStorage.getItem("mmwHistory") || "[]");

function showScreen(screenId) {
    screens.forEach(id => $(id).classList.add("hidden"));
    $(screenId).classList.remove("hidden");
}

$("start-button").addEventListener("click", () => {
    const name = $("player-name").value.trim();

    if (!name) {
        alert("Please enter your name first!");
        return;
    }

    player = name;
    $("display-name").textContent = player;
    showScreen("difficulty-screen");
});

document.querySelectorAll(".difficulty-button").forEach(button => {
    button.addEventListener("click", () => {
        difficulty = button.dataset.level;
        showScreen("instructions-screen");
    });
});

$("play-button").addEventListener("click", () => {
    currentLevel = 1;
    startGame();
});

function getPairCount() {
    const base = difficulty === "Easy" ? 4 :
                 difficulty === "Medium" ? 6 : 8;

    return Math.min(base + Math.floor((currentLevel - 1) / 10), 18);
}

function startGame() {
    clearInterval(timerInterval);

    moves = 0;
    score = 0;
    seconds = 0;
    matchedPairs = 0;
    firstCard = null;
    lockBoard = false;

    $("moves").textContent = moves;
    $("score").textContent = score;
    $("timer").textContent = seconds;
    $("level-number").textContent = currentLevel;

    const pairCount = getPairCount();
    const selected = symbols.slice(0, pairCount);
    cards = [...selected, ...selected];

    // Shuffle cards
    for (let i = cards.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [cards[i], cards[j]] = [cards[j], cards[i]];
    }

    const board = $("game-board");
    board.innerHTML = "";

    const columns = cards.length <= 12 ? 4 : 6;
    board.style.gridTemplateColumns = `repeat(${columns}, minmax(0, 110px))`;

    cards.forEach((symbol, index) => {
        const card = document.createElement("button");
        card.className = "memory-card";
        card.textContent = "❔";
        card.dataset.symbol = symbol;
        card.dataset.index = index;
        card.setAttribute("aria-label", "Hidden card");

        card.addEventListener("click", () => flipCard(card));
        board.appendChild(card);
    });

    showScreen("game-screen");

    timerInterval = setInterval(() => {
        seconds++;
        $("timer").textContent = seconds;
    }, 1000);
}

function flipCard(card) {
    if (
        lockBoard ||
        card.classList.contains("flipped") ||
        card.classList.contains("matched")
    ) {
        return;
    }

    card.textContent = card.dataset.symbol;
    card.classList.add("flipped");
    card.setAttribute("aria-label", card.dataset.symbol);

    if (!firstCard) {
        firstCard = card;
        return;
    }

    moves++;
    $("moves").textContent = moves;

    if (firstCard.dataset.symbol === card.dataset.symbol) {
        firstCard.classList.add("matched");
        card.classList.add("matched");

        firstCard.classList.remove("flipped");
        card.classList.remove("flipped");

        matchedPairs++;
        score += 100;
        $("score").textContent = score;

        firstCard = null;

        if (matchedPairs === cards.length / 2) {
            setTimeout(finishGame, 500);
        }
    } else {
        lockBoard = true;

        setTimeout(() => {
            firstCard.textContent = "❔";
            card.textContent = "❔";

            firstCard.classList.remove("flipped");
            card.classList.remove("flipped");

            firstCard.setAttribute("aria-label", "Hidden card");
            card.setAttribute("aria-label", "Hidden card");

            firstCard = null;
            lockBoard = false;
        }, 850);
    }
}

function finishGame() {
    clearInterval(timerInterval);

    const bonus = Math.max(0, 500 - seconds * 2 - moves * 5);
    score += bonus;

    $("score").textContent = score;

    history.unshift({
        player,
        level: currentLevel,
        difficulty,
        score,
        seconds,
        moves,
        date: new Date().toLocaleDateString()
    });

    history = history.slice(0, 50);
    localStorage.setItem("mmwHistory", JSON.stringify(history));

    if (currentLevel === unlockedLevel && unlockedLevel < 100) {
        unlockedLevel++;
        localStorage.setItem("mmwUnlocked", unlockedLevel);
    }

    $("win-message").textContent =
        `Level ${currentLevel} completed! You scored ${score} points in ${seconds} seconds with ${moves} moves.`;

    $("next-level-button").textContent =
        currentLevel >= 100 ? "Finish Game 🏆" : "Next Level ➜";

    showScreen("win-screen");
}

$("next-level-button").addEventListener("click", () => {
    if (currentLevel >= 100) {
        showLevels();
        return;
    }

    currentLevel++;
    startGame();
});

$("levels-button").addEventListener("click", showLevels);
$("back-button").addEventListener("click", showLevels);
$("home-button").addEventListener("click", () => showScreen("home-screen"));

function showLevels() {
    clearInterval(timerInterval);

    const list = $("levels-list");
    list.innerHTML = "";

    for (let level = 1; level <= 100; level++) {
        const button = document.createElement("button");
        button.className = "level-button";

        if (level <= unlockedLevel) {
            button.textContent = level;
            button.addEventListener("click", () => {
                currentLevel = level;
                startGame();
            });
        } else {
            button.textContent = "🔒";
            button.classList.add("locked");
            button.disabled = true;
            button.title = `Complete level ${level - 1} to unlock`;
        }

        list.appendChild(button);
    }

    showScreen("levels-screen");
}

function showHistory() {
    const list = $("history-list");
    list.innerHTML = "";

    if (history.length === 0) {
        list.textContent = "No games completed yet. Start playing!";
    } else {
        history.forEach(item => {
            const entry = document.createElement("p");
            entry.textContent =
                `${item.player} | Level ${item.level} | ${item.difficulty} | ` +
                `Score: ${item.score} | Time: ${item.seconds}s | ` +
                `Moves: ${item.moves} | ${item.date}`;

            list.appendChild(entry);
        });
    }

    showScreen("history-screen");
}

$("history-back-button").addEventListener("click", () => {
    showScreen("home-screen");
});

// Add a history button to the home screen
const historyButton = document.createElement("button");
historyButton.textContent = "📜 Game History";
historyButton.addEventListener("click", showHistory);
$("home-screen").querySelector(".panel").appendChild(historyButton);

// Add a levels button to the home screen
const levelsButton = document.createElement("button");
levelsButton.textContent = "🏆 View Levels";
levelsButton.addEventListener("click", () => {
    player = $("player-name").value.trim() || "Player";
    $("display-name").textContent = player;
    showLevels();
});
$("home-screen").querySelector(".panel").appendChild(levelsButton);
