const cells = document.querySelectorAll(".cell");
const gameBoard = document.getElementById("gameBoard");
const statusText = document.getElementById("status");
const restartBtn = document.getElementById("restart");
const modeToggle = document.getElementById("modeToggle");
const twoPlayerBtn = document.getElementById("twoPlayerBtn");
const aiBtn = document.getElementById("aiBtn");
const difficultySelect = document.getElementById("difficultySelect");
const resetScoreBtn = document.getElementById("resetScore");

const labelX = document.getElementById("labelX");
const labelO = document.getElementById("labelO");
const scoreX = document.getElementById("scoreX");
const scoreO = document.getElementById("scoreO");
const scoreDraw = document.getElementById("scoreDraw");

const winnerPopup = document.getElementById("winnerPopup");
const winnerText = document.getElementById("winnerText");
const playAgainBtn = document.getElementById("playAgainBtn");

const STORAGE_KEYS = {
    xScore: "xScore",
    oScore: "oScore",
    drawScore: "drawScore",
    darkMode: "ticTacToeDarkMode",
    difficulty: "ticTacToeDifficulty"
};

const winningConditions = [
    [0, 1, 2], [3, 4, 5], [6, 7, 8],
    [0, 3, 6], [1, 4, 7], [2, 5, 8],
    [0, 4, 8], [2, 4, 6]
];

let currentPlayer = "X";
let gameActive = true;
let vsComputer = true;
let isComputerTurn = false;
let aiTimeoutId = null;

let gameState = ["", "", "", "", "", "", "", "", ""];

let xScore = 0;
let oScore = 0;
let drawScore = 0;

function getCellLabel(index, value) {
    const row = Math.floor(index / 3) + 1;
    const col = (index % 3) + 1;
    return `Row ${row}, Column ${col}, ${value || "empty"}`;
}

function loadPreferences() {
    const savedDarkMode = localStorage.getItem(STORAGE_KEYS.darkMode) === "true";
    applyDarkMode(savedDarkMode);

    const savedDifficulty = localStorage.getItem(STORAGE_KEYS.difficulty);
    if (savedDifficulty && ["easy", "medium", "unbeatable"].includes(savedDifficulty)) {
        difficultySelect.value = savedDifficulty;
    }
}

function applyDarkMode(enabled) {
    document.body.classList.toggle("dark-mode", enabled);
    modeToggle.textContent = enabled ? "☀ Light Mode" : "🌙 Dark Mode";
    modeToggle.setAttribute("aria-pressed", String(enabled));
}

function loadScores() {
    xScore = Number.parseInt(localStorage.getItem(STORAGE_KEYS.xScore), 10) || 0;
    oScore = Number.parseInt(localStorage.getItem(STORAGE_KEYS.oScore), 10) || 0;
    drawScore = Number.parseInt(localStorage.getItem(STORAGE_KEYS.drawScore), 10) || 0;

    scoreX.textContent = xScore;
    scoreO.textContent = oScore;
    scoreDraw.textContent = drawScore;
}

function updateModeUI() {
    twoPlayerBtn.classList.toggle("active", !vsComputer);
    twoPlayerBtn.setAttribute("aria-pressed", String(!vsComputer));

    aiBtn.classList.toggle("active", vsComputer);
    aiBtn.setAttribute("aria-pressed", String(vsComputer));

    difficultySelect.classList.toggle("hidden", !vsComputer);
    labelX.textContent = vsComputer ? "You (X)" : "X";
    labelO.textContent = vsComputer ? "Computer (O)" : "O";
}

function updateTurnStatus() {
    if (!gameActive) return;

    if (vsComputer) {
        statusText.textContent = currentPlayer === "X"
            ? "Your Turn (X)"
            : "Computer is thinking...";
    } else {
        statusText.textContent = `Player ${currentPlayer}'s Turn`;
    }
}

function setBoardLocked(locked) {
    gameBoard.classList.toggle("board-locked", locked);
}

function handleCellActivation(cell) {
    const index = Number(cell.dataset.index);
    if (!gameActive || isComputerTurn || gameState[index] !== "") return;

    makeMove(index, currentPlayer);
    if (!gameActive) return;

    if (vsComputer && currentPlayer === "X") {
        currentPlayer = "O";
        isComputerTurn = true;
        setBoardLocked(true);
        updateTurnStatus();

        aiTimeoutId = setTimeout(() => {
            aiTimeoutId = null;
            computerMove();
        }, 350);
    } else {
        switchPlayer();
    }
}

function handleCellClick(e) {
    handleCellActivation(e.currentTarget);
}

function handleCellKeyDown(e) {
    const index = Number(e.currentTarget.dataset.index);

    if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        handleCellActivation(e.currentTarget);
        return;
    }

    let nextIndex = null;
    if (e.key === "ArrowRight") nextIndex = (index + 1) % 9;
    else if (e.key === "ArrowLeft") nextIndex = (index + 8) % 9;
    else if (e.key === "ArrowDown") nextIndex = (index + 3) % 9;
    else if (e.key === "ArrowUp") nextIndex = (index + 6) % 9;

    if (nextIndex !== null) {
        e.preventDefault();
        cells[nextIndex].focus();
    }
}

function makeMove(index, player) {
    gameState[index] = player;
    const cell = cells[index];
    cell.textContent = player;
    cell.classList.add(player.toLowerCase(), "taken");
    cell.setAttribute("aria-label", getCellLabel(index, player));
    checkGameOutcome();
}

function switchPlayer() {
    currentPlayer = currentPlayer === "X" ? "O" : "X";
    updateTurnStatus();
}

function getEmptyCells(board = gameState) {
    const empty = [];
    for (let i = 0; i < board.length; i++) {
        if (board[i] === "") empty.push(i);
    }
    return empty;
}

function findWinnerOnBoard(board) {
    for (const [a, b, c] of winningConditions) {
        if (board[a] && board[a] === board[b] && board[a] === board[c]) {
            return { winner: board[a], line: [a, b, c] };
        }
    }
    return null;
}

function findImmediateWinningMove(board, player) {
    for (const idx of getEmptyCells(board)) {
        board[idx] = player;
        const win = findWinnerOnBoard(board);
        board[idx] = "";
        if (win && win.winner === player) {
            return idx;
        }
    }
    return null;
}

function minimax(board, depth, isMaximizing) {
    const result = findWinnerOnBoard(board);
    if (result) {
        return result.winner === "O" ? 10 - depth : depth - 10;
    }

    const empty = getEmptyCells(board);
    if (empty.length === 0) return 0;

    if (isMaximizing) {
        let bestScore = -Infinity;
        for (const idx of empty) {
            board[idx] = "O";
            const score = minimax(board, depth + 1, false);
            board[idx] = "";
            if (score > bestScore) bestScore = score;
        }
        return bestScore;
    }

    let bestScore = Infinity;
    for (const idx of empty) {
        board[idx] = "X";
        const score = minimax(board, depth + 1, true);
        board[idx] = "";
        if (score < bestScore) bestScore = score;
    }
    return bestScore;
}

function getBestComputerMove() {
    const emptyCells = getEmptyCells();
    if (emptyCells.length === 0) return null;

    const difficulty = difficultySelect.value;

    if (difficulty === "easy") {
        return emptyCells[Math.floor(Math.random() * emptyCells.length)];
    }

    if (difficulty === "medium") {
        const winMove = findImmediateWinningMove(gameState, "O");
        if (winMove !== null) return winMove;

        const blockMove = findImmediateWinningMove(gameState, "X");
        if (blockMove !== null) return blockMove;

        if (gameState[4] === "" && Math.random() < 0.7) return 4;

        return emptyCells[Math.floor(Math.random() * emptyCells.length)];
    }

    // Unbeatable (minimax)
    let bestScore = -Infinity;
    let bestMove = emptyCells[0];

    for (const idx of emptyCells) {
        gameState[idx] = "O";
        const score = minimax(gameState, 0, false);
        gameState[idx] = "";
        if (score > bestScore) {
            bestScore = score;
            bestMove = idx;
        }
    }
    return bestMove;
}

function computerMove() {
    isComputerTurn = false;
    setBoardLocked(false);

    if (!gameActive) return;

    const moveIndex = getBestComputerMove();
    if (moveIndex === null) return;

    makeMove(moveIndex, "O");

    if (gameActive) {
        currentPlayer = "X";
        updateTurnStatus();
    }
}

function checkGameOutcome() {
    const result = findWinnerOnBoard(gameState);

    if (result) {
        for (const idx of result.line) {
            cells[idx].classList.add("win");
        }

        gameActive = false;
        setBoardLocked(true);
        updateScore(result.winner);
        showEndPopup(result.winner);
        return;
    }

    if (!gameState.includes("")) {
        gameActive = false;
        setBoardLocked(true);
        drawScore++;
        localStorage.setItem(STORAGE_KEYS.drawScore, drawScore);
        scoreDraw.textContent = drawScore;
        statusText.textContent = "It's a Draw! 🤝";
        showEndPopup(null);
    }
}

function updateScore(player) {
    if (player === "X") {
        xScore++;
        localStorage.setItem(STORAGE_KEYS.xScore, xScore);
        scoreX.textContent = xScore;
    } else {
        oScore++;
        localStorage.setItem(STORAGE_KEYS.oScore, oScore);
        scoreO.textContent = oScore;
    }
}

function restartGame() {
    if (aiTimeoutId !== null) {
        clearTimeout(aiTimeoutId);
        aiTimeoutId = null;
    }

    gameState = ["", "", "", "", "", "", "", "", ""];
    gameActive = true;
    isComputerTurn = false;
    currentPlayer = "X";
    setBoardLocked(false);
    winnerPopup.style.display = "none";

    cells.forEach((cell, index) => {
        cell.textContent = "";
        cell.classList.remove("x", "o", "win", "taken");
        cell.setAttribute("aria-label", getCellLabel(index, ""));
    });

    updateTurnStatus();
}

function showEndPopup(winner) {
    let message;
    if (winner === null) {
        message = "It's a Draw! 🤝";
    } else if (vsComputer) {
        message = winner === "X" ? "You Win! 🎉" : "Computer Wins! 🤖";
    } else {
        message = `Player ${winner} Wins! 🎉`;
    }

    statusText.textContent = message;
    winnerText.textContent = message;
    winnerPopup.style.display = "flex";
    playAgainBtn.focus();

    if (winner !== null && typeof confetti === "function") {
        confetti({
            particleCount: 150,
            spread: 90,
            origin: { y: 0.6 }
        });
    }
}

function closePopup() {
    winnerPopup.style.display = "none";
    restartGame();
}

resetScoreBtn.addEventListener("click", () => {
    localStorage.removeItem(STORAGE_KEYS.xScore);
    localStorage.removeItem(STORAGE_KEYS.oScore);
    localStorage.removeItem(STORAGE_KEYS.drawScore);
    loadScores();
});

twoPlayerBtn.addEventListener("click", () => {
    vsComputer = false;
    updateModeUI();
    restartGame();
});

aiBtn.addEventListener("click", () => {
    vsComputer = true;
    updateModeUI();
    restartGame();
});

difficultySelect.addEventListener("change", () => {
    localStorage.setItem(STORAGE_KEYS.difficulty, difficultySelect.value);
    restartGame();
});

modeToggle.addEventListener("click", () => {
    const isDark = !document.body.classList.contains("dark-mode");
    applyDarkMode(isDark);
    localStorage.setItem(STORAGE_KEYS.darkMode, String(isDark));
});

playAgainBtn.addEventListener("click", closePopup);

winnerPopup.addEventListener("click", (e) => {
    if (e.target === winnerPopup) {
        closePopup();
    }
});

document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && winnerPopup.style.display === "flex") {
        closePopup();
    }
});

cells.forEach(cell => {
    cell.addEventListener("click", handleCellClick);
    cell.addEventListener("keydown", handleCellKeyDown);
});

restartBtn.addEventListener("click", restartGame);

loadPreferences();
loadScores();
updateModeUI();
updateTurnStatus();
