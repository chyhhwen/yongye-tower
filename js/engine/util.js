export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const wait = (ms) => new Promise((r) => setTimeout(r, ms));
export const deepClone = (o) => JSON.parse(JSON.stringify(o));
export const sum = (arr, f = (x) => x) => arr.reduce((s, x) => s + f(x), 0);

// 遊戲速度（由設定控制），影響所有動畫等待
export const Speed = { mult: 1 };
export const delay = (ms) => (ms <= 0 ? Promise.resolve() : wait(ms / Speed.mult));
