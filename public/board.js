import { renderMatchupReport } from './matchup-ui.js?v=13';
import { revealMatchupReport } from './matchup-motion.js?v=1';
import { setAlertsAvailable, setAlertsDialogOpener } from './alerts.js?v=4';
import { updateSeason } from './settle-poll.js?v=6';

const labels = { ncaaf: 'College football', ncaam: 'College basketball', nfl: 'NFL', nba: 'NBA', ucl: 'Champions League' };
// Google Material Symbols Rounded Article, weight 200, Apache-2.0.
const matchupReportIcon = '<svg class="matchup-report-icon" aria-hidden="true" focusable="false" viewBox="0 -960 960 960" fill="currentColor"><path d="M224.62-160q-27.62 0-46.12-18.5Q160-197 160-224.62v-510.76q0-27.62 18.5-46.12Q197-800 224.62-800h510.76q27.62 0 46.12 18.5Q800-763 800-735.38v510.76q0 27.62-18.5 46.12Q763-160 735.38-160H224.62Zm0-40h510.76q9.24 0 16.93-7.69 7.69-7.69 7.69-16.93v-510.76q0-9.24-7.69-16.93-7.69-7.69-16.93-7.69H224.62q-9.24 0-16.93 7.69-7.69 7.69-7.69 16.93v510.76q0 9.24 7.69 16.93 7.69 7.69 16.93 7.69ZM200-760v560-560Zm120 460h200q8.54 0 14.27-5.73T540-320q0-8.54-5.73-14.27T520-340H320q-8.54 0-14.27 5.73T300-320q0 8.54 5.73 14.27T320-300Zm0-160h320q8.54 0 14.27-5.73T660-480q0-8.54-5.73-14.27T640-500H320q-8.54 0-14.27 5.73T300-480q0 8.54 5.73 14.27T320-460Zm0-160h320q8.54 0 14.27-5.73T660-640q0-8.54-5.73-14.27T640-660H320q-8.54 0-14.27 5.73T300-640q0 8.54 5.73 14.27T320-620Z"/></svg>';
// Google Material Symbols Rounded Lock, weight 200, Apache-2.0.
const lineLockIcon = '<svg class="line-lock-icon" aria-hidden="true" focusable="false" viewBox="0 -960 960 960" fill="currentColor"><path d="M264.62-120q-26.85 0-45.74-18.88Q200-157.77 200-184.62v-350.76q0-26.85 18.88-45.74Q237.77-600 264.62-600H320v-80q0-66.85 46.58-113.42Q413.15-840 480-840t113.42 46.58Q640-746.85 640-680v80h55.38q26.85 0 45.74 18.88Q760-562.23 760-535.38v350.76q0 26.85-18.88 45.74Q722.23-120 695.38-120H264.62Zm0-40h430.76q10.77 0 17.7-6.92 6.92-6.93 6.92-17.7v-350.76q0-10.77-6.92-17.7-6.93-6.92-17.7-6.92H264.62q-10.77 0-17.7 6.92-6.92 6.93-6.92 17.7v350.76q0 10.77 6.92 17.7 6.93 6.92 17.7 6.92ZM480-300q25.31 0 42.65-17.35Q540-334.69 540-360t-17.35-42.65Q505.31-420 480-420t-42.65 17.35Q420-385.31 420-360t17.35 42.65Q454.69-300 480-300ZM360-600h240v-80q0-50-35-85t-85-35q-50 0-85 35t-35 85v80ZM240-160v-400 400Z"/></svg>';
// Google Material Symbols Rounded Bid Landscape and Cancel, weight 200, Apache-2.0.
const lineBidLandscapeIcon = '<svg class="line-lock-icon" aria-hidden="true" focusable="false" viewBox="0 -960 960 960" fill="currentColor"><path d="M224.62-160q-27.62 0-46.12-18.5Q160-197 160-224.62v-510.76q0-27.62 18.5-46.12Q197-800 224.62-800h510.76q27.62 0 46.12 18.5Q800-763 800-735.38v510.76q0 27.62-18.5 46.12Q763-160 735.38-160H224.62ZM200-311.23v86.61q0 9.24 7.69 16.93 7.69 7.69 16.93 7.69h510.76q9.24 0 16.93-7.69 7.69-7.69 7.69-16.93v-351.53L552.31-345.08q-9.46 10.7-23.12 10.81-13.65.12-23.34-9.58L369.23-480.46 200-311.23Zm0-57.08 146.62-146.61q9.69-9.7 22.61-9.7t22.62 9.7L528.77-378 760-636.15v-99.23q0-9.24-7.69-16.93-7.69-7.69-16.93-7.69H224.62q-9.24 0-16.93 7.69-7.69 7.69-7.69 16.93v367.07Zm0-207.84v-60V-378v-159.54 226.31-169.23V-320v-256.15Zm0 207.84V-760v382-159.54 169.23Zm0 57.08v-169.23V-320v-256.15V-200v-111.23Z"/></svg>';
const clearPickIcon = '<svg class="clear-pick-icon" aria-hidden="true" focusable="false" viewBox="0 -960 960 960" fill="currentColor"><path d="m480-451.69 129.85 129.84q5.61 5.62 13.77 6 8.15.39 14.53-6 6.39-6.38 6.39-14.15 0-7.77-6.39-14.15L508.31-480l129.84-129.85q5.62-5.61 6-13.77.39-8.15-6-14.53-6.38-6.39-14.15-6.39-7.77 0-14.15 6.39L480-508.31 350.15-638.15q-5.61-5.62-13.77-6-8.15-.39-14.53 6-6.39 6.38-6.39 14.15 0 7.77 6.39 14.15L451.69-480 321.85-350.15q-5.62 5.61-6 13.77-.39 8.15 6 14.53 6.38 6.39 14.15 6.39 7.77 0 14.15-6.39L480-451.69Zm.13 331.69q-74.67 0-140.41-28.34-65.73-28.34-114.36-76.92-48.63-48.58-76.99-114.26Q120-405.19 120-479.87q0-74.67 28.34-140.41 28.34-65.73 76.92-114.36 48.58-48.63 114.26-76.99Q405.19-840 479.87-840q74.67 0 140.41 28.34 65.73 28.34 114.36 76.92 48.63 48.58 76.99 114.26Q840-554.81 840-480.13q0 74.67-28.34 140.41-28.34 65.73-76.92 114.36-48.58 48.63-114.26 76.99Q554.81-120 480.13-120Zm-.13-40q134 0 227-93t93-227q0-134-93-227t-227-93q-134 0-227 93t-93 227q0 134 93 227t227 93Zm0-320Z"/></svg>';
// Google Material Symbols Rounded, weight 300. See licenses/material-symbols.txt.
const sportIconPaths = {
  basketball: 'M161 -510H288Q283 -553 264.0 -591.5Q245 -630 215 -659Q193 -627 179.0 -589.5Q165 -552 161 -510ZM672 -510H799Q795 -551 781.0 -588.5Q767 -626 745 -658Q714 -629 695.5 -591.0Q677 -553 672 -510ZM215 -302Q245 -331 264.0 -369.0Q283 -407 288 -450H161Q165 -408 179.0 -371.0Q193 -334 215 -302ZM745 -302Q767 -334 781.0 -371.5Q795 -409 799 -450H672Q677 -407 695.5 -369.0Q714 -331 745 -302ZM349 -510H450V-799Q392 -793 341.5 -769.0Q291 -745 253 -705Q293 -666 318.0 -616.5Q343 -567 349 -510ZM510 -510H611Q617 -567 642.0 -617.0Q667 -667 707 -705Q669 -745 618.5 -769.0Q568 -793 510 -799ZM450 -161V-450H349Q343 -392 318.0 -343.0Q293 -294 253 -256Q291 -216 341.0 -191.5Q391 -167 450 -161ZM510 -161Q568 -167 618.5 -191.0Q669 -215 707 -255Q667 -293 642.0 -342.5Q617 -392 611 -450H510ZM480 -480Q480 -480 480.0 -480.0Q480 -480 480.0 -480.0Q480 -480 480.0 -480.0Q480 -480 480.0 -480.0Q480 -480 480.0 -480.0Q480 -480 480.0 -480.0Q480 -480 480.0 -480.0Q480 -480 480 -480Q480 -480 480.0 -480.0Q480 -480 480.0 -480.0Q480 -480 480.0 -480.0Q480 -480 480.0 -480.0Q480 -480 480.0 -480.0Q480 -480 480.0 -480.0Q480 -480 480.0 -480.0Q480 -480 480 -480ZM480 -100Q401 -100 332.0 -130.0Q263 -160 211.5 -211.5Q160 -263 130.0 -332.0Q100 -401 100.0 -480.0Q100 -559 130.0 -628.0Q160 -697 211.5 -748.5Q263 -800 332.0 -830.0Q401 -860 480 -860Q559 -860 628.0 -830.0Q697 -800 748.5 -748.5Q800 -697 830.0 -628.0Q860 -559 860.0 -480.0Q860 -401 830.0 -332.0Q800 -263 748.5 -211.5Q697 -160 628.0 -130.0Q559 -100 480 -100Z',
  football: 'M480 -480Q480 -480 480.0 -480.0Q480 -480 480 -480Q480 -480 480.0 -480.0Q480 -480 480 -480Q480 -480 480.0 -480.0Q480 -480 480 -480Q480 -480 480.0 -480.0Q480 -480 480 -480Q480 -480 480.0 -480.0Q480 -480 480 -480Q480 -480 480.0 -480.0Q480 -480 480 -480Q480 -480 480.0 -480.0Q480 -480 480 -480Q480 -480 480.0 -480.0Q480 -480 480 -480ZM376 -204 204 -376Q199 -337 200.0 -290.0Q201 -243 208 -210Q233 -202 285.5 -200.5Q338 -199 376 -204ZM448 -216Q507 -227 558.5 -252.5Q610 -278 646 -314Q681 -349 706.0 -399.5Q731 -450 744 -510L510 -744Q453 -732 402.5 -706.0Q352 -680 317 -645Q282 -610 256.0 -559.5Q230 -509 216 -448ZM756 -582Q762 -623 760.5 -670.5Q759 -718 752 -750Q727 -758 674.5 -760.0Q622 -762 584 -756ZM313 -140Q261 -140 216.0 -147.5Q171 -155 162 -164Q154 -173 147.0 -217.0Q140 -261 140 -312Q140 -428 174.5 -526.0Q209 -624 273 -687Q336 -751 435.5 -785.5Q535 -820 651 -820Q703 -820 744.5 -813.0Q786 -806 796 -797Q806 -787 813.0 -744.0Q820 -701 820 -647Q820 -532 785.5 -433.5Q751 -335 688 -272Q626 -210 527.0 -175.0Q428 -140 313 -140ZM375 -417 543 -585Q551 -593 563.5 -593.5Q576 -594 585.0 -585.0Q594 -576 594.0 -564.0Q594 -552 585 -543L417 -375Q409 -367 396.5 -366.5Q384 -366 375.0 -375.0Q366 -384 366.0 -396.0Q366 -408 375 -417Z',
  soccer: 'M480 -100Q401 -100 332.0 -130.0Q263 -160 211.5 -211.5Q160 -263 130.0 -332.0Q100 -401 100.0 -480.0Q100 -559 130.0 -628.0Q160 -697 211.5 -748.5Q263 -800 332.0 -830.0Q401 -860 480 -860Q559 -860 628.0 -830.0Q697 -800 748.5 -748.5Q800 -697 830.0 -628.0Q860 -559 860.0 -480.0Q860 -401 830.0 -332.0Q800 -263 748.5 -211.5Q697 -160 628.0 -130.0Q559 -100 480 -100ZM673 -568 735 -589 752 -650Q720 -700 673.0 -735.5Q626 -771 569 -788L510 -746V-683ZM287 -568 450 -683V-746L391 -788Q334 -771 287.0 -735.5Q240 -700 208 -650L226 -589ZM240 -269 294 -274 329 -333 270 -510 206 -532 160 -499Q160 -431 177.5 -376.0Q195 -321 240 -269ZM584 -177 615 -244 584 -295H376L346 -244L377 -177Q402 -168 428.0 -164.0Q454 -160 480.0 -160.0Q506 -160 532.0 -164.0Q558 -168 584 -177ZM386 -355H575L632 -524L480 -630L329 -524ZM720 -269Q765 -321 782.5 -376.0Q800 -431 800 -499L755 -530L690 -511L631 -333L666 -274Z',
};
const leagueSports = { ncaaf: 'football', ncaam: 'basketball', nfl: 'football', nba: 'basketball', ucl: 'soccer' };

// Game card sports icons use Material Symbols Rounded weight 200; Records retain weight 300.
const cardSportIconPaths = {
  "basketball": "M160.46-500h138.62q-3.7-47.23-24.54-91.38-20.85-44.16-53.77-77.08-26.46 35.92-42.04 78.42-15.58 42.5-18.27 90.04Zm500.46 0h138.62q-2.69-46.77-18.27-88.88-15.58-42.12-42.04-78.04-35.23 33.69-54.92 76.69-19.69 43-23.39 90.23ZM220.77-293.08q32.92-33.69 53.77-76.69 20.84-43 24.54-90.23H160.46q3.46 47.54 18.66 89.27 15.19 41.73 41.65 77.65Zm518.46 0q26.46-35.92 42.04-78.04 15.58-42.11 18.27-88.88H660.92q3.7 47.23 23.39 90.23 19.69 43 54.92 76.69ZM339.54-500H460v-299.54q-63 4.16-118.12 30.66-55.11 26.5-95.73 70.73 40.54 40.3 64.89 90.73Q335.38-557 339.54-500ZM500-500h120.46q4.16-57 28.12-108.19t65.27-89.96q-40.62-44.23-95.73-70.73Q563-795.38 500-799.54V-500Zm-40 339.54V-460H339.54q-4.16 58.54-28.12 108.19-23.96 49.66-65.27 88.43 40.62 44.23 94.97 71.5 54.34 27.26 118.88 31.42Zm40 0q63-4.16 118.12-30.66 55.11-26.5 95.73-70.73-41.31-38.77-65.27-89.19-23.96-50.42-28.12-108.96H500v299.54ZM480-480Zm0 360q-74.54 0-140.23-28.42-65.69-28.43-114.31-77.04-48.61-48.62-77.04-114.31Q120-405.46 120-480q0-74.54 28.42-140.23 28.43-65.69 77.04-114.31 48.62-48.61 114.31-77.04Q405.46-840 480-840q74.54 0 140.23 28.42 65.69 28.43 114.31 77.04 48.61 48.62 77.04 114.31Q840-554.54 840-480q0 74.54-28.42 140.23-28.43 65.69-77.04 114.31-48.62 48.61-114.31 77.04Q554.54-120 480-120Z",
  "football": "M480-480Zm-90.31 274.92L205.08-389.69q-6.08 39.54-5.35 92.46.73 52.92 8.27 87.23 27.62 8.54 86.04 10.15 58.42 1.62 95.65-5.23Zm48.31-8.3q59.77-9.93 115.23-36.62 55.46-26.69 92.77-64 35.54-35.54 62.23-90.12 26.69-54.57 38.39-115.88L520-746.62q-57 10.16-111.85 37.74-54.84 27.57-89.84 62.57t-62.58 89.96Q228.15-501.38 213.38-438L438-213.38Zm316.92-354.93q6.31-43.61 5.58-96.38-.73-52.77-8.5-85.31-27.62-8.77-86.04-10.38-58.42-1.62-95.65 5.46l184.61 186.61ZM316.92-160q-48.54 0-90.92-6.19t-49.54-13.35q-6.38-7.38-11.42-46.92T160-310.15q0-112.08 33.31-207.04t93.92-155.58q60.62-60.61 156.31-93.92T652.31-800q46.46 0 82.96 5.42 36.5 5.43 44.42 12.58 9.46 8.15 14.89 46.54 5.42 38.38 5.42 84.54 0 114.69-32.92 210.04-32.93 95.34-92.77 155.19-59.62 59.61-154.54 92.65Q424.85-160 316.92-160Zm64.93-250.15 168-168q5.61-5.62 13.77-6 8.15-.39 14.53 6 6.39 6.38 6.39 14.15 0 7.77-6.39 14.15l-168 168q-5.61 5.62-13.77 6-8.15.39-14.53-6-6.39-6.38-6.39-14.15 0-7.77 6.39-14.15Z",
  "soccer": "M480-120q-74.54 0-140.23-28.42-65.69-28.43-114.31-77.04-48.61-48.62-77.04-114.31Q120-405.46 120-480q0-74.54 28.42-140.23 28.43-65.69 77.04-114.31 48.62-48.61 114.31-77.04Q405.46-840 480-840q74.54 0 140.23 28.42 65.69 28.43 114.31 77.04 48.61 48.62 77.04 114.31Q840-554.54 840-480q0 74.54-28.42 140.23-28.43 65.69-77.04 114.31-48.62 48.61-114.31 77.04Q554.54-120 480-120Zm186.15-436.92 69.39-22.62 19.08-67.84q-32-51.85-80.85-88.27-48.85-36.43-109-53.43L500-743.38v69.84l166.15 116.62Zm-372.3 0L460-673.54v-69.84l-64.77-45.7q-60.15 17-108.23 53.43-48.08 36.42-80.08 88.27L226-579.54l67.85 22.62Zm-52.77 291.07 62.92-5.53 39.23-64.77-59.54-180.16-71.38-24.61L160-503.23q0 70.38 17.23 126.58 17.23 56.19 63.85 110.8ZM480-160q26 0 52.54-4.38 26.54-4.39 55.15-13.16l34.16-73.84-35.23-57.85H373.38l-33.69 57.85 34.16 73.84q26.3 8.77 53.23 13.16Q454-160 480-160Zm-97.69-189.23h196.92l59.08-178.46L480-638.92 322.15-527.69l60.16 178.46Zm336.61 83.38q46.62-54.61 63.85-110.8Q800-432.85 800-503.23l-50.77-35.69-72.92 21.07-59.54 181.7L656-271.38l62.92 5.53Z"
};

function sportIcon(league, labeled = false) {
  const path = (labeled ? sportIconPaths : cardSportIconPaths)[leagueSports[league]];
  if (!path) return '';
  const accessibility = labeled ? 'role="img" aria-label="' + labels[league] + '"' : 'aria-hidden="true"';
  return '<svg class="sport-icon sport-icon--' + leagueSports[league] + '" ' + accessibility + ' viewBox="0 -960 960 960" fill="currentColor">'
    + '<path d="' + path + '"/></svg>';
}

const historyLabels = { ncaaf: 'CFB', ncaam: 'CBB', nfl: 'NFL', nba: 'NBA', ucl: 'UCL' };
const $ = (id) => document.getElementById(id);
const nameInput = $('player');
const playerDialog = $('player-dialog');
const confirmPlayer = $('confirm-player');
const playerPin = $('player-pin');
const repeatPin = $('player-pin-repeat');
let pinModes = {};
let lockedPlayer;
let switchingPlayer = false;
const historyPanel = $('betting-history');
const historyPlayerInput = $('history-player');
const historyList = $('betting-history-list');
const historyChart = $('history-balance-chart');
const balanceHistoryChart = $('balance-history-chart');
const multiColumnLayout = window.matchMedia('(width > 760px)');
const dayInput = $('game-day');
const lineMovement = $('line-movement-popover');
let lineMovementTrigger;
const statementView = document.documentElement.classList.contains('statement-view');
const investView = document.documentElement.classList.contains('invest-view');
const boardContent = $('board-content');
const balanceSummary = $('statement-summary');
const stickyBalance = $('sticky-balance');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

function startHolidaySnow() {
  const now = new Date();
  const month = now.getMonth();
  const day = now.getDate();
  const holidaySnowWindow = (month === 11 && day >= 24) || (month === 0 && day <= 4);
  if (!holidaySnowWindow || reducedMotion.matches) return;

  const canvas = document.createElement('canvas');
  canvas.className = 'holiday-snow';
  canvas.setAttribute('aria-hidden', 'true');
  document.body.append(canvas);
  const context = canvas.getContext('2d');
  if (!context) return;

  const flakes = Array.from({ length: 135 }, (_, index) => {
    const speed = 12 + Math.random() * 17;
    return {
      x: Math.random(),
      y: index < 24 ? Math.random() * window.innerHeight : -Math.random() * speed * 18,
      radius: .7 + Math.random() * .8,
      speed, drift: -5 + Math.random() * 10,
      alpha: .22 + Math.random() * .3,
    };
  });
  let width = 0;
  let height = 0;
  let ratio = 1;
  let syncFrame;
  let previousTime;

  function syncSize() {
    syncFrame = undefined;
    const nextHeight = window.innerHeight;
    const nextWidth = window.innerWidth;
    const nextRatio = Math.min(window.devicePixelRatio || 1, 2);
    if (nextWidth === width && nextHeight === height && nextRatio === ratio) return;
    width = nextWidth;
    height = nextHeight;
    ratio = nextRatio;
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
  }

  function scheduleSize() {
    if (syncFrame !== undefined) return;
    syncFrame = requestAnimationFrame(syncSize);
  }

  function draw(time) {
    const elapsed = previousTime === undefined ? 0 : Math.min((time - previousTime) / 1000, .05);
    previousTime = time;
    context.clearRect(0, 0, width, height);
    for (const flake of flakes) {
      flake.y += flake.speed * elapsed;
      flake.x += flake.drift * elapsed / Math.max(width, 1);
      if (flake.y > height + 3) { flake.y = -3; flake.x = Math.random(); }
      if (flake.x < -.02) flake.x = 1.02;
      if (flake.x > 1.02) flake.x = -.02;
      const x = flake.x * width;
      const y = flake.y;
      context.fillStyle = 'rgba(255,255,255,' + flake.alpha + ')';
      context.beginPath();
      context.arc(x, y, flake.radius, 0, Math.PI * 2);
      context.fill();
    }
    requestAnimationFrame(draw);
  }

  syncSize();
  window.addEventListener('resize', scheduleSize, { passive: true });
  requestAnimationFrame(draw);
}

startHolidaySnow();
let shortcutScrollFrame;

function cancelShortcutScroll() {
  if (shortcutScrollFrame === undefined) return;
  cancelAnimationFrame(shortcutScrollFrame);
  shortcutScrollFrame = undefined;
}

function scrollToShortcut(target) {
  cancelShortcutScroll();
  const root = document.scrollingElement;
  const start = window.scrollY;
  const end = Math.max(0, Math.min(target, root.scrollHeight - root.clientHeight));
  const distance = end - start;
  if (reducedMotion.matches || Math.abs(distance) < 2) {
    window.scrollTo({ top: end, behavior: 'instant' });
    return;
  }

  const startTime = performance.now();
  const duration = Math.min(560, 270 + Math.abs(distance) / 10);
  const settleAt = duration * (1 - 0.03 ** (1 / 5));
  function step(now) {
    const elapsed = Math.max(0, now - startTime);
    const settleElapsed = Math.max(0, elapsed - settleAt);
    // Ease the clock down to one-third speed without a velocity jump at 97%.
    const transition = 20 * (1 - Math.exp(-settleElapsed / 30));
    const progress = Math.min(1, (Math.min(elapsed, settleAt) + settleElapsed / 3 + transition) / duration);
    const eased = 1 - (1 - progress) ** 5;
    window.scrollTo({ top: start + distance * eased, behavior: 'instant' });
    shortcutScrollFrame = progress < 1 ? requestAnimationFrame(step) : undefined;
  }
  shortcutScrollFrame = requestAnimationFrame(step);
}

for (const event of ['pointerdown', 'wheel', 'keydown']) {
  window.addEventListener(event, cancelShortcutScroll, { passive: true });
}

const stickyBalanceLink = stickyBalance?.querySelector('.sticky-balance-link');
stickyBalanceLink?.addEventListener('click', (event) => {
  if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  scrollToShortcut(0);
});

for (const button of document.querySelectorAll('.refresh-site')) {
  button.addEventListener('click', () => {
    const url = new URL(location.href);
    url.searchParams.set('_refresh', Date.now());
    location.replace(url);
  });
}
const projectedBalanceLabel = investView ? 'If scores hold' : 'Live net';
const statementChart = $('statement-chart');
const time = new Intl.DateTimeFormat('en-US', {
  hour: 'numeric', minute: '2-digit',
});
const dateLabel = new Intl.DateTimeFormat('en-US', {
  timeZone: 'UTC', weekday: 'short', month: 'short', day: 'numeric',
});
const shortDate = new Intl.DateTimeFormat('en-US', {
  timeZone: 'UTC', month: 'short', day: 'numeric',
});
const recapHour = new Intl.DateTimeFormat('en-US', {
  timeZone: 'America/New_York', hour: '2-digit', hourCycle: 'h23',
});
const easternSlateTime = new Intl.DateTimeFormat('en-US', {
  timeZone: 'America/New_York', year: 'numeric', month: '2-digit', day: '2-digit',
  hour: '2-digit', hourCycle: 'h23',
});
const formatDay = (day, formatter = dateLabel) => formatter.format(new Date(day + 'T00:00:00Z'));

function shiftDay(day, offset) {
  const date = new Date(day + 'T00:00:00Z');
  date.setUTCDate(date.getUTCDate() + offset);
  return date.toISOString().slice(0, 10);
}

function relativeDayLabel(day, today) {
  if (day === today) return 'Today';
  if (day === shiftDay(today, -1)) return 'Yesterday';
  if (day === shiftDay(today, 1)) return 'Tomorrow';
  return '';
}

function currentSlateDay(now = Date.now()) {
  const { year, month, day, hour } = Object.fromEntries(
    easternSlateTime.formatToParts(now).map(({ type, value }) => [type, value]),
  );
  const date = `${year}-${month}-${day}`;
  return Number(hour) < 3 ? shiftDay(date, -1) : date;
}

function localGameDay(game) {
  if (!game.timeKnown) return game.day;
  const date = new Date(game.start);
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

const text = value => String(value).replace(/[&<>"']/g, char => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
}[char]));
const signed = n => n > 0 ? '+' + n : n < 0 ? '−' + Math.abs(n) : '0';
const signedMoney = n => n > 0 ? '+$' + n : n < 0 ? '−$' + Math.abs(n) : '$0';
const totalSide = side => side === 'home' ? 'Over' : 'Under';
const totalArrowPaths = {
  up: 'M440-647 244-451q-12 12-28 11.5T188-452q-11-12-11.5-28t11.5-28l264-264q6-6 13-8.5t15-2.5q8 0 15 2.5t13 8.5l264 264q11 11 11 27.5T772-452q-12 12-28.5 12T715-452L520-647v447q0 17-11.5 28.5T480-160q-17 0-28.5-11.5T440-200v-447Z',
  down: 'M440-313v-447q0-17 11.5-28.5T480-800q17 0 28.5 11.5T520-760v447l196-196q12-12 28-11.5t28 12.5q11 12 11.5 28T772-452L508-188q-6 6-13 8.5t-15 2.5q-8 0-15-2.5t-13-8.5L188-452q-11-11-11-27.5t11-28.5q12-12 28.5-12t28.5 12l195 195Z',
};
const lineLabel = n => n === null ? '—' : n === 0 ? 'PK' : signed(n);
const pointClass = n => n > 0 ? 'positive' : n < 0 ? 'negative' : 'neutral';

let board;
let player;
let activeDay;
let updating;
let saving = false;
let saveError = '';
let loadError = '';
let lastRender = '';

function weekLabel(day) {
  const last = new Date(day + 'T00:00:00Z');
  last.setUTCDate(last.getUTCDate() + 6);
  return formatDay(day, shortDate) + ' – ' + shortDate.format(last);
}

function refreshStatus() {
  const refreshLabel = $('refresh-label');
  refreshLabel.hidden = Boolean(board && !loadError);
  refreshLabel.textContent = loadError ? 'Reconnecting…' : board ? '' : 'Connecting';
  const feedIssue = board?.errors?.length
    ? 'Some ESPN scores or spreads are delayed. The board will retry automatically.' : '';
  const notice = saveError || loadError || feedIssue;
  $('notice').hidden = !notice;
  $('notice').textContent = notice;
}

function balanceAmount(pair, amount, name) {
  if (!amount) return '<span class="neutral">Even</span>';
  const winner = amount > 0 ? pair.first : pair.second;
  const owedToYou = name === winner;
  const direction = owedToYou ? 'positive' : 'negative';
  const label = owedToYou ? 'Owes you' : 'You owe';
  return '<span class="' + direction + '">' + label + ' <strong class="points">'
    + '$' + Math.abs(amount) + '</strong></span>';
}

function playersWithBets(pairs) {
  const names = new Set();
  for (const pair of pairs) {
    if (!pair.games.length) continue;
    names.add(pair.first);
    names.add(pair.second);
  }
  return names;
}

function renderBalances(activePlayers) {
  const target = $('balances');
  const name = player;
  const visible = board.pairs
    .filter(pair => (pair.first === name || pair.second === name)
      && activePlayers.has(pair.first) && activePlayers.has(pair.second))
    .map(pair => ({
      pair,
      other: name === pair.first ? pair.second : pair.first,
      settledBets: pair.games.filter(game => game.settled).length,
    }))
    .sort((a, b) => b.settledBets - a.settledBets || a.other.localeCompare(b.other));
  if (!visible.length) {
    target.innerHTML = '<p class="empty">Everyone is even. Balances will appear as picks face off.</p>';
    return;
  }

  const open = new Set([...target.querySelectorAll('.balance-item[open]')].map(item => item.dataset.pair));
  const { today } = board;
  const yesterday = shiftDay(today, -1);
  const tomorrow = shiftDay(today, 1);
  const rows = visible.map(({ pair, other }) => {
    const key = pair.first + '-' + pair.second;
    const perspective = name === pair.second ? -1 : 1;
    const renderBet = (game, showStatus = true) => {
      const mine = perspective === 1 ? game.firstSide : game.firstSide === 'home' ? 'away' : 'home';
      const side = mine === 'home' ? game.home : game.away;
      const line = mine === 'home' ? game.line : -game.line;
      const hasResult = game.settled || (game.state === 'live' && game.outcome);
      const points = hasResult ? game.points * perspective : 0;
      const amount = hasResult ? game.outcome === 'push' ? (game.settled ? 'Push' : 'Even live')
        : signedMoney(points) + (game.settled ? '' : ' live') : 'Pending';
      return '<li' + (game.state === 'live' && !game.settled ? ' class="balance-bet-live"' : '')
        + '><span>' + text(formatDay(game.day, shortDate) + ' · ' + game.away + ' vs. ' + game.home
        + ' · ' + name + ' took ' + (game.isTotal ? totalSide(mine) + ' ' + game.line : side + ' ' + lineLabel(line)))
        + '</span>' + (showStatus ? '<strong class="' + pointClass(points) + '">' + text(amount) + '</strong>' : '')
        + '</li>';
    };
    const live = pair.games.filter(game => !game.settled && game.state === 'live');
    const upcoming = pair.games.filter(game => !game.settled && game.state === 'pre'
      && (game.day === today || game.day === tomorrow)).reverse();
    let wins = 0;
    let losses = 0;
    let pushes = 0;
    const settled = pair.games.filter(game => {
      if (!game.settled) return false;
      const points = game.points * perspective;
      if (points > 0) wins++;
      else if (points < 0) losses++;
      else pushes++;
      return game.day === today || game.day === yesterday;
    });
    const record = wins || losses || pushes
      ? '<p class="head-to-head-record">Head-to-head <span aria-hidden="true">· <strong>'
        + [wins, losses, pushes].join('–') + '</strong></span><span class="sr-only"> '
        + wins + (wins === 1 ? ' win, ' : ' wins, ')
        + losses + (losses === 1 ? ' loss, ' : ' losses, ')
        + pushes + (pushes === 1 ? ' push' : ' pushes') + '</span></p>'
      : '';
    const groups = [['Live', live], ['Upcoming', upcoming], ['Settled today and yesterday', settled]]
      .filter(([, games]) => games.length)
      .map(([label, games]) => '<p><strong>' + label + '</strong></p><ul>'
        + games.map(game => renderBet(game, label !== 'Upcoming')).join('') + '</ul>').join('');
    return '<details class="balance-item" data-pair="' + key + '"' + (open.has(key) ? ' open' : '') + '>'
      + '<summary class="balance-row"><strong class="pair-title">' + text(other) + '</strong>'
      + balanceAmount(pair, pair.settled, name)
      + (investView && !live.length ? '<span aria-label="No active wager"></span>'
        : balanceAmount(pair, pair.live, name)) + '</summary>'
      + '<div class="balance-details">' + record + (groups || '<p>No live, upcoming, or recently settled bets in this view.</p>')
      + '</div></details>';
  }).join('');
  target.innerHTML = '<div class="balance-head"><span>Players</span>'
    + '<span>Owed now</span><span>' + projectedBalanceLabel + '</span>'
    + '</div>' + rows;
}

let historyChartSeries;
let balanceHistorySeries;
let historyChartOwner;
let historyChartPlot;
let selectedHistoryPoint;

function updateHistoryChart(chart, activityDays, bets, name, today) {
  const groups = new Map();
  for (const bet of bets) {
    if (!groups.has(bet.day)) groups.set(bet.day, []);
    groups.get(bet.day).push(bet);
  }
  const settledDays = [...groups.keys()].sort();
  const settledGames = new Set(bets.map(bet => bet.id.split(':', 2).join(':')));
  const firstDay = settledDays[0];
  const dates = [...new Set([...activityDays, ...settledDays])]
    .filter(day => day >= firstDay && (day < today || (day === today && groups.has(today))))
    .sort();
  chart.hidden = settledGames.size < 3 || settledDays.length < 3 || !dates.length;
  if (chart === historyChart && (chart.hidden || historyChartOwner !== name)) {
    selectedHistoryPoint = undefined;
    historyChartPlot = undefined;
    historyChartOwner = name;
  }
  if (chart.hidden) {
    if (chart === balanceHistoryChart) {
      balanceHistorySeries = undefined;
      drawBalanceHistoryChart();
    } else historyChartSeries = undefined;
    chart.removeAttribute('aria-label');
    return;
  }

  const days = [];
  let balance = 0;
  for (let day = dates[0]; day <= dates.at(-1); day = shiftDay(day, 1)) {
    const gameTotals = new Map();
    // Bets are ordered by start time. Group all opponents on the same game.
    for (const bet of groups.get(day) ?? []) {
      const gameId = bet.id.split(':', 2).join(':');
      gameTotals.set(gameId, (gameTotals.get(gameId) ?? 0) + bet.amount);
    }
    const balances = [];
    for (const amount of gameTotals.values()) {
      balance += amount;
      balances.push(balance);
    }
    days.push({ day, balances: balances.length ? balances : [balance] });
  }
  const series = fullHistorySeries(days);
  if (chart === balanceHistoryChart) balanceHistorySeries = series;
  else historyChartSeries = series;
  const { detail, openingDay, days: chartDays } = series;
  const order = detail === 'game' ? ', ordered by start time within each day' : '';
  chart.setAttribute('aria-label', name + '’s settled balance by ' + detail + order + '. '
    + formatDay(openingDay, shortDate) + ' opening balance, $0; '
    + chartDays.map(({ day, balances }) => formatDay(day, shortDate) + ', ' + balances.map(signedMoney).join(', ')).join('; '));
  if (chart === balanceHistoryChart) drawBalanceHistoryChart();
  else drawHistoryChart(chart, series);
}

function fullHistorySeries(allDays) {
  const openingDay = shiftDay(allDays[0].day, -1);
  const span = (Date.parse(allDays.at(-1).day) - Date.parse(openingDay)) / 86400000;
  if (span <= 30) return { openingDay, days: allDays, detail: 'game' };

  const days = allDays.map(({ day, balances }) => ({ day, balances: [balances.at(-1)] }));
  if (span <= 180) return { openingDay, days, detail: 'day' };

  const weeks = new Map();
  for (const point of days) {
    const weekday = new Date(point.day + 'T00:00:00Z').getUTCDay();
    const monday = shiftDay(point.day, -((weekday + 6) % 7));
    weeks.set(monday, point);
  }
  return { openingDay, days: [...weeks.values()], detail: 'week' };
}

// The History panel uses even divisions of the full time range rather than calendar ticks.
function historyGridIntervals(span) {
  const target = span <= 30 ? 1 : span <= 90 ? 7 : span <= 180 ? 14 : 30;
  return Math.max(2, 2 * Math.round(span / target / 2));
}

// Calendar grid cadence for the separate balance chart.
function historyGridDays(openingDay, closingDay) {
  const span = (Date.parse(closingDay) - Date.parse(openingDay)) / 86400000;
  const step = span <= 30 ? 1 : span <= 90 ? 7 : span <= 180 ? 14 : 0;
  const days = [openingDay];
  if (step > 1) {
    // Center the weekly/fortnightly grid, splitting any partial interval equally.
    const remainder = span % step;
    const first = remainder ? remainder / 2 : step;
    for (let elapsed = first; elapsed < span; elapsed += step) {
      days.push(new Date(Date.parse(openingDay) + elapsed * 86400000).toISOString());
    }
    return [...days, closingDay];
  }
  for (let day = shiftDay(openingDay, 1); day < closingDay; day = shiftDay(day, 1)) {
    const elapsed = (Date.parse(day) - Date.parse(openingDay)) / 86400000;
    if (step ? elapsed % step === 0 : day.endsWith('-01')) days.push(day);
  }
  days.push(closingDay);
  return days;
}

function drawHistoryChart(chart, series, { flushEdges = false } = {}) {
  if (chart.hidden || !series) return;
  const { width, height } = flushEdges ? chart.getBoundingClientRect()
    : { width: chart.clientWidth, height: chart.clientHeight };
  if (!width || !height) return;
  const context = chart.getContext('2d');
  if (!context) return;
  const scale = window.devicePixelRatio || 1;
  chart.width = Math.round(width * scale);
  chart.height = Math.round(height * scale);
  context.scale(chart.width / width, chart.height / height);

  const colors = getComputedStyle(chart);
  const historyChartLabels = chart === historyChart;
  const { openingDay, days: chartDays } = series;
  const labels = [openingDay, ...chartDays.map(({ day }) => day)]
    .map(day => formatDay(day, shortDate));
  context.font = '11px ' + colors.getPropertyValue('--font-sans').trim();
  const inset = Math.max(14, context.measureText(labels[0]).width / 2 + 3, context.measureText(labels.at(-1)).width / 2 + 3);
  const left = flushEdges ? .5 : inset;
  const right = width - left;
  const top = flushEdges ? 0 : 12;
  const bottom = height - (flushEdges ? 17 : historyChartLabels ? 41 : 25);
  let min = 0;
  let max = 0;
  for (const { balances } of chartDays) {
    min = Math.min(min, ...balances);
    max = Math.max(max, ...balances);
  }
  const padding = Math.max(5, (max - min) * .09);
  const y = value => top + (max + padding - value) / (max - min + 2 * padding) * (bottom - top);
  const zero = y(0);
  const closingDay = chartDays.at(-1).day;
  const span = (Date.parse(closingDay) - Date.parse(openingDay)) / 86400000;
  const dateX = day => left + (Date.parse(day) - Date.parse(openingDay)) / 86400000 / span * (right - left);
  const spacing = (right - left) / chartDays.length;
  const dayX = index => index < 0 ? left : dateX(chartDays[index].day);

  context.strokeStyle = colors.getPropertyValue('--surface-border').trim()
    || colors.getPropertyValue('--border').trim();
  context.beginPath();
  const gridIntervals = historyGridIntervals(span);
  const gridPositions = historyChartLabels
    ? Array.from({ length: gridIntervals + 1 }, (_, index) => left + index / gridIntervals * (right - left))
    : historyGridDays(openingDay, closingDay).map(dateX);
  for (const x of gridPositions) {
    context.moveTo(x, top);
    context.lineTo(x, bottom);
  }
  context.stroke();

  const line = new Path2D();
  const zeroLine = new Path2D();
  const area = new Path2D();
  area.moveTo(left, zero);
  let previousX = left;
  let previousBalance = 0;
  let previousPath;
  const points = historyChartLabels ? [{ key: openingDay + ':opening', day: openingDay, balance: 0, x: left, y: zero }] : null;
  chartDays.forEach(({ day, balances }, dayIndex) => {
    const dayStart = dayX(dayIndex - 1);
    const dayWidth = dayX(dayIndex) - dayStart;
    balances.forEach((balance, gameIndex) => {
      const x = dayStart + (gameIndex + 1) / balances.length * dayWidth;
      points?.push({ key: day + ':' + gameIndex, day, balance, x, y: y(balance) });
      const path = balance === 0 && previousBalance === 0 ? zeroLine : line;
      if (path !== previousPath) path.moveTo(previousX, y(previousBalance));
      path.lineTo(x, y(balance));
      area.lineTo(x, y(balance));
      previousX = x;
      previousBalance = balance;
      previousPath = path;
    });
  });
  area.lineTo(right, zero);
  area.closePath();

  context.lineWidth = historyChartLabels && !window.matchMedia('(width > 760px), (orientation: landscape) and (min-width: 600px) and (max-height: 500px)').matches ? 1 : 1.5;
  context.lineJoin = 'round';
  for (const [from, to, color] of [[top, zero, '#ccff00'], [zero, bottom, '#ff514b']]) {
    context.save();
    context.beginPath();
    context.rect(0, from, width, to - from);
    context.clip();
    const fill = context.createLinearGradient(0, zero, 0, from === zero ? to : from);
    fill.addColorStop(0, color + '00');
    fill.addColorStop(1, color + '55');
    context.fillStyle = fill;
    context.fill(area);
    context.strokeStyle = color;
    context.stroke(line);
    context.restore();
  }

  context.lineWidth = 1;
  context.strokeStyle = 'rgba(255, 255, 255, 0.38)';
  context.beginPath();
  context.moveTo(left, zero);
  context.lineTo(right, zero);
  context.stroke();
  context.lineWidth = 2;
  context.strokeStyle = 'rgba(255, 255, 255, 0.5)';
  context.stroke(zeroLine);

  context.fillStyle = colors.getPropertyValue('--muted').trim();
  context.textAlign = 'center';
  const intervals = chartDays.length;
  if (historyChartLabels) {
    const middleDay = shiftDay(openingDay, Math.round(span / 2));
    for (const [label, x, align] of [
      [labels[0], left, 'left'],
      [formatDay(middleDay, shortDate), (left + right) / 2, 'center'],
      [labels.at(-1), right, 'right'],
    ]) {
      context.textAlign = align;
      context.fillText(label, x, height - 22);
    }
    historyChartPlot = { points, left, right, top, bottom };
    const selected = points.find(point => point.key === selectedHistoryPoint);
    if (selected) drawHistoryPoint(context, colors, selected, width, height);
    else selectedHistoryPoint = undefined;
    return;
  }
  let labelStep = Math.min(intervals, Math.max(1, Math.ceil(64 / spacing)));
  // A step that divides the number of intervals keeps both ends on the same cadence.
  while (intervals % labelStep !== 0) labelStep++;
  const labelIndices = Array.from({ length: Math.floor(intervals / labelStep) + 1 }, (_, index) => index * labelStep);
  for (const index of labelIndices) {
    if (flushEdges) context.textAlign = index === 0 ? 'left' : index === intervals ? 'right' : 'center';
    context.fillText(labels[index], dayX(index - 1), height - (flushEdges ? 3 : 8));
  }
}

// Inspect actual plotted points, not interpolated values or calendar grid divisions.
function drawHistoryPoint(context, colors, point, width, height) {
  const { x, y, day, balance } = point;
  const color = balance > 0 ? '#ccff00' : balance < 0 ? '#ff514b' : colors.getPropertyValue('--muted').trim();
  const surface = colors.getPropertyValue('--white').trim();
  const date = formatDay(day);
  const amount = signedMoney(balance);
  const font = colors.getPropertyValue('--font-sans').trim();
  const amountSize = colors.getPropertyValue('--leaderboard-row-font-size').trim() || '.875rem';
  const dateFont = '400 11px ' + font;
  const amountFont = '500 ' + amountSize + ' ' + font;
  context.save();
  context.font = dateFont;
  const dateWidth = context.measureText(date).width;
  context.font = amountFont;
  const amountWidth = context.measureText(amount).width;
  const pad = 9;
  const gap = 9;
  const boxWidth = Math.ceil(Math.max(dateWidth, amountWidth)) + pad * 2;
  const boxHeight = 43;
  const boxX = Math.max(4, Math.min(width - boxWidth - 4,
    x + gap + boxWidth <= width - 4 ? x + gap : x - gap - boxWidth));
  const boxY = Math.max(4, Math.min(height - boxHeight - 32, y - boxHeight / 2));
  const radius = parseFloat(colors.getPropertyValue('--control-radius')) || 4;
  context.beginPath();
  context.roundRect(boxX, boxY, boxWidth, boxHeight, radius);
  context.fillStyle = colors.getPropertyValue('--menu-surface').trim() || surface;
  // Canvas shadows use backing-store pixels, so scale them with the chart.
  const shadowScale = context.getTransform().a;
  context.shadowColor = 'rgba(0, 0, 0, .4)';
  context.shadowBlur = 8 * shadowScale;
  context.shadowOffsetY = 3 * shadowScale;
  context.fill();
  context.shadowColor = 'transparent';
  context.shadowBlur = 0;
  context.shadowOffsetY = 0;
  context.strokeStyle = colors.getPropertyValue('--surface-border').trim() || colors.getPropertyValue('--border').trim();
  context.lineWidth = 1;
  context.stroke();
  context.textAlign = 'left';
  context.textBaseline = 'middle';
  context.font = dateFont;
  context.fillStyle = colors.getPropertyValue('--muted').trim();
  context.fillText(date, boxX + pad, boxY + 12);
  context.font = amountFont;
  context.fillStyle = color;
  context.fillText(amount, boxX + pad, boxY + 30);
  context.beginPath();
  context.arc(x, y, 3.5, 0, Math.PI * 2);
  context.fillStyle = color;
  context.fill();
  context.strokeStyle = surface;
  context.lineWidth = 1.5;
  context.stroke();
  context.restore();
}

function selectHistoryPoint(key) {
  if (key === selectedHistoryPoint) return;
  selectedHistoryPoint = key;
  drawHistoryChart(historyChart, historyChartSeries);
}

function inspectHistoryPoint(event) {
  if (historyChart.hidden || !historyChartPlot) return;
  const { points, left, right, top, bottom } = historyChartPlot;
  const bounds = historyChart.getBoundingClientRect();
  const x = event.clientX - bounds.left;
  const y = event.clientY - bounds.top;
  if (x < left - 8 || x > right + 8 || y < top - 8 || y > bottom + 8) {
    selectHistoryPoint(undefined);
    return;
  }
  const closest = points.reduce((best, point) =>
    Math.abs(point.x - x) < Math.abs(best.x - x) ? point : best);
  selectHistoryPoint(closest.key);
}

historyChart.addEventListener('pointermove', event => {
  if (event.pointerType === 'mouse') inspectHistoryPoint(event);
});
historyChart.addEventListener('pointerleave', event => {
  if (event.pointerType === 'mouse') selectHistoryPoint(undefined);
});
historyChart.addEventListener('click', inspectHistoryPoint);
document.addEventListener('pointerdown', event => {
  if (event.target !== historyChart) selectHistoryPoint(undefined);
}, { capture: true });

function fitBalanceAmount(amount) {
  const value = amount.parentElement;
  value.style.removeProperty('font-size');
  balanceSummary.style.removeProperty('--balance-chart-fit-start');
  if (balanceHistoryChart.hidden) return;

  const context = balanceHistoryChart.getContext('2d');
  if (!context) return;
  const liveLabel = getComputedStyle($('statement-live').parentElement);
  context.font = liveLabel.fontWeight + ' ' + liveLabel.fontSize + ' ' + liveLabel.fontFamily;
  const gap = context.measureText('hold').width;
  const bounds = amount.getBoundingClientRect();
  const available = balanceHistoryChart.getBoundingClientRect().left - bounds.left - gap;
  if (available > 0 && bounds.width > available) {
    const fullSize = parseFloat(getComputedStyle(value).fontSize);
    const fittedSize = Math.floor(fullSize * (available - .25) / bounds.width * 10) / 10;
    value.style.fontSize = fittedSize + 'px';
  }

  const title = balanceSummary.querySelector('.balance-chart-top');
  const caption = balanceSummary.querySelector('.statement-live:not([hidden]) .balance-chart-anchor');
  const contentRight = Math.max(amount.getBoundingClientRect().right, title.getBoundingClientRect().left,
    caption?.getBoundingClientRect().left ?? bounds.left);
  const chartStart = contentRight - balanceSummary.getBoundingClientRect().left + gap;
  balanceSummary.style.setProperty('--balance-chart-fit-start', chartStart + 'px');
}

function drawBalanceHistoryChart() {
  const amount = $('statement-settled-amount');
  fitBalanceAmount(amount);
  if (balanceHistoryChart.hidden) return;
  const totals = balanceSummary.querySelector('.statement-totals');
  const top = totals.querySelector('.balance-chart-top').getBoundingClientRect().top;
  const subline = totals.querySelector('.statement-live:not([hidden]) .balance-chart-anchor');
  const bottom = subline ? subline.getBoundingClientRect().top + 3 : settledAmountBottom(amount);
  balanceHistoryChart.style.setProperty('--balance-chart-top', top - balanceSummary.getBoundingClientRect().top + 'px');
  balanceHistoryChart.style.setProperty('--balance-chart-height', bottom - top + 'px');
  drawHistoryChart(balanceHistoryChart, balanceHistorySeries, { flushEdges: true });
}

function settledAmountBottom(amount) {
  const context = balanceHistoryChart.getContext('2d');
  if (!context) return amount.getBoundingClientRect().bottom;
  const { fontWeight, fontSize, fontFamily } = getComputedStyle(amount);
  context.font = fontWeight + ' ' + fontSize + ' ' + fontFamily;
  const { actualBoundingBoxDescent } = context.measureText(amount.textContent);
  const baseline = amount.nextElementSibling.getBoundingClientRect().top;
  return baseline + actualBoundingBoxDescent;
}

function renderBalanceHistory() {
  if (!investView || !multiColumnLayout.matches || !board || !player) {
    balanceHistoryChart.hidden = true;
    drawBalanceHistoryChart();
    return;
  }
  const activityDays = new Set();
  const bets = [];
  for (const pair of board.pairs) {
    const perspective = pair.first === player ? 1 : pair.second === player ? -1 : 0;
    for (const game of pair.games) {
      if (game.settled || game.day <= board.today) activityDays.add(game.day);
      if (game.settled && perspective) bets.push({ ...game, amount: game.points * perspective });
    }
  }
  bets.sort((a, b) => a.start.localeCompare(b.start) || a.id.localeCompare(b.id));
  updateHistoryChart(balanceHistoryChart, activityDays, bets, player, board.today);
}

if (typeof ResizeObserver === 'function') {
  new ResizeObserver(() => drawHistoryChart(historyChart, historyChartSeries)).observe(historyChart);
  if (investView) new ResizeObserver(drawBalanceHistoryChart).observe(balanceSummary);
}
multiColumnLayout.addEventListener('change', renderBalanceHistory);
if (investView) document.fonts?.ready.then(drawBalanceHistoryChart);

function renderBettingHistory(history, name) {
  historyList._historyData = history;
  historyList._historyPlayer = name;
  const playerTransactions = (history.transactions ?? []).filter(item => item.homePlayer === name || item.awayPlayer === name)
    .sort((a, b) => a.start.localeCompare(b.start) || a.id.localeCompare(b.id));
  let running = 0;
  const rows = playerTransactions.map(item => {
    const homePick = item.homePlayer === name;
    const amount = homePick ? item.homeAmount : -item.homeAmount;
    running += amount;
    return {
      ...item, amount, balance: running,
      opponent: homePick ? item.awayPlayer : item.homePlayer,
      pick: item.isTotal ? totalSide(homePick ? item.firstSide : item.secondSide) : item.league === 'ucl' ? (homePick ? item.firstSide : item.secondSide) === 'draw' ? 'Draw' : (homePick ? item.firstSide : item.secondSide) === 'home' ? item.home + ' win' : item.away + ' win' : homePick ? item.home : item.away,
      other: item.isTotal ? item.away + ' at ' + item.home : item.league === 'ucl' ? (homePick ? item.secondSide : item.firstSide) === 'draw' ? 'Draw' : (homePick ? item.secondSide : item.firstSide) === 'home' ? item.home + ' win' : item.away + ' win' : homePick ? item.away : item.home,
      pickLine: homePick ? item.line : -item.line,
      pickRisk: homePick ? item.firstRisk : item.secondRisk,
    };
  });
  const groups = new Map();
  for (const row of rows) {
    if (!groups.has(row.day)) groups.set(row.day, []);
    groups.get(row.day).push(row);
  }
  const activityDays = new Set((history.transactions ?? []).map(bet => bet.day));
  // Collect the shared history dates, including past games that were still unsettled.
  for (const pair of history.pairs) {
    for (const game of pair.games) {
      if (game.day <= history.today) activityDays.add(game.day);
    }
  }
  updateHistoryChart(historyChart, activityDays, rows, name, history.today);
  if (!rows.length) {
    historyList.innerHTML = '<p class="empty">No completed bets yet.</p>';
    return;
  }
  const days = [...groups.keys()].sort().reverse();
  // Count actual games rather than opponent transactions; keep each game's results together.
  const gameKey = row => row.id.split(':', 2).join(':');
  const newestGames = [...new Set([...rows].reverse().map(gameKey))];
  if (historyList._visibleCount === undefined) historyList._visibleCount = 3;
  const visibleGames = new Set(newestGames.slice(0, historyList._visibleCount));
  const visibleRowsByDay = new Map();
  for (const day of days) {
    const shown = groups.get(day).filter(row => visibleGames.has(gameKey(row)));
    if (shown.length) visibleRowsByDay.set(day, shown);
  }
  const visibleDays = days.filter(day => visibleRowsByDay.has(day));
  const historyRows = visibleDays.map(day => {
    const items = visibleRowsByDay.get(day);
    const lines = [...items].reverse().map(item => {
      const resultLabel = item.amount > 0 ? 'Win' : item.amount < 0 ? 'Loss' : 'Push';
      const matchupLabel = (item.isTotal ? '' : 'vs. ') + item.other + ' · ' + historyLabels[item.league];
      const desktopMatchupLabel = (item.isTotal ? ' · ' : ' vs. ') + item.other + ' · ' + historyLabels[item.league];
      const opponentLabel = resultLabel + ' against ' + item.opponent;
      return '<li class="history-transaction"><div class="history-bet"><strong class="history-pick">' + text(item.league === 'ucl' ? item.pick + ' · Risk $' + Number(item.pickRisk).toFixed(2) : item.pick + ' ' + (item.isTotal ? item.line : lineLabel(item.pickLine)))
        + '</strong><span class="history-matchup history-mobile-matchup">' + text(matchupLabel) + '<span class="history-mobile-result">' + text(' · ' + opponentLabel)
        + '</span></span><span class="history-matchup history-desktop-matchup">' + text(desktopMatchupLabel) + '</span></div><div class="history-amount"><div class="history-result"><strong class="' + pointClass(item.amount) + '">' + signedMoney(item.amount)
        + '</strong><span class="history-desktop-result">' + text(' · ' + opponentLabel) + '</span></div><span class="history-balance"><span class="history-balance-label">Balance </span>' + signedMoney(item.balance) + '</span></div></li>';
    }).join('');
    return '<section class="history-day"><div class="history-day-heading"><strong>' + formatDay(day)
      + '</strong><span class="history-column-heading">Result</span><span class="history-column-heading">Balance</span></div><ul>' + lines + '</ul></section>';
  }).join('');
  const remaining = newestGames.length - visibleGames.size;
  historyList.innerHTML = historyRows
    + (remaining > 0 ? '<button type="button" class="history-load-more" data-history-load-more>Load more</button>' : '');
}

historyList.addEventListener('click', event => {
  if (!event.target.closest('[data-history-load-more]')) return;
  historyList._visibleCount = (historyList._visibleCount ?? 3) + 10;
  renderBettingHistory(historyList._historyData, historyList._historyPlayer);
});

function livePickStatus(game, side) {
  if (game.state !== 'live' || !side
    || ![game.home.score, game.away.score, game.homeLine].every(Number.isFinite)) return null;
  const homeMargin = game.isTotal ? game.home.score + game.away.score - game.homeLine : game.home.score - game.away.score + game.homeLine;
  const margin = side === 'home' ? homeMargin : -homeMargin;
  const pointsNeeded = Math.floor(-margin) + 1;
  return {
    label: margin > 0 ? 'Winning' : margin < 0 ? 'Losing' : 'Even',
    outcome: margin > 0 ? 'win' : margin < 0 ? 'loss' : 'push',
    cover: game.isTotal ? (homeMargin > 0 ? 'Over by ' + homeMargin : homeMargin === 0 ? 'Push if score holds' : 'Under by ' + -homeMargin)
      : margin > 0 ? 'Covering by ' + margin
      : margin === 0 ? 'Push if score holds'
        : 'Needs ' + pointsNeeded + (pointsNeeded === 1 ? ' point' : ' points') + ' to cover',
  };
}

function finalSpreadOutcome(game) {
  if (game.state === 'void') return 'push';
  if (game.state !== 'final'
    || ![game.home.score, game.away.score, game.homeLine].every(Number.isFinite)) return null;
  const margin = game.isTotal ? game.home.score + game.away.score - game.homeLine : game.home.score - game.away.score + game.homeLine;
  return margin === 0 ? 'push' : margin > 0 ? 'home' : 'away';
}

function renderTeam(game, side, editable, picked, liveResult, finalOutcome) {
  const team = game.isTotal ? { name: totalSide(side) } : game[side];
  const names = Object.entries(game.picks ?? {}).filter(([, pick]) => pick === side).map(([name]) => name);
  const spread = game.homeLine === null ? null : side === 'home' ? game.homeLine : -game.homeLine;
  const selected = picked === side;
  const coveredSpread = finalOutcome === side;
  const coveringSpread = !selected && livePickStatus(game, side)?.outcome === 'win';
  const pickStatus = selected && finalOutcome
    ? finalOutcome === 'push' ? 'pick-push' : coveredSpread ? 'pick-win' : 'pick-loss'
    : '';
  const classes = 'team' + (selected ? ' selected' : '')
    + (selected && game.state === 'pre' ? ' pick-pending' : '')
    + (pickStatus ? ' ' + pickStatus : '');
  const resultLabel = liveResult ? '<span class="sr-only">' + liveResult.label + ' against the spread.</span>'
    : pickStatus ? '<span class="sr-only">Your pick '
    + (pickStatus === 'pick-win' ? 'won' : pickStatus === 'pick-loss' ? 'lost' : 'pushed')
    + ' against the spread.</span>'
    : coveredSpread ? '<span class="sr-only">Won against the spread.</span>'
    : coveringSpread ? '<span class="sr-only">Currently covering the spread.</span>' : '';
  const footballGame = ['nfl', 'ncaaf'].includes(game.league);
  const inGameFootball = footballGame && ['live', 'final'].includes(game.state);
  const hasPossession = game.state === 'live' && footballGame && game.possession === team.name;
  const timeoutInfo = footballGame && !game.isTotal && game.state === 'live' ? game.timeouts?.[side] : null;
  const liveScore = !game.isTotal && ['live', 'final'].includes(game.state) ? text(team.score ?? '') : '';
  const timeoutDots = timeoutInfo
    ? '<span class="timeout-dots" role="img" aria-label="' + text(team.name) + ': '
      + timeoutInfo.remaining + ' of ' + timeoutInfo.total + ' timeouts remaining">'
      + Array.from({ length: timeoutInfo.total }, (_, index) => '<span class="timeout-dot'
        + (index >= timeoutInfo.total - timeoutInfo.remaining ? ' is-available' : '') + '"></span>').join('')
      + '</span>'
    : '';
  const content = (game.isTotal ? '<svg class="total-arrow" aria-hidden="true" viewBox="0 -960 960 960" fill="currentColor"><path d="' + (side === 'home' ? totalArrowPaths.up : totalArrowPaths.down) + '"/></svg>' : team.logo ? '<img class="team-logo" src="' + text(team.logo) + '" alt="" loading="lazy">' : '<span></span>')
    + '<span class="team-name">' + (team.rank ? '<small>' + team.rank + '</small>' : '') + text(team.name)
    + (game.state !== 'live' && team.record ? ' <span class="team-record">(' + text(team.record) + ')</span>' : '')
    + (hasPossession && game.situationText ? ' <span class="team-situation">' + text(game.situationText) + '</span>' : '')
    + (game.isTotal ? resultLabel.replaceAll('against the spread', 'on the total').replace('covering the spread', 'ahead on the total') : resultLabel) + (names.length ? '<span class="side-players">' + names.map(text).join(', ') + '</span>' : '') + '</span>'
    + '<span class="score' + (timeoutInfo ? ' score-timeouts' : '') + '">'
    + (liveScore ? '<span class="score-value">' + liveScore + '</span>' : '') + timeoutDots + '</span>'
    + '<span class="spread' + (coveredSpread || coveringSpread ? ' spread-winner' : '') + '">' + (game.isTotal ? game.homeLine : lineLabel(spread)) + '</span>';
  const liveOutcome = liveResult ? ' data-live-outcome="' + liveResult.outcome + '"' : '';
  if (!editable) return '<div class="' + classes + '"' + liveOutcome + '>' + content + '</div>';
  return '<button class="' + classes + '" type="button" data-side="' + side + '" data-game="' + game.id
    + '" aria-pressed="' + (picked === side) + '"' + (saving ? ' disabled' : '') + '>' + content + '</button>';
}

function opponentCount(picks, name) {
  const side = picks?.[name];
  if (!side) return 0;
  return Object.entries(picks ?? {}).filter(([other, pick]) => other !== name && pick !== side).length;
}

function hasOpposingPicks(picks) {
  return new Set(Object.values(picks ?? {})).size > 1;
}

function hasLiveMatchedBet(name) {
  return board.games.some(game => game.state === 'live' && game.picks?.[name]
    && hasOpposingPicks(game.picks));
}

function belongsOnActiveBoard(game) {
  if (!game.isTotal && (game.isCollegeBowl || game.isCollegeFootballPlayoff)
    && game.state === 'pre') return true;
  const hasStarted = game.state !== 'pre'
    || (game.timeKnown && Date.parse(game.start) <= Date.now());
  return !hasStarted || hasOpposingPicks(game.picks);
}

function lineDetailsLabel(game) {
  if (game?.state !== 'pre' || !Number.isFinite(game.homeLine)) return '';
  if (game.lockedAt) return game.isTotal ? 'Total locked' : 'Line locked';
  return !game.matchLockRule && Object.keys(game.picks ?? {}).length ? '' : game.isTotal ? 'Current total' : 'Current line';
}

function finalGameStatus(detail) {
  return (detail || 'Final').replace(/^Final\s*\/\s*(?=(?:\d+)?OT\b)/i, 'Final · ');
}

// Keep card headers useful and compact without changing the underlying broadcast data.
function preferredBroadcasts(networks) {
  const options = [...new Set(networks.flatMap(network => String(network ?? '').split(/\s+\/\s+/)).map(network => network.trim()).filter(Boolean))];
  const national = /^(?:ABC|CBS|NBC|FOX|ESPN(?:\s*(?:2|3|U|NEWS|\+|Deportes))?|ESPNU|FS[12]|FOX Sports [12]|CBS Sports Network|CBSSN|TNT|TBS|truTV|USA(?: Network)?|The CW|CW|Peacock|Prime Video|Amazon Prime Video|Netflix|SEC Network(?:\+)?|ACC Network(?: Extra)?|Big Ten Network|BTN|B1G\+|NFL Network|NBA TV|MLB Network|NHL Network|Univision|TUDN|Telemundo|Paramount\+|Apple TV(?:\+)?)(?:\s*\(.*\))?$/i;
  const leagueWide = /^(?:NBA League Pass|League Pass|NFL Sunday Ticket|NFL\+|MLB\.?TV|NHL Center Ice|MLS Season Pass|WNBA League Pass)(?:\s*\(.*\))?$/i;
  const local = /\b(?:app|local)\b|^[KW][A-Z]{2,4}(?:[- ](?:TV|DT))?$/i;
  const nationalOptions = options.filter(network => national.test(network));
  if (nationalOptions.length) return nationalOptions.slice(0, 2);
  const leagueOption = options.find(network => leagueWide.test(network));
  if (leagueOption) return [leagueOption];
  const regionalOption = options.find(network => !local.test(network));
  return regionalOption ? [regionalOption] : options.slice(0, 1);
}

function renderSoccerGame(game) {
  const picked = game.picks?.[player];
  const risks = game.outcomeMarket?.risks;
  const open = game.timeKnown && game.state === 'pre' && Date.parse(game.start) > Date.now()
    && board.season !== 'settlement' && board.currentWeek === board.week;
  const editable = !!player && open && game.bettingEnabled !== false && risks
    && ['home', 'draw', 'away'].every(side => Number.isFinite(risks[side]));
  const scoresValid = [game.home.score, game.away.score].every(Number.isFinite);
  const result = ['live', 'final'].includes(game.state) && scoresValid
    ? game.home.score === game.away.score ? 'draw' : game.home.score > game.away.score ? 'home' : 'away' : null;
  const settled = game.state === 'final' || game.state === 'void';
  const final = game.state === 'void' ? 'push' : settled ? result : null;
  const status = game.state === 'pre' ? game.timeKnown ? time.format(new Date(game.start)) : 'Time TBD'
    : game.state === 'live' ? game.detail || 'Live'
      : game.state === 'final' ? finalGameStatus(game.detail)
        : game.state === 'void' ? game.detail || 'Canceled' : game.detail || 'Upcoming';
  const networks = game.state === 'pre' ? preferredBroadcasts(game.networks ?? []).map((network, index) =>
    '<span>' + ((status || index) ? ' · ' : '') + text(network) + '</span>').join('') : '';
  const timing = '<span class="game-status">' + text(status) + '</span>' + networks;
  const outcomeNames = {
    home: game.home.name + ' win',
    draw: 'Draw',
    away: game.away.name + ' win',
  };
  const money = value => '$' + Math.round(value);
  const sides = ['home', 'draw', 'away'];
  const buttons = sides.map(side => {
    const sidePlayers = Object.entries(game.picks ?? {}).filter(([, pick]) => pick === side).map(([name]) => name);
    const selected = picked === side;
    const isResult = result === side;
    const classes = 'soccer-price-button' + (selected ? ' selected' : '')
      + (selected && settled ? (final === 'push' ? ' pick-push' : isResult ? ' pick-win' : ' pick-loss') : '')
      + (selected && game.state === 'live' ? (isResult ? ' pick-win' : ' pick-loss') : '');
    const risk = Number.isFinite(risks?.[side]) ? Math.round(risks[side]) : null;
    const amount = risk === null ? '—' : money(risk);
    const amountLabel = risk === null ? text(amount)
      : '<span class="soccer-risk-amount">' + text(amount) + '</span>';
    const names = sidePlayers.length
      ? '<small class="soccer-picked-by">' + sidePlayers.map(text).join(', ') + '</small>' : '';
    if (!editable) return '<div class="soccer-price-option"><div class="soccer-outcome-label">'
      + text(side === 'home' ? 'Home' : side === 'draw' ? 'Draw' : 'Away') + '</div>'
      + '<div class="' + classes + '" aria-label="' + text(outcomeNames[side] + ', risk ' + (amount === '—' ? 'unavailable' : amount) + ' per opposing pick') + '">'
      + amountLabel + names + '</div></div>';
    return '<div class="soccer-price-option"><div class="soccer-outcome-label">'
      + text(side === 'home' ? 'Home' : side === 'draw' ? 'Draw' : 'Away') + '</div>'
      + '<button class="' + classes + '" type="button" data-side="' + side + '" data-game="' + text(game.id)
      + '" aria-label="' + text('Pick ' + outcomeNames[side] + ' with risk ' + (amount === '—' ? 'unavailable' : amount) + ' per opposing pick') + '" aria-pressed="' + selected + '"'
      + (saving ? ' disabled' : '') + '>' + amountLabel + names + '</button></div>';
  }).join('');
  const entries = Object.entries(game.picks ?? {});
  const opponents = picked
    ? entries.filter(([name, side]) => name !== player && side !== picked)
    : [];
  const opposingRiskCents = opponents.reduce((sum, [, side]) => sum + Math.round((risks?.[side] ?? 0) * 100), 0);
  let bottom = 'How this bet works';
  if (picked && settled) {
    const netCents = game.state === 'void' ? 0 : opponents.reduce((sum, [, side]) => {
      if (result === picked) return sum + Math.round((risks?.[side] ?? 0) * 100);
      if (result === side) return sum - Math.round((risks?.[picked] ?? 0) * 100);
      return sum;
    }, 0);
    bottom = netCents > 0 ? 'Your pick won ' + money(netCents / 100)
      : netCents < 0 ? 'Your pick lost ' + money(Math.abs(netCents) / 100)
        : 'Push · no change to your balance';
  } else if (game.bettingEnabled === false && !picked) {
    bottom = 'Soccer picks are paused for now';
  } else if (picked && opponents.length) {
    bottom = opponents.length + (opponents.length === 1 ? ' opponent' : ' opponents')
      + ' · risk ' + money(risks?.[picked] ?? 0) + ' each · win ' + money(opposingRiskCents / 100) + ' if your pick hits';
  } else if (picked) {
    bottom = 'Your ' + outcomeNames[picked] + ' pick · risk ' + money(risks?.[picked] ?? 0)
      + ' per opponent · waiting for an opposing pick';
  } else if (entries.length) {
    bottom = entries.slice(0, 2).map(([name, side]) => name + ': ' + outcomeNames[side]
      + ' · risk ' + money(risks?.[side] ?? 0)).join('  /  ');
    if (entries.length > 2) bottom += '  /  +' + (entries.length - 2) + ' more';
  }
  const liveStatus = picked && opponents.length && game.state === 'live' && result
    ? '<span class="cover-margin cover-' + (result === picked ? 'win' : 'loss') + '">'
      + (result === picked ? 'Winning' : 'Losing') + '</span>' : '';
  const clear = picked && open
    ? '<button type="button" class="clear" data-game="' + text(game.id) + '" data-side="clear"'
      + (saving ? ' disabled' : '') + '>Clear pick</button>' : '';
  return '<article class="game soccer-game" id="pick-' + text(game.id) + '">'
    + '<div class="game-meta ' + (game.state === 'live' ? 'live' : '') + '">'
    + '<strong class="game-league">' + sportIcon(game.league) + 'Champions League</strong>'
    + '<span class="game-timing">' + timing + '</span></div>'
    + '<div class="soccer-content">'
    + '<div class="soccer-teams">'
    + '<div class="soccer-team">' + (game.home.logo ? '<img src="' + text(game.home.logo) + '" alt="" loading="lazy">' : '<span></span>')
    + '<span>' + text(game.home.name) + '</span><strong>' + (['live', 'final'].includes(game.state) ? text(game.home.score ?? '') : '') + '</strong></div>'
    + '<div class="soccer-versus">vs</div>'
    + '<div class="soccer-team">' + (game.away.logo ? '<img src="' + text(game.away.logo) + '" alt="" loading="lazy">' : '<span></span>')
    + '<span>' + text(game.away.name) + '</span><strong>' + (['live', 'final'].includes(game.state) ? text(game.away.score ?? '') : '') + '</strong></div>'
    + '</div><div class="soccer-market-grid">' + buttons + '</div></div>'
    + '<div class="game-bottom soccer-bottom"><span>'
    + (!picked && !entries.length
      ? '<button type="button" class="soccer-help-link" data-soccer-help>How this bet works</button>'
      : text(bottom))
    + '</span>' + liveStatus + clear + '</div></article>';
}

function fitPostseason(label) {
  const full = label.title;
  const name = label.lastElementChild;
  name.textContent = full;
  if (label.scrollWidth <= label.clientWidth) return;

  const withoutSponsor = full.replace(/^Old Dominion Freight Line\s+/i, '')
    .replace(/^.*?\b(?=(?:Rose|Sugar|Orange|Cotton|Peach|Fiesta|Pinstripe|Fenway|Citrus|Alamo|Gator|Holiday|Liberty|Sun|Las Vegas|Pop-Tarts|Independence|Music City|ReliaQuest|Texas|Arizona|Birmingham|New Orleans|Hawaii|New Mexico|Military|Boca Raton|Gasparilla|First Responder|Armed Forces|Frisco|Duke's Mayo) Bowl\b)/i, '');
  name.textContent = withoutSponsor;
  if (label.scrollWidth <= label.clientWidth) return;

  const short = withoutSponsor.replace('Conference', 'Conf.').replace('Championship', 'Champ.')
    .replace('Divisional Round', 'Divisional');
  name.textContent = short;
  if (label.scrollWidth > label.clientWidth) name.textContent = short.split(' · ')[0]
    .replace(/\b(\w)[\w'-]* (?=.+ Bowl)/g, '$1. ');
}

const postseasonSizes = new ResizeObserver(entries => {
  for (const entry of entries) fitPostseason(entry.target);
});

function renderGame(game) {
  if (game.league === 'ucl') return renderSoccerGame(game);
  let state = game.detail;
  if (game.state === 'pre') state = game.timeKnown ? time.format(new Date(game.start)) : 'Time TBD';
  if (game.state === 'live') {
    state = (state || 'Live').replace(/^(\d{1,2}(?::\d{2}(?:\.\d+)?|\.\d+))\s+[-–—]\s+/, '$1 · ');
  }
  if (game.state === 'final') state = finalGameStatus(state);
  if (game.state === 'void') state = state || 'Canceled';
  if (game.state === 'postponed') state = state || 'Postponed';
  const networks = preferredBroadcasts(game.state === 'final' ? [] : game.networks ?? []).map((network, index) => {
    const separator = index ? ' / ' : state ? ' · ' : '';
    return '<span>' + separator + text(network) + '</span>';
  }).join('');
  const statusText = ['pre', 'live'].includes(game.state)
    ? text(state).replace(/\b\d{1,2}(?::\d{2}(?:\.\d+)?|\.\d+)\b/, '<span class="game-clock">$&</span>')
    : text(state);
  const timing = (state ? '<span class="game-status">' + statusText + '</span>' : '') + networks;
  const total = board.totals?.find(item => item.eventId === game.id && belongsOnActiveBoard(item));
  return '<article class="game" id="pick-' + text(game.id) + '"><div class="game-meta ' + (game.state === 'live' ? 'live' : '') + '">'
    + '<strong class="game-league' + (game.postseason ? ' postseason" title="' + text(game.postseason) : '')
    + '">' + sportIcon(game.league)
    + '<span>' + text(game.postseason || labels[game.league]) + '</span></strong>'
    + '<span class="game-timing">' + timing + '</span></div>'
    + renderMarket(game) + (total ? renderMarket(total) : '') + '</article>';
}

function projectedGameTotal(game) {
  const score = game.home.score + game.away.score;
  if (!Number.isFinite(score) || game.state !== 'live') return null;

  const period = Number(game.period);
  const clockText = String(game.detail ?? '').match(/(?:^|\b)(\d{1,2}):(\d{2})(?:\b|$)/);
  if (!Number.isFinite(period) || period < 1 || !clockText) return null;

  const remainingSeconds = Number(clockText[1]) * 60 + Number(clockText[2]);
  const periodMinutes = game.league === 'ncaam' ? 20 : game.league === 'nba' ? 12 : 15;
  const regulationPeriods = ['ncaam'].includes(game.league) ? 2 : 4;
  const regulationMinutes = periodMinutes * regulationPeriods;
  let elapsedMinutes = (period - 1) * periodMinutes + (periodMinutes - remainingSeconds / 60);
  let projectionMinutes = regulationMinutes;

  if (period > regulationPeriods) {
    // Include overtime played in both the elapsed time and projection horizon.
    const overtimeMinutes = game.league === 'ncaam' ? 5 : 5;
    elapsedMinutes = regulationMinutes + (period - regulationPeriods - 1) * overtimeMinutes
      + (overtimeMinutes - remainingSeconds / 60);
    projectionMinutes = regulationMinutes + (period - regulationPeriods) * overtimeMinutes;
  } else {
    elapsedMinutes = Math.min(regulationMinutes, Math.max(0, elapsedMinutes));
  }

  if (elapsedMinutes <= 0 || remainingSeconds < 0) return null;
  return Math.round(score / elapsedMinutes * projectionMinutes);
}

function reportAvailable(game) {
  return !game?.isTotal && ['ncaam','ncaaf','nba','nfl'].includes(game?.league)
    && game.timeKnown && game.state === 'pre' && Date.parse(game.start) > Date.now()
    && board.season !== 'settlement' && board.currentWeek === board.week && !!player;
}

function renderMarket(game) {
  const picked = game.picks?.[player];
  const open = game.timeKnown && game.state === 'pre' && Date.parse(game.start) > Date.now()
    && board.season !== 'settlement' && board.currentWeek === board.week;
  const opponents = opponentCount(game.picks, player);
  const editable = !!player && open && game.homeLine !== null;
  const canClear = !!picked && !!player && open && (game.matchLockRule || editable);
  const liveResult = opponents > 0 ? livePickStatus(game, picked) : null;
  const finalOutcome = finalSpreadOutcome(game);
  const detailsLabel = lineDetailsLabel(game);
  const status = picked ? (opponents > 0 ? opponents + (opponents === 1 ? ' opponent' : ' opponents') + ' · '
    + '
      : game.isTotal ? 'Total locked' : game.lockedAt ? 'Line locked' : game.homeLine === null ? 'Spread unavailable' : 'Current line';
  const lineIcon = detailsLabel === 'Line locked' ? lineLockIcon : detailsLabel === 'Current line' ? lineBidLandscapeIcon : '';
  const lineDetails = detailsLabel ? (status && !lineIcon ? ' · ' : '')
    + '<button class="line-details' + (lineIcon ? ' line-details-lock' : '') + '" type="button" aria-haspopup="dialog" aria-expanded="false"'
    + (lineIcon ? ' aria-label="' + detailsLabel + '" title="' + detailsLabel + '"' : '')
    + ' aria-controls="line-movement-popover" popovertarget="line-movement-popover" data-line-details="' + text(game.id) + '">' + (lineIcon || detailsLabel) + '</button>' : '';
  const statusHtml = status === 'Current line'
    ? '<span class="line-details-lock" role="img" aria-label="Current line" title="Current line">' + lineBidLandscapeIcon + '</span>'
    : status;
  const combined = ['live','final'].includes(game.state) && [game.home.score, game.away.score].every(Number.isFinite)
    ? game.state === 'live'
      ? '<span>Projected total: ' + (projectedGameTotal(game) ?? '—') + '</span>'
      : '<span>' + (game.home.score + game.away.score) + ' combined</span>'
    : '';
  return (game.isTotal ? '<div class="total-heading"><strong>Total points</strong>' + combined + '</div>' : '')
    + '<div class="teams">'
    + renderTeam(game, game.isTotal ? 'home' : 'away', editable, picked, picked === (game.isTotal ? 'home' : 'away') ? liveResult : null, finalOutcome)
    + renderTeam(game, game.isTotal ? 'away' : 'home', editable, picked, picked === (game.isTotal ? 'away' : 'home') ? liveResult : null, finalOutcome) + '</div>'
    + '<div class="game-bottom"><span>' + (lineIcon ? lineDetails + (statusHtml ? '<span class="line-wager">' + statusHtml + '</span>' : '') : statusHtml + lineDetails) + '</span>'
    + (liveResult ? '<span class="cover-margin cover-' + liveResult.outcome + '">' + text(liveResult.cover) + '</span>' : '')
    + (canClear || reportAvailable(game) ? '<span class="game-footer-actions">'
      + (reportAvailable(game) ? '<button type="button" class="clear matchup-report-link" aria-label="Matchup report" title="Matchup report" aria-haspopup="dialog" data-matchup-report="' + text(game.id) + '">' + matchupReportIcon + '</button>' : '')
      + (canClear ? '<button type="button" class="clear clear-pick-link" aria-label="Clear pick" title="Clear pick" data-game="' + game.id + '" data-side="clear"'
        + (saving ? ' disabled' : '') + '>' + clearPickIcon + '</button>' : '') + '</span>' : '') + '</div>';
}

// Let the grid size each row to its content. A total spans two rows
// including their gutter. Picks can grow a row without reshuffling cards.
const threeColumnLayout = matchMedia('(width > 1150px)');

function refreshGameLayout() {
  if (statementView) return;
  const columns = threeColumnLayout.matches ? 3 : multiColumnLayout.matches ? 2 : 1;
  const gamesRoot = $('games');
  const groups = [...gamesRoot.querySelectorAll(':scope > .game-group')];
  // Pack consecutive status groups only when the whole next group fits.
  // Larger groups retain a full-width row; never split or reorder a section.
  const rows = [];
  let row = [];
  let used = 0;
  for (const group of groups) {
    const count = group.querySelectorAll('.game').length;
    const span = Math.min(count, columns);
    if (used + span > columns) {
      rows.push(row);
      row = [];
      used = 0;
    }
    row.push({ group, span });
    used += span;
  }
  if (row.length) rows.push(row);
  const compact = columns > 1 && rows.some(row => row.length > 1);

  gamesRoot.classList.toggle('compact-live-upcoming', compact);
  if (compact) gamesRoot.style.setProperty('--compact-columns', columns);
  else gamesRoot.style.removeProperty('--compact-columns');

  for (const group of groups) {
    group.classList.remove('game-group--compact-single', 'game-group--compact-upcoming', 'game-group--compact-own-row');
    group.style.removeProperty('--compact-span');
  }
  if (compact) {
    for (const row of rows) {
      for (const { group, span } of row) {
        if (row.length === 1) {
          group.classList.add('game-group--compact-own-row');
        } else {
          group.classList.add('game-group--compact-upcoming');
          group.style.setProperty('--compact-span', span);
        }
      }
    }
  }

  const stacked = columns > 1;
  for (const grid of gamesRoot.querySelectorAll('.game-grid')) {
    grid.classList.toggle('stacked-games', stacked);
    const nextRow = Array(columns).fill(1);
    for (const card of grid.children) {
      if (!stacked) {
        card.style.removeProperty('--game-grid-area');
        continue;
      }
      const row = Math.min(...nextRow);
      const column = nextRow.indexOf(row);
      const span = card.querySelector('.total-heading') ? 2 : 1;
      card.style.setProperty('--game-grid-area', row + ' / ' + (column + 1) + ' / span ' + span + ' / span 1');
      nextRow[column] += span;
    }
  }
}
multiColumnLayout.addEventListener('change', refreshGameLayout);
threeColumnLayout.addEventListener('change', refreshGameLayout);

function renderGames(slateDay = currentSlateDay()) {
  const days = [-2, -1, 0, 1, 2].map(offset => shiftDay(board.today, offset));
  if (!days.includes(activeDay)) activeDay = undefined;
  const selectedDay = activeDay ?? slateDay;
  if (dayInput.options[0]?.value !== days[0]) {
    dayInput.replaceChildren(...days.map(day => {
      const relative = relativeDayLabel(day, board.today);
      const label = relative ? relative + ', ' + formatDay(day, shortDate) : formatDay(day);
      return new Option(label, day);
    }));
  }
  if (dayInput.value !== selectedDay) dayInput.value = selectedDay;
  const matches = board.games.filter(game => !game.isTotal && (belongsOnActiveBoard(game)
    || board.totals?.some(t => t.eventId === game.id && belongsOnActiveBoard(t)))
    && localGameDay(game) === selectedDay);
  const byStart = (a, b) => Date.parse(a.start) - Date.parse(b.start);
  const hasConfirmedStart = game => game.state === 'pre' && game.timeKnown;
  const live = [];
  const upcoming = [];
  const completed = [];
  for (const game of matches) {
    if (game.state === 'live') live.push(game);
    else if (game.state === 'final' || game.state === 'void') completed.push(game);
    else upcoming.push(game);
  }
  live.sort(byStart);
  upcoming.sort((a, b) => Number(hasConfirmedStart(b)) - Number(hasConfirmedStart(a)) || byStart(a, b));
  // The score feed gives us start times, but no completion timestamps.
  completed.sort((a, b) => byStart(b, a));

  const groups = [['live', 'Live now', live], ['upcoming', 'Upcoming', upcoming], ['completed', 'Completed', completed]];
  const focusedLineDetails = lineMovementTrigger && document.activeElement === lineMovementTrigger;
  $('games').innerHTML = groups.filter(([, , games]) => games.length)
    .map(([type, label, games]) => '<section class="game-group" data-game-group="' + type + '"><h3>' + label + '</h3><div class="game-grid">'
      + games.map(renderGame).join('') + '</div></section>').join('')
    || '<p class="empty">No matchups on this board yet.</p>';
  postseasonSizes.disconnect();
  $('games').querySelectorAll('.postseason').forEach(label => postseasonSizes.observe(label));
  refreshGameLayout();
  if (lineMovementTrigger) {
    const replacement = [...$("games").querySelectorAll("[data-line-details]")].find(el => el.dataset.lineDetails === lineMovementTrigger.dataset.lineDetails);
    if (replacement && updateLineMovement(replacement.dataset.lineDetails)) {
      lineMovementTrigger = replacement;
      replacement.setAttribute('aria-expanded', 'true');
      if (focusedLineDetails) replacement.focus({ preventScroll: true });
      positionLineMovement();
    } else {
      lineMovement.hidePopover();
    }
  }
}

function settlementPlan(standings) {
  const debtors = standings.filter(row => row.settled < 0)
    .map(row => ({ name: row.name, remaining: -row.settled }))
    .sort((a, b) => b.remaining - a.remaining || a.name.localeCompare(b.name));
  const creditors = standings.filter(row => row.settled > 0)
    .map(row => ({ name: row.name, remaining: row.settled }))
    .sort((a, b) => b.remaining - a.remaining || a.name.localeCompare(b.name));
  let best;

  function search(transfers) {
    if (best && transfers.length >= best.length) return;
    const debtor = debtors.find(item => item.remaining > 0);
    if (!debtor) {
      best = transfers;
      return;
    }
    const triedAmounts = new Set();
    for (const creditor of creditors) {
      if (!creditor.remaining || triedAmounts.has(creditor.remaining)) continue;
      triedAmounts.add(creditor.remaining);
      const amount = Math.min(debtor.remaining, creditor.remaining);
      debtor.remaining -= amount;
      creditor.remaining -= amount;
      search([...transfers, { from: debtor.name, to: creditor.name, amount }]);
      debtor.remaining += amount;
      creditor.remaining += amount;
    }
  }

  search([]);
  return best ?? [];
}

function renderSettlements() {
  const plan = settlementPlan(board.standings);
  $('settlements').innerHTML = plan.length
    ? '<ol class="settlement-list">' + plan.map(payment => '<li><span><strong>' + text(payment.from)
      + '</strong> pays <strong>' + text(payment.to) + '</strong></span><strong class="points">$'
      + payment.amount + '</strong></li>').join('') + '</ol>'
    : '<p class="empty">No payments needed. Everyone is even.</p>';
}

function offshoreTeamName(name, abbr, league) {
  if (league !== 'ncaaf' && league !== 'ncaam') return name;
  if (name === 'Alabama') return 'BAMA';
  if (/^San Jos[eé] (?:St\.?|State)$/i.test(name)) return 'SJSU';
  return abbr || name;
}

function renderOffshoreNotes() {
  const target = $('offshore-notes');
  const notes = board.offshoreNotes;
  if (!notes) {
    target.innerHTML = '<p class="empty">Stats will appear after the first settled bet.</p>';
    return;
  }
  const { rivalry, biggestWin, biggestLoss, bestUnderdog, worstUnderdog, closestCover, lopsided,
    tightestRivalry, comeback, losingTeam, activeStreak, activeLosingStreak, biggestUpset,
    mostBetGame, favoriteTeam, popularSport, longestStreak, longestLosingStreak, biggestUnderdog, biggestDay, worstDay } = notes;
  const sportNames = { ...labels, nfl: 'Pro football', nba: 'Pro basketball' };
  const sportRecord = (record) => record
    ? record.name + ' · ' + record.percentage + '% (' + record.wins + '–' + record.losses + ')'
    : 'Not enough results yet';
  const rows = [
    ['Bets settled', notes.settled.toLocaleString()],
    ['Total wagered', '$' + notes.wagered.toLocaleString()],
    ['Most popular sport', popularSport && sportNames[popularSport.league] + ' · '
      + Math.round(popularSport.count / notes.settled * 100) + '%'],
    ['Most-bet game', mostBetGame && mostBetGame.match + ' · ' + mostBetGame.count
      + (mostBetGame.count === 1 ? ' bet' : ' bets'), null, mostBetGame?.league],
    ['Favorite team to bet on', favoriteTeam && offshoreTeamName(favoriteTeam.name, favoriteTeam.abbr, favoriteTeam.league) + ' · ' + favoriteTeam.count
      + (favoriteTeam.count === 1 ? ' pick' : ' picks'), null, favoriteTeam?.league],
    ['Team that burned us', losingTeam && offshoreTeamName(losingTeam.name, losingTeam.abbr, losingTeam.league) + ' · ' + losingTeam.losses
      + (losingTeam.losses === 1 ? ' losing pick' : ' losing picks'), null, losingTeam?.league],
    ['Most frequent matchup', rivalry && rivalry.first + ' & ' + rivalry.second + ' · ' + rivalry.count],
    ['Rivalry deadlock', tightestRivalry && tightestRivalry.first + ' & ' + tightestRivalry.second + ' · '
      + tightestRivalry.firstWins + '–' + tightestRivalry.secondWins + ' in ' + tightestRivalry.count + ' bets'],
    ['Most lopsided rivalry', lopsided && (lopsided.firstWins > lopsided.secondWins
      ? lopsided.first + ' over ' + lopsided.second : lopsided.second + ' over ' + lopsided.first)
      + ' · ' + Math.max(lopsided.firstWins, lopsided.secondWins) + '–' + Math.min(lopsided.firstWins, lopsided.secondWins)],
    ['Hot right now', activeStreak && activeStreak.name + ' · ' + activeStreak.count
      + (activeStreak.count === 1 ? ' straight win' : ' straight wins')],
    ['Cold right now', activeLosingStreak && activeLosingStreak.name + ' · ' + activeLosingStreak.count
      + (activeLosingStreak.count === 1 ? ' straight loss' : ' straight losses')],
    ['Longest winning streak', longestStreak && longestStreak.name + ' · ' + longestStreak.count
      + (longestStreak.count === 1 ? ' game' : ' games')],
    ['Longest losing streak', longestLosingStreak && longestLosingStreak.name + ' · ' + longestLosingStreak.count
      + (longestLosingStreak.count === 1 ? ' game' : ' games')],
    ['Biggest comeback', comeback && comeback.name + ' · ' + signedMoney(comeback.amount) + ' from ' + signedMoney(comeback.low),
      comeback && 'From the lowest end-of-day balance to ' + signedMoney(comeback.balance) + ' today'],
    ['Biggest day', biggestDay && biggestDay.name + ' · ' + signedMoney(biggestDay.amount),
      biggestDay && formatDay(biggestDay.day, shortDate)],
    ['Worst day', worstDay && worstDay.name + ' · ' + signedMoney(worstDay.amount),
      worstDay && formatDay(worstDay.day, shortDate)],
    ['Best underdog record', bestUnderdog && bestUnderdog.name + ' · ' + bestUnderdog.wins + '–' + bestUnderdog.losses],
    ['Worst underdog record', worstUnderdog && worstUnderdog.name + ' · ' + worstUnderdog.wins + '–' + worstUnderdog.losses],
    ['Biggest win on one game', biggestWin && biggestWin.names.join(' & ') + ' · $' + biggestWin.amount, biggestWin?.match, biggestWin?.league],
    ['Biggest loss on one game', biggestLoss && biggestLoss.names.join(' & ') + ' · ' + signedMoney(biggestLoss.amount), biggestLoss?.match, biggestLoss?.league],
    ['Biggest underdog to cover', biggestUnderdog && offshoreTeamName(biggestUnderdog.winner, biggestUnderdog.winnerAbbr, biggestUnderdog.league) + ' +' + biggestUnderdog.spread
     , biggestUnderdog?.match, biggestUnderdog?.league],
    ['Biggest outright upset', biggestUpset && offshoreTeamName(biggestUpset.winner, biggestUpset.winnerAbbr, biggestUpset.league) + ' +' + biggestUpset.spread
     , biggestUpset?.match, biggestUpset?.league],
    ['Closest cover', closestCover && offshoreTeamName(closestCover.winner, closestCover.winnerAbbr, closestCover.league) + ' · ' + closestCover.margin
      + (closestCover.margin === 1 ? ' point' : ' points'), closestCover?.match, closestCover?.league],
    ['Best CFB winning percentage', sportRecord(notes.sportRecords?.ncaaf)],
    ['Best NFL winning percentage', sportRecord(notes.sportRecords?.nfl)],
    ['Best CBB winning percentage', sportRecord(notes.sportRecords?.ncaam)],
  ];
  target.innerHTML = '<ul class="settlement-list">' + rows
    .map(([label, value, detail, league]) => {
      const icon = sportIcon(league, true);
      return '<li><span>' + text(label) + '</span><strong'
        + (detail ? ' title="' + text(detail) + '"' : '') + '>' + text(value ?? '—')
        + (icon ? ' ·&nbsp;' + icon : '') + '</strong></li>';
    }).join('') + '</ul>';
}

function namesLabel(rows) {
  const names = rows.map(row => row.name);
  if (names.length < 2) return names[0] ?? '';
  if (names.length === 2) return names.join(' & ');
  return names.slice(0, -1).join(', ') + ' & ' + names.at(-1);
}

function countLeader(rows, field, empty = 'No wins yet') {
  const maximum = Math.max(0, ...rows.map(row => row[field]));
  if (!maximum) return { value: empty, detail: '' };
  const leaders = rows.filter(row => row[field] === maximum);
  return { value: namesLabel(leaders), detail: maximum + ' ' + (maximum === 1 ? 'win' : 'wins') };
}

function percentageLeader(rows, field, empty) {
  const eligible = rows.filter(row => row.games > 0);
  if (!eligible.length) return { value: 'No bets yet', detail: '' };
  const maximum = Math.max(...eligible.map(row => row[field] / row.games));
  if (!maximum) return { value: empty, detail: '' };
  const leaders = eligible.filter(row => Math.abs(row[field] / row.games - maximum) < Number.EPSILON);
  const leader = leaders[0];
  return {
    value: namesLabel(leaders),
    detail: Math.round(maximum * 100) + '%'
      + (leaders.length === 1 ? ' · ' + leader[field] + ' of ' + leader.games + ' picks' : ' of their picks'),
  };
}

function renderGroupStats() {
  const stats = board.groupStats;
  if (!stats) {
    $('group-stats').innerHTML = '<p class="empty">Group stats will appear as picks face off.</p>';
    return;
  }
  const rows = stats.players;
  const maximumGames = Math.max(0, ...rows.map(row => row.games));
  const mostGames = maximumGames ? {
    value: namesLabel(rows.filter(row => row.games === maximumGames)),
    detail: maximumGames + ' ' + (maximumGames === 1 ? 'game' : 'games'),
  } : { value: 'No bets yet', detail: '' };
  const cards = [
    { label: 'Total bet by the group', value: '$' + stats.totalDollars.toLocaleString(),
      detail: stats.totalWagers + ' head-to-head ' + (stats.totalWagers === 1 ? 'wager' : 'wagers'), total: true },
    { label: 'Most games bet', ...mostGames },
    { label: 'Underdog picks', ...percentageLeader(rows, 'underdogs', 'No underdog picks yet') },
    { label: 'Most underdog wins', ...countLeader(rows, 'underdogWins') },
    { label: 'Favorite picks', ...percentageLeader(rows, 'favorites', 'No favorite picks yet') },
    { label: 'Most favorite wins', ...countLeader(rows, 'favoriteWins') },
    { label: 'Home-team picks', ...percentageLeader(rows, 'home', 'No home-team picks yet') },
    { label: 'Most home-team wins', ...countLeader(rows, 'homeWins') },
    { label: 'Road-team picks', ...percentageLeader(rows, 'road', 'No road-team picks yet') },
    { label: 'Most road-team wins', ...countLeader(rows, 'roadWins') },
  ];
  $('group-stats').innerHTML = cards.map(card => '<article class="stat-card' + (card.total ? ' stat-total' : '') + '">'
    + '<span class="stat-label">' + text(card.label) + '</span>'
    + '<strong class="stat-value">' + text(card.value) + '</strong>'
    + (card.detail ? '<span class="stat-detail">' + text(card.detail) + '</span>' : '') + '</article>').join('');
}

function drawStatementChart() {
  const trend = board?.standings.find(row => row.name === player)?.trend;
  if (!trend?.length || !$('statement-trend').clientWidth) return;
  const context = statementChart.getContext('2d');
  if (!context) return;
  const width = statementChart.clientWidth;
  const height = statementChart.clientHeight;
  const scale = window.devicePixelRatio || 1;
  statementChart.width = Math.round(width * scale);
  statementChart.height = Math.round(height * scale);
  context.scale(scale, scale);

  const dayTime = day => Date.parse(day + 'T00:00:00Z');
  const firstDay = dayTime(trend[0].day) - 86400000;
  const last = trend.at(-1);
  const duration = dayTime(last.day) - firstDay;
  const totals = trend.map(point => point.total);
  const min = Math.min(0, ...totals);
  const max = Math.max(0, ...totals);
  const x = day => 6 + (dayTime(day) - firstDay) / duration * (width - 12);
  const y = total => min === max ? height / 2 : 8 + (max - total) / (max - min) * (height - 16);
  const colors = getComputedStyle(statementChart);

  context.strokeStyle = colors.getPropertyValue('--border').trim();
  context.setLineDash([3, 5]);
  context.beginPath();
  context.moveTo(0, y(0));
  context.lineTo(width, y(0));
  context.stroke();

  const color = colors.getPropertyValue(last.total < 0 ? '--red' : last.total > 0 ? '--green' : '--muted').trim();
  context.strokeStyle = context.fillStyle = color;
  context.setLineDash([]);
  context.lineWidth = 2;
  context.lineJoin = 'round';
  context.beginPath();
  context.moveTo(6, y(0));
  let previous = 0;
  for (const point of trend) {
    context.lineTo(x(point.day), y(previous));
    context.lineTo(x(point.day), y(point.total));
    previous = point.total;
  }
  context.stroke();
  context.beginPath();
  context.arc(x(last.day), y(last.total), 3.5, 0, Math.PI * 2);
  context.fill();
}

function nightlyRecap(pairs, day, name, label, soFar = false) {
  let wins = 0;
  let losses = 0;
  let pushes = 0;
  let total = 0;
  let hasUnsettledBets = false;
  for (const pair of pairs) {
    const perspective = pair.first === name ? 1 : -1;
    for (const game of pair.games) {
      if (game.day !== day || game.state === 'void' || game.state === 'postponed') continue;
      if (!game.settled) {
        hasUnsettledBets = true;
        continue;
      }
      const amount = game.points * perspective;
      total += amount;
      if (amount > 0) wins++;
      else if (amount < 0) losses++;
      else pushes++;
    }
  }
  if (!wins && !losses && !pushes) return [];
  const record = [wins, losses, ...(pushes ? [pushes] : [])].join('–');
  const period = label === 'Today' && (soFar || hasUnsettledBets) ? 'Today so far' : label;
  const result = total > 0 ? 'pocketed $' + total
    : total < 0 ? 'dropped $' + Math.abs(total) : 'broke even';
  const sentence = total === 0 ? period + ' you went ' + record + '. A wash.'
    : period + ' you went ' + record + ' and ' + result + '.';
  return [sentence, period + ': ' + record + ', ' + result + '.', period + ': ' + record + ', ' + signedMoney(total) + '.'];
}

function liveBalanceCopy(settled, projected) {
  const amount = signedMoney(projected);
  const withAmount = prefix => ({ prefix, amount, suffix: '.' });
  const fallback = withAmount('On pace for ');
  if (projected === 0) {
    if (settled === 0) return [{ prefix: 'You’re on pace to stay even.', amount: '', suffix: '' }, fallback];
    return [{ prefix: 'You’re on pace to break even.', amount: '', suffix: '' }, fallback];
  }
  if (projected === settled) return [withAmount('You’re holding steady at '), fallback];
  if (settled < 0 && projected > 0) return [withAmount('You’re headed back into the black at '), withAmount('On pace for ')];
  if (settled >= 0 && projected < 0) return [withAmount('You’re headed into the red at '), fallback];
  if (projected < settled) return [withAmount('You’re slipping to '), fallback];
  return [withAmount('You’re on pace for '), fallback];
}

function balanceRecap(pairs, games, slateDay, today, name, canPick) {
  const label = relativeDayLabel(slateDay, today) || formatDay(slateDay);
  const slate = games.filter(game => game.day === slateDay);
  const started = slate.some(game => game.state === 'live' || game.state === 'final');
  const soFar = started && slate.some(game => game.state === 'live' || game.state === 'pre');
  const recap = nightlyRecap(pairs, slateDay, name, label, soFar);
  if (recap.length) return recap;
  const previousDay = shiftDay(slateDay, -1);
  if (!started) {
    const previous = nightlyRecap(pairs, previousDay, name, relativeDayLabel(previousDay, today) || formatDay(previousDay));
    if (previous.length) return previous;
  }
  const hasPick = slate.some(game => game.picks?.[name]);
  const hasAvailableGame = canPick && slate.some(game => game.state === 'pre' && game.timeKnown
    && Date.parse(game.start) > Date.now() && game.bettingEnabled !== false && Number.isFinite(game.homeLine) && belongsOnActiveBoard(game));
  return !hasPick && hasAvailableGame
    ? ['Nothing on the books yet. Pick a side.', 'Nothing on the books yet.']
    : ['Nothing settled just yet.'];
}

let balanceSublineOptions = [];

function fitBalanceSubline() {
  if (!investView || !balanceSublineOptions.length || balanceSummary.hidden) return;
  const amount = $('statement-live');
  const liveLine = amount.parentElement;
  const live = !liveLine.hidden;
  const line = live ? liveLine : $('statement-recap');
  if (line.hidden) return;
  const write = option => {
    if (live) {
      $('statement-live-prefix').textContent = option.prefix;
      amount.textContent = option.amount;
      amount.hidden = !option.amount;
      $('statement-live-suffix').textContent = option.suffix;
    } else {
      $('statement-recap-text').textContent = option;
    }
  };
  for (const option of balanceSublineOptions) {
    write(option);
    if (!line.clientWidth || line.scrollWidth <= line.clientWidth) break;
  }
}

window.addEventListener('resize', fitBalanceSubline, { passive: true });
if (investView) document.fonts?.ready.then(fitBalanceSubline);

function renderBalanceSummary(slateDay) {
  const row = board.standings.find(item => item.name === player);
  if (!row) return;
  balanceSummary.hidden = false;
  const settled = $('statement-settled');
  $('statement-settled-amount').textContent = signedMoney(row.settled);
  settled.className = 'statement-value points ' + pointClass(row.settled);
  const live = $('statement-live');
  live.textContent = signedMoney(row.live);
  live.className = 'points ' + pointClass(row.live);
  live.parentElement.hidden = investView && !hasLiveMatchedBet(player);
  if (investView) {
    const pairs = board.pairs.filter(pair => pair.first === player || pair.second === player);
    const recapLine = $('statement-recap');
    const showingLive = !live.parentElement.hidden;
    const hasSettledResult = pairs.some(pair => pair.games.some(game => game.settled
      && game.state !== 'void' && game.state !== 'postponed'));
    balanceSublineOptions = showingLive
      ? liveBalanceCopy(row.settled, row.live)
      : row.settled === 0 && !hasSettledResult
        ? ["You're in. A fresh start at $0."]
        : balanceRecap(pairs, board.games, slateDay, board.today, player,
            board.season !== 'settlement' && board.currentWeek === board.week);
    recapLine.hidden = showingLive || !balanceSublineOptions.length;
    fitBalanceSubline();
    const stickySettled = $('sticky-settled');
    stickySettled.textContent = settled.textContent;
    stickySettled.className = 'points ' + pointClass(row.settled);
    const activeBets = pairs
      .reduce((total, pair) => total + pair.games.filter(game => !game.settled && game.state === 'live').length, 0);
    const upcomingBets = pairs
      .reduce((total, pair) => total + pair.games.filter(game => !game.settled && game.state === 'pre').length, 0);
    const activeLabel = activeBets + (activeBets === 1 ? ' active bet' : ' active bets');
    const upcomingLabel = upcomingBets + (upcomingBets === 1 ? ' upcoming bet' : ' upcoming bets');
    $('sticky-active-bets').textContent = upcomingBets > 0
      ? activeBets > 0 ? activeLabel + ' · ' + upcomingLabel : upcomingLabel
      : activeLabel;
    renderBalanceHistory();
  }
  if (!statementView) return;
  const trend = row.trend ?? [];
  $('statement-trend').hidden = !trend.length;
  if (!trend.length) return;
  $('statement-to').textContent = formatDay(trend.at(-1).day, shortDate);
  statementChart.setAttribute('aria-label', 'Settled balance by game date: '
    + trend.map(point => formatDay(point.day, shortDate) + ' ' + signedMoney(point.total)).join(', '));
  drawStatementChart();
}

if (investView && typeof IntersectionObserver === 'function') {
  stickyBalance.hidden = false;
  let stickyCanShow = true;

  const hideStickyBalance = () => {
    stickyBalance.classList.remove('is-visible');
    stickyBalance.inert = true;
  };

  const summaryObserver = new IntersectionObserver(([entry]) => {
    if (entry.isIntersecting) {
      stickyCanShow = true;
      return;
    }
    const { bottom, height } = entry.boundingClientRect;
    const show = stickyCanShow && height > 0 && bottom <= 0;
    if (show) {
      stickyBalance.classList.add('is-visible');
      stickyBalance.inert = false;
    }
  });
  summaryObserver.observe(balanceSummary);

  const mastheadObserver = new IntersectionObserver(([entry]) => {
    const mastheadAboveViewport = entry.boundingClientRect.bottom <= 0;
    if (entry.isIntersecting) {
      stickyCanShow = false;
      hideStickyBalance();
    } else if (mastheadAboveViewport) {
      stickyCanShow = true;
    }
  });
  const masthead = document.querySelector('.masthead');
  if (masthead) mastheadObserver.observe(masthead);
}

if (statementView && typeof ResizeObserver === 'function') {
  new ResizeObserver(drawStatementChart).observe($('statement-trend'));
}

function render({ force = false } = {}) {
  refreshStatus();
  if (!board) return;
  const slateDay = currentSlateDay();
  const signature = JSON.stringify([board.week, board.today, board.history, board.games, board.pairs, board.groupStats, board.offshoreNotes,
    statementView || investView ? board.standings : null, slateDay, saving]);
  if (!force && signature === lastRender) return;
  lastRender = signature;

  const focused = document.activeElement;
  const focusedButton = focused.dataset.game && focused.dataset.side
    ? [...$('games').querySelectorAll('button[data-game]')].find(button => button === focused) : null;
  const focusedPair = focused.closest('.balance-item')?.dataset.pair;
  $('balances').ariaBusy = 'false';
  $('games').ariaBusy = 'false';

  const activePlayers = playersWithBets(board.pairs);
  renderBalances(activePlayers);
  renderGames(slateDay);
  renderSettlements();
  renderOffshoreNotes();
  renderGroupStats();
  if (statementView || investView) renderBalanceSummary(slateDay);
  const rankedStandings = board.standings.filter(row => activePlayers.has(row.name))
    .sort((a, b) => b.settled - a.settled || a.name.localeCompare(b.name));
  $('ranks').innerHTML = rankedStandings.length
    ? '<table class="rank-table"><thead><tr><th scope="col">Player</th>'
    + '<th scope="col" aria-sort="descending">Owed net</th>'
    + '<th scope="col">' + projectedBalanceLabel + '</th></tr></thead><tbody>' + rankedStandings.map(row => '<tr><th scope="row">'
    + text(row.name) + '</th><td class="points ' + pointClass(row.settled) + '">' + signedMoney(row.settled)
    + '</td><td class="points ' + pointClass(row.live) + '"'
    + (investView && !hasLiveMatchedBet(row.name) ? ' aria-label="No active matched bet"' : '') + '>'
    + (investView && !hasLiveMatchedBet(row.name) ? '' : signedMoney(row.live)) + '</td></tr>').join('')
    + '</tbody></table>'
    : '<p class="empty">Players will appear after their first matched bet.</p>';
  boardContent.removeAttribute('data-loading');
  if (focusedButton) {
    const { game, side } = focusedButton.dataset;
    $('games').querySelector('[data-game="' + game + '"][data-side="' + side + '"]')?.focus({ preventScroll: true });
  }
  if (focusedPair) {
    const row = $('balances').querySelector('[data-pair="' + focusedPair + '"]');
    row?.querySelector(':scope > summary')?.focus({ preventScroll: true });
  }
}

async function readResponse(response) {
  const body = await response.json().catch(() => null);
  if (!response.ok || !body) {
    const error = new Error(body?.error || 'The board is temporarily unavailable.');
    error.status = response.status;
    throw error;
  }
  return body;
}

async function load() {
  if (!player) return;
  if (updating) return updating;
  updating = (async () => {
    try {
      const refreshHistory = !historyPlayerInput.disabled;
      const openHistoryRequest = historyRequest;
      const url = statementView ? '/api/board?view=statement'
        : refreshHistory ? '/api/board?view=history' : '/api/board';
      const next = await readResponse(await fetch(url, { cache: 'no-store' }));
      next.games.push(...(next.totals ?? []));
      if (board && board.season !== 'archived' && next.season === 'archived') {
        location.reload();
        return;
      }
      board = next;
      updateSeason(next,player);
      loadError = '';
      render();
      if (next.transactions && openHistoryRequest === historyRequest) {
        bettingHistory = next;
        renderBettingHistory(next, historyPlayerInput.value);
      }
      scrollToReminderGame();
      scheduleWelcomeGuide();
    } catch (err) {
      if (err.status === 401) {
        await checkIdentity();
        return;
      }
      loadError = err.message;
      refreshStatus();
      if (!board) {
        $('balances').ariaBusy = 'false';
        $('games').ariaBusy = 'false';
        $('balances').innerHTML = '<p class="empty">Waiting for the shared balances. Retrying shortly…</p>';
        $('games').innerHTML = '<p class="empty">Waiting for the matchup board…</p>';
      }
    }
  })();
  try { await updating; } finally { updating = undefined; }
}

function scrollToReminderGame() {
  const match = /^#pick-((?:nfl|ncaaf|ncaam|nba|ucl)(?::|%3A)\d+)$/i.exec(location.hash);
  if (!match || !player || !board) return;
  const gameId = decodeURIComponent(match[1]);
  const game = board.games.find(item => item.id === gameId);
  if (game) {
    activeDay = localGameDay(game);
    renderGames();
  }
  const target = $('pick-' + gameId) ?? $('matchups-heading');
  history.replaceState(history.state, '', location.pathname + location.search);
  const offset = stickyBalance.offsetHeight;
  window.scrollBy(0, target.getBoundingClientRect().top - offset - 12);
}

window.addEventListener('hashchange', scrollToReminderGame);

const lineLockNotice = $('line-lock-notice');
const lineLockNoticeAck = $('line-lock-notice-ack');
const lineLockNoticeStatus = $('line-lock-notice-status');
let lineLockNoticePlayer;
let acknowledgingLineLock = false;

function showLineLockNotice(name, pending) {
  if (!pending) {
    if (lineLockNotice.open) lineLockNotice.close();
    lineLockNoticePlayer = undefined;
    return;
  }
  if (lineLockNotice.open && lineLockNoticePlayer === name) return;
  if (lineLockNotice.open) lineLockNotice.close();
  lineLockNoticePlayer = name;
  lineLockNoticeStatus.textContent = '';
  lineLockNoticeAck.disabled = false;
  lineLockNotice.showModal();
  lineLockNotice.querySelector('.guide-content').scrollTop = 0;
}

lineLockNotice.addEventListener('cancel', event => event.preventDefault());
lineLockNoticeAck.addEventListener('click', async () => {
  if (acknowledgingLineLock || !lineLockNoticePlayer || lineLockNoticePlayer !== player) return;
  const name = lineLockNoticePlayer;
  acknowledgingLineLock = lineLockNoticeAck.disabled = true;
  lineLockNoticeStatus.textContent = '';
  try {
    const result = await readResponse(await fetch('/api/player', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ player: name, action: 'ack-line-lock-notice' }),
    }));
    if (!result.saved) throw new Error('Acknowledgment not saved.');
    if (lineLockNoticePlayer === name) showLineLockNotice(name, false);
  } catch {
    lineLockNoticeStatus.textContent = 'Couldn’t save that. Please try again.';
  } finally {
    acknowledgingLineLock = lineLockNoticeAck.disabled = false;
  }
});

async function showBoard(name, showGuide = false, lineLockPending = false) {
  if (playerDialog.open) playerDialog.close();
  player = name;
  $('player-name').textContent = name;
  $('identity').title = 'Playing as ' + name;
  $('identity').hidden = false;
  setAlertsAvailable(true);
  $('identity-status').hidden = true;
  boardContent.hidden = false;
  $('board-footer').hidden = false;
  render({ force: true });
  showLineLockNotice(name, lineLockPending);
  clearTimeout(welcomeGuideTimer);
  welcomeGuideTimer = undefined;
  welcomeGuidePlayer = showGuide && !lineLockPending ? name : undefined;
  load();
  void loadBettingHistory();
}

async function checkIdentity() {
  const retry = $('retry-identity');
  retry.hidden = true;
  $('identity-message').textContent = 'Checking this browser…';
  try {
    const identity = await readResponse(await fetch('/api/player', { cache: 'no-store' }));
    if (identity.player) {
      await showBoard(identity.player, false, identity.lineLockNoticePending === true);
      return;
    }
    player = undefined;
    showLineLockNotice(undefined, false);
    $('identity').hidden = true;
    setAlertsAvailable(false);
    $('identity-status').hidden = true;
    boardContent.hidden = true;
    $('board-footer').hidden = true;
    nameInput.length = 1;
    for (const name of [...identity.players].sort((a, b) => a.localeCompare(b))) {
      nameInput.add(new Option(name, name));
    }
    pinModes = identity.pinModes ?? {};
    lockedPlayer = identity.lockedPlayer;
    nameInput.value = lockedPlayer ?? '';
    nameInput.disabled = Boolean(lockedPlayer);
    updatePlayerForm();
    if (!playerDialog.open) playerDialog.showModal();
    if (lockedPlayer) playerPin.focus();
  } catch (error) {
    player = undefined;
    showLineLockNotice(undefined, false);
    $('identity').hidden = true;
    setAlertsAvailable(false);
    boardContent.hidden = true;
    $('board-footer').hidden = true;
    if (playerDialog.open) playerDialog.close();
    $('identity-status').hidden = false;
    $('identity-message').textContent = error.message;
    retry.hidden = false;
  }
}

playerDialog.addEventListener('cancel', event => {
  if (!switchingPlayer) event.preventDefault();
});
playerDialog.addEventListener('close', () => {
  if (switchingPlayer) {
    switchingPlayer = false;
    lockedPlayer = player;
    nameInput.disabled = true;
    updatePlayerForm();
  }
});
$('cancel-player-switch').addEventListener('click', () => playerDialog.close());
$('retry-identity').addEventListener('click', checkIdentity);
function updatePlayerForm() {
  const name = nameInput.value;
  const mode = pinModes[name];
  const create = mode === 'create';
  $('choose-title').textContent = switchingPlayer ? 'Switch player' : lockedPlayer ? (create ? 'Set up your PIN' : 'Enter your PIN') : 'Who’s picking?';
  $('choose-description').textContent = switchingPlayer
    ? 'Choose the player for this browser. Their PIN is required to switch.'
    : 'Choose your own name. This browser will remember you for future visits.';
  $('cancel-player-switch').hidden = !switchingPlayer;
  $('player-pin-fields').hidden = !mode;
  $('player-pin-repeat-fields').hidden = !create;
  $('player-pin-help').textContent = create
    ? 'Create a four-digit PIN so only you can pick under your name. Fripp remembers you here, so you’ll only need the PIN in a new browser or on a new device.'
    : 'Enter the four-digit PIN you created. If you need help, contact Brad.';
  playerPin.autocomplete = create ? 'new-password' : 'current-password';
  playerPin.disabled = !mode;
  playerPin.required = Boolean(mode);
  repeatPin.disabled = !create;
  repeatPin.required = create;
  playerPin.value = '';
  repeatPin.value = '';
  confirmPlayer.disabled = !name;
  confirmPlayer.textContent = create ? 'Save PIN' : name ? 'Continue as ' + name : 'Continue';
  $('player-error').hidden = true;
}

nameInput.addEventListener('change', updatePlayerForm);

$('player-form').addEventListener('submit', async event => {
  event.preventDefault();
  if (confirmPlayer.disabled) return;
  const name = nameInput.value;
  const mode = pinModes[name];
  const errorMessage = $('player-error');
  if (mode === 'create' && playerPin.value !== repeatPin.value) {
    errorMessage.textContent = 'Those PINs don’t match. Try again.';
    errorMessage.hidden = false;
    repeatPin.focus();
    return;
  }
  nameInput.disabled = true;
  confirmPlayer.disabled = true;
  errorMessage.hidden = true;
  try {
    const response = await fetch('/api/player', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ player: name, ...(mode && { pin: playerPin.value, pinMode: mode }), ...(switchingPlayer && { switching: true }) }),
    });
    if (response.status === 409 && mode) {
      const conflict = await response.clone().json().catch(() => null);
      if (conflict?.pinMode && conflict.pinMode !== mode) {
        pinModes[name] = conflict.pinMode;
        updatePlayerForm();
      }
    }
    const identity = await readResponse(response);
    playerPin.value = '';
    repeatPin.value = '';
    const wasSwitching = switchingPlayer;
    switchingPlayer = false;
    await showBoard(identity.player, !wasSwitching && !lockedPlayer && mode !== 'enter', identity.lineLockNoticePending === true);
  } catch (error) {
    errorMessage.textContent = error.message;
    errorMessage.hidden = false;
  } finally {
    nameInput.disabled = Boolean(lockedPlayer);
    confirmPlayer.disabled = !nameInput.value;
  }
});

const guideLink = $('guide-link');
const guideDialog = $('guide-dialog');
let guideRequest;
let welcomeGuidePlayer;
let welcomeGuideTimer;
const anchoredGuideClosers = new Map();

function bindAnchoredGuide(dialog, trigger) {
  let animation;

  function anchorFrame() {
    const target = typeof trigger === 'function' ? trigger() : trigger;
    if (!target?.isConnected) return null;
    const icon = (target.querySelector('svg') || target).getBoundingClientRect();
    const card = dialog.getBoundingClientRect();
    if (!icon.width || !card.width || icon.bottom <= 0 || icon.top >= window.innerHeight) return null;
    const x = icon.left + icon.width / 2 - (card.left + card.width / 2);
    const y = icon.top + icon.height / 2 - (card.top + card.height / 2);
    const scale = Math.min(.16, icon.width / Math.max(card.width, card.height));
    return { transform: `translate(${x}px, ${y}px) scale(${scale})`, opacity: .45 };
  }

  function open() {
    if (dialog.open) return;
    const animated = !reducedMotion.matches && typeof dialog.animate === 'function';
    if (animated) dialog.classList.add('guide-linked-motion');
    dialog.showModal();
    if (!animated) return;
    const origin = anchorFrame();
    if (!origin) {
      dialog.classList.remove('guide-linked-motion');
      return;
    }
    animation = dialog.animate([origin, { transform: 'none', opacity: 1 }], {
      duration: 360, easing: 'cubic-bezier(.16, 1, .3, 1)',
    });
  }

  function close() {
    if (!dialog.open || dialog.classList.contains('guide-returning')) return;
    const linked = dialog.classList.contains('guide-linked-motion');
    const current = getComputedStyle(dialog);
    const start = { transform: current.transform, opacity: current.opacity };
    animation?.cancel();
    animation = undefined;
    const origin = linked && !reducedMotion.matches ? anchorFrame() : null;
    if (!origin) {
      dialog.close();
      dialog.classList.remove('guide-linked-motion');
      return;
    }
    dialog.classList.add('guide-returning');
    const returning = dialog.animate([start, origin], {
      duration: 280, easing: 'cubic-bezier(.4, 0, .2, 1)', fill: 'forwards',
    });
    animation = returning;
    returning.onfinish = () => {
      dialog.close();
      returning.cancel();
      animation = undefined;
      dialog.classList.remove('guide-linked-motion', 'guide-returning');
    };
  }

  dialog.addEventListener('submit', event => {
    if (event.target.method !== 'dialog') return;
    event.preventDefault();
    close();
  });
  dialog.addEventListener('cancel', event => {
    event.preventDefault();
    close();
  });
  anchoredGuideClosers.set(dialog, close);
  return open;
}

const reportDialog = $('matchup-report-dialog');
const reportContent = $('matchup-report-content');
let reportId, reportController, cancelReportReveal;
const reportAnchor = () => [...$('games').querySelectorAll('[data-matchup-report], [data-line-details]')]
  .find(el => el.dataset.matchupReport === reportId)
  ?? [...$('games').querySelectorAll('[data-line-details]')].find(el => el.dataset.lineDetails === reportId);
const openReportMotion = bindAnchoredGuide(reportDialog, reportAnchor);
async function openMatchupReport(gameId) {
  const game = board?.games.find(item => item.id === gameId);
  if (!reportAvailable(game) || reportDialog.open) return;
  reportId = gameId;
  reportController?.abort();
  const controller = reportController = new AbortController();
  $('matchup-report-title').textContent = 'Matchup report';
  reportContent.innerHTML = '<p class="matchup-meta matchup-loading" role="status">'
    + '<span class="sr-only">Preparing matchup report…</span>'
    + '<svg class="matchup-orbit" viewBox="0 0 12 12" aria-hidden="true" focusable="false"><circle cx="6" cy="6" r="5" class="matchup-orbit-track"/><circle cx="6" cy="6" r="5" class="matchup-orbit-arc"/></svg>'
    + '<span class="matchup-loading-messages" aria-hidden="true"><span>Breaking down the matchup…</span><span>Digging into the numbers…</span><span>Looking for the bigger story…</span><span>Putting it all together…</span></span></p>';
  openReportMotion();
  reportContent.scrollTop = 0;
  const unavailable = message => {
    reportContent.innerHTML = '<p class="matchup-meta" role="status">' + text(message) + '</p>';
  };
  try {
    const url = '/api/matchup-report?' + new URLSearchParams({id:gameId,day:game.day});
    for (let attempt = 0; attempt < 3; attempt++) {
      const response = await fetch(url,{cache:'no-store',signal:controller.signal});
      const result = await response.json();
      if (controller.signal.aborted || !reportDialog.open) return;
      if (result.status === 'ready' && result.report?.gameId === gameId) {
        const latest = board?.games.find(item => item.id === gameId) ?? game;
        if (!reportAvailable(latest)) return unavailable('This game has started. Pregame reports are closed.');
        cancelReportReveal?.();
        cancelReportReveal = revealMatchupReport(reportDialog,reportContent,renderMatchupReport(result.report,latest,result.stale),reducedMotion.matches);
        return;
      }
      if (result.status !== 'pending') break;
      await new Promise(resolve => setTimeout(resolve, 2000));
      if (controller.signal.aborted || !reportDialog.open) return;
    }
    unavailable('The matchup report is not available yet. Check back in a little while.');
  } catch {
    if (!controller.signal.aborted) unavailable('The matchup report is temporarily unavailable.');
  }
}
reportDialog.addEventListener('close', () => {
  cancelReportReveal?.();
  cancelReportReveal = undefined;
  reportController?.abort();
  reportAnchor()?.focus({preventScroll:true});
  reportId = null;
});
const showGuideWithMotion = bindAnchoredGuide(guideDialog, guideLink);
setAlertsDialogOpener(bindAnchoredGuide($('alerts-dialog'), $('alerts-bell')));

function scheduleWelcomeGuide() {
  if (!welcomeGuidePlayer || welcomeGuidePlayer !== player || welcomeGuideTimer !== undefined || document.hidden) return;
  welcomeGuideTimer = setTimeout(() => {
    welcomeGuideTimer = undefined;
    if (welcomeGuidePlayer !== player || document.hidden || document.querySelector('dialog[open]')) return;
    openGuide();
  }, 2000);
}
guideLink.addEventListener('click', event => {
  if (typeof guideDialog.showModal !== 'function' || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  openGuide();
});

function openGuide() {
  clearTimeout(welcomeGuideTimer);
  welcomeGuideTimer = undefined;
  welcomeGuidePlayer = undefined;
  if (typeof guideDialog.showModal !== 'function' || guideDialog.open) return;
  showGuideWithMotion();
  if (guideRequest) return;
  const status = $('guide-status');
  const fallback = $('guide-fallback');
  status.textContent = 'Loading guide…';
  fallback.hidden = true;
  guideRequest = fetch(guideLink.href).then(async response => {
    if (!response.ok) throw new Error('Guide unavailable');
    const page = new DOMParser().parseFromString(await response.text(), 'text/html');
    const sections = page.querySelectorAll('main.how-to-play > section');
    if (!sections.length) throw new Error('Guide sections unavailable');
    sections.forEach(section => section.classList.remove('board-panel'));
    $('guide-content').replaceChildren(...sections);
  }).catch(() => {
    status.textContent = 'Could not load the guide.';
    fallback.hidden = false;
    guideRequest = undefined;
  });
}

for (const label of document.querySelectorAll('[data-projected-balance-label]')) {
  label.textContent = projectedBalanceLabel;
}
for (const button of document.querySelectorAll('.panel-info[aria-controls]')) {
  const dialog = $(button.getAttribute('aria-controls'));
  const showWithMotion = bindAnchoredGuide(dialog, button);
  button.addEventListener('click', showWithMotion);
}

for (const dialog of document.querySelectorAll('.guide-dialog:not(#settle-poll):not(#line-lock-notice)')) {
  const isOnBackdrop = event => {
    if (event.target !== dialog) return false;
    const { left, right, top, bottom } = dialog.getBoundingClientRect();
    return event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom;
  };
  let startedOnBackdrop = false;
  dialog.addEventListener('pointerdown', event => {
    startedOnBackdrop = isOnBackdrop(event);
  });
  dialog.addEventListener('click', event => {
    if (startedOnBackdrop && isOnBackdrop(event)) {
      const closeWithMotion = anchoredGuideClosers.get(dialog);
      if (closeWithMotion) closeWithMotion();
      else dialog.close();
    }
    startedOnBackdrop = false;
  });
}

let historyRequest;
let bettingHistory;
// Match the History picker's motion to the browser's resolved anchor placement.
if (CSS.supports('selector(select:open::picker(select))')) {
  const syncHistoryPickerDirection = () => {
    if (!historyPlayerInput.matches(':open')) return;
    const area = getComputedStyle(historyPlayerInput, '::picker(select)').positionArea;
    const above = /(?:^|\s)(?:top|block-start|start|self-start)(?:\s|$)/.test(area || '');
    historyPlayerInput.toggleAttribute('data-picker-above', above);
  };
  for (const event of ['pointerdown', 'keydown', 'focus', 'click']) {
    historyPlayerInput.addEventListener(event, () => {
      syncHistoryPickerDirection();
      requestAnimationFrame(syncHistoryPickerDirection);
    });
  }
}
historyPlayerInput.addEventListener('change', () => {
  historyList._visibleCount = undefined;
  if (bettingHistory) renderBettingHistory(bettingHistory, historyPlayerInput.value);
});

async function loadBettingHistory() {
  historyRequest?.abort();
  historyPlayerInput.disabled = true;
  historyChart.hidden = true;
  historyList._visibleCount = undefined;
  historyPlayerInput.replaceChildren(new Option(player, player));
  const request = new AbortController();
  historyRequest = request;
  historyList.innerHTML = '<p class="empty" role="status">Loading betting history…</p>';
  try {
    const history = await readResponse(await fetch('/api/board?view=history', {
      cache: 'no-store', signal: request.signal,
    }));
    if (request.signal.aborted) return;
    bettingHistory = history;
    const names = playersWithBets(history.pairs);
    names.delete(player);
    for (const name of [...names].sort((a, b) => a.localeCompare(b))) {
      historyPlayerInput.add(new Option(name, name));
    }
    historyPlayerInput.disabled = false;
    renderBettingHistory(history, player);
  } catch {
    if (request.signal.aborted) return;
    historyList.innerHTML = '<p class="empty" role="status">Could not load betting history. Refresh the board to retry.</p>';
  }
}

dayInput.addEventListener('change', () => {
  if (!board) return;
  const slateDay = currentSlateDay();
  activeDay = dayInput.value === slateDay ? undefined : dayInput.value;
  renderGames(slateDay);
});

function updateLineMovement(gameId) {
  const game = board?.games.find(item => item.id === gameId);
  if (!lineDetailsLabel(game)) return;

  const pick = game.picks?.[player];
  const side = pick ?? 'home';
  const sign = game.isTotal || side === 'home' ? 1 : -1;
  const formatLine = game.isTotal ? String : lineLabel;
  const lockedLine = sign * game.homeLine;
  const isLocked = Boolean(game.lockedAt);
  const market = isLocked ? game.marketHomeLine : game.homeLine;
  const marketLine = Number.isFinite(market) ? sign * market : null;
  const locked = formatLine(lockedLine);
  $('line-movement-title').textContent = game.isTotal ? (pick ? totalSide(pick) : 'Total points') : game[side].name;
  const opening = $('line-movement-opening');
  const hasOpening = Number.isFinite(game.openingHomeLine);
  opening.hidden = isLocked && !hasOpening;
  $('line-movement-opening-label').hidden = opening.hidden;
  opening.textContent = hasOpening ? formatLine(sign * game.openingHomeLine) : 'Unavailable';
  const lockedValue = $('line-movement-locked');
  lockedValue.hidden = lockedValue.previousElementSibling.hidden = !isLocked;
  lockedValue.textContent = locked;
  $('line-movement-current').textContent = marketLine === null ? 'Unavailable' : formatLine(marketLine);
  const indicator = $('line-movement-indicator');
  indicator.hidden = !pick || marketLine === null || lockedLine === marketLine;
  if (!indicator.hidden) {
    const better = game.isTotal && side === 'home' ? lockedLine < marketLine : lockedLine > marketLine;
    indicator.textContent = better ? '😎' : '😬';
    indicator.setAttribute('aria-label', better ? 'Better than the current market for your pick'
      : 'Worse than the current market for your pick');
  }
  $('line-movement-note').hidden = !pick;
  $('line-movement-note-text').textContent = pick ? game.matchLockRule && !isLocked
    ? 'Your pick follows the current line until someone takes the other side.' : game.matchLockRule
      ? 'This game stays locked at ' + locked + ' while both sides have picks.' : 'Your pick still uses ' + locked + '.' : '';
  return true;
}

function positionPopover(popover, trigger, preferAbove = true) {
  const anchor = trigger.getBoundingClientRect();
  const width = popover.offsetWidth;
  const height = popover.offsetHeight;
  const viewportWidth = document.documentElement.clientWidth;
  const viewportHeight = document.documentElement.clientHeight;
  const edge = 8;
  const gap = 6;
  if (anchor.bottom <= 0 || anchor.top >= viewportHeight) {
    popover.hidePopover();
    return;
  }
  const below = anchor.bottom + gap;
  const above = anchor.top - height - gap;
  const placeAbove = above >= edge && (preferAbove || below + height + edge > viewportHeight);
  const top = placeAbove ? above : below;
  popover.dataset.placement = placeAbove ? 'above' : 'below';
  popover.style.left = Math.max(edge, Math.min(anchor.left, viewportWidth - width - edge)) + 'px';
  popover.style.top = Math.max(edge, Math.min(top, viewportHeight - height - edge)) + 'px';
}

function positionLineMovement() {
  if (lineMovementTrigger) positionPopover(lineMovement, lineMovementTrigger);
}

lineMovement.addEventListener('beforetoggle', event => {
  if (event.newState === 'closed') {
    lineMovementTrigger?.setAttribute('aria-expanded', 'false');
    lineMovementTrigger = undefined;
  } else {
    lineMovement.removeAttribute('data-scroll-dismissed');
  }
});
const profileButton = $('identity');
const profilePopover = $('profile-popover');
profilePopover.addEventListener('beforetoggle', event => {
  profileButton.setAttribute('aria-expanded', String(event.newState === 'open'));
});
profileButton.addEventListener('click', event => {
  event.preventDefault();
  if (profilePopover.matches(':popover-open')) {
    profilePopover.hidePopover();
  } else {
    profilePopover.removeAttribute('data-scroll-dismissed');
    profilePopover.showPopover({ source: profileButton });
    positionPopover(profilePopover, profileButton, false);
  }
});

$('switch-player').addEventListener('click', async () => {
  profilePopover.hidePopover();
  const message = $('profile-error');
  message.hidden = true;
  try {
    const options = await readResponse(await fetch('/api/player?switch=1', { cache: 'no-store' }));
    if (!options.player || options.player !== player) throw new Error('Could not verify this player session. Reload and try again.');
    switchingPlayer = true;
    lockedPlayer = null;
    pinModes = options.pinModes ?? {};
    nameInput.length = 1;
    nameInput.options[0].textContent = 'Choose a player';
    for (const name of [...options.players].sort((a, b) => a.localeCompare(b))) {
      nameInput.add(new Option(name, name));
    }
    nameInput.value = '';
    nameInput.disabled = false;
    updatePlayerForm();
    playerDialog.showModal();
  } catch (error) {
    message.textContent = error.message;
    message.hidden = false;
    profilePopover.showPopover({ source: profileButton });
    positionPopover(profilePopover, profileButton, false);
  }
});

window.addEventListener('resize', () => {
  positionLineMovement();
  if (profilePopover.matches(':popover-open')) positionPopover(profilePopover, profileButton, false);
});
window.addEventListener('scroll', () => {
  lineMovement.toggleAttribute('data-scroll-dismissed', true);
  if (lineMovementTrigger) lineMovement.hidePopover();
  if (profilePopover.matches(':popover-open')) {
    profilePopover.setAttribute('data-scroll-dismissed', '');
    profilePopover.hidePopover();
  }

  if (!investView || !CSS.supports('selector(select:open::picker(select))')) return;
  const select = document.querySelector(':is(#game-day, #history-player, #player):open');
  if (!select || getComputedStyle(select).appearance !== 'base-select') return;

  select.setAttribute('data-scroll-dismissed', '');
  // Opening an auto popover dismisses the browser's select picker.
  const dismissPicker = document.createElement('div');
  dismissPicker.popover = 'auto';
  dismissPicker.hidden = true;
  document.body.append(dismissPicker);
  dismissPicker.showPopover();
  dismissPicker.remove();

  requestAnimationFrame(() => {
    requestAnimationFrame(() => select.removeAttribute('data-scroll-dismissed'));
  });
}, { passive: true });

// Native outside dismissal can close the popover before the click handler runs.
let lineMovementAtPointerDown;
window.addEventListener('pointerdown', () => {
  lineMovementAtPointerDown = lineMovementTrigger;
}, { capture: true });

$('games').addEventListener('click', async event => {
  const previousTrigger = event.detail > 0 ? lineMovementAtPointerDown : undefined;
  lineMovementAtPointerDown = undefined;
  const report = event.target.closest('button[data-matchup-report]');
  if (report) {
    event.preventDefault();
    if (lineMovementTrigger) lineMovement.hidePopover();
    openMatchupReport(report.dataset.matchupReport);
    return;
  }
  const details = event.target.closest('button[data-line-details]');
  if (details) {
    event.preventDefault();
    if (lineMovementTrigger === details || previousTrigger === details) {
      if (lineMovementTrigger) lineMovement.hidePopover();
    } else if (updateLineMovement(details.dataset.lineDetails)) {
      lineMovementTrigger?.setAttribute('aria-expanded', 'false');
      lineMovementTrigger = details;
      details.setAttribute('aria-expanded', 'true');
      if (!lineMovement.matches(':popover-open')) lineMovement.showPopover({ source: details });
      positionLineMovement();
    }
    return;
  }
  const soccerHelp = event.target.closest('button[data-soccer-help]');
  if (soccerHelp) {
    event.preventDefault();
    $('soccer-help-dialog').showModal();
    return;
  }
  const button = event.target.closest('button[data-game]');
  if (!button) return;
  if (lineMovementTrigger || previousTrigger) {
    if (lineMovementTrigger) lineMovement.hidePopover();
    return;
  }
  if (saving) return;
  const game = board.games.find(item => item.id === button.dataset.game);
  if (!game || !player) return;
  saveError = '';
  saving = true;
  const previousPicks = game.picks;
  const nextSide = button.dataset.side === 'clear' ? null : button.dataset.side;
  game.picks = { ...(game.picks ?? {}) };
  if (nextSide === null) delete game.picks[player];
  else game.picks[player] = nextSide;
  render({ force: true });
  try {
    await readResponse(await fetch('/api/board', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        player, id: game.id, day: game.day, home: game.home.id, away: game.away.id, line: game.homeLine,
        side: nextSide,
        market: game.league === 'ucl' ? game.outcomeMarket?.risks ?? null : undefined,
      }),
    }));
  } catch (err) {
    game.picks = previousPicks;
    saveError = err.message;
    if (err.status === 401 || err.status === 403) await checkIdentity();
  } finally {
    saving = false;
    render({ force: true });
    // Reconcile balances and other players' picks after the immediate local update.
    void (async () => {
      if (updating) await updating;
      await load();
    })();
  }
});

checkIdentity();
setInterval(() => { if (!saving) load(); }, 25000);
document.addEventListener('visibilitychange', () => { if (!document.hidden && !saving) load(); });

 + opponents * board.stake : '') : detailsLabel ? ''
      : game.isTotal ? 'Total locked' : game.lockedAt ? 'Line locked' : game.homeLine === null ? 'Spread unavailable' : 'Current line';
  const lineIcon = detailsLabel === 'Line locked' ? lineLockIcon : detailsLabel === 'Current line' ? lineBidLandscapeIcon : '';
  const lineDetails = detailsLabel ? (status && !lineIcon ? ' · ' : '')
    + '<button class="line-details' + (lineIcon ? ' line-details-lock' : '') + '" type="button" aria-haspopup="dialog" aria-expanded="false"'
    + (lineIcon ? ' aria-label="' + detailsLabel + '" title="' + detailsLabel + '"' : '')
    + ' aria-controls="line-movement-popover" popovertarget="line-movement-popover" data-line-details="' + text(game.id) + '">' + (lineIcon || detailsLabel) + '</button>' : '';
  const statusHtml = status === 'Current line'
    ? '<span class="line-details-lock" role="img" aria-label="Current line" title="Current line">' + lineBidLandscapeIcon + '</span>'
    : status;
  const combined = ['live','final'].includes(game.state) && [game.home.score, game.away.score].every(Number.isFinite)
    ? game.state === 'live'
      ? '<span>Projected total: ' + (projectedGameTotal(game) ?? '—') + '</span>'
      : '<span>' + (game.home.score + game.away.score) + ' combined</span>'
    : '';
  return (game.isTotal ? '<div class="total-heading"><strong>Total points</strong>' + combined + '</div>' : '')
    + '<div class="teams">'
    + renderTeam(game, game.isTotal ? 'home' : 'away', editable, picked, picked === (game.isTotal ? 'home' : 'away') ? liveResult : null, finalOutcome)
    + renderTeam(game, game.isTotal ? 'away' : 'home', editable, picked, picked === (game.isTotal ? 'away' : 'home') ? liveResult : null, finalOutcome) + '</div>'
    + '<div class="game-bottom"><span>' + (lineIcon ? lineDetails + (statusHtml ? '<span class="line-wager">' + statusHtml + '</span>' : '') : statusHtml + lineDetails) + '</span>'
    + (liveResult ? '<span class="cover-margin cover-' + liveResult.outcome + '">' + text(liveResult.cover) + '</span>' : '')
    + (canClear || reportAvailable(game) ? '<span class="game-footer-actions">'
      + (reportAvailable(game) ? '<button type="button" class="clear matchup-report-link" aria-label="Matchup report" title="Matchup report" aria-haspopup="dialog" data-matchup-report="' + text(game.id) + '">' + matchupReportIcon + '</button>' : '')
      + (canClear ? '<button type="button" class="clear clear-pick-link" aria-label="Clear pick" title="Clear pick" data-game="' + game.id + '" data-side="clear"'
        + (saving ? ' disabled' : '') + '>' + clearPickIcon + '</button>' : '') + '</span>' : '') + '</div>';
}

// Let the grid size each row to its content. A total spans two rows
// including their gutter. Picks can grow a row without reshuffling cards.
const threeColumnLayout = matchMedia('(width > 1150px)');

function refreshGameLayout() {
  if (statementView) return;
  const columns = threeColumnLayout.matches ? 3 : multiColumnLayout.matches ? 2 : 1;
  const gamesRoot = $('games');
  const groups = [...gamesRoot.querySelectorAll(':scope > .game-group')];
  // Pack consecutive status groups only when the whole next group fits.
  // Larger groups retain a full-width row; never split or reorder a section.
  const rows = [];
  let row = [];
  let used = 0;
  for (const group of groups) {
    const count = group.querySelectorAll('.game').length;
    const span = Math.min(count, columns);
    if (used + span > columns) {
      rows.push(row);
      row = [];
      used = 0;
    }
    row.push({ group, span });
    used += span;
  }
  if (row.length) rows.push(row);
  const compact = columns > 1 && rows.some(row => row.length > 1);

  gamesRoot.classList.toggle('compact-live-upcoming', compact);
  if (compact) gamesRoot.style.setProperty('--compact-columns', columns);
  else gamesRoot.style.removeProperty('--compact-columns');

  for (const group of groups) {
    group.classList.remove('game-group--compact-single', 'game-group--compact-upcoming', 'game-group--compact-own-row');
    group.style.removeProperty('--compact-span');
  }
  if (compact) {
    for (const row of rows) {
      for (const { group, span } of row) {
        if (row.length === 1) {
          group.classList.add('game-group--compact-own-row');
        } else {
          group.classList.add('game-group--compact-upcoming');
          group.style.setProperty('--compact-span', span);
        }
      }
    }
  }

  const stacked = columns > 1;
  for (const grid of gamesRoot.querySelectorAll('.game-grid')) {
    grid.classList.toggle('stacked-games', stacked);
    const nextRow = Array(columns).fill(1);
    for (const card of grid.children) {
      if (!stacked) {
        card.style.removeProperty('--game-grid-area');
        continue;
      }
      const row = Math.min(...nextRow);
      const column = nextRow.indexOf(row);
      const span = card.querySelector('.total-heading') ? 2 : 1;
      card.style.setProperty('--game-grid-area', row + ' / ' + (column + 1) + ' / span ' + span + ' / span 1');
      nextRow[column] += span;
    }
  }
}
multiColumnLayout.addEventListener('change', refreshGameLayout);
threeColumnLayout.addEventListener('change', refreshGameLayout);

function renderGames(slateDay = currentSlateDay()) {
  const days = [-2, -1, 0, 1, 2].map(offset => shiftDay(board.today, offset));
  if (!days.includes(activeDay)) activeDay = undefined;
  const selectedDay = activeDay ?? slateDay;
  if (dayInput.options[0]?.value !== days[0]) {
    dayInput.replaceChildren(...days.map(day => {
      const relative = relativeDayLabel(day, board.today);
      const label = relative ? relative + ', ' + formatDay(day, shortDate) : formatDay(day);
      return new Option(label, day);
    }));
  }
  if (dayInput.value !== selectedDay) dayInput.value = selectedDay;
  const matches = board.games.filter(game => !game.isTotal && (belongsOnActiveBoard(game)
    || board.totals?.some(t => t.eventId === game.id && belongsOnActiveBoard(t)))
    && localGameDay(game) === selectedDay);
  const byStart = (a, b) => Date.parse(a.start) - Date.parse(b.start);
  const hasConfirmedStart = game => game.state === 'pre' && game.timeKnown;
  const live = [];
  const upcoming = [];
  const completed = [];
  for (const game of matches) {
    if (game.state === 'live') live.push(game);
    else if (game.state === 'final' || game.state === 'void') completed.push(game);
    else upcoming.push(game);
  }
  live.sort(byStart);
  upcoming.sort((a, b) => Number(hasConfirmedStart(b)) - Number(hasConfirmedStart(a)) || byStart(a, b));
  // The score feed gives us start times, but no completion timestamps.
  completed.sort((a, b) => byStart(b, a));

  const groups = [['live', 'Live now', live], ['upcoming', 'Upcoming', upcoming], ['completed', 'Completed', completed]];
  const focusedLineDetails = lineMovementTrigger && document.activeElement === lineMovementTrigger;
  $('games').innerHTML = groups.filter(([, , games]) => games.length)
    .map(([type, label, games]) => '<section class="game-group" data-game-group="' + type + '"><h3>' + label + '</h3><div class="game-grid">'
      + games.map(renderGame).join('') + '</div></section>').join('')
    || '<p class="empty">No matchups on this board yet.</p>';
  postseasonSizes.disconnect();
  $('games').querySelectorAll('.postseason').forEach(label => postseasonSizes.observe(label));
  refreshGameLayout();
  if (lineMovementTrigger) {
    const replacement = [...$("games").querySelectorAll("[data-line-details]")].find(el => el.dataset.lineDetails === lineMovementTrigger.dataset.lineDetails);
    if (replacement && updateLineMovement(replacement.dataset.lineDetails)) {
      lineMovementTrigger = replacement;
      replacement.setAttribute('aria-expanded', 'true');
      if (focusedLineDetails) replacement.focus({ preventScroll: true });
      positionLineMovement();
    } else {
      lineMovement.hidePopover();
    }
  }
}

function settlementPlan(standings) {
  const debtors = standings.filter(row => row.settled < 0)
    .map(row => ({ name: row.name, remaining: -row.settled }))
    .sort((a, b) => b.remaining - a.remaining || a.name.localeCompare(b.name));
  const creditors = standings.filter(row => row.settled > 0)
    .map(row => ({ name: row.name, remaining: row.settled }))
    .sort((a, b) => b.remaining - a.remaining || a.name.localeCompare(b.name));
  let best;

  function search(transfers) {
    if (best && transfers.length >= best.length) return;
    const debtor = debtors.find(item => item.remaining > 0);
    if (!debtor) {
      best = transfers;
      return;
    }
    const triedAmounts = new Set();
    for (const creditor of creditors) {
      if (!creditor.remaining || triedAmounts.has(creditor.remaining)) continue;
      triedAmounts.add(creditor.remaining);
      const amount = Math.min(debtor.remaining, creditor.remaining);
      debtor.remaining -= amount;
      creditor.remaining -= amount;
      search([...transfers, { from: debtor.name, to: creditor.name, amount }]);
      debtor.remaining += amount;
      creditor.remaining += amount;
    }
  }

  search([]);
  return best ?? [];
}

function renderSettlements() {
  const plan = settlementPlan(board.standings);
  $('settlements').innerHTML = plan.length
    ? '<ol class="settlement-list">' + plan.map(payment => '<li><span><strong>' + text(payment.from)
      + '</strong> pays <strong>' + text(payment.to) + '</strong></span><strong class="points">$'
      + payment.amount + '</strong></li>').join('') + '</ol>'
    : '<p class="empty">No payments needed. Everyone is even.</p>';
}

function offshoreTeamName(name, abbr, league) {
  if (league !== 'ncaaf' && league !== 'ncaam') return name;
  if (name === 'Alabama') return 'BAMA';
  if (/^San Jos[eé] (?:St\.?|State)$/i.test(name)) return 'SJSU';
  return abbr || name;
}

function renderOffshoreNotes() {
  const target = $('offshore-notes');
  const notes = board.offshoreNotes;
  if (!notes) {
    target.innerHTML = '<p class="empty">Stats will appear after the first settled bet.</p>';
    return;
  }
  const { rivalry, biggestWin, biggestLoss, bestUnderdog, worstUnderdog, closestCover, lopsided,
    tightestRivalry, comeback, losingTeam, activeStreak, activeLosingStreak, biggestUpset,
    mostBetGame, favoriteTeam, popularSport, longestStreak, longestLosingStreak, biggestUnderdog, biggestDay, worstDay } = notes;
  const sportNames = { ...labels, nfl: 'Pro football', nba: 'Pro basketball' };
  const sportRecord = (record) => record
    ? record.name + ' · ' + record.percentage + '% (' + record.wins + '–' + record.losses + ')'
    : 'Not enough results yet';
  const rows = [
    ['Bets settled', notes.settled.toLocaleString()],
    ['Total wagered', '$' + notes.wagered.toLocaleString()],
    ['Most popular sport', popularSport && sportNames[popularSport.league] + ' · '
      + Math.round(popularSport.count / notes.settled * 100) + '%'],
    ['Most-bet game', mostBetGame && mostBetGame.match + ' · ' + mostBetGame.count
      + (mostBetGame.count === 1 ? ' bet' : ' bets'), null, mostBetGame?.league],
    ['Favorite team to bet on', favoriteTeam && offshoreTeamName(favoriteTeam.name, favoriteTeam.abbr, favoriteTeam.league) + ' · ' + favoriteTeam.count
      + (favoriteTeam.count === 1 ? ' pick' : ' picks'), null, favoriteTeam?.league],
    ['Team that burned us', losingTeam && offshoreTeamName(losingTeam.name, losingTeam.abbr, losingTeam.league) + ' · ' + losingTeam.losses
      + (losingTeam.losses === 1 ? ' losing pick' : ' losing picks'), null, losingTeam?.league],
    ['Most frequent matchup', rivalry && rivalry.first + ' & ' + rivalry.second + ' · ' + rivalry.count],
    ['Rivalry deadlock', tightestRivalry && tightestRivalry.first + ' & ' + tightestRivalry.second + ' · '
      + tightestRivalry.firstWins + '–' + tightestRivalry.secondWins + ' in ' + tightestRivalry.count + ' bets'],
    ['Most lopsided rivalry', lopsided && (lopsided.firstWins > lopsided.secondWins
      ? lopsided.first + ' over ' + lopsided.second : lopsided.second + ' over ' + lopsided.first)
      + ' · ' + Math.max(lopsided.firstWins, lopsided.secondWins) + '–' + Math.min(lopsided.firstWins, lopsided.secondWins)],
    ['Hot right now', activeStreak && activeStreak.name + ' · ' + activeStreak.count
      + (activeStreak.count === 1 ? ' straight win' : ' straight wins')],
    ['Cold right now', activeLosingStreak && activeLosingStreak.name + ' · ' + activeLosingStreak.count
      + (activeLosingStreak.count === 1 ? ' straight loss' : ' straight losses')],
    ['Longest winning streak', longestStreak && longestStreak.name + ' · ' + longestStreak.count
      + (longestStreak.count === 1 ? ' game' : ' games')],
    ['Longest losing streak', longestLosingStreak && longestLosingStreak.name + ' · ' + longestLosingStreak.count
      + (longestLosingStreak.count === 1 ? ' game' : ' games')],
    ['Biggest comeback', comeback && comeback.name + ' · ' + signedMoney(comeback.amount) + ' from ' + signedMoney(comeback.low),
      comeback && 'From the lowest end-of-day balance to ' + signedMoney(comeback.balance) + ' today'],
    ['Biggest day', biggestDay && biggestDay.name + ' · ' + signedMoney(biggestDay.amount),
      biggestDay && formatDay(biggestDay.day, shortDate)],
    ['Worst day', worstDay && worstDay.name + ' · ' + signedMoney(worstDay.amount),
      worstDay && formatDay(worstDay.day, shortDate)],
    ['Best underdog record', bestUnderdog && bestUnderdog.name + ' · ' + bestUnderdog.wins + '–' + bestUnderdog.losses],
    ['Worst underdog record', worstUnderdog && worstUnderdog.name + ' · ' + worstUnderdog.wins + '–' + worstUnderdog.losses],
    ['Biggest win on one game', biggestWin && biggestWin.names.join(' & ') + ' · $' + biggestWin.amount, biggestWin?.match, biggestWin?.league],
    ['Biggest loss on one game', biggestLoss && biggestLoss.names.join(' & ') + ' · ' + signedMoney(biggestLoss.amount), biggestLoss?.match, biggestLoss?.league],
    ['Biggest underdog to cover', biggestUnderdog && offshoreTeamName(biggestUnderdog.winner, biggestUnderdog.winnerAbbr, biggestUnderdog.league) + ' +' + biggestUnderdog.spread
     , biggestUnderdog?.match, biggestUnderdog?.league],
    ['Biggest outright upset', biggestUpset && offshoreTeamName(biggestUpset.winner, biggestUpset.winnerAbbr, biggestUpset.league) + ' +' + biggestUpset.spread
     , biggestUpset?.match, biggestUpset?.league],
    ['Closest cover', closestCover && offshoreTeamName(closestCover.winner, closestCover.winnerAbbr, closestCover.league) + ' · ' + closestCover.margin
      + (closestCover.margin === 1 ? ' point' : ' points'), closestCover?.match, closestCover?.league],
    ['Best CFB winning percentage', sportRecord(notes.sportRecords?.ncaaf)],
    ['Best NFL winning percentage', sportRecord(notes.sportRecords?.nfl)],
    ['Best CBB winning percentage', sportRecord(notes.sportRecords?.ncaam)],
  ];
  target.innerHTML = '<ul class="settlement-list">' + rows
    .map(([label, value, detail, league]) => {
      const icon = sportIcon(league, true);
      return '<li><span>' + text(label) + '</span><strong'
        + (detail ? ' title="' + text(detail) + '"' : '') + '>' + text(value ?? '—')
        + (icon ? ' ·&nbsp;' + icon : '') + '</strong></li>';
    }).join('') + '</ul>';
}

function namesLabel(rows) {
  const names = rows.map(row => row.name);
  if (names.length < 2) return names[0] ?? '';
  if (names.length === 2) return names.join(' & ');
  return names.slice(0, -1).join(', ') + ' & ' + names.at(-1);
}

function countLeader(rows, field, empty = 'No wins yet') {
  const maximum = Math.max(0, ...rows.map(row => row[field]));
  if (!maximum) return { value: empty, detail: '' };
  const leaders = rows.filter(row => row[field] === maximum);
  return { value: namesLabel(leaders), detail: maximum + ' ' + (maximum === 1 ? 'win' : 'wins') };
}

function percentageLeader(rows, field, empty) {
  const eligible = rows.filter(row => row.games > 0);
  if (!eligible.length) return { value: 'No bets yet', detail: '' };
  const maximum = Math.max(...eligible.map(row => row[field] / row.games));
  if (!maximum) return { value: empty, detail: '' };
  const leaders = eligible.filter(row => Math.abs(row[field] / row.games - maximum) < Number.EPSILON);
  const leader = leaders[0];
  return {
    value: namesLabel(leaders),
    detail: Math.round(maximum * 100) + '%'
      + (leaders.length === 1 ? ' · ' + leader[field] + ' of ' + leader.games + ' picks' : ' of their picks'),
  };
}

function renderGroupStats() {
  const stats = board.groupStats;
  if (!stats) {
    $('group-stats').innerHTML = '<p class="empty">Group stats will appear as picks face off.</p>';
    return;
  }
  const rows = stats.players;
  const maximumGames = Math.max(0, ...rows.map(row => row.games));
  const mostGames = maximumGames ? {
    value: namesLabel(rows.filter(row => row.games === maximumGames)),
    detail: maximumGames + ' ' + (maximumGames === 1 ? 'game' : 'games'),
  } : { value: 'No bets yet', detail: '' };
  const cards = [
    { label: 'Total bet by the group', value: '$' + stats.totalDollars.toLocaleString(),
      detail: stats.totalWagers + ' head-to-head ' + (stats.totalWagers === 1 ? 'wager' : 'wagers'), total: true },
    { label: 'Most games bet', ...mostGames },
    { label: 'Underdog picks', ...percentageLeader(rows, 'underdogs', 'No underdog picks yet') },
    { label: 'Most underdog wins', ...countLeader(rows, 'underdogWins') },
    { label: 'Favorite picks', ...percentageLeader(rows, 'favorites', 'No favorite picks yet') },
    { label: 'Most favorite wins', ...countLeader(rows, 'favoriteWins') },
    { label: 'Home-team picks', ...percentageLeader(rows, 'home', 'No home-team picks yet') },
    { label: 'Most home-team wins', ...countLeader(rows, 'homeWins') },
    { label: 'Road-team picks', ...percentageLeader(rows, 'road', 'No road-team picks yet') },
    { label: 'Most road-team wins', ...countLeader(rows, 'roadWins') },
  ];
  $('group-stats').innerHTML = cards.map(card => '<article class="stat-card' + (card.total ? ' stat-total' : '') + '">'
    + '<span class="stat-label">' + text(card.label) + '</span>'
    + '<strong class="stat-value">' + text(card.value) + '</strong>'
    + (card.detail ? '<span class="stat-detail">' + text(card.detail) + '</span>' : '') + '</article>').join('');
}

function drawStatementChart() {
  const trend = board?.standings.find(row => row.name === player)?.trend;
  if (!trend?.length || !$('statement-trend').clientWidth) return;
  const context = statementChart.getContext('2d');
  if (!context) return;
  const width = statementChart.clientWidth;
  const height = statementChart.clientHeight;
  const scale = window.devicePixelRatio || 1;
  statementChart.width = Math.round(width * scale);
  statementChart.height = Math.round(height * scale);
  context.scale(scale, scale);

  const dayTime = day => Date.parse(day + 'T00:00:00Z');
  const firstDay = dayTime(trend[0].day) - 86400000;
  const last = trend.at(-1);
  const duration = dayTime(last.day) - firstDay;
  const totals = trend.map(point => point.total);
  const min = Math.min(0, ...totals);
  const max = Math.max(0, ...totals);
  const x = day => 6 + (dayTime(day) - firstDay) / duration * (width - 12);
  const y = total => min === max ? height / 2 : 8 + (max - total) / (max - min) * (height - 16);
  const colors = getComputedStyle(statementChart);

  context.strokeStyle = colors.getPropertyValue('--border').trim();
  context.setLineDash([3, 5]);
  context.beginPath();
  context.moveTo(0, y(0));
  context.lineTo(width, y(0));
  context.stroke();

  const color = colors.getPropertyValue(last.total < 0 ? '--red' : last.total > 0 ? '--green' : '--muted').trim();
  context.strokeStyle = context.fillStyle = color;
  context.setLineDash([]);
  context.lineWidth = 2;
  context.lineJoin = 'round';
  context.beginPath();
  context.moveTo(6, y(0));
  let previous = 0;
  for (const point of trend) {
    context.lineTo(x(point.day), y(previous));
    context.lineTo(x(point.day), y(point.total));
    previous = point.total;
  }
  context.stroke();
  context.beginPath();
  context.arc(x(last.day), y(last.total), 3.5, 0, Math.PI * 2);
  context.fill();
}

function nightlyRecap(pairs, day, name, label, soFar = false) {
  let wins = 0;
  let losses = 0;
  let pushes = 0;
  let total = 0;
  let hasUnsettledBets = false;
  for (const pair of pairs) {
    const perspective = pair.first === name ? 1 : -1;
    for (const game of pair.games) {
      if (game.day !== day || game.state === 'void' || game.state === 'postponed') continue;
      if (!game.settled) {
        hasUnsettledBets = true;
        continue;
      }
      const amount = game.points * perspective;
      total += amount;
      if (amount > 0) wins++;
      else if (amount < 0) losses++;
      else pushes++;
    }
  }
  if (!wins && !losses && !pushes) return [];
  const record = [wins, losses, ...(pushes ? [pushes] : [])].join('–');
  const period = label === 'Today' && (soFar || hasUnsettledBets) ? 'Today so far' : label;
  const result = total > 0 ? 'pocketed $' + total
    : total < 0 ? 'dropped $' + Math.abs(total) : 'broke even';
  const sentence = total === 0 ? period + ' you went ' + record + '. A wash.'
    : period + ' you went ' + record + ' and ' + result + '.';
  return [sentence, period + ': ' + record + ', ' + result + '.', period + ': ' + record + ', ' + signedMoney(total) + '.'];
}

function liveBalanceCopy(settled, projected) {
  const amount = signedMoney(projected);
  const withAmount = prefix => ({ prefix, amount, suffix: '.' });
  const fallback = withAmount('On pace for ');
  if (projected === 0) {
    if (settled === 0) return [{ prefix: 'You’re on pace to stay even.', amount: '', suffix: '' }, fallback];
    return [{ prefix: 'You’re on pace to break even.', amount: '', suffix: '' }, fallback];
  }
  if (projected === settled) return [withAmount('You’re holding steady at '), fallback];
  if (settled < 0 && projected > 0) return [withAmount('You’re headed back into the black at '), withAmount('On pace for ')];
  if (settled >= 0 && projected < 0) return [withAmount('You’re headed into the red at '), fallback];
  if (projected < settled) return [withAmount('You’re slipping to '), fallback];
  return [withAmount('You’re on pace for '), fallback];
}

function balanceRecap(pairs, games, slateDay, today, name, canPick) {
  const label = relativeDayLabel(slateDay, today) || formatDay(slateDay);
  const slate = games.filter(game => game.day === slateDay);
  const started = slate.some(game => game.state === 'live' || game.state === 'final');
  const soFar = started && slate.some(game => game.state === 'live' || game.state === 'pre');
  const recap = nightlyRecap(pairs, slateDay, name, label, soFar);
  if (recap.length) return recap;
  const previousDay = shiftDay(slateDay, -1);
  if (!started) {
    const previous = nightlyRecap(pairs, previousDay, name, relativeDayLabel(previousDay, today) || formatDay(previousDay));
    if (previous.length) return previous;
  }
  const hasPick = slate.some(game => game.picks?.[name]);
  const hasAvailableGame = canPick && slate.some(game => game.state === 'pre' && game.timeKnown
    && Date.parse(game.start) > Date.now() && game.bettingEnabled !== false && Number.isFinite(game.homeLine) && belongsOnActiveBoard(game));
  return !hasPick && hasAvailableGame
    ? ['Nothing on the books yet. Pick a side.', 'Nothing on the books yet.']
    : ['Nothing settled just yet.'];
}

let balanceSublineOptions = [];

function fitBalanceSubline() {
  if (!investView || !balanceSublineOptions.length || balanceSummary.hidden) return;
  const amount = $('statement-live');
  const liveLine = amount.parentElement;
  const live = !liveLine.hidden;
  const line = live ? liveLine : $('statement-recap');
  if (line.hidden) return;
  const write = option => {
    if (live) {
      $('statement-live-prefix').textContent = option.prefix;
      amount.textContent = option.amount;
      amount.hidden = !option.amount;
      $('statement-live-suffix').textContent = option.suffix;
    } else {
      $('statement-recap-text').textContent = option;
    }
  };
  for (const option of balanceSublineOptions) {
    write(option);
    if (!line.clientWidth || line.scrollWidth <= line.clientWidth) break;
  }
}

window.addEventListener('resize', fitBalanceSubline, { passive: true });
if (investView) document.fonts?.ready.then(fitBalanceSubline);

function renderBalanceSummary(slateDay) {
  const row = board.standings.find(item => item.name === player);
  if (!row) return;
  balanceSummary.hidden = false;
  const settled = $('statement-settled');
  $('statement-settled-amount').textContent = signedMoney(row.settled);
  settled.className = 'statement-value points ' + pointClass(row.settled);
  const live = $('statement-live');
  live.textContent = signedMoney(row.live);
  live.className = 'points ' + pointClass(row.live);
  live.parentElement.hidden = investView && !hasLiveMatchedBet(player);
  if (investView) {
    const pairs = board.pairs.filter(pair => pair.first === player || pair.second === player);
    const recapLine = $('statement-recap');
    const showingLive = !live.parentElement.hidden;
    const hasSettledResult = pairs.some(pair => pair.games.some(game => game.settled
      && game.state !== 'void' && game.state !== 'postponed'));
    balanceSublineOptions = showingLive
      ? liveBalanceCopy(row.settled, row.live)
      : row.settled === 0 && !hasSettledResult
        ? ["You're in. A fresh start at $0."]
        : balanceRecap(pairs, board.games, slateDay, board.today, player,
            board.season !== 'settlement' && board.currentWeek === board.week);
    recapLine.hidden = showingLive || !balanceSublineOptions.length;
    fitBalanceSubline();
    const stickySettled = $('sticky-settled');
    stickySettled.textContent = settled.textContent;
    stickySettled.className = 'points ' + pointClass(row.settled);
    const activeBets = pairs
      .reduce((total, pair) => total + pair.games.filter(game => !game.settled && game.state === 'live').length, 0);
    const upcomingBets = pairs
      .reduce((total, pair) => total + pair.games.filter(game => !game.settled && game.state === 'pre').length, 0);
    const activeLabel = activeBets + (activeBets === 1 ? ' active bet' : ' active bets');
    const upcomingLabel = upcomingBets + (upcomingBets === 1 ? ' upcoming bet' : ' upcoming bets');
    $('sticky-active-bets').textContent = upcomingBets > 0
      ? activeBets > 0 ? activeLabel + ' · ' + upcomingLabel : upcomingLabel
      : activeLabel;
    renderBalanceHistory();
  }
  if (!statementView) return;
  const trend = row.trend ?? [];
  $('statement-trend').hidden = !trend.length;
  if (!trend.length) return;
  $('statement-to').textContent = formatDay(trend.at(-1).day, shortDate);
  statementChart.setAttribute('aria-label', 'Settled balance by game date: '
    + trend.map(point => formatDay(point.day, shortDate) + ' ' + signedMoney(point.total)).join(', '));
  drawStatementChart();
}

if (investView && typeof IntersectionObserver === 'function') {
  stickyBalance.hidden = false;
  let stickyCanShow = true;

  const hideStickyBalance = () => {
    stickyBalance.classList.remove('is-visible');
    stickyBalance.inert = true;
  };

  const summaryObserver = new IntersectionObserver(([entry]) => {
    if (entry.isIntersecting) {
      stickyCanShow = true;
      return;
    }
    const { bottom, height } = entry.boundingClientRect;
    const show = stickyCanShow && height > 0 && bottom <= 0;
    if (show) {
      stickyBalance.classList.add('is-visible');
      stickyBalance.inert = false;
    }
  });
  summaryObserver.observe(balanceSummary);

  const mastheadObserver = new IntersectionObserver(([entry]) => {
    const mastheadAboveViewport = entry.boundingClientRect.bottom <= 0;
    if (entry.isIntersecting) {
      stickyCanShow = false;
      hideStickyBalance();
    } else if (mastheadAboveViewport) {
      stickyCanShow = true;
    }
  });
  const masthead = document.querySelector('.masthead');
  if (masthead) mastheadObserver.observe(masthead);
}

if (statementView && typeof ResizeObserver === 'function') {
  new ResizeObserver(drawStatementChart).observe($('statement-trend'));
}

function render({ force = false } = {}) {
  refreshStatus();
  if (!board) return;
  const slateDay = currentSlateDay();
  const signature = JSON.stringify([board.week, board.today, board.history, board.games, board.pairs, board.groupStats, board.offshoreNotes,
    statementView || investView ? board.standings : null, slateDay, saving]);
  if (!force && signature === lastRender) return;
  lastRender = signature;

  const focused = document.activeElement;
  const focusedButton = focused.dataset.game && focused.dataset.side
    ? [...$('games').querySelectorAll('button[data-game]')].find(button => button === focused) : null;
  const focusedPair = focused.closest('.balance-item')?.dataset.pair;
  $('balances').ariaBusy = 'false';
  $('games').ariaBusy = 'false';

  const activePlayers = playersWithBets(board.pairs);
  renderBalances(activePlayers);
  renderGames(slateDay);
  renderSettlements();
  renderOffshoreNotes();
  renderGroupStats();
  if (statementView || investView) renderBalanceSummary(slateDay);
  const rankedStandings = board.standings.filter(row => activePlayers.has(row.name))
    .sort((a, b) => b.settled - a.settled || a.name.localeCompare(b.name));
  $('ranks').innerHTML = rankedStandings.length
    ? '<table class="rank-table"><thead><tr><th scope="col">Player</th>'
    + '<th scope="col" aria-sort="descending">Owed net</th>'
    + '<th scope="col">' + projectedBalanceLabel + '</th></tr></thead><tbody>' + rankedStandings.map(row => '<tr><th scope="row">'
    + text(row.name) + '</th><td class="points ' + pointClass(row.settled) + '">' + signedMoney(row.settled)
    + '</td><td class="points ' + pointClass(row.live) + '"'
    + (investView && !hasLiveMatchedBet(row.name) ? ' aria-label="No active matched bet"' : '') + '>'
    + (investView && !hasLiveMatchedBet(row.name) ? '' : signedMoney(row.live)) + '</td></tr>').join('')
    + '</tbody></table>'
    : '<p class="empty">Players will appear after their first matched bet.</p>';
  boardContent.removeAttribute('data-loading');
  if (focusedButton) {
    const { game, side } = focusedButton.dataset;
    $('games').querySelector('[data-game="' + game + '"][data-side="' + side + '"]')?.focus({ preventScroll: true });
  }
  if (focusedPair) {
    const row = $('balances').querySelector('[data-pair="' + focusedPair + '"]');
    row?.querySelector(':scope > summary')?.focus({ preventScroll: true });
  }
}

async function readResponse(response) {
  const body = await response.json().catch(() => null);
  if (!response.ok || !body) {
    const error = new Error(body?.error || 'The board is temporarily unavailable.');
    error.status = response.status;
    throw error;
  }
  return body;
}

async function load() {
  if (!player) return;
  if (updating) return updating;
  updating = (async () => {
    try {
      const refreshHistory = !historyPlayerInput.disabled;
      const openHistoryRequest = historyRequest;
      const url = statementView ? '/api/board?view=statement'
        : refreshHistory ? '/api/board?view=history' : '/api/board';
      const next = await readResponse(await fetch(url, { cache: 'no-store' }));
      next.games.push(...(next.totals ?? []));
      if (board && board.season !== 'archived' && next.season === 'archived') {
        location.reload();
        return;
      }
      board = next;
      updateSeason(next,player);
      loadError = '';
      render();
      if (next.transactions && openHistoryRequest === historyRequest) {
        bettingHistory = next;
        renderBettingHistory(next, historyPlayerInput.value);
      }
      scrollToReminderGame();
      scheduleWelcomeGuide();
    } catch (err) {
      if (err.status === 401) {
        await checkIdentity();
        return;
      }
      loadError = err.message;
      refreshStatus();
      if (!board) {
        $('balances').ariaBusy = 'false';
        $('games').ariaBusy = 'false';
        $('balances').innerHTML = '<p class="empty">Waiting for the shared balances. Retrying shortly…</p>';
        $('games').innerHTML = '<p class="empty">Waiting for the matchup board…</p>';
      }
    }
  })();
  try { await updating; } finally { updating = undefined; }
}

function scrollToReminderGame() {
  const match = /^#pick-((?:nfl|ncaaf|ncaam|nba|ucl)(?::|%3A)\d+)$/i.exec(location.hash);
  if (!match || !player || !board) return;
  const gameId = decodeURIComponent(match[1]);
  const game = board.games.find(item => item.id === gameId);
  if (game) {
    activeDay = localGameDay(game);
    renderGames();
  }
  const target = $('pick-' + gameId) ?? $('matchups-heading');
  history.replaceState(history.state, '', location.pathname + location.search);
  const offset = stickyBalance.offsetHeight;
  window.scrollBy(0, target.getBoundingClientRect().top - offset - 12);
}

window.addEventListener('hashchange', scrollToReminderGame);

const lineLockNotice = $('line-lock-notice');
const lineLockNoticeAck = $('line-lock-notice-ack');
const lineLockNoticeStatus = $('line-lock-notice-status');
let lineLockNoticePlayer;
let acknowledgingLineLock = false;

function showLineLockNotice(name, pending) {
  if (!pending) {
    if (lineLockNotice.open) lineLockNotice.close();
    lineLockNoticePlayer = undefined;
    return;
  }
  if (lineLockNotice.open && lineLockNoticePlayer === name) return;
  if (lineLockNotice.open) lineLockNotice.close();
  lineLockNoticePlayer = name;
  lineLockNoticeStatus.textContent = '';
  lineLockNoticeAck.disabled = false;
  lineLockNotice.showModal();
  lineLockNotice.querySelector('.guide-content').scrollTop = 0;
}

lineLockNotice.addEventListener('cancel', event => event.preventDefault());
lineLockNoticeAck.addEventListener('click', async () => {
  if (acknowledgingLineLock || !lineLockNoticePlayer || lineLockNoticePlayer !== player) return;
  const name = lineLockNoticePlayer;
  acknowledgingLineLock = lineLockNoticeAck.disabled = true;
  lineLockNoticeStatus.textContent = '';
  try {
    const result = await readResponse(await fetch('/api/player', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ player: name, action: 'ack-line-lock-notice' }),
    }));
    if (!result.saved) throw new Error('Acknowledgment not saved.');
    if (lineLockNoticePlayer === name) showLineLockNotice(name, false);
  } catch {
    lineLockNoticeStatus.textContent = 'Couldn’t save that. Please try again.';
  } finally {
    acknowledgingLineLock = lineLockNoticeAck.disabled = false;
  }
});

async function showBoard(name, showGuide = false, lineLockPending = false) {
  if (playerDialog.open) playerDialog.close();
  player = name;
  $('player-name').textContent = name;
  $('identity').title = 'Playing as ' + name;
  $('identity').hidden = false;
  setAlertsAvailable(true);
  $('identity-status').hidden = true;
  boardContent.hidden = false;
  $('board-footer').hidden = false;
  render({ force: true });
  showLineLockNotice(name, lineLockPending);
  clearTimeout(welcomeGuideTimer);
  welcomeGuideTimer = undefined;
  welcomeGuidePlayer = showGuide && !lineLockPending ? name : undefined;
  load();
  void loadBettingHistory();
}

async function checkIdentity() {
  const retry = $('retry-identity');
  retry.hidden = true;
  $('identity-message').textContent = 'Checking this browser…';
  try {
    const identity = await readResponse(await fetch('/api/player', { cache: 'no-store' }));
    if (identity.player) {
      await showBoard(identity.player, false, identity.lineLockNoticePending === true);
      return;
    }
    player = undefined;
    showLineLockNotice(undefined, false);
    $('identity').hidden = true;
    setAlertsAvailable(false);
    $('identity-status').hidden = true;
    boardContent.hidden = true;
    $('board-footer').hidden = true;
    nameInput.length = 1;
    for (const name of [...identity.players].sort((a, b) => a.localeCompare(b))) {
      nameInput.add(new Option(name, name));
    }
    pinModes = identity.pinModes ?? {};
    lockedPlayer = identity.lockedPlayer;
    nameInput.value = lockedPlayer ?? '';
    nameInput.disabled = Boolean(lockedPlayer);
    updatePlayerForm();
    if (!playerDialog.open) playerDialog.showModal();
    if (lockedPlayer) playerPin.focus();
  } catch (error) {
    player = undefined;
    showLineLockNotice(undefined, false);
    $('identity').hidden = true;
    setAlertsAvailable(false);
    boardContent.hidden = true;
    $('board-footer').hidden = true;
    if (playerDialog.open) playerDialog.close();
    $('identity-status').hidden = false;
    $('identity-message').textContent = error.message;
    retry.hidden = false;
  }
}

playerDialog.addEventListener('cancel', event => {
  if (!switchingPlayer) event.preventDefault();
});
playerDialog.addEventListener('close', () => {
  if (switchingPlayer) {
    switchingPlayer = false;
    lockedPlayer = player;
    nameInput.disabled = true;
    updatePlayerForm();
  }
});
$('cancel-player-switch').addEventListener('click', () => playerDialog.close());
$('retry-identity').addEventListener('click', checkIdentity);
function updatePlayerForm() {
  const name = nameInput.value;
  const mode = pinModes[name];
  const create = mode === 'create';
  $('choose-title').textContent = switchingPlayer ? 'Switch player' : lockedPlayer ? (create ? 'Set up your PIN' : 'Enter your PIN') : 'Who’s picking?';
  $('choose-description').textContent = switchingPlayer
    ? 'Choose the player for this browser. Their PIN is required to switch.'
    : 'Choose your own name. This browser will remember you for future visits.';
  $('cancel-player-switch').hidden = !switchingPlayer;
  $('player-pin-fields').hidden = !mode;
  $('player-pin-repeat-fields').hidden = !create;
  $('player-pin-help').textContent = create
    ? 'Create a four-digit PIN so only you can pick under your name. Fripp remembers you here, so you’ll only need the PIN in a new browser or on a new device.'
    : 'Enter the four-digit PIN you created. If you need help, contact Brad.';
  playerPin.autocomplete = create ? 'new-password' : 'current-password';
  playerPin.disabled = !mode;
  playerPin.required = Boolean(mode);
  repeatPin.disabled = !create;
  repeatPin.required = create;
  playerPin.value = '';
  repeatPin.value = '';
  confirmPlayer.disabled = !name;
  confirmPlayer.textContent = create ? 'Save PIN' : name ? 'Continue as ' + name : 'Continue';
  $('player-error').hidden = true;
}

nameInput.addEventListener('change', updatePlayerForm);

$('player-form').addEventListener('submit', async event => {
  event.preventDefault();
  if (confirmPlayer.disabled) return;
  const name = nameInput.value;
  const mode = pinModes[name];
  const errorMessage = $('player-error');
  if (mode === 'create' && playerPin.value !== repeatPin.value) {
    errorMessage.textContent = 'Those PINs don’t match. Try again.';
    errorMessage.hidden = false;
    repeatPin.focus();
    return;
  }
  nameInput.disabled = true;
  confirmPlayer.disabled = true;
  errorMessage.hidden = true;
  try {
    const response = await fetch('/api/player', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ player: name, ...(mode && { pin: playerPin.value, pinMode: mode }), ...(switchingPlayer && { switching: true }) }),
    });
    if (response.status === 409 && mode) {
      const conflict = await response.clone().json().catch(() => null);
      if (conflict?.pinMode && conflict.pinMode !== mode) {
        pinModes[name] = conflict.pinMode;
        updatePlayerForm();
      }
    }
    const identity = await readResponse(response);
    playerPin.value = '';
    repeatPin.value = '';
    const wasSwitching = switchingPlayer;
    switchingPlayer = false;
    await showBoard(identity.player, !wasSwitching && !lockedPlayer && mode !== 'enter', identity.lineLockNoticePending === true);
  } catch (error) {
    errorMessage.textContent = error.message;
    errorMessage.hidden = false;
  } finally {
    nameInput.disabled = Boolean(lockedPlayer);
    confirmPlayer.disabled = !nameInput.value;
  }
});

const guideLink = $('guide-link');
const guideDialog = $('guide-dialog');
let guideRequest;
let welcomeGuidePlayer;
let welcomeGuideTimer;
const anchoredGuideClosers = new Map();

function bindAnchoredGuide(dialog, trigger) {
  let animation;

  function anchorFrame() {
    const target = typeof trigger === 'function' ? trigger() : trigger;
    if (!target?.isConnected) return null;
    const icon = (target.querySelector('svg') || target).getBoundingClientRect();
    const card = dialog.getBoundingClientRect();
    if (!icon.width || !card.width || icon.bottom <= 0 || icon.top >= window.innerHeight) return null;
    const x = icon.left + icon.width / 2 - (card.left + card.width / 2);
    const y = icon.top + icon.height / 2 - (card.top + card.height / 2);
    const scale = Math.min(.16, icon.width / Math.max(card.width, card.height));
    return { transform: `translate(${x}px, ${y}px) scale(${scale})`, opacity: .45 };
  }

  function open() {
    if (dialog.open) return;
    const animated = !reducedMotion.matches && typeof dialog.animate === 'function';
    if (animated) dialog.classList.add('guide-linked-motion');
    dialog.showModal();
    if (!animated) return;
    const origin = anchorFrame();
    if (!origin) {
      dialog.classList.remove('guide-linked-motion');
      return;
    }
    animation = dialog.animate([origin, { transform: 'none', opacity: 1 }], {
      duration: 360, easing: 'cubic-bezier(.16, 1, .3, 1)',
    });
  }

  function close() {
    if (!dialog.open || dialog.classList.contains('guide-returning')) return;
    const linked = dialog.classList.contains('guide-linked-motion');
    const current = getComputedStyle(dialog);
    const start = { transform: current.transform, opacity: current.opacity };
    animation?.cancel();
    animation = undefined;
    const origin = linked && !reducedMotion.matches ? anchorFrame() : null;
    if (!origin) {
      dialog.close();
      dialog.classList.remove('guide-linked-motion');
      return;
    }
    dialog.classList.add('guide-returning');
    const returning = dialog.animate([start, origin], {
      duration: 280, easing: 'cubic-bezier(.4, 0, .2, 1)', fill: 'forwards',
    });
    animation = returning;
    returning.onfinish = () => {
      dialog.close();
      returning.cancel();
      animation = undefined;
      dialog.classList.remove('guide-linked-motion', 'guide-returning');
    };
  }

  dialog.addEventListener('submit', event => {
    if (event.target.method !== 'dialog') return;
    event.preventDefault();
    close();
  });
  dialog.addEventListener('cancel', event => {
    event.preventDefault();
    close();
  });
  anchoredGuideClosers.set(dialog, close);
  return open;
}

const reportDialog = $('matchup-report-dialog');
const reportContent = $('matchup-report-content');
let reportId, reportController, cancelReportReveal;
const reportAnchor = () => [...$('games').querySelectorAll('[data-matchup-report], [data-line-details]')]
  .find(el => el.dataset.matchupReport === reportId)
  ?? [...$('games').querySelectorAll('[data-line-details]')].find(el => el.dataset.lineDetails === reportId);
const openReportMotion = bindAnchoredGuide(reportDialog, reportAnchor);
async function openMatchupReport(gameId) {
  const game = board?.games.find(item => item.id === gameId);
  if (!reportAvailable(game) || reportDialog.open) return;
  reportId = gameId;
  reportController?.abort();
  const controller = reportController = new AbortController();
  $('matchup-report-title').textContent = 'Matchup report';
  reportContent.innerHTML = '<p class="matchup-meta matchup-loading" role="status">'
    + '<span class="sr-only">Preparing matchup report…</span>'
    + '<svg class="matchup-orbit" viewBox="0 0 12 12" aria-hidden="true" focusable="false"><circle cx="6" cy="6" r="5" class="matchup-orbit-track"/><circle cx="6" cy="6" r="5" class="matchup-orbit-arc"/></svg>'
    + '<span class="matchup-loading-messages" aria-hidden="true"><span>Breaking down the matchup…</span><span>Digging into the numbers…</span><span>Looking for the bigger story…</span><span>Putting it all together…</span></span></p>';
  openReportMotion();
  reportContent.scrollTop = 0;
  const unavailable = message => {
    reportContent.innerHTML = '<p class="matchup-meta" role="status">' + text(message) + '</p>';
  };
  try {
    const url = '/api/matchup-report?' + new URLSearchParams({id:gameId,day:game.day});
    for (let attempt = 0; attempt < 3; attempt++) {
      const response = await fetch(url,{cache:'no-store',signal:controller.signal});
      const result = await response.json();
      if (controller.signal.aborted || !reportDialog.open) return;
      if (result.status === 'ready' && result.report?.gameId === gameId) {
        const latest = board?.games.find(item => item.id === gameId) ?? game;
        if (!reportAvailable(latest)) return unavailable('This game has started. Pregame reports are closed.');
        cancelReportReveal?.();
        cancelReportReveal = revealMatchupReport(reportDialog,reportContent,renderMatchupReport(result.report,latest,result.stale),reducedMotion.matches);
        return;
      }
      if (result.status !== 'pending') break;
      await new Promise(resolve => setTimeout(resolve, 2000));
      if (controller.signal.aborted || !reportDialog.open) return;
    }
    unavailable('The matchup report is not available yet. Check back in a little while.');
  } catch {
    if (!controller.signal.aborted) unavailable('The matchup report is temporarily unavailable.');
  }
}
reportDialog.addEventListener('close', () => {
  cancelReportReveal?.();
  cancelReportReveal = undefined;
  reportController?.abort();
  reportAnchor()?.focus({preventScroll:true});
  reportId = null;
});
const showGuideWithMotion = bindAnchoredGuide(guideDialog, guideLink);
setAlertsDialogOpener(bindAnchoredGuide($('alerts-dialog'), $('alerts-bell')));

function scheduleWelcomeGuide() {
  if (!welcomeGuidePlayer || welcomeGuidePlayer !== player || welcomeGuideTimer !== undefined || document.hidden) return;
  welcomeGuideTimer = setTimeout(() => {
    welcomeGuideTimer = undefined;
    if (welcomeGuidePlayer !== player || document.hidden || document.querySelector('dialog[open]')) return;
    openGuide();
  }, 2000);
}
guideLink.addEventListener('click', event => {
  if (typeof guideDialog.showModal !== 'function' || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  openGuide();
});

function openGuide() {
  clearTimeout(welcomeGuideTimer);
  welcomeGuideTimer = undefined;
  welcomeGuidePlayer = undefined;
  if (typeof guideDialog.showModal !== 'function' || guideDialog.open) return;
  showGuideWithMotion();
  if (guideRequest) return;
  const status = $('guide-status');
  const fallback = $('guide-fallback');
  status.textContent = 'Loading guide…';
  fallback.hidden = true;
  guideRequest = fetch(guideLink.href).then(async response => {
    if (!response.ok) throw new Error('Guide unavailable');
    const page = new DOMParser().parseFromString(await response.text(), 'text/html');
    const sections = page.querySelectorAll('main.how-to-play > section');
    if (!sections.length) throw new Error('Guide sections unavailable');
    sections.forEach(section => section.classList.remove('board-panel'));
    $('guide-content').replaceChildren(...sections);
  }).catch(() => {
    status.textContent = 'Could not load the guide.';
    fallback.hidden = false;
    guideRequest = undefined;
  });
}

for (const label of document.querySelectorAll('[data-projected-balance-label]')) {
  label.textContent = projectedBalanceLabel;
}
for (const button of document.querySelectorAll('.panel-info[aria-controls]')) {
  const dialog = $(button.getAttribute('aria-controls'));
  const showWithMotion = bindAnchoredGuide(dialog, button);
  button.addEventListener('click', showWithMotion);
}

for (const dialog of document.querySelectorAll('.guide-dialog:not(#settle-poll):not(#line-lock-notice)')) {
  const isOnBackdrop = event => {
    if (event.target !== dialog) return false;
    const { left, right, top, bottom } = dialog.getBoundingClientRect();
    return event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom;
  };
  let startedOnBackdrop = false;
  dialog.addEventListener('pointerdown', event => {
    startedOnBackdrop = isOnBackdrop(event);
  });
  dialog.addEventListener('click', event => {
    if (startedOnBackdrop && isOnBackdrop(event)) {
      const closeWithMotion = anchoredGuideClosers.get(dialog);
      if (closeWithMotion) closeWithMotion();
      else dialog.close();
    }
    startedOnBackdrop = false;
  });
}

let historyRequest;
let bettingHistory;
// Match the History picker's motion to the browser's resolved anchor placement.
if (CSS.supports('selector(select:open::picker(select))')) {
  const syncHistoryPickerDirection = () => {
    if (!historyPlayerInput.matches(':open')) return;
    const area = getComputedStyle(historyPlayerInput, '::picker(select)').positionArea;
    const above = /(?:^|\s)(?:top|block-start|start|self-start)(?:\s|$)/.test(area || '');
    historyPlayerInput.toggleAttribute('data-picker-above', above);
  };
  for (const event of ['pointerdown', 'keydown', 'focus', 'click']) {
    historyPlayerInput.addEventListener(event, () => {
      syncHistoryPickerDirection();
      requestAnimationFrame(syncHistoryPickerDirection);
    });
  }
}
historyPlayerInput.addEventListener('change', () => {
  historyList._visibleCount = undefined;
  if (bettingHistory) renderBettingHistory(bettingHistory, historyPlayerInput.value);
});

async function loadBettingHistory() {
  historyRequest?.abort();
  historyPlayerInput.disabled = true;
  historyChart.hidden = true;
  historyList._visibleCount = undefined;
  historyPlayerInput.replaceChildren(new Option(player, player));
  const request = new AbortController();
  historyRequest = request;
  historyList.innerHTML = '<p class="empty" role="status">Loading betting history…</p>';
  try {
    const history = await readResponse(await fetch('/api/board?view=history', {
      cache: 'no-store', signal: request.signal,
    }));
    if (request.signal.aborted) return;
    bettingHistory = history;
    const names = playersWithBets(history.pairs);
    names.delete(player);
    for (const name of [...names].sort((a, b) => a.localeCompare(b))) {
      historyPlayerInput.add(new Option(name, name));
    }
    historyPlayerInput.disabled = false;
    renderBettingHistory(history, player);
  } catch {
    if (request.signal.aborted) return;
    historyList.innerHTML = '<p class="empty" role="status">Could not load betting history. Refresh the board to retry.</p>';
  }
}

dayInput.addEventListener('change', () => {
  if (!board) return;
  const slateDay = currentSlateDay();
  activeDay = dayInput.value === slateDay ? undefined : dayInput.value;
  renderGames(slateDay);
});

function updateLineMovement(gameId) {
  const game = board?.games.find(item => item.id === gameId);
  if (!lineDetailsLabel(game)) return;

  const pick = game.picks?.[player];
  const side = pick ?? 'home';
  const sign = game.isTotal || side === 'home' ? 1 : -1;
  const formatLine = game.isTotal ? String : lineLabel;
  const lockedLine = sign * game.homeLine;
  const isLocked = Boolean(game.lockedAt);
  const market = isLocked ? game.marketHomeLine : game.homeLine;
  const marketLine = Number.isFinite(market) ? sign * market : null;
  const locked = formatLine(lockedLine);
  $('line-movement-title').textContent = game.isTotal ? (pick ? totalSide(pick) : 'Total points') : game[side].name;
  const opening = $('line-movement-opening');
  const hasOpening = Number.isFinite(game.openingHomeLine);
  opening.hidden = isLocked && !hasOpening;
  $('line-movement-opening-label').hidden = opening.hidden;
  opening.textContent = hasOpening ? formatLine(sign * game.openingHomeLine) : 'Unavailable';
  const lockedValue = $('line-movement-locked');
  lockedValue.hidden = lockedValue.previousElementSibling.hidden = !isLocked;
  lockedValue.textContent = locked;
  $('line-movement-current').textContent = marketLine === null ? 'Unavailable' : formatLine(marketLine);
  const indicator = $('line-movement-indicator');
  indicator.hidden = !pick || marketLine === null || lockedLine === marketLine;
  if (!indicator.hidden) {
    const better = game.isTotal && side === 'home' ? lockedLine < marketLine : lockedLine > marketLine;
    indicator.textContent = better ? '😎' : '😬';
    indicator.setAttribute('aria-label', better ? 'Better than the current market for your pick'
      : 'Worse than the current market for your pick');
  }
  $('line-movement-note').hidden = !pick;
  $('line-movement-note-text').textContent = pick ? game.matchLockRule && !isLocked
    ? 'Your pick follows the current line until someone takes the other side.' : game.matchLockRule
      ? 'This game stays locked at ' + locked + ' while both sides have picks.' : 'Your pick still uses ' + locked + '.' : '';
  return true;
}

function positionPopover(popover, trigger, preferAbove = true) {
  const anchor = trigger.getBoundingClientRect();
  const width = popover.offsetWidth;
  const height = popover.offsetHeight;
  const viewportWidth = document.documentElement.clientWidth;
  const viewportHeight = document.documentElement.clientHeight;
  const edge = 8;
  const gap = 6;
  if (anchor.bottom <= 0 || anchor.top >= viewportHeight) {
    popover.hidePopover();
    return;
  }
  const below = anchor.bottom + gap;
  const above = anchor.top - height - gap;
  const placeAbove = above >= edge && (preferAbove || below + height + edge > viewportHeight);
  const top = placeAbove ? above : below;
  popover.dataset.placement = placeAbove ? 'above' : 'below';
  popover.style.left = Math.max(edge, Math.min(anchor.left, viewportWidth - width - edge)) + 'px';
  popover.style.top = Math.max(edge, Math.min(top, viewportHeight - height - edge)) + 'px';
}

function positionLineMovement() {
  if (lineMovementTrigger) positionPopover(lineMovement, lineMovementTrigger);
}

lineMovement.addEventListener('beforetoggle', event => {
  if (event.newState === 'closed') {
    lineMovementTrigger?.setAttribute('aria-expanded', 'false');
    lineMovementTrigger = undefined;
  } else {
    lineMovement.removeAttribute('data-scroll-dismissed');
  }
});
const profileButton = $('identity');
const profilePopover = $('profile-popover');
profilePopover.addEventListener('beforetoggle', event => {
  profileButton.setAttribute('aria-expanded', String(event.newState === 'open'));
});
profileButton.addEventListener('click', event => {
  event.preventDefault();
  if (profilePopover.matches(':popover-open')) {
    profilePopover.hidePopover();
  } else {
    profilePopover.removeAttribute('data-scroll-dismissed');
    profilePopover.showPopover({ source: profileButton });
    positionPopover(profilePopover, profileButton, false);
  }
});

$('switch-player').addEventListener('click', async () => {
  profilePopover.hidePopover();
  const message = $('profile-error');
  message.hidden = true;
  try {
    const options = await readResponse(await fetch('/api/player?switch=1', { cache: 'no-store' }));
    if (!options.player || options.player !== player) throw new Error('Could not verify this player session. Reload and try again.');
    switchingPlayer = true;
    lockedPlayer = null;
    pinModes = options.pinModes ?? {};
    nameInput.length = 1;
    nameInput.options[0].textContent = 'Choose a player';
    for (const name of [...options.players].sort((a, b) => a.localeCompare(b))) {
      nameInput.add(new Option(name, name));
    }
    nameInput.value = '';
    nameInput.disabled = false;
    updatePlayerForm();
    playerDialog.showModal();
  } catch (error) {
    message.textContent = error.message;
    message.hidden = false;
    profilePopover.showPopover({ source: profileButton });
    positionPopover(profilePopover, profileButton, false);
  }
});

window.addEventListener('resize', () => {
  positionLineMovement();
  if (profilePopover.matches(':popover-open')) positionPopover(profilePopover, profileButton, false);
});
window.addEventListener('scroll', () => {
  lineMovement.toggleAttribute('data-scroll-dismissed', true);
  if (lineMovementTrigger) lineMovement.hidePopover();
  if (profilePopover.matches(':popover-open')) {
    profilePopover.setAttribute('data-scroll-dismissed', '');
    profilePopover.hidePopover();
  }

  if (!investView || !CSS.supports('selector(select:open::picker(select))')) return;
  const select = document.querySelector(':is(#game-day, #history-player, #player):open');
  if (!select || getComputedStyle(select).appearance !== 'base-select') return;

  select.setAttribute('data-scroll-dismissed', '');
  // Opening an auto popover dismisses the browser's select picker.
  const dismissPicker = document.createElement('div');
  dismissPicker.popover = 'auto';
  dismissPicker.hidden = true;
  document.body.append(dismissPicker);
  dismissPicker.showPopover();
  dismissPicker.remove();

  requestAnimationFrame(() => {
    requestAnimationFrame(() => select.removeAttribute('data-scroll-dismissed'));
  });
}, { passive: true });

// Native outside dismissal can close the popover before the click handler runs.
let lineMovementAtPointerDown;
window.addEventListener('pointerdown', () => {
  lineMovementAtPointerDown = lineMovementTrigger;
}, { capture: true });

$('games').addEventListener('click', async event => {
  const previousTrigger = event.detail > 0 ? lineMovementAtPointerDown : undefined;
  lineMovementAtPointerDown = undefined;
  const report = event.target.closest('button[data-matchup-report]');
  if (report) {
    event.preventDefault();
    if (lineMovementTrigger) lineMovement.hidePopover();
    openMatchupReport(report.dataset.matchupReport);
    return;
  }
  const details = event.target.closest('button[data-line-details]');
  if (details) {
    event.preventDefault();
    if (lineMovementTrigger === details || previousTrigger === details) {
      if (lineMovementTrigger) lineMovement.hidePopover();
    } else if (updateLineMovement(details.dataset.lineDetails)) {
      lineMovementTrigger?.setAttribute('aria-expanded', 'false');
      lineMovementTrigger = details;
      details.setAttribute('aria-expanded', 'true');
      if (!lineMovement.matches(':popover-open')) lineMovement.showPopover({ source: details });
      positionLineMovement();
    }
    return;
  }
  const soccerHelp = event.target.closest('button[data-soccer-help]');
  if (soccerHelp) {
    event.preventDefault();
    $('soccer-help-dialog').showModal();
    return;
  }
  const button = event.target.closest('button[data-game]');
  if (!button) return;
  if (lineMovementTrigger || previousTrigger) {
    if (lineMovementTrigger) lineMovement.hidePopover();
    return;
  }
  if (saving) return;
  const game = board.games.find(item => item.id === button.dataset.game);
  if (!game || !player) return;
  saveError = '';
  saving = true;
  const previousPicks = game.picks;
  const nextSide = button.dataset.side === 'clear' ? null : button.dataset.side;
  game.picks = { ...(game.picks ?? {}) };
  if (nextSide === null) delete game.picks[player];
  else game.picks[player] = nextSide;
  render({ force: true });
  try {
    await readResponse(await fetch('/api/board', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        player, id: game.id, day: game.day, home: game.home.id, away: game.away.id, line: game.homeLine,
        side: nextSide,
        market: game.league === 'ucl' ? game.outcomeMarket?.risks ?? null : undefined,
      }),
    }));
  } catch (err) {
    game.picks = previousPicks;
    saveError = err.message;
    if (err.status === 401 || err.status === 403) await checkIdentity();
  } finally {
    saving = false;
    render({ force: true });
    // Reconcile balances and other players' picks after the immediate local update.
    void (async () => {
      if (updating) await updating;
      await load();
    })();
  }
});

checkIdentity();
setInterval(() => { if (!saving) load(); }, 25000);
document.addEventListener('visibilitychange', () => { if (!document.hidden && !saving) load(); });

