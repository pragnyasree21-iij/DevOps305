const cells = document.querySelectorAll(".cell");
const statusText = document.getElementById("status");
const restartBtn = document.getElementById("restart");
const modeToggle = document.getElementById("modeToggle");
const twoPlayerBtn = document.getElementById("twoPlayerBtn");
const aiBtn = document.getElementById("aiBtn");
const resetScoreBtn = document.getElementById("resetScore");

const scoreX = document.getElementById("scoreX");
const scoreO = document.getElementById("scoreO");
const scoreDraw = document.getElementById("scoreDraw");

let currentPlayer = "X";
let gameActive = true;
let vsComputer = true;

let gameState = ["", "", "", "", "", "", "", "", ""];

let xScore = 0;
let oScore = 0;
let drawScore = 0;

function loadScores() {
    xScore = parseInt(localStorage.getItem("xScore")) || 0;
    oScore = parseInt(localStorage.getItem("oScore")) || 0;
    drawScore = parseInt(localStorage.getItem("drawScore")) || 0;

    scoreX.textContent = xScore;
    scoreO.textContent = oScore;
    scoreDraw.textContent = drawScore;
}

loadScores();

const winningConditions = [
    [0,1,2],[3,4,5],[6,7,8],
    [0,3,6],[1,4,7],[2,5,8],
    [0,4,8],[2,4,6]
];

function handleCellClick(e) {
    const index = e.target.dataset.index;
    if (gameState[index] !== "" || !gameActive) return;

    makeMove(index, currentPlayer);

    if (vsComputer && gameActive && currentPlayer === "X") {
        setTimeout(computerMove, 400);
    } else {
        switchPlayer();
    }
}

function makeMove(index, player) {
    gameState[index] = player;
    cells[index].textContent = player;
    cells[index].classList.add(player.toLowerCase());
    checkWinner();
}

function switchPlayer() {
    currentPlayer = currentPlayer === "X" ? "O" : "X";
    statusText.textContent = `Player ${currentPlayer}'s Turn`;
}

function computerMove() {
    let emptyCells = gameState
        .map((val, idx) => val === "" ? idx : null)
        .filter(val => val !== null);

    if (emptyCells.length === 0) return;

    let randomIndex = emptyCells[Math.floor(Math.random() * emptyCells.length)];
    makeMove(randomIndex, "O");

    if (gameActive) {
        currentPlayer = "X";
        statusText.textContent = "Player X's Turn";
    }
}

function checkWinner() {
    for (let condition of winningConditions) {
        const [a,b,c] = condition;

        if (
            gameState[a] &&
            gameState[a] === gameState[b] &&
            gameState[a] === gameState[c]
        ) {
            cells[a].classList.add("win");
            cells[b].classList.add("win");
            cells[c].classList.add("win");

            gameActive = false;
            updateScore(gameState[a]);
            showWinner(gameState[a]);
            return;
        }
    }

    if (!gameState.includes("")) {
        gameActive = false;
        drawScore++;
        localStorage.setItem("drawScore", drawScore);
        scoreDraw.textContent = drawScore;
        statusText.textContent = "Game Draw!";
    }
}

function updateScore(player) {
    if (player === "X") {
        xScore++;
        localStorage.setItem("xScore", xScore);
        scoreX.textContent = xScore;
    } else {
        oScore++;
        localStorage.setItem("oScore", oScore);
        scoreO.textContent = oScore;
    }
}

function restartGame() {
    gameState = ["", "", "", "", "", "", "", "", ""];
    gameActive = true;
    currentPlayer = "X";
    statusText.textContent = "Player X's Turn";

    cells.forEach(cell => {
        cell.textContent = "";
        cell.classList.remove("x","o","win");
    });
}

function showWinner(player) {
    document.getElementById("winnerText").textContent = `${player} Wins! 🎉`;
    document.getElementById("winnerPopup").style.display = "flex";

    confetti({
        particleCount: 150,
        spread: 90,
        origin: { y: 0.6 }
    });
}

function closePopup() {
    document.getElementById("winnerPopup").style.display = "none";
    restartGame();
}

resetScoreBtn.addEventListener("click", () => {
    xScore = 0;
    oScore = 0;
    drawScore = 0;
    localStorage.clear();
    loadScores();
});

twoPlayerBtn.addEventListener("click", () => {
    vsComputer = false;
    restartGame();
});

aiBtn.addEventListener("click", () => {
    vsComputer = true;
    restartGame();
});

modeToggle.addEventListener("click", () => {
    document.body.classList.toggle("dark-mode");
    modeToggle.textContent = document.body.classList.contains("dark-mode")
        ? "☀ Light Mode"
        : "🌙 Dark Mode";
});

cells.forEach(cell => cell.addEventListener("click", handleCellClick));
restartBtn.addEventListener("click", restartGame);
