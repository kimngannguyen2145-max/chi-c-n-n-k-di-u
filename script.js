const puzzles = [
    { phrase: "HUREA", hint: "Câu trả lời 1" },
    { phrase: "HR3", hint: "Câu trả lời 2" }
];

const wheelSegments = [
    { text: "100", value: 100, color: "#ef4444" },
    { text: "200", value: 200, color: "#f97316" },
    { text: "MẤT LƯỢT", value: 0, color: "#000000", textColor: "#ffffff" },
    { text: "300", value: 300, color: "#eab308" },
    { text: "400", value: 400, color: "#22c55e" },
    { text: "500", value: 500, color: "#0ea5e9" },
    { text: "THÊM LƯỢT", value: -1, color: "#a855f7" },
    { text: "200", value: 200, color: "#ec4899" },
    { text: "700", value: 700, color: "#f43f5e" },
    { text: "CHIA ĐÔI", value: -2, color: "#64748b" }
];

let currentPuzzleIndex = 0;
let currentScore = 0;
let currentRotation = 0;
let isSpinning = false;
let guessedLetters = new Set();
let canGuess = false; // Only allow guess after spinning and landing on a point value
let spinResult = null;

const canvas = document.getElementById('wheelCanvas');
const ctx = canvas.getContext('2d');
const spinBtn = document.getElementById('spinBtn');
const guessBtn = document.getElementById('guessBtn');
const solveBtn = document.getElementById('solveBtn');
const guessInput = document.getElementById('guessInput');
const puzzleBoard = document.getElementById('puzzle-board');
const scoreDisplay = document.getElementById('score');
const messageDisplay = document.getElementById('message');
const categoryHint = document.querySelector('.category-hint');

// Audio Context (Oscillator) for sound effects would be nice, but keeping simple for now.

function drawWheel() {
    const centerX = canvas.width / 2;
    const centerY = canvas.height / 2;
    const radius = canvas.width / 2 - 10;
    const step = (2 * Math.PI) / wheelSegments.length;

    wheelSegments.forEach((segment, i) => {
        const startAngle = i * step;
        const endAngle = (i + 1) * step;

        // Draw segment
        ctx.beginPath();
        ctx.moveTo(centerX, centerY);
        ctx.arc(centerX, centerY, radius, startAngle, endAngle);
        ctx.fillStyle = segment.color;
        ctx.fill();
        ctx.stroke();

        // Draw text
        ctx.save();
        ctx.translate(centerX, centerY);
        ctx.rotate(startAngle + step / 2);
        ctx.textAlign = "right";
        ctx.fillStyle = segment.textColor || "#ffffff";
        ctx.font = "bold 24px Outfit";
        ctx.fillText(segment.text, radius - 30, 10);
        ctx.restore();
    });
}

function initGame() {
    loadPuzzle(currentPuzzleIndex);
    drawWheel();
    setupEvents();
}

function loadPuzzle(index) {
    if (index >= puzzles.length) {
        showMessage("CHÚC MỪNG! BẠN ĐÃ CHIẾN THẮNG TOÀN BỘ TRÒ CHƠI!", "success");
        puzzleBoard.innerHTML = '';
        spinBtn.disabled = true;
        disableControls();
        return;
    }

    const puzzle = puzzles[index];
    guessedLetters.clear();
    // Pre-fill spaces or special chars if any (none in "HUREA", "HR3" but good practice)
    
    categoryHint.textContent = `CHỦ ĐỀ: ${puzzle.hint}`;
    renderBoard(puzzle.phrase);
    showMessage("Hãy quay nón để bắt đầu!");
    spinBtn.disabled = false;
    disableControls();
}

function renderBoard(phrase) {
    puzzleBoard.innerHTML = '';
    for (let char of phrase) {
        const tile = document.createElement('div');
        tile.classList.add('tile');
        
        if (char === ' ') {
            tile.classList.add('empty');
        } else {
            tile.classList.add('hidden');
            // Store content but hide it visually initially via CSS
            const content = document.createElement('span');
            content.classList.add('tile-content');
            content.textContent = char;
            tile.appendChild(content);
            tile.dataset.char = char.toUpperCase();
        }
        puzzleBoard.appendChild(tile);
    }
}

function setupEvents() {
    spinBtn.addEventListener('click', spinWheel);
    guessBtn.addEventListener('click', makeGuess);
    solveBtn.addEventListener('click', solvePuzzle);
    
    guessInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') makeGuess();
    });
}

function spinWheel() {
    if (isSpinning) return;
    isSpinning = true;
    spinBtn.disabled = true;
    disableControls();
    showMessage("Đang quay...");

    // Calculate landing
    // We want a random logic but realistic spinning physics representation
    const spinAngle = 360 * 5 + Math.random() * 360; // At least 5 rotations
    const finalRotation = currentRotation + spinAngle;
    
    canvas.style.transform = `rotate(-${finalRotation}deg)`; // Rotate canvas via CSS for smoothness
    
    // Determine result index
    // The pointer is at top (270deg or -90deg in standard circle math, but CSS rotate is clockwise)
    // CSS rotation: 0 is right (if standard), but we drew start at 0. 
    // Actually our drawWheel starts 0 at 3 o'clock. 
    // Pointer is at 12 o'clock (-90deg relative to 0 start).
    // Let's simplify: 
    // The segment at the TOP is the winning segment.
    // Total rotation % 360 gives us the offset.
    
    setTimeout(() => {
        isSpinning = false;
        currentRotation = finalRotation % 360;
        
        // Calculate which segment is at the top
        // Each segment is 360 / length degrees
        const segmentAngle = 360 / wheelSegments.length;
        // The rotation puts a certain angle at the top (which is -90deg or 270deg visual)
        // Correct math: 
        // We rotated the CANVAS counter-clockwise (via CSS negative).
        // So the "logical" pointer moved CLOCKWISE along the segments.
        // normalized rotation
        const normalizedRotation = currentRotation;
        
        // Pointer is fixed at top.
        // We need to find which segment is under angle 270 (top) essentially.
        // Let's assume start 0 is Right. 
        // 0 -> Segment 0.
        // 90 -> Segment X?
        // Let's just use the normalized rotation to calculate offset.
        
        // Logical angle under the pointer:
        // Pointer is at Top (270 degrees). 
        // If rotation is 0, Segment at 270-360 range is selected? 
        // Our segments are drawn 0..36 deg, 36..72 deg etc.
        // 0 is Right. 90 is Bottom. 180 is Left. 270 is Top.
        // When canvas rotates -R degrees, it's like pointer rotates +R degrees.
        // Pointer Angle = (270 + R) % 360.
        
        const pointerAngle = (270 + normalizedRotation) % 360;
        const segmentIndex = Math.floor(pointerAngle / segmentAngle);
        
        spinResult = wheelSegments[segmentIndex];
        handleSpinResult(spinResult);
        
    }, 4000); // Match CSS transition time
}

function handleSpinResult(result) {
    if (result.text === "MẤT LƯỢT") {
        showMessage("Ôi không! Mất lượt!", "error");
        spinBtn.disabled = false;
    } else if (result.text === "CHIA ĐÔI") {
        currentScore = Math.floor(currentScore / 2);
        updateScore();
        showMessage("Chia đôi điểm số!", "error");
        spinBtn.disabled = false;
    } else if (result.text === "THÊM LƯỢT") {
         showMessage("May mắn! Thêm lượt quay!", "success");
         spinBtn.disabled = false;
    } else {
        showMessage(`Bạn quay vào ô ${result.text}. Hãy đoán 1 chữ cái!`, "info");
        enableControls();
    }
}

function enableControls() {
    guessInput.disabled = false;
    guessBtn.disabled = false;
    solveBtn.disabled = false;
    guessInput.focus();
}

function disableControls() {
    guessInput.disabled = true;
    guessBtn.disabled = true;
    solveBtn.disabled = true;
    guessInput.value = '';
}

function makeGuess() {
    const char = guessInput.value.toUpperCase();
    if (!char || !/[A-Z0-9]/.test(char)) { // Allow numbers too for HR3
        showMessage("Vui lòng nhập một ký tự hợp lệ.", "warning");
        return;
    }
    
    if (guessedLetters.has(char)) {
        showMessage(`Chữ "${char}" đã được đoán rồi.`, "warning");
        return;
    }
    
    guessedLetters.add(char);
    const puzzle = puzzles[currentPuzzleIndex];
    let found = false;
    let count = 0;
    
    const tiles = document.querySelectorAll('.tile');
    tiles.forEach(tile => {
        if (!tile.classList.contains('empty') && tile.dataset.char === char) {
            tile.classList.remove('hidden');
            tile.classList.add('revealed');
            found = true;
            count++;
        }
    });

    if (found) {
        // Calculate specific logic based on wheel result
        // If numeric value, add to score
        if (spinResult && spinResult.value > 0) {
            const points = spinResult.value * count;
            currentScore += points;
            updateScore();
            showMessage(`Tuyệt vời! Có ${count} chữ "${char}". +${points} điểm.`, "success");
        } else {
            showMessage(`Chính xác! Có ${count} chữ "${char}".`, "success");
        }
        
        checkWin();
        // Allow user to spin again
        spinBtn.disabled = false;
        disableControls();
    } else {
        if (currentScore >= 50) currentScore -= 50; // Penalty for wrong guess optional?
        updateScore();
        showMessage(`Rất tiếc, không có chữ "${char}".`, "error");
        spinBtn.disabled = false;
        disableControls();
    }
}

function checkWin() {
    const tiles = document.querySelectorAll('.tile:not(.empty)');
    const allRevealed = Array.from(tiles).every(t => t.classList.contains('revealed'));
    
    if (allRevealed) {
        const puzzle = puzzles[currentPuzzleIndex];
        showMessage(`CHÚC MỪNG! BẠN ĐÃ GIẢI ĐƯỢC: ${puzzle.phrase}`, "success");
        setTimeout(() => {
            currentPuzzleIndex++;
            loadPuzzle(currentPuzzleIndex);
        }, 3000);
    }
}

function solvePuzzle() {
    const guess = prompt("Nhập đáp án của bạn:").toUpperCase();
    if (guess === puzzles[currentPuzzleIndex].phrase) {
        // Reveal all
        const tiles = document.querySelectorAll('.tile:not(.empty)');
        tiles.forEach(t => {
            t.classList.remove('hidden');
            t.classList.add('revealed');
        });
        currentScore += 1000;
        updateScore();
        checkWin();
    } else {
        showMessage("Đáp án sai rồi!", "error");
        spinBtn.disabled = false;
        disableControls();
    }
}

function updateScore() {
    scoreDisplay.textContent = currentScore;
}

function showMessage(text, type = "normal") {
    messageDisplay.textContent = text;
    messageDisplay.className = "message " + type; 
    // Could add colors for types in CSS if needed
    if (type === 'error') messageDisplay.style.color = '#ef4444';
    else if (type === 'success') messageDisplay.style.color = '#22c55e';
    else messageDisplay.style.color = '#f59e0b';
}

// Start
initGame();
