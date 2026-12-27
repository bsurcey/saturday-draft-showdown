const bell = document.getElementById('alerts-bell');
const panel = document.getElementById('alerts-dialog');
const preferences = document.getElementById('alerts-preferences');
const fields = [...preferences.querySelectorAll('input')];
const actions = document.getElementById('alerts-actions');
const save = document.getElementById('alerts-save');
const turnOff = document.getElementById('alerts-off');
const status = document.getElementById('alerts-status');
const ios = /iPhone|iPad|iPod/.test(navigator.userAgent)
  || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const supported = (!ios || navigator.standalone || matchMedia('(display-mode: standalone)').matches)
  && 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;

let registration;
let subscription;
let settings;
let syncedTimeZone;
let openAlertsDialog = () => panel.showModal();

export function setAlertsDialogOpener(open) {
  openAlertsDialog = open;
}

function syncAlertTimeZone() {
  if (!supported || bell.hidden || Notification.permission !== 'granted') return;
  const { timeZone } = Intl.DateTimeFormat().resolvedOptions();
  if (!timeZone || timeZone === syncedTimeZone) return;
  syncedTimeZone = timeZone;
  fetch('/api/alerts', {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ timeZone }),
  }).then(response => {
    if (!response.ok && syncedTimeZone === timeZone) syncedTimeZone = undefined;
  }).catch(() => {
    if (syncedTimeZone === timeZone) syncedTimeZone = undefined;
  });
}

export function setAlertsAvailable(available) {
  bell.hidden = !available;
  if (available) {
    syncAlertTimeZone();
    refreshBellIndicator();
  } else {
    bell.dataset.enabled = 'false';
  }
}

document.addEventListener('visibilitychange', () => {
  if (!document.hidden) syncAlertTimeZone();
});

async function request(method, body) {
  const response = await fetch('/api/alerts', {
    method,
    ...(body && { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }),
  });
  const payload = await response.json();
  if (!response.ok) throw new Error(payload.error ?? 'Alerts are temporarily unavailable.');
  return payload;
}

async function refreshBellIndicator() {
  bell.dataset.enabled = 'false';
  if (!supported || Notification.permission !== 'granted') return;
  try {
    const savedSettings = await request('GET');
    const serviceWorkerRegistration = await navigator.serviceWorker.getRegistration();
    const activeSubscription = await serviceWorkerRegistration?.pushManager.getSubscription();
    const hasEnabledPreference = fields.some(field => savedSettings.preferences?.[field.name]);
    bell.dataset.enabled = String(Boolean(savedSettings.enabled && hasEnabledPreference && activeSubscription));
  } catch {
    bell.dataset.enabled = 'false';
  }
}

function updateControls() {
  const hasEnabledPreference = fields.some(field => settings.preferences?.[field.name]);
  const enabled = Boolean(settings.enabled && hasEnabledPreference && subscription && Notification.permission === 'granted');
  bell.dataset.enabled = String(enabled);
  save.textContent = enabled ? 'Save preferences' : 'Enable alerts';
  turnOff.hidden = !settings.enabled && !subscription;
}

function setBusy(busy) {
  preferences.disabled = save.disabled = turnOff.disabled = busy;
}

bell.addEventListener('click', async () => {
  const wasOpen = panel.open;
  if (!wasOpen) openAlertsDialog();
  if (wasOpen) return;

  preferences.hidden = actions.hidden = true;
  if (!supported) {
    status.textContent = ios
      ? 'Open Fripp from your Home Screen to enable alerts. In Safari, use Share → Add to Home Screen.'
      : 'This browser doesn’t support push alerts.';
    return;
  }

  status.textContent = 'Loading alert settings…';
  try {
    [settings] = await Promise.all([
      request('GET'),
      navigator.serviceWorker.register('/alerts-worker.js'),
    ]);
    registration = await navigator.serviceWorker.ready;
    subscription = await registration.pushManager.getSubscription();
    for (const field of fields) field.checked = settings.preferences[field.name];
    updateControls();
    preferences.hidden = actions.hidden = false;
    status.textContent = '';
  } catch (error) {
    status.textContent = error.message || 'Couldn’t load alert settings.';
  }
});

save.addEventListener('click', async () => {
  setBusy(true);
  status.textContent = '';
  try {
    if (Notification.permission === 'denied') {
      throw new Error('Allow notifications for Fripp in your device or browser settings, then try again.');
    }
    if (!subscription) {
      const decoded = atob(settings.publicKey.replaceAll('-', '+').replaceAll('_', '/'));
      const applicationServerKey = Uint8Array.from(decoded, char => char.charCodeAt(0));
      subscription = await registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey });
    }
    const selected = Object.fromEntries(fields.map(field => [field.name, field.checked]));
    const { timeZone } = Intl.DateTimeFormat().resolvedOptions();
    settings = { ...settings, ...await request('PUT', { subscription: subscription.toJSON(), preferences: selected, timeZone }) };
    updateControls();
    status.textContent = 'Alert preferences saved for this device.';
  } catch (error) {
    updateControls();
    status.textContent = Notification.permission === 'denied'
      ? 'Allow notifications for Fripp in your device or browser settings, then try again.'
      : error.message || 'Couldn’t enable alerts.';
  } finally {
    setBusy(false);
  }
});

turnOff.addEventListener('click', async () => {
  setBusy(true);
  try {
    await request('DELETE');
    settings.enabled = false;
    const previous = subscription;
    subscription = null;
    await previous?.unsubscribe();
    status.textContent = 'Alerts are off on this device.';
  } catch (error) {
    status.textContent = error.message || 'Couldn’t turn off alerts.';
  } finally {
    updateControls();
    setBusy(false);
  }
});
