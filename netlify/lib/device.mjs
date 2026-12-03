import { getStore } from '@netlify/blobs';
import { players } from './ledger.mjs';
import { pinPlayers } from './pin.mjs';

const deviceCookieName = '__Host-fripp-device';
const pinCookieName = '__Host-fripp-pin';
const tokenPattern = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/;
const maxAge = 60 * 60 * 24 * 365;

export const openDevices = () => getStore({ name: 'fripp-devices', consistency: 'strong' });

function readToken(request, cookieName) {
  const cookie = request.headers.get('cookie')?.split(';').map(part => part.trim())
    .find(part => part.startsWith(cookieName + '='));
  const token = cookie?.slice(cookieName.length + 1);
  return tokenPattern.test(token ?? '') ? token : null;
}

function cookie(name, token) {
  return name + '=' + token + '; Max-Age=' + maxAge + '; Path=/; Secure; HttpOnly; SameSite=Strict';
}

export const deviceToken = request => readToken(request, deviceCookieName);
export const deviceCookie = token => cookie(deviceCookieName, token);
export const pinCookie = token => cookie(pinCookieName, token);
export const pinSessionKey = token => 'pin-session/' + token;

export async function savedPlayer(store, token) {
  if (!token) return null;
  const name = await store.get(token);
  return players.includes(name) ? name : null;
}

export async function devicePlayer(store, request, name) {
  const token = deviceToken(request);
  const player = name ?? await savedPlayer(store, token);
  if (!pinPlayers.includes(player)) return player;
  const proof = readToken(request, pinCookieName);
  return proof && await store.get(pinSessionKey(proof)) === token ? player : null;
}
