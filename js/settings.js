// Arcade-wide settings shared by every game.
const KEY = 'arcade:v1:settings';
const DEFAULTS = { sound: false, haptics: true };

let current = { ...DEFAULTS };
try { current = { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch {}

export function getSettings() { return { ...current }; }

export function setSetting(name, value) {
  current[name] = value;
  localStorage.setItem(KEY, JSON.stringify(current));
}

export function buzz(ms = 12) {
  if (current.haptics && navigator.vibrate) navigator.vibrate(ms);
}
