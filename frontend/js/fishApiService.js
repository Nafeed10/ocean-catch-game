const API_VAULT_URL = 'https://marcconrad.com/uob/fish/api.php?out=json';

// Locally saved API images with manually verified fish & chest counts
const OFFLINE_VAULT_PUZZLES = [
    { question: './assets/vault-fallback/puzzle1.png', fish: 2, chest: 7 },
    { question: './assets/vault-fallback/puzzle2.png', fish: 6, chest: 4 },
    { question: './assets/vault-fallback/puzzle3.png', fish: 3, chest: 6 },
    { question: './assets/vault-fallback/puzzle4.png', fish: 7, chest: 4 }
];

let offlineIndex = Math.floor(Math.random() * OFFLINE_VAULT_PUZZLES.length);

function parseStrictInt(val) {
    if (val === undefined || val === null || val === '') return null;
    const parsed = parseInt(String(val).trim(), 10);
    return Number.isNaN(parsed) ? null : parsed;
}

export function createOfflineVaultPuzzle() {
    offlineIndex = (offlineIndex + 1) % OFFLINE_VAULT_PUZZLES.length;
    const fallback = OFFLINE_VAULT_PUZZLES[offlineIndex];

    const askForFish = Math.random() < 0.5;
    const correctAnswer = askForFish ? fallback.fish : fallback.chest;
    const prompt = askForFish ? 'Count the number of fishes' : 'Count the number of chests';

    console.log(`[Vault Puzzle Offline] Prompt: "${prompt}" | Answer: ${correctAnswer} | File: ${fallback.question}`);

    return {
        imageUrl: fallback.question,
        correctAnswer,
        prompt,
        isOffline: true
    };
}

export async function fetchVaultPuzzle() {
    if (!navigator.onLine) {
        return createOfflineVaultPuzzle();
    }

    try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 2000);

        const response = await fetch(`${API_VAULT_URL}&_t=${Date.now()}`, {
            signal: controller.signal,
            cache: 'no-store'
        });
        clearTimeout(timeoutId);

        if (response.ok) {
            const data = await response.json();
            const fishVal = parseStrictInt(data?.fish);
            const chestVal = parseStrictInt(data?.chest);

            if (data && typeof data.question === 'string' && data.question.trim() !== '' && fishVal !== null && chestVal !== null) {
                let imgUrl = data.question.trim();
                if (imgUrl.startsWith('http://')) {
                    imgUrl = 'https://' + imgUrl.substring(7);
                }

                const askForFish = Math.random() < 0.5;
                const targetAnswer = askForFish ? fishVal : chestVal;
                const promptText = askForFish ? 'Count the number of fishes' : 'Count the number of chests';

                console.log(`[Vault Puzzle Live] Prompt: "${promptText}" | Answer: ${targetAnswer} | Fish: ${fishVal}, Chest: ${chestVal}`);

                return {
                    imageUrl: imgUrl,
                    correctAnswer: targetAnswer,
                    prompt: promptText,
                    isOffline: false
                };
            }
        }
    } catch (err) {
        console.warn('API fetch timed out or offline, rotating local fallback puzzle.');
    }

    return createOfflineVaultPuzzle();
}