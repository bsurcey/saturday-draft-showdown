const form = document.querySelector('#invite-form');
const inviteInput = document.querySelector('#invite');
const unlock = form.querySelector('button');
const controls = document.querySelector('#controls');
const status = document.querySelector('#status');
const enable = document.querySelector('#enable');
const test = document.querySelector('#test');
const disable = document.querySelector('#disable');
const supported = 'serviceWorker' in navigator && 'PushManager' in window
  && 'Notification' in window;

let invite;
let publicKey;
let registration;
let subscription;

if (!supported) {
  document.querySelector('#install-note').hidden = false;
  form.hidden = true;
}

async function request(action, extra = {}) {
  const response = await fetch('/.netlify/functions/alerts-pilot', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Fripp-Invite': invite },
    body: JSON.stringify({ action, ...extra }),
  });
  const result = await response.json();
  if (!response.ok) throw new Error(result.error);
  return result;
}

function showControls() {
  enable.hidden = Boolean(subscription);
  test.hidden = !subscription;
  disable.hidden = !subscription;
}

form.addEventListener('submit', async event => {
  event.preventDefault();
  unlock.disabled = true;
  status.textContent = 'Opening the test…';
  invite = inviteInput.value.trim();
  try {
    const settings = await request('unlock');
    publicKey = settings.publicKey;
    await navigator.serviceWorker.register('/alerts-pilot/worker.js');
    registration = await navigator.serviceWorker.ready;
    subscription = await registration.pushManager.getSubscription();
    showControls();
    inviteInput.value = '';
    form.hidden = true;
    controls.hidden = false;
    status.textContent = '';
  } catch (error) {
    invite = undefined;
    status.textContent = error.message || 'Couldn’t open the test.';
  } finally {
    unlock.disabled = false;
  }
});

enable.addEventListener('click', async () => {
  enable.disabled = true;
  try {
    const decoded = atob(publicKey.replaceAll('-', '+').replaceAll('_', '/'));
    const applicationServerKey = Uint8Array.from(decoded, char => char.charCodeAt(0));
    subscription = await registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey });
    showControls();
    status.textContent = 'Alerts are enabled on this device.';
  } catch {
    status.textContent = 'Allow notifications in your device settings, then try again.';
  } finally {
    enable.disabled = false;
  }
});

test.addEventListener('click', async () => {
  test.disabled = disable.disabled = true;
  status.textContent = 'Sending in 8 seconds. You can lock your phone now.';
  try {
    await request('test', { subscription: subscription.toJSON() });
    status.textContent = 'Test alert sent. Check Notification Center.';
  } catch (error) {
    status.textContent = error.message || 'The test alert couldn’t be sent.';
  } finally {
    test.disabled = disable.disabled = false;
  }
});

disable.addEventListener('click', async () => {
  try {
    await subscription.unsubscribe();
    subscription = null;
    showControls();
    status.textContent = 'Alerts are off on this device.';
  } catch {
    status.textContent = 'Couldn’t turn off alerts. Try again.';
  }
});
