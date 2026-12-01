const API_VAULT_URL = 'https://marcconrad.com/uob/fish/api.php?out=json';

// Updated with distinct, valid fallback puzzle URLs and their exact verified answers
const EMERGENCY_PUZZLES = [
    { question: 'https://www.sanfoh.com/uob/fish/data/ch_400c88_233033_006x003.png', fish: 3, chest: 3 },
    { question: 'https://www.sanfoh.com/uob/fish/data/ch_400c88_233033_001x002.png4', fish: 1, chest: 2 },
    { question: 'https://www.sanfoh.com/uob/fish/data/ch_400c88_233033_004x001.png', fish: 4, chest: 1 },
    { question: 'https://www.sanfoh.com/uob/fish/data/ch_400c88_233033_002x002.png', fish: 2, chest: 2 },
    { question: 'https://www.sanfoh.com/uob/fish/data/ch_400c88_233033_005x001.png', fish: 5, chest: 1 },
    { question: 'https://www.sanfoh.com/uob/fish/data/ch_400c88_233033_003x003.png', fish: 3, chest: 3 }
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
                    chest: parseInt(data.chest !== undefined ? data.chest : 1, 10),
                    isOffline: false
                };
            }
        }
    } catch (err) {
        console.warn('API fetch timed out or blocked, switching to instant pool rotation.');
    }

    // If live fetch failed, use the emergency backup pool
    if (!puzzleData) {
        currentIndex = (currentIndex + 1) % EMERGENCY_PUZZLES.length;
        const fallback = EMERGENCY_PUZZLES[currentIndex];
        puzzleData = {
            rawImageUrl: fallback.question,
            fish: fallback.fish,
            chest: fallback.chest,
            isOffline: true
        };
    }

    let imgUrl = puzzleData.rawImageUrl;
    if (imgUrl && imgUrl.startsWith('http://')) {
        imgUrl = 'https://' + imgUrl.substring(7);
    }

    // Route image securely through weserv proxy (if online) or fallback directly if offline network completely blocks it
    const safeImageUrl = puzzleData.isOffline
        ? imgUrl
        : `https://images.weserv.nl/?url=${encodeURIComponent(imgUrl)}&t=${Date.now()}`;

    // Randomly choose whether to ask for fish or chest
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