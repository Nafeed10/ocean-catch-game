/*
  Component: Leaderboard Page Engine
  Notes: Fetches global rankings asynchronously from the Spring Boot backend and renders them.
*/

document.addEventListener('DOMContentLoaded', () => {
    fetchAndRenderGlobalLeaderboard();
});

async function fetchAndRenderGlobalLeaderboard() {
    const listContainer = document.getElementById('leaderboardList');
    if (!listContainer) return;

    try {
        const response = await fetch('http://localhost:8080/api/game/leaderboard', {
            credentials: 'include'
        });
        if (response.ok) {
            const users = await response.json();
            listContainer.innerHTML = '';

            if (users.length === 0) {
                listContainer.innerHTML = '<div class="leaderboard-row"><span>No players ranked yet!</span></div>';
                return;
            }

            users.forEach((user, index) => {
                const row = document.createElement('div');
                row.classList.add('leaderboard-row');

                // Add special highlight classes for top 3 ranks
                if (index === 0) row.classList.add('rank-1');
                else if (index === 1) row.classList.add('rank-2');
                else if (index === 2) row.classList.add('rank-3');

                row.innerHTML = `
                    <span>#${index + 1}</span>
                    <span>${user.username}</span>
                    <span>${(user.highScore || 0).toLocaleString()} pts</span>
                `;
                listContainer.appendChild(row);
            });
        } else {
            listContainer.innerHTML = '<div class="leaderboard-row error-row"><span>Failed to fetch rankings from server.</span></div>';
        }
    } catch (err) {
        console.error('Connection error:', err);
        listContainer.innerHTML = '<div class="leaderboard-row error-row"><span>Server offline. Check connection.</span></div>';
    }
}