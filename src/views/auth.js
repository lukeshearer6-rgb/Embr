// Welcome, sign-in by emailed code, and first-time account setup.
import { SITE, VIEWS, F, A, S, go, refreshMe } from '../state.js';
import { sendCode, verifyCode, rpc, sb, agencyText } from '../api.js';
import { $, esc, toast, opts, CITIES, formData, roleChips, pickedRoles } from '../ui.js';
import { LOGO } from '../icons.js';

const VIA = 'embr-via';
export const via = () => { try { return JSON.parse(sessionStorage.getItem(VIA) || '{}'); } catch { return {}; } };
export const setVia = (v) => { try { sessionStorage.setItem(VIA, JSON.stringify(v)); } catch { /* private mode */ } };

const frame = (inner) => `<header class="top"><div class="shell topbar"><a class="brandmark" href="/" data-go="/"><img src="${LOGO}" alt="Embr"></a></div></header>
  <main class="shell" id="main"><div class="welcome" style="padding-top:24px">${inner}</div></main>`;

VIEWS.auth.welcome = (app) => {
  app.dataset.role = '';
  app.innerHTML = frame(`<img src="${LOGO}" alt="Embr" style="height:34px">
    <h1 class="display t-72 mt24">Unsigned, not unseen.</h1>
    <p class="g mt16 measure">Brands book models and creatives directly, with the terms agreed in writing and a deposit paid up front.</p>
    <div class="choices" style="grid-template-columns:repeat(2,1fr)">
      <button class="choice" data-go="/signin?as=brand"><b>I'm a brand</b><div class="s g mt4">Find and book talent</div></button>
      <button class="choice" data-go="/signin?as=talent"><b>I'm a professional</b><div class="s g mt4">Let work find you</div></button>
    </div>
    <p class="s mt24">Already have an account? <button class="link s" data-go="/signin">Sign in</button></p>
    <p class="xs g mt24">Embr is invite-only during the pilot, and for professionals aged 18 and over.</p>`);
};

VIEWS.auth.signin = (app) => {
  app.dataset.role = '';
  const q0 = new URLSearchParams(location.search);
  if (SITE === 'admin' && q0.get('invite')) setVia({ invite: q0.get('invite').toUpperCase(), as: 'ops' });
  if (S.session) return go('/', { replace: true });
  const q = new URLSearchParams(location.search);
  if (q.get('invite')) setVia({ ...via(), invite: q.get('invite').toUpperCase(), as: q.get('as') || undefined });
  if (q.get('as')) setVia({ ...via(), as: q.get('as') });
  app.innerHTML = frame(`<div id="signin-hd"><h1 class="display t-48">${SITE === 'admin' ? 'Embr admin' : 'Sign in'}</h1>${SITE === 'admin' ? '<p class="s g mt8">For Embr staff. Talent and brands use the app.</p>' : ''}
    <p class="g mt16 measure">Enter your email and we'll send you a sign-in code. No password needed.</p></div>
    <div id="code-hd" hidden><h1 class="display code-title"><span id="code-lead">Enter your code</span> <span class="code-mail"><span id="code-via">Sent to</span> <span id="code-to"></span></span></h1></div>
    <form id="f-email" class="mt24" style="max-width:420px">
      <label class="field">Email<input class="in" type="email" name="email" required autocomplete="email" inputmode="email" placeholder="you@example.com"></label>
      <button class="btn primary full mt16" type="submit">Email me a code</button>
      <p class="s g mt16"><button class="link s" type="button" data-a="have-code">I already have a code</button></p>
    </form>
    <form id="f-code" class="mt24" style="max-width:420px" hidden novalidate>
      <p class="s g">Can't find it? Check your spam folder.</p>
      <fieldset class="otp mt16" aria-label="Code from the email"><legend class="sr">Code from the email</legend>${otpBoxes(CODE_LEN)}</fieldset>
      <button class="btn primary full mt24" type="submit">Sign in</button>
      <div class="code-acts mt16"><button class="btn quiet" type="button" data-a="code-resend" id="code-resend">Send a new code</button><button class="btn quiet" type="button" data-a="code-back">Use a different email</button></div>
    </form>
    <p class="xs g mt32">By signing in you agree to Embr's pilot terms and privacy notice.</p>`);
};

// Code sign-in (Mobbin, Headway logging in): the email in the heading, one box per digit with the number
// pad, a spam hint and a resend countdown. Supabase sends 6 digits here (supabase/config.toml otp_length,
// docs/builds/SETUP.md); newer hosted projects default to 8, so a pasted or typed 8-digit code grows the
// boxes to 8. The first box keeps autocomplete="one-time-code" so iPhones and Android offer the code.
const CODE_LEN = 6, CODE_MAX = 8, RESEND_S = 60;
const box = (i) => `<input class="in otp-d" inputmode="numeric" pattern="[0-9]*" maxlength="${CODE_MAX}" ${i === 0 ? 'name="token" autocomplete="one-time-code"' : 'autocomplete="off"'} aria-label="Digit ${i + 1}" data-i="${i}">`;
const otpBoxes = (n) => Array.from({ length: n }, (_, i) => box(i)).join('');
const boxes = () => [...document.querySelectorAll('#f-code .otp-d')];
export const codeOf = () => boxes().map((b) => b.value).join('');
function growTo(n) {
  const fs = $('#f-code .otp');
  for (let i = boxes().length; i < Math.min(n, CODE_MAX); i++) fs.insertAdjacentHTML('beforeend', box(i));
  fs.style.setProperty('--n', boxes().length);
}
// put digits into the boxes from box `from`, growing to 8 if the code is longer, then focus the next empty box
function spread(from, ds) {
  growTo(from + ds.length);
  const bx = boxes();
  [...ds].slice(0, bx.length - from).forEach((d, k) => { bx[from + k].value = d; });
  const next = bx.find((b) => !b.value) || bx[Math.min(from + ds.length, bx.length - 1)];
  next.focus();
}
function wireCode() {
  const fs = $('#f-code .otp');
  if (!fs || fs.dataset.wired) return;
  fs.dataset.wired = '1';
  fs.addEventListener('input', (e) => {
    const el = e.target, bx = boxes(), i = bx.indexOf(el);
    const ds = el.value.replace(/\D/g, '');
    if (!ds) { el.value = ''; return; }
    if (e.data?.length === 1 && /\d/.test(e.data) && ds.length <= 2) {
      // one digit typed: it replaces what was in the box; typed into a full last box, it grows one more
      const had = ds.length === 2;
      if (had && i === bx.length - 1 && bx.length < CODE_MAX) { el.value = ds[0]; return spread(i + 1, e.data); }
      el.value = e.data;
      (bx[i + 1] || el).focus();
      return;
    }
    // pasted or filled by the phone: a whole code starts from the first box
    el.value = '';
    spread(ds.length >= CODE_LEN ? 0 : i, ds.slice(0, CODE_MAX));
  });
  fs.addEventListener('keydown', (e) => {
    const el = e.target, bx = boxes(), i = bx.indexOf(el);
    if (e.key === 'Backspace' && !el.value && i > 0) { e.preventDefault(); bx[i - 1].value = ''; bx[i - 1].focus(); }
    else if (e.key === 'ArrowLeft' && i > 0) { e.preventDefault(); bx[i - 1].focus(); }
    else if (e.key === 'ArrowRight' && i < bx.length - 1) { e.preventDefault(); bx[i + 1].focus(); }
  });
  // select the digit only if the box still has focus: fast typing can move on before the timer runs
  fs.addEventListener('focusin', (e) => { const el = e.target; if (el.select) setTimeout(() => { if (document.activeElement === el) el.select(); }, 0); });
}

let pendingEmail = '';
let resendT = null;
// "Send a new code in 0:59", then active (Supabase limits how often a new code can be emailed)
function countdown(s = RESEND_S) {
  clearInterval(resendT);
  const btn = $('#code-resend');
  if (!btn) return;
  const end = Date.now() + s * 1000 - 1; // shows 0:59 first, as Headway does
  const tick = () => {
    const b = $('#code-resend');
    if (!b) return clearInterval(resendT);
    const left = Math.floor((end - Date.now()) / 1000);
    if (left <= 0) { clearInterval(resendT); b.disabled = false; b.textContent = 'Send a new code'; return; }
    b.disabled = true;
    b.textContent = `Send a new code in ${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`;
  };
  tick();
  resendT = setInterval(tick, 1000);
}
function showCodeForm(email, sent = true) {
  pendingEmail = email;
  $('#f-email').hidden = true;
  $('#signin-hd').hidden = true;
  $('#code-hd').hidden = false;
  $('#code-via').textContent = sent ? 'Sent to' : 'For';
  $('#code-to').textContent = email;
  const f2 = $('#f-code');
  f2.hidden = false;
  wireCode();
  boxes().forEach((b) => { b.value = ''; });
  if (sent) countdown(); else { clearInterval(resendT); $('#code-resend').disabled = false; $('#code-resend').textContent = 'Send a new code'; }
  boxes()[0].focus();
}
F['f-email'] = async (form, btn) => {
  const email = formData(form).email.trim().toLowerCase();
  btn.textContent = 'Sending…';
  await sendCode(email);
  showCodeForm(email);
};
// a code from an earlier email (or, in testing, one Embr staff made), when a new email can't be sent
A['have-code'] = () => {
  const input = $('#f-email input[name=email]');
  if (!input.reportValidity()) return;
  showCodeForm(input.value.trim().toLowerCase(), false);
};
F['f-code'] = async (form, btn) => {
  const token = codeOf().replace(/\D/g, '');
  if (token.length < CODE_LEN) { (boxes().find((b) => !b.value) || boxes()[0]).focus(); throw new Error(`Enter all ${CODE_LEN} digits from the email`); }
  btn.textContent = 'Checking…';
  const session = await verifyCode(pendingEmail, token);
  clearInterval(resendT);
  S.session = session;
  const me = await refreshMe();
  const v = via();
  if (me?.role) setVia({});
  go(v.back || '/', { replace: true });
};
A['code-back'] = () => {
  clearInterval(resendT);
  $('#f-code').hidden = true; $('#code-hd').hidden = true;
  $('#f-email').hidden = false; $('#signin-hd').hidden = false;
  $('#f-email input').focus();
};
A['code-resend'] = async (el) => {
  if (el.disabled) return;
  await sendCode(pendingEmail);
  boxes().forEach((b) => { b.value = ''; });
  boxes()[0].focus();
  countdown();
  toast('New code sent');
};

let AGENCY = '';
VIEWS.auth.onboarding = async (app) => {
  app.dataset.role = '';
  AGENCY = await agencyText().catch(() => AGENCY);
  const v = via();
  if (v.invite && !v.as) {
    const inv = await rpc('check_invite', { p_code: v.invite }).catch(() => ({}));
    if (inv.ok) setVia({ ...v, as: inv.role });
    return VIEWS.auth.onboarding2(app);
  }
  return VIEWS.auth.onboarding2(app);
};
VIEWS.auth.onboarding2 = (app) => {
  const v = via();
  const as = v.as || (v.link || v.handle ? 'brand' : 'talent');
  if (as === 'ops') {
    // a staff invite opened in the app: send it to the admin website instead
    app.innerHTML = frame(`<h1 class="display t-48">This is a staff invite</h1>
      <p class="g mt16 measure">Embr staff use the admin website on a computer, not the app.</p>
      <a class="btn primary mt24" href="/admin/join?invite=${encodeURIComponent(v.invite || '')}">Open the admin website</a>`);
    setVia({});
    return;
  }
  app.innerHTML = frame(`<h1 class="display t-48">Set up your account</h1>
    <p class="g mt16">Signed in as ${esc(S.me?.email)}. <button class="link" data-a="signout">Not you?</button></p>
    <div class="seg mt24" style="max-width:420px" role="group" aria-label="Account type">
      <button data-a="ob-role" data-r="brand" aria-pressed="${as === 'brand'}">I'm a brand</button>
      <button data-a="ob-role" data-r="talent" aria-pressed="${as === 'talent'}">I'm a professional</button>
    </div>
    <div id="ob-form" class="mt24" style="max-width:520px">${obForm(as, v)}</div>`);
};
function obForm(as, v) {
  const viaLink = as === 'brand' && (v.link || v.handle);
  const invite = `<label class="field span">Invite code${viaLink ? ' <span class="hint">Not needed: you came from a talent\'s link</span>' : ''}<input class="in" name="invite" value="${esc(v.invite || '')}" ${viaLink ? '' : 'required'} autocapitalize="characters" placeholder="${as === 'brand' ? 'B-XXXXXX' : 'T-XXXXXX'}"></label>`;
  if (as === 'brand') {
    return `<form id="f-onboard" data-role="brand"><div class="fgrid">${invite}
      <label class="field span">Brand or company name<input class="in" name="name" required autocomplete="organization"></label>
      <label class="field">Your name<input class="in" name="contact_name" required autocomplete="name"></label>
      <label class="field">City<select class="in" name="city">${opts(CITIES, 'Manchester')}</select></label></div>
      <button class="btn primary full mt24" type="submit">Create brand account</button></form>`;
  }
  // from a brand's invite link: the code is filled in for them and the role they were invited for is picked
  const fromBrand = v.from && v.invite ? `<div class="callout span">You're joining from ${esc(v.from)}'s invite. Your offer will be waiting once your account is set up.</div><input type="hidden" name="invite" value="${esc(v.invite)}">` : '';
  return `<form id="f-onboard" data-role="talent"><div class="fgrid">${fromBrand || invite}
    <label class="field span">Your name<input class="in" name="name" required autocomplete="name"></label>
    ${roleChips(v.from && v.role ? [v.role] : [], 'What do you do?')}
    <label class="field span">Based in<select class="in" name="city">${opts(CITIES, 'Manchester')}</select></label>
    <label class="field span">Date of birth<input class="in" type="date" name="dob" required max="${new Date(Date.now() - 18 * 365.25 * 864e5).toISOString().slice(0, 10)}">
      <span class="hint">Embr is for professionals aged 18 and over. You'll confirm it with a quick ID check before your first booking.</span></label>
    ${agencyBox()}</div>
    <button class="btn primary full mt24" type="submit">Create professional account</button></form>`;
}
// agency status: Embr is for people free to take bookings themselves
export const agencyBox = (text = AGENCY) => `<div class="field span"><span>Agency status</span>
  <label class="check mt8"><input type="checkbox" name="agency" value="yes" required> <span>${esc(text || 'I confirm I am not under an exclusive agency contract, or my agency or management contract lets me accept bookings on my own, and that Embr is not responsible if a booking breaks an agreement I have.')}</span></label></div>`;
A['ob-role'] = (el) => {
  document.querySelectorAll('[data-a=ob-role]').forEach((b) => b.setAttribute('aria-pressed', b === el));
  setVia({ ...via(), as: el.dataset.r });
  $('#ob-form').innerHTML = obForm(el.dataset.r, via());
};
F['f-onboard'] = async (form) => {
  const d = formData(form);
  const v = via();
  let role = form.dataset.role;
  let inv = null;
  if (d.invite && role !== 'ops') {
    inv = await rpc('check_invite', { p_code: d.invite });
    if (inv.ok && inv.role === 'ops') { setVia({ invite: d.invite, as: 'ops' }); return VIEWS.auth.onboarding2($('#app')); }
  }
  if (role === 'talent') {
    d.roles = pickedRoles(form);
    if (!d.roles.length) throw new Error('Pick at least one thing you do');
  }
  S.me = await rpc('create_profile', {
    p_role: role, p_invite: d.invite || null,
    p_link: role === 'brand' ? v.link || null : null, p_handle: role === 'brand' ? v.handle || null : null,
    p_data: d,
  });
  const back = v.back;
  setVia({});
  // a brand's invite link: the offer was made with the account, so open it (finish ID and payouts from there)
  if (role === 'talent' && inv?.brand_link) {
    const id = await rpc('claim_invite', { p_code: d.invite }).catch(() => null);
    if (id) { toast('Welcome to Embr. Your offer is here.'); return go('/booking/' + id, { replace: true }); }
  }
  toast(role === 'talent' ? 'Welcome to Embr. Next: your profile.' : 'Welcome to Embr.');
  if (role === 'ops') return go('/overview', { replace: true });
  go(back || (role === 'talent' ? '/profile' : '/'), { replace: true });
};

// keep the session in step with sign-in changes made in other tabs
sb.auth.onAuthStateChange((ev) => { if (ev === 'SIGNED_IN' && !S.me) refreshMe().catch(() => {}); });

// ---------------------------------------------------------------- admin website only
// First sign-in on the admin site: an Embr staff invite code makes a staff account.
VIEWS.auth.staffJoin = (app) => {
  app.dataset.role = '';
  const v = via();
  app.innerHTML = frame(`<h1 class="display t-48">Embr admin</h1><p class="g mt16">Signed in as ${esc(S.me?.email)}. <button class="link" data-a="signout">Not you?</button></p>
    <form id="f-staff" class="mt24" style="max-width:420px"><label class="field">Staff invite code<input class="in" name="invite" required autocapitalize="characters" value="${esc(v.invite || '')}"></label>
    <button class="btn primary full mt24" type="submit">Create staff account</button></form>`);
};
F['f-staff'] = async (form) => {
  const d = formData(form);
  S.me = await rpc('create_profile', { p_role: 'ops', p_invite: d.invite, p_link: null, p_handle: null, p_data: {} });
  setVia({});
  go('/overview', { replace: true });
};
// Signed in on the wrong site (staff in the app, or talent/brand on the admin site)
VIEWS.auth.wrongSite = (app, to) => {
  app.dataset.role = '';
  app.innerHTML = frame(to === 'admin'
    ? `<h1 class="display t-48">You're signed in as Embr staff</h1><p class="g mt16 measure">The app is for talent and brands. Staff use the admin website on a computer.</p>
       <div class="row mt24"><a class="btn primary" href="/admin">Open the admin website</a><button class="btn" data-a="signout">Sign out</button></div>`
    : `<h1 class="display t-48">This is the Embr admin website</h1><p class="g mt16 measure">It's for Embr staff. Your account is in the app.</p>
       <div class="row mt24"><a class="btn primary" href="/">Open Embr</a><button class="btn" data-a="signout">Sign out</button></div>`);
};
