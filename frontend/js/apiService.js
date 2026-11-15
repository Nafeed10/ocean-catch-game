const API_VAULT_URL = 'https://marcconrad.com/uob/fish/api.php?out=json';

const EMERGENCY_PUZZLES = [
    { question: 'http://www.sanfoh.com/uob/fish/data/ch_400c88_233033_006x003.png', fish: 3, chest: 1 },
    { question: 'http://www.sanfoh.com/uob/fish/data/ch_400c88_233033_001x002.png', fish: 1, chest: 2 },
    { question: 'http://www.sanfoh.com/uob/fish/data/ch_400c88_233033_004x001.png', fish: 4, chest: 1 },
    { question: 'http://www.sanfoh.com/uob/fish/data/ch_400c88_233033_002x002.png', fish: 2, chest: 2 },
    { question: 'http://www.sanfoh.com/uob/fish/data/ch_400c88_233033_005x001.png', fish: 5, chest: 1 },
    { question: 'http://www.sanfoh.com/uob/fish/data/ch_400c88_233033_003x003.png', fish: 3, chest: 3 }
];

let currentIndex = Math.floor(Math.random() * EMERGENCY_PUZZLES.length);

export async function fetchVaultPuzzle() {
    let puzzleData = null;

    try {
        // Enforced a strict 1.5 second timeout so the game never freezes if network stalls
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 1500);

        const response = await fetch(`${API_VAULT_URL}&_t=${Date.now()}`, {
            signal: controller.signal
        });
        clearTimeout(timeoutId);

        if (response.ok) {
            const data = await response.json();

            if (data && data.question) {
                puzzleData = {
                    rawImageUrl: data.question,
                    fish: parseInt(data.fish !== undefined ? data.fish : (data.solution ?? 2), 10),
                    chest: parseInt(data.chest !== undefined ? data.chest : 1, 10)
                };
            }
        }
    } catch (err) {
        console.warn('API fetch timed out or blocked, switching to instant pool rotation.');
    }

    // If live fetch failed, this will instantly grab the next puzzle
    if (!puzzleData) {
        currentIndex = (currentIndex + 1) % EMERGENCY_PUZZLES.length;
        const fallback = EMERGENCY_PUZZLES[currentIndex];
        puzzleData = {
            rawImageUrl: fallback.question,
            fish: fallback.fish,
            chest: fallback.chest
        };
    }

    let imgUrl = puzzleData.rawImageUrl;
    if (imgUrl && imgUrl.startsWith('http://')) {
        imgUrl = 'https://' + imgUrl.substring(7);
    }

    // Route image securely through weserv proxy for instant rendering without mixed-content blocks
    const safeImageUrl = `https://images.weserv.nl/?url=${encodeURIComponent(imgUrl)}&t=${Date.now()}`;

    // To Randomly choose the question
    const askForFish = Math.random() < 0.5;
    const targetAnswer = askForFish ? puzzleData.fish : puzzleData.chest;
    const promptText = askForFish ? 'Count the number of fishes' : 'Count the number of chests';

    console.log(`[Vault Puzzle Loaded] Prompt: "${promptText}" | Correct Answer: ${targetAnswer}`);

    return {
        imageUrl: safeImageUrl,
        correctAnswer: targetAnswer,
        prompt: promptText
    };
}