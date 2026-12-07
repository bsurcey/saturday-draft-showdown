const dialog = document.getElementById('settle-poll');
const form = document.getElementById('settle-poll-form');
const choices = document.getElementById('settle-poll-choices');
const status = document.getElementById('settle-poll-status');
const close = document.getElementById('settle-poll-close');
const submit = document.getElementById('settle-poll-submit');
const intro = document.getElementById('settle-poll-intro');
const turnout = document.getElementById('settle-poll-turnout');
let unlockBoard;

async function requestVote(method, date) {
  const response = await fetch('/api/settle-poll', {
    method, cache: 'no-store',
    ...(date && { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ date }) }),
  });
  const data = await response.json().catch(() => null);
  if (!response.ok || !data) throw new Error(data?.error ?? 'Could not load the settle-up poll. Please try again.');
  return data;
}

export const readSettlePoll = () => requestVote('GET');

function renderPoll(poll) {
  choices.replaceChildren(...poll.options.map(option => {
    const label = document.createElement('label');
    const radio = document.createElement('input');
    radio.type = 'radio';
    radio.name = 'date';
    radio.value = option.date;
    radio.required = true;
    radio.checked = option.date === poll.vote;
    const copy = document.createElement('span');
    const date = document.createElement('strong');
    date.textContent = option.label;
    const description = document.createElement('small');
    description.textContent = option.description;
    const tally = document.createElement('small');
    const count = option.voters.length;
    tally.textContent = count + (count === 1 ? ' vote' : ' votes')
      + (count ? ' · ' + option.voters.join(', ') : '');
    copy.append(date, description, tally);
    label.append(radio, copy);
    return label;
  }));
  submit.textContent = poll.vote ? 'Save vote' : 'Submit vote';
  const pilot = poll.eligibleVoters === 1;
  intro.textContent = pilot ? 'Try the poll. Your test vote is saved separately.'
    : 'Pick the date you’d prefer. The group can see your vote.';
  turnout.textContent = pilot ? '' : poll.votesCast + ' of ' + poll.eligibleVoters + ' players have voted';
  form.hidden = false;
}

export function requireSettleVote(poll) {
  if (poll.vote) return;
  status.textContent = '';
  close.hidden = true;
  renderPoll(poll);
  return new Promise(resolve => {
    unlockBoard = resolve;
    dialog.showModal();
  });
}

dialog.addEventListener('cancel', event => {
  if (unlockBoard || choices.disabled) event.preventDefault();
});
close.addEventListener('click', () => dialog.close());

form.addEventListener('submit', async event => {
  event.preventDefault();
  const date = new FormData(form).get('date');
  if (!date || choices.disabled) return;
  choices.disabled = submit.disabled = close.disabled = true;
  status.textContent = 'Saving your vote…';
  try {
    const poll = await requestVote('PUT', date);
    renderPoll(poll);
    dialog.close();
    const resolve = unlockBoard;
    unlockBoard = undefined;
    resolve?.();
  } catch (error) {
    status.textContent = error.message;
  } finally {
    choices.disabled = submit.disabled = close.disabled = false;
  }
});

document.getElementById('settle-poll-link').addEventListener('click', async () => {
  close.hidden = false;
  form.hidden = true;
  status.textContent = 'Loading results…';
  dialog.showModal();
  try {
    const poll = await readSettlePoll();
    renderPoll(poll);
    status.textContent = '';
  } catch (error) {
    status.textContent = error.message;
  }
});
