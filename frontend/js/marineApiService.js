const API_MARINE_BASE = 'https://marine-api.open-meteo.com/v1/marine';

// Real ocean dive zones with distinct live marine conditions
const OCEAN_ZONES = [
    { name: 'Colombo Coast', lat: 6.9271, lon: 79.8612 },
    { name: 'California Swell', lat: 35.0, lon: -125.0 },
    { name: 'North Atlantic', lat: 55.0, lon: -20.0 },
    { name: 'Drake Passage', lat: -58.0, lon: -65.0 }
];

let zoneIndex = 0;

export async function fetchMarineConditions() {
    const zone = OCEAN_ZONES[zoneIndex];
    zoneIndex = (zoneIndex + 1) % OCEAN_ZONES.length;

    const url = `${API_MARINE_BASE}?latitude=${zone.lat}&longitude=${zone.lon}&current=wave_height,ocean_current_velocity&_t=${Date.now()}`;

    try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 2000);

        const response = await fetch(url, {
            signal: controller.signal
        });
        clearTimeout(timeoutId);

        if (response.ok) {
            const data = await response.json();
            const waveHeight = Number(data?.current?.wave_height ?? 0.6);
            const currentVelocity = Number(data?.current?.ocean_current_velocity ?? 0.5);

            let condition = 'Calm';
            let scoreMultiplier = 1.0;
            let fallSpeedFactor = 1.0;

            if (waveHeight >= 3.0 || currentVelocity >= 3.5) {
                condition = 'Stormy';
                fallSpeedFactor = Number(Math.min(1.85, 1.0 + (waveHeight * 0.14) + (currentVelocity * 0.08)).toFixed(2));
                scoreMultiplier = 1.5;
            } else if (waveHeight >= 1.5 || currentVelocity >= 2.0) {
                condition = 'Rough';
                fallSpeedFactor = Number(Math.min(1.55, 1.0 + (waveHeight * 0.12) + (currentVelocity * 0.07)).toFixed(2));
                scoreMultiplier = 1.25;
            } else if (waveHeight >= 0.8 || currentVelocity >= 1.0) {
                condition = 'Moderate';
                fallSpeedFactor = Number(Math.min(1.25, 1.0 + (waveHeight * 0.10) + (currentVelocity * 0.05)).toFixed(2));
                scoreMultiplier = 1.1;
            }

            console.log(
                `[Marine API Live] ${zone.name} | ${condition} | Waves: ${waveHeight}m | Current: ${currentVelocity} km/h | Speed: ${fallSpeedFactor}x | Bonus: ${scoreMultiplier}x`
            );

            return {
                zoneName: zone.name,
                condition,
                waveHeight: waveHeight.toFixed(1),
                currentVelocity: currentVelocity.toFixed(1),
                scoreMultiplier,
                fallSpeedFactor
            };
        }
    } catch (err) {
        console.warn('Marine weather API unavailable, using calm sea defaults.');
    }

    return {
        zoneName: zone.name,
        condition: 'Calm',
        waveHeight: '0.6',
        currentVelocity: '0.5',
        scoreMultiplier: 1.0,
        fallSpeedFactor: 1.0
    };
}