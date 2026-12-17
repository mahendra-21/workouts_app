export const C = { bg: '#0B1020', card: '#151B2F', card2: '#1D2540', tx: '#EEF2FF', mu: '#8A94B8', ac: '#C6FF3D', ac2: '#19D3B5', or: '#FF9F43', rd: '#FF5C6C', ln: '#2A3354' };
export const heat = (v: number) => (v < 0.05 ? '#232B47' : `hsl(${Math.round(150 - v * 150)},75%,${42 + Math.round((1 - v) * 8)}%)`);
export const mmss = (s: number) => `${Math.floor(Math.max(0, s) / 60)}:${String(Math.floor(Math.max(0, s) % 60)).padStart(2, '0')}`;
export const ago = (t: number) => { const d = Math.floor((Date.now() - t) / 864e5); return d <= 0 ? 'Today' : d === 1 ? 'Yesterday' : d + 'd ago'; };
