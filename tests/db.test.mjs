// Database tests: run the booking lifecycle against a local Postgres loaded
// with tests/supabase_stub.sql and the migration.
//   node tests/db.test.mjs
import pg from 'pg';
import assert from 'node:assert/strict';

const db = new pg.Pool({ connectionString: process.env.DB_URL || 'postgresql://postgres@localhost:54329/embr?host=/tmp' });
let passed = 0;
const ok = (name) => { passed++; console.log('  ✓ ' + name); };

async function as(user, fn) {
  const c = await db.connect();
  try {
    await c.query('begin');
    if (user === 'service') {
      await c.query("set local role service_role");
    } else if (user === 'anon') {
      await c.query("set local role anon");
      await c.query("select set_config('request.jwt.claims', '{\"role\":\"anon\"}', true)");
    } else {
      await c.query("set local role authenticated");
      await c.query("select set_config('request.jwt.claims', $1, true)", [JSON.stringify({ sub: user.id, email: user.email, role: 'authenticated' })]);
    }
    const r = await fn((sql, args) => c.query(sql, args).then((x) => x.rows));
    await c.query('commit');
    return r;
  } catch (e) {
    await c.query('rollback');
    throw e;
  } finally { c.release(); }
}
const call = (user, fn, ...args) => as(user, (q) => q(`select public.${fn}(${args.map((_, i) => '$' + (i + 1)).join(',')}) r`, args).then((r) => r[0].r));
const fails = async (p, re) => { try { await p; } catch (e) { if (re && !re.test(e.message)) throw new Error('wrong error: ' + e.message); return e.message; } throw new Error('expected an error'); };

async function user(email) {
  const r = await db.query('insert into auth.users (email) values ($1) returning id', [email]);
  return { id: r.rows[0].id, email };
}
const today = (n = 0) => { const d = new Date(); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };

async function main() {
  await db.query("truncate auth.users cascade");
  await db.query("truncate public.invites, public.stripe_events cascade");
  // founding-brand first bookings are tested on their own below; the rest of the run uses the usual 10%
  await db.query('update settings set founding_open = false');
  console.log('Embr database tests');

  // --- accounts and invites
  const ops = await user('luke@embr.test');
  const amara = await user('amara@test.com');
  const jay = await user('jay@test.com');
  const kid = await user('kid@test.com');
  const rivet = await user('hello@rivet.test');
  const walkin = await user('owner@cafe.test');

  const opsCode = (await db.query('select public.first_ops_invite() c')).rows[0].c;
  await fails(db.query('select public.first_ops_invite()'), /please|already/i).catch(() => {});
  const me0 = await call(ops, 'create_profile', 'ops', opsCode, null, null, {});
  assert.equal(me0.role, 'ops'); ok('first Embr staff account from the one-off invite');
  await fails(db.query('select public.first_ops_invite()'), /already exists/); ok('first staff invite only works once');

  const tInv = await call(ops, 'ops_create_invite', 'talent', 'Amara');
  const tInv2 = await call(ops, 'ops_create_invite', 'talent', 'Jay');
  const tInv3 = await call(ops, 'ops_create_invite', 'talent', 'Kid');
  const bInv = await call(ops, 'ops_create_invite', 'brand', 'Rivet');
  await fails(call(amara, 'ops_create_invite', 'talent', null), /not allowed|permission/i); ok('only staff can make invites');

  await fails(call(amara, 'create_profile', 'talent', null, null, null, { name: 'Amara Okafor', dob: '1999-04-02' }), /invite-only/);
  ok('talent can\'t join without an invite');
  await fails(call(kid, 'create_profile', 'talent', tInv3, null, null, { name: 'Kid', dob: today(-365 * 16) }), /18 and over/);
  ok('under-18 date of birth is refused at sign-up');
  await fails(call(amara, 'create_profile', 'talent', bInv, null, null, { name: 'A', dob: '1999-04-02' }), /for a brand account/);
  ok('a brand invite can\'t make a talent account');
  await fails(call(amara, 'create_profile', 'talent', tInv, null, null, { name: 'Amara Okafor', dob: '1999-04-02', roles: ['Model'] }), /agency status/);
  ok('talent must confirm their agency status to sign up');
  let me = await call(amara, 'create_profile', 'talent', tInv, null, null, { name: 'Amara Okafor', dob: '1999-04-02', city: 'Manchester', roles: ['Model', 'UGC creator', 'Juggler'], agency: 'yes' });
  assert.equal(me.talent.agency_declared, true);
  const decl = (await db.query('select agency_declared_at, agency_declaration from talents where id = $1', [amara.id])).rows[0];
  assert.ok(decl.agency_declared_at); assert.match(decl.agency_declaration, /^agency-v1/); ok('the agency declaration is recorded with its version and time');
  assert.equal(me.role, 'talent'); assert.deepEqual(me.talent.roles, ['Model', 'UGC creator']);
  ok('sign-up keeps every role picked, ignoring unknown ones');
  await fails(call(jay, 'create_profile', 'talent', tInv, null, null, { name: 'J', dob: '1999-01-01', roles: ['Model'], agency: 'yes' }), /used/);
  ok('an invite code works once');
  await call(jay, 'create_profile', 'talent', tInv2, null, null, { name: 'Jay Patel', dob: '1997-01-01', city: 'London', category: 'Model', agency: 'yes' });
  ok('older single-category sign-up still works');
  await call(rivet, 'create_profile', 'brand', bInv, null, null, { name: 'Rivet Studio', contact_name: 'Sam', city: 'Manchester' });
  ok('talent and brand accounts created with invites');

  // --- profiles and photos
  me = await call(amara, 'save_talent', { handle: 'amara', city: 'Manchester', day_rate: '250', half_rate: '150', bio: 'Manchester model', tags: ['streetwear', 'beauty'] });
  assert.equal(me.talent.published, false);
  assert.deepEqual(me.talent.gaps.map((g) => g.role), ['Model', 'UGC creator']); ok('profile stays hidden while any role section is empty');
  await fails(call(amara, 'add_photo', jay.id + '/x.jpg', 'Model'), /own folder/); ok('talent can only add photos from their own folder');
  await fails(call(amara, 'add_photo', amara.id + '/x.jpg', 'Actor'), /things you do/); ok('photos only go in sections for roles they picked');
  for (const n of [1, 2, 3]) me = await call(amara, 'add_photo', amara.id + `/${n}.jpg`, 'Model');
  assert.equal(me.talent.published, false);
  assert.ok(me.talent.gaps.find((g) => g.role === 'Model').missing.some((m) => /which sizes you model/.test(m))); ok('modelling needs full model details as well as photos');
  me = await call(amara, 'save_model_stats', { sizing: 'womenswear', height_cm: '178' });
  let mgap = me.talent.gaps.find((g) => g.role === 'Model').missing.join();
  assert.match(mgap, /bust, waist, hips, dress size, shoe size, hair colour, eye colour/); ok('height alone is not enough: every core measurement is listed as missing');
  await fails(call(amara, 'save_model_stats', { sizing: 'womenswear', height_cm: '5.10' }), /numbers|centimetres/);
  await fails(call(amara, 'save_model_stats', { sizing: 'womenswear', height_cm: '178', dress_uk: '9' }), /UK size/);
  await fails(call(amara, 'save_model_stats', { sizing: 'womenswear', height_cm: '178', hair: 'Purple' }), /hair colour/);
  ok('model details are checked: cm heights, UK sizes, colours from the list');
  const amaraStats = { sizing: 'womenswear', height_cm: '178', bust_in: '32', waist_in: '24', hips_in: '35', dress_uk: '8', shoe_uk: '6.5', hair: 'Black', eyes: 'Brown', bra: '32b' };
  me = await call(amara, 'save_model_stats', amaraStats);
  assert.equal(me.talent.height, '5\'10"'); assert.equal(me.talent.stats.bra, '32B'); assert.equal(me.talent.stats.height_ft, '5\'10"');
  assert.deepEqual(me.talent.gaps.map((g) => g.role), ['UGC creator']);
  await fails(call(amara, 'add_link', 'UGC creator', 'my tiktok', 'x'), /https/); ok('video links must be full web addresses');
  await fails(call(amara, 'add_link', 'Actor', 'https://example.com/v', 'x'), /things you do/);
  me = await call(amara, 'add_link', 'UGC creator', 'https://www.tiktok.com/@amara/video/1', 'Skincare ad');
  assert.equal(me.talent.published, false);
  me = await call(amara, 'add_link', 'UGC creator', 'https://vimeo.com/2', 'Trainers unboxing');
  assert.equal(me.talent.published, true); assert.equal(me.talent.gaps.length, 0); ok('profile goes live once every role section is filled');
  me = await call(amara, 'remove_link', me.talent.links[1].id);
  assert.equal(me.talent.published, false); ok('removing work below the minimum hides the profile again');
  me = await call(amara, 'add_link', 'UGC creator', 'https://vimeo.com/3', 'Coffee ad');
  assert.equal(me.talent.published, true);
  await fails(call(jay, 'save_talent', { handle: 'Amara' }), /taken/); ok('Book-me names are unique, ignoring case');
  await fails(call(jay, 'save_talent', { roles: [] }), /at least one/); ok('talent must keep at least one role');
  await call(jay, 'save_talent', { handle: 'jay', day_rate: '200' });
  await fails(call(jay, 'save_travel', { travel_range: 'moon' }), /travel/i);
  me = await call(jay, 'save_travel', { travel_range: 'region', travel_costs: 'discuss' });
  assert.equal(me.talent.travel_range, 'region'); assert.equal(me.talent.travel_costs, 'discuss'); assert.equal(me.talent.travels, true);
  ok('travel is a range plus how costs are handled, not just yes or no');
  me = await call(jay, 'save_talent', { roles: ['Model', 'Hair stylist', 'Nail technician'] });
  assert.deepEqual([...me.talent.roles].sort(), ['Hair stylist', 'Model', 'Nail technician']);
  await call(jay, 'save_talent', { roles: ['Model'] }); ok('hair stylists and nail technicians can join');
  me = await call(jay, 'save_model_stats', { sizing: 'menswear', height_cm: '185', chest_in: '40', waist_in: '32', shoe_uk: '10', hair: 'Brown', eyes: 'Blue' });
  assert.match(me.talent.gaps[0].missing.join(), /inside leg, suit size/); ok('menswear needs chest, waist, inside leg and suit size');
  await fails(call(jay, 'save_model_stats', { sizing: 'menswear', height_cm: '185', suit: '40' }), /40R/);
  await call(jay, 'save_model_stats', { sizing: 'menswear', height_cm: '185', chest_in: '40', waist_in: '32', inside_leg_in: '33', suit: '40r', shoe_uk: '10', hair: 'Brown', eyes: 'Blue' });
  for (const n of [1, 2, 3]) await call(jay, 'add_photo', jay.id + `/${n}.jpg`, 'Model');

  // --- brand search and agency rules
  let res = await call(rivet, 'search_talent', { city: 'Manchester' });
  assert.deepEqual(res.map((t) => t.name), ['Amara Okafor']);
  res = await call(rivet, 'search_talent', { city: 'Bristol' });
  assert.deepEqual(res.map((t) => t.name), ['Jay Patel']); ok('"around my region" shows talent in nearby cities only (London talent in Bristol, not Manchester)');
  await call(jay, 'save_travel', { travel_range: 'uk' });
  res = await call(rivet, 'search_talent', { city: 'Manchester' });
  assert.deepEqual(res.map((t) => t.name), ['Amara Okafor', 'Jay Patel']);
  assert.equal(res[1].away, true); ok('brand search: local talent first, travelling talent after');
  res = await call(rivet, 'search_talent', { category: 'UGC creator' });
  assert.deepEqual(res.map((t) => t.name), ['Amara Okafor']); assert.deepEqual(res[0].roles, ['Model', 'UGC creator']);
  ok('searching one role finds everyone who does it, alongside their other roles');
  res = await call(rivet, 'search_talent', { category: 'Model', specs: { sizing: 'womenswear', height_min: 175, dress: [6, 8, 10] } });
  assert.deepEqual(res.map((t) => t.name), ['Amara Okafor']); assert.equal(res[0].stats.dress_uk, 8);
  res = await call(rivet, 'search_talent', { category: 'Model', specs: { height_min: 180 } });
  assert.deepEqual(res.map((t) => t.name), ['Jay Patel']);
  res = await call(rivet, 'search_talent', { category: 'Model', specs: { sizing: 'menswear', suit: ['38R'] } });
  assert.equal(res.length, 0); ok('brands filter models by sizing, height range and sizes');
  await fails(call(amara, 'search_talent', {}), /not allowed/i); ok('talent can\'t search other talent');

  const briefId = await call(rivet, 'create_brief', { title: 'Drop 4 lookbook', category: 'Model', city: 'Manchester', shoot_date: today(10), days: 1, day_rate: 240, travel: 'local', description: 'Studio, streetwear' });
  let brief = await call(rivet, 'brief_detail', briefId);
  assert.deepEqual(brief.ranked.map((t) => t.name), ['Amara Okafor']); ok('ranking respects "local talent only"');
  await fails(call(rivet, 'create_brief', { title: 'x', category: 'Model', city: 'Manchester', shoot_date: today(10), day_rate: 200, specs: { height_min: 190, height_max: 170 } }), /lowest height/);
  const specBrief = await call(rivet, 'create_brief', { title: 'Denim campaign', category: 'Model', city: 'Manchester', shoot_date: today(12), day_rate: 300, travel: 'covered',
    specs: { sizing: 'womenswear', height_min: 172, height_max: 183, dress: [8, 10], shoe_min: 5, shoe_max: 7, hair: [], eyes: '' } });
  brief = await call(rivet, 'brief_detail', specBrief);
  assert.deepEqual(brief.specs, { sizing: 'womenswear', height_min: 172, height_max: 183, dress: [8, 10], shoe_min: 5, shoe_max: 7 });
  assert.deepEqual(brief.ranked.map((t) => t.name), ['Amara Okafor']);
  const specBrief2 = await call(rivet, 'create_brief', { title: 'Tall', category: 'Model', city: 'Manchester', shoot_date: today(12), day_rate: 300, travel: 'covered', specs: { height_min: 180, hair: ['Blonde'] } });
  assert.equal((await call(rivet, 'brief_detail', specBrief2)).ranked.length, 0);
  ok('briefs store the model details a brand needs, and ranking only shows people who fit');
  const ugcBrief = await call(rivet, 'create_brief', { title: 'Skincare UGC', category: 'UGC creator', city: 'Manchester', shoot_date: today(11), days: 1, day_rate: 200, travel: 'covered', description: '3 videos' });
  assert.deepEqual((await call(rivet, 'brief_detail', ugcBrief)).ranked.map((t) => t.name), ['Amara Okafor']);
  ok('a brief for one role ranks only people who do that role');
  await as(rivet, (q) => q("update briefs set travel = 'covered'"))
    .then(() => assert.fail('direct table write should be blocked'), (e) => assert.match(e.message, /permission denied/));
  ok('brands can\'t write to tables directly');
  await fails(call(amara, 'brief_detail', briefId), /not allowed/i);
  await fails(as(amara, (q) => q('select * from briefs')), /permission denied/);
  await fails(call(amara, 'my_briefs'), /not allowed/i);
  ok('talent can never see briefs (nothing to apply for)');
  await fails(call(jay, 'create_offer', { talent_id: amara.id, title: 'x', shoot_date: today(5), day_rate: 100, agree: true }), /not allowed/i);
  ok('talent can\'t create offers');

  // --- offer → accept → deposit → wrap → sign off
  const q1 = await call(rivet, 'quote', amara.id, 250, 1, 50);
  assert.equal(q1.fee_rate, 0.10); assert.equal(q1.talent_fee_p, 30000); assert.equal(q1.embr_fee_p, 3000);
  assert.equal(q1.total_p, 33000); assert.equal(q1.deposit_p, 16500); assert.equal(q1.balance_p, 16500);
  ok('first booking: 10% brand fee on top, 50% deposit, talent fee in full');
  await fails(call(rivet, 'create_offer', { talent_id: amara.id, title: 'Drop 4', shoot_date: today(10), day_rate: 250, agree: false }), /agreement/);
  const b1 = await call(rivet, 'create_offer', { talent_id: amara.id, brief_id: briefId, title: 'Drop 4 lookbook', shoot_date: today(10), days: 1, day_rate: 250, usage_fee: 50, usage: 'Instagram and TikTok, 12 months', location: 'Ancoats studio', call_time: '9am', content_agreed: 'Streetwear, no swimwear', agree: true });
  let bk = await call(amara, 'booking_detail', b1);
  assert.equal(bk.status, 'offer'); assert.match(bk.agreement_text, /Embr takes no commission from the Talent/);
  assert.match(bk.agreement_text, /£330/); ok('offer created with the booking agreement snapshot');
  assert.match(bk.agreement_text, /Usage fee for using the photos and video: £50 for Instagram and TikTok, 12 months/); ok('an offer with old one-line usage still reads as before');
  const uo = { talent_id: amara.id, title: 'Usage test', shoot_date: today(40), day_rate: 200, agree: true, day_hours: 10 };
  await fails(call(rivet, 'create_offer', { ...uo, usage_terms: { where: ['billboards'], months: 12, area: 'uk' } }), /isn't available/);
  await fails(call(rivet, 'create_offer', { ...uo, usage_terms: { where: [], months: 12 } }), /Pick where/);
  await fails(call(rivet, 'create_offer', { ...uo, usage_terms: { where: ['social'], months: 121 } }), /1 to 120 months/);
  await fails(call(rivet, 'create_offer', { ...uo, usage_terms: { where: ['social'], months: 0 } }), /1 to 120 months/);
  await fails(call(rivet, 'create_offer', { ...uo, usage_terms: { where: ['social'], months: 'ever' } }), /how long/);
  await fails(call(rivet, 'create_offer', { ...uo, usage_terms: { where: ['social'], months: 12, area: 'mars' } }), /which countries/);
  await fails(call(rivet, 'create_offer', { ...uo, day_hours: 20, usage_terms: { where: ['social'], months: 12 } }), /between 1 and 16/);
  ok('usage options and hours are checked by the database');
  const ub = await call(rivet, 'create_offer', { ...uo, usage_terms: { where: ['paid_social', 'social', 'social'], months: 12, area: 'europe' } });
  const ud = await call(rivet, 'booking_detail', ub);
  assert.deepEqual(ud.usage_terms, { where: ['paid_social', 'social'], months: 12, area: 'europe' });
  assert.equal(ud.usage, 'Paid social ads, Own social posts · 12 months · UK and Europe'); assert.equal(ud.day_hours, 10);
  assert.match(ud.agreement_text, /- Posts on the Client's own social media, such as Instagram and TikTok\. Not paid ads\./);
  assert.match(ud.agreement_text, /For how long: 12 months from the day the first one goes live\. If nothing has gone live 6 months after the shoot, the 12 months start then\./);
  assert.match(ud.agreement_text, /Where: the UK and Europe\./); assert.match(ud.agreement_text, /Up to 10 hours a day, including breaks/);
  assert.match(ud.agreement_text, /nothing used to train AI/); assert.match(ud.agreement_text, /law of England and Wales/);
  ok('structured usage becomes plain sentences in the agreement, with a short summary for every screen');
  await call(rivet, 'withdraw_offer', ub);
  assert.equal(bk.role, 'Model'); assert.match(bk.agreement_text, /booked as: Model/); ok('the role they are booked for is on the offer and the agreement');
  const bUgc = await call(rivet, 'create_offer', { talent_id: amara.id, title: 'UGC test', shoot_date: today(30), day_rate: 200, role: 'UGC creator', agree: true });
  assert.equal((await call(rivet, 'booking_detail', bUgc)).role, 'UGC creator');
  await call(rivet, 'withdraw_offer', bUgc); ok('a brand can book the same person for a different role');
  const bBoth = await call(rivet, 'create_offer', { talent_id: amara.id, title: 'Model and UGC', shoot_date: today(31), day_rate: 300, roles: ['Model', 'UGC creator', 'Plumber', 'Model'], agree: true });
  const dBoth = await call(rivet, 'booking_detail', bBoth);
  assert.deepEqual(dBoth.roles, ['Model', 'UGC creator']); assert.equal(dBoth.role, 'Model');
  assert.match(dBoth.agreement_text, /\(booked as: Model and UGC creator\)/);
  await call(rivet, 'withdraw_offer', bBoth); ok('one booking can cover several of a creative\'s skills, and only skills on their profile');
  const b2d = await call(rivet, 'create_offer', { talent_id: amara.id, title: 'Two days', shoot_date: today(33), days: 2, day_rate: 300, usage_fee: 150, agree: true,
    usage_terms: { where: ['social', 'web', 'email', 'print', 'paid_social'], months: 18, area: 'uk' } });
  const d2d = await call(rivet, 'booking_detail', b2d);
  assert.match(d2d.agreement_text, / to .* \(2 days\)/); assert.equal(d2d.talent_fee_p, 75000);
  assert.match(d2d.agreement_text, /Day rate for the Talent's time \(basic studio fee\): £600 \(2 days at £300\)/);
  assert.match(d2d.agreement_text, /Usage fee for using the photos and video: £150 for /);
  assert.match(d2d.agreement_text, /For how long: 18 months from the day/); assert.doesNotMatch(d2d.agreement_text, /all of it/i);
  for (const w of ['Paid ads on social media', 'website and online shop', 'emails and newsletters', 'in print', 'own social media']) assert.ok(d2d.agreement_text.includes(w), w);
  assert.match((await call(rivet, 'booking_detail', bUgc)).agreement_text, /booked as: UGC creator/);
  await call(rivet, 'withdraw_offer', b2d);
  ok('the agreement shows the date range, a custom usage length, every usage by name, and the day rate and usage fee apart');
  const bu1 = await call(rivet, 'create_brief', { title: 'Five months', category: 'Model', city: 'Manchester', shoot_date: today(20), day_rate: 250, usage_fee: 75,
    usage_terms: { where: ['social', 'web'], months: 5, area: 'uk' } });
  const bud = await call(rivet, 'brief_detail', bu1);
  assert.equal(bud.usage_fee, 75); assert.equal(bud.usage_terms.months, 5); assert.equal(bud.usage, 'Own social posts, Website and shop · 5 months · UK');
  await fails(call(rivet, 'create_brief', { title: 'x', category: 'Model', city: 'Manchester', shoot_date: today(20), day_rate: 250, usage_fee: -5 }), /below £0/);
  await call(rivet, 'close_brief', bu1);
  ok('a brief keeps several usages, any length in months and a usage fee separate from the day rate');
  await fails(call(amara, 'save_phone', '07700 900123', false), /Tick the box/);
  await fails(call(amara, 'save_phone', '12345', true), /doesn't look like a phone number/);
  await fails(call(rivet, 'save_phone', '07700 900123', true), /not allowed/i);
  assert.equal((await call(amara, 'save_phone', '07700 900123', true)).phone, '+447700900123');
  assert.ok(!JSON.stringify(await call(rivet, 'talent_detail', amara.id)).includes('7700900123'));
  assert.ok(!JSON.stringify(await call(rivet, 'search_talent', {}).catch(() => [])).includes('7700900123'));
  assert.equal((await call(rivet, 'booking_detail', b1)).talent_phone, null);
  ok('talent add a phone number with consent; brands can\'t see it on profiles, the board or an offer');
  await fails(call(jay, 'booking_detail', b1), /not found/); ok('other talent can\'t see the booking');
  brief = await call(rivet, 'brief_detail', briefId);
  assert.equal(brief.ranked[0].offered, true);

  await fails(call(amara, 'respond_offer', b1, true, true, null), /Verify your ID/); ok('unverified talent can\'t accept');
  await call('service', 'svc_identity_result', amara.id, 'vs_0', 'verified', null);
  me = await call(amara, 'me'); assert.equal(me.talent.identity_status, 'review');
  const alert = (await db.query("select text, url from notifications where user_id = $1 order by id desc limit 1", [ops.id])).rows[0];
  assert.match(alert.text, /Confirm 18\+/); assert.equal(alert.url, '/people');
  ok('a passed ID check with no date of birth goes to Embr review, never "under 18", and staff are told where to confirm');
  await fails(call(rivet, 'ops_confirm_age', amara.id), /not allowed/i);
  await call(ops, 'ops_confirm_age', amara.id);
  me = await call(amara, 'me'); assert.equal(me.talent.identity_status, 'verified'); assert.equal(me.talent.verified, true);
  await fails(call(ops, 'ops_confirm_age', amara.id), /isn't waiting/);
  ok('Embr staff can confirm 18+ for an ID check waiting on review, and only then');
  await call('service', 'svc_identity_result', amara.id, 'vs_1', 'verified', '1999-04-02');
  await fails(call(amara, 'respond_offer', b1, true, true, null), /payouts/); ok('talent without payouts can\'t accept');
  await call('service', 'svc_set_stripe_account', amara.id, 'acct_amara');
  await call('service', 'svc_account_updated', 'acct_amara', true);
  await fails(call(amara, 'respond_offer', b1, true, false, null), /agreement/);
  await fails(call(amara, 'respond_offer', b1, true, true, null, null), /Type your full name/);
  await fails(call(amara, 'respond_offer', b1, true, true, null, ' A '), /Type your full name/);
  ok('accepting needs a typed name as the signature');
  bk = await call(amara, 'respond_offer', b1, true, true, null, '  Amara   Okafor ');
  assert.equal(bk.status, 'accepted'); ok('verified talent with payouts accepts and agrees');
  assert.equal(bk.talent_signed_name, 'Amara Okafor'); assert.equal(bk.agreement_version, 'pilot-2026-12-v4');
  const sha = (await db.query("select encode(sha256(convert_to(agreement_text, 'UTF8')), 'hex') h from bookings where id = $1", [b1])).rows[0].h;
  assert.equal(bk.agreement_sha, sha); assert.match(bk.agreement_text, /10\. Signing/);
  assert.doesNotMatch(bk.agreement_text, /Booking through Embr|For 12 months after this booking/); ok('agreement v4 has no 12-month booking clause');
  assert.match(bk.agreement_text, /part of a group booking, the Client may pay its deposit together/);
  assert.match(bk.events.at(-1).text, /signed the booking agreement as “Amara Okafor”/);
  ok('the signature keeps the typed name, the version and a fingerprint of the exact text signed');
  await fails(call(amara, 'svc_deposit_paid', b1, 'pi_1', 'ch_1', 'pm_1'), /permission denied/);
  ok('only the server can mark money as paid');
  assert.equal(await call('service', 'svc_lock', b1, ['accepted']), true);
  assert.equal(await call('service', 'svc_lock', b1, ['accepted']), false); ok('money lock stops double payments');
  assert.equal(await call('service', 'svc_deposit_paid', b1, 'pi_1', 'ch_1', 'pm_1'), true);
  assert.equal(await call('service', 'svc_deposit_paid', b1, 'pi_1', 'ch_1', 'pm_1'), true); ok('deposit webhook is safe to repeat');
  bk = await call(rivet, 'booking_detail', b1); assert.equal(bk.status, 'confirmed');
  assert.equal(bk.talent_phone, '+447700900123'); assert.equal((await call(amara, 'booking_detail', b1)).talent_phone, null);
  ok('once the deposit confirms the booking, the brand sees the talent\'s phone number');
  await fails(call(amara, 'mark_wrapped', b1), /on or after the shoot day/); ok('can\'t wrap before the shoot');
  await db.query('update bookings set shoot_date = current_date where id = $1', [b1]);
  bk = await call(amara, 'mark_wrapped', b1);
  assert.equal(bk.status, 'wrapped'); assert.ok(bk.auto_signoff_at); ok('wrapped starts the 72-hour sign-off clock');
  assert.equal((await as('service', (q) => q('select * from public.svc_due_autosignoff() id'))).length, 0);
  await db.query("update bookings set auto_signoff_at = now() - interval '1 minute' where id = $1", [b1]);
  const due = await as('service', (q) => q('select * from public.svc_due_autosignoff() id'));
  assert.equal(due[0].id, b1); ok('auto sign-off picks it up after 72 hours');
  await call('service', 'svc_completed', b1, 'pi_2', 'ch_2', ['tr_1', 'tr_2'], 30000, 'auto');
  bk = await call(amara, 'booking_detail', b1);
  assert.equal(bk.status, 'completed'); assert.equal(bk.paid_to_talent_p, 30000); ok('completed: talent paid the full £300');
  assert.equal((await call(rivet, 'booking_detail', b1)).talent_phone, '+447700900123');
  await db.query("update bookings set shoot_date = current_date - 30 where id = $1", [b1]);
  assert.equal((await call(rivet, 'booking_detail', b1)).talent_phone, null);
  await db.query('update bookings set shoot_date = current_date where id = $1', [b1]);
  ok('the number stays for 14 days after the shoot, then goes');

  // --- messages and notifications
  await call(rivet, 'send_message', b1, 'Thanks Amara!');
  bk = await call(amara, 'booking_detail', b1);
  assert.equal(bk.messages.at(-1).body, 'Thanks Amara!'); assert.equal(bk.messages.at(-1).from, 'brand');
  const notes = await call(amara, 'notifications');
  assert.ok(notes.length >= 4); ok('messages and notifications work inside a booking');

  // --- flat fee: 10% on every booking, no repeat tiers
  let q2 = await call(rivet, 'quote', amara.id, 250, 1, 0);
  assert.equal(q2.fee_rate, 0.10); assert.equal(q2.fee_label, 'Same on every booking'); ok('2nd booking with the same person: still 10%');
  for (let i = 0; i < 3; i++) {
    const id = await call(rivet, 'create_offer', { talent_id: amara.id, title: 'Repeat ' + i, shoot_date: today(20 + i), day_rate: 250, agree: true });
    await db.query("update bookings set status = 'completed' where id = $1", [id]);
  }
  q2 = await call(rivet, 'quote', amara.id, 250, 1, 0);
  assert.equal(q2.fee_rate, 0.10); assert.equal(q2.embr_fee_p, 2500); ok('5th booking with the same person: still 10%');
  const qj = await call(rivet, 'quote', jay.id, 200, 1, 0);
  assert.equal(qj.fee_rate, 0.10); ok('first booking with someone else is 10% too');

  // --- availability
  const b2 = await call(rivet, 'create_offer', { talent_id: amara.id, title: 'Clash test', shoot_date: today(15), day_rate: 250, agree: true });
  await call(amara, 'respond_offer', b2, true, true, null, 'Amara Okafor');
  await fails(call(rivet, 'create_offer', { talent_id: amara.id, title: 'Clash', shoot_date: today(15), day_rate: 250, agree: true }), /isn't free/);
  ok('can\'t offer a date the talent is already booked');
  await call(amara, 'toggle_off_day', today(16));
  res = await call(rivet, 'search_talent', { date: today(16) });
  assert.ok(!res.some((t) => t.name === 'Amara Okafor')); ok('days marked off hide talent from date searches');

  // --- blocked date ranges (Rates and availability editor)
  me = await call(amara, 'set_off_range', today(60), today(62), true);
  assert.ok([60, 61, 62].every((n) => me.talent.off_days.includes(today(n))));
  res = await call(rivet, 'search_talent', { date: today(61) });
  assert.ok(!res.some((t) => t.name === 'Amara Okafor'));
  await fails(call(rivet, 'create_offer', { talent_id: amara.id, title: 'Blocked', shoot_date: today(59), days: 2, day_rate: 250, agree: true }), /isn't free/);
  ok('talent block a range of dates in one go, and brands can\'t search or offer into it');
  me = await call(amara, 'set_off_range', today(60), today(62), false);
  assert.ok(![60, 61, 62].some((n) => me.talent.off_days.includes(today(n))));
  await fails(call(amara, 'set_off_range', today(-1), today(2), true), /passed/);
  await fails(call(amara, 'set_off_range', today(5), today(3), true), /before the first/);
  await fails(call(amara, 'set_off_range', today(1), today(120), true), /three months/);
  await fails(call(rivet, 'set_off_range', today(60), today(62), true), /not allowed/i);
  ok('freeing a range works; past, back-to-front, over-long and brand requests are refused');

  // --- day-rate packages
  me = await call(amara, 'save_rates', { day_rate: '260', half_rate: '160', full: { hours: '9', includes: 'Hair and make-up time included' }, half: { hours: '4', includes: ' ' } });
  assert.equal(me.talent.day_rate, 260); assert.equal(me.talent.half_rate, 160);
  assert.deepEqual(me.talent.packages, { full: { hours: 9, includes: 'Hair and make-up time included' }, half: { hours: 4 } });
  const seen = await call(rivet, 'talent_detail', amara.id);
  assert.deepEqual(seen.packages, me.talent.packages); assert.equal(seen.half_rate, 160);
  ok('talent set full-day and half-day packages with hours and what\'s included, and brands see them');
  await fails(call(amara, 'save_rates', { day_rate: '200', half_rate: '220' }), /less than your full-day/);
  await fails(call(amara, 'save_rates', { day_rate: '', half_rate: '100' }), /full-day rate/);
  await fails(call(amara, 'save_rates', { day_rate: '200', half_rate: '100', half: { hours: '9' } }), /half day is between 1 and 6/);
  await fails(call(rivet, 'save_rates', { day_rate: '200' }), /not allowed/i);
  me = await call(amara, 'save_rates', { day_rate: '250', half_rate: '' });
  assert.equal(me.talent.half_rate, null); assert.equal(me.talent.packages.half, undefined); assert.equal(me.talent.packages.full.hours, 8);
  me = await call(amara, 'save_rates', { day_rate: '250', half_rate: '150' });
  ok('half days can be turned off; bad rates and hours and brand requests are refused');
  const qh = await call(rivet, 'quote', amara.id, 150, 1, 0);
  assert.equal(qh.session_p, 15000); ok('a half-day package is quoted through the same quote as any offer (rate × 1 day)');
  bk = await call(rivet, 'withdraw_offer', b2); assert.equal(bk.status, 'withdrawn');

  // --- booking links (talent's own enquiries)
  await fails(call(jay, 'create_link', { title: 'x', shoot_date: today(9), day_rate: 200 }), /Verify your ID/);
  ok('unverified talent can\'t make booking links');
  const linkP = { title: 'Café menu shoot', shoot_date: today(12), days: 1, day_rate: 220, note: 'Lovely to hear from you!',
    usage_terms: { where: ['social', 'web'], months: 6, area: 'uk' }, day_hours: 4 };
  await fails(call(amara, 'create_link', linkP), /Type your full name/); ok('a booking link needs the talent\'s typed signature');
  const link = await call(amara, 'create_link', { ...linkP, sign_name: 'Amara Okafor' });
  assert.equal(link.usage, 'Own social posts, Website and shop · 6 months · UK');
  const pub = await call('anon', 'public_link', link.code);
  assert.equal(pub.open, true); assert.equal(pub.fee_rate, 0.10); assert.equal(pub.total_p, 24200);
  ok('anyone with the link sees the terms and the usual 10% price');
  await fails(call(walkin, 'create_profile', 'brand', null, null, null, { name: 'Cafe' }), /invite-only/);
  await call(walkin, 'create_profile', 'brand', null, link.code, null, { name: 'Northern Café', city: 'Manchester' });
  ok('a new brand can join from a booking link without an invite');
  const b3 = await call(walkin, 'accept_link', link.code, true, { location: 'Café, NQ' });
  bk = await call(walkin, 'booking_detail', b3);
  assert.equal(bk.status, 'accepted'); assert.equal(bk.fee_rate, 0.10); assert.equal(bk.via_link, true);
  ok('accepting a link creates an accepted booking at 10%');
  assert.equal(bk.talent_signed_name, 'Amara Okafor'); assert.ok(bk.agreement_sha);
  assert.match(bk.agreement_text, /signed them by typing their full name when they created the booking link/);
  assert.match(bk.agreement_text, /Up to 4 hours a day/); assert.match(bk.agreement_text, /The Client's website and online shop/);
  ok('a link booking carries the talent\'s signature, usage and hours into the agreement');
  await fails(call(rivet, 'accept_link', link.code, true, {}), /used or has expired/); ok('a link books once');

  // --- cancellation and disputes (state side)
  await call('service', 'svc_deposit_paid', b3, 'pi_3', 'ch_3', 'pm_3');
  bk = await call(walkin, 'report_problem', b3, 'Talent did not arrive');
  assert.equal(bk.status, 'disputed'); assert.equal(bk.auto_signoff_at, null); ok('reporting a problem pauses payments');
  const ov = await call(ops, 'ops_overview');
  assert.equal(ov.disputes.length, 1); ok('the problem shows on the Embr admin overview');
  await call('service', 'svc_resolved', b3, ['re_1'], 11550, ['tr_3'], 11000, 'Split agreed');
  bk = await call(ops, 'booking_detail', b3); assert.equal(bk.status, 'completed'); assert.equal(bk.refunded_p, 11550);
  ok('Embr resolves a problem and records the split');

  // --- talent Today: who's looking (counts only) and what's happening on Embr
  const walkinBrand = (await db.query('select id from brands where id = $1', [walkin.id])).rows.length ? walkin : null;
  await db.query('delete from profile_views where talent_id = $1', [amara.id]);
  let pulse;
  await call(rivet, 'talent_detail', amara.id); await call(rivet, 'talent_detail', amara.id);
  assert.equal((await db.query('select count(*)::int n from profile_views where talent_id = $1 and brand_id = $2', [amara.id, rivet.id])).rows[0].n, 1);
  if (walkinBrand) await call(walkin, 'talent_detail', amara.id);
  await call(ops, 'talent_detail', amara.id); await call(amara, 'talent_detail', amara.id);
  pulse = await call(amara, 'talent_pulse');
  assert.equal(pulse.views_7d, walkinBrand ? 2 : 1); assert.equal(pulse.views_total, walkinBrand ? 2 : 1);
  ok('a brand opening a profile counts once a day; staff and the talent themselves are not counted');
  for (const b of [rivet.id, walkin.id]) assert.ok(!JSON.stringify(pulse).includes(b));
  assert.ok(pulse.offers_total >= 1); ok('talent see how many brands looked, saved and made offers, never which brand');
  await db.query('delete from notifications where user_id = $1', [amara.id]);
  if (await call(rivet, 'toggle_shortlist', amara.id) === false) await call(rivet, 'toggle_shortlist', amara.id);
  await call(rivet, 'toggle_shortlist', amara.id); await call(rivet, 'toggle_shortlist', amara.id);
  const saveNotes = (await db.query("select text, email from notifications where user_id = $1", [amara.id])).rows;
  assert.equal(saveNotes.length, 1); assert.equal(saveNotes[0].email, false); assert.doesNotMatch(saveNotes[0].text, /Rivet/);
  ok('a save sends one quiet in-app note a day, with no brand name and no email');
  const ep = await call(amara, 'embr_pulse');
  assert.ok(ep.week.briefs >= 4 && ep.lifetime.briefs >= 4 && ep.lifetime.brands >= 1);
  assert.deepEqual(ep.my_roles.map((r) => r.role), ['Model']);
  assert.ok(!/title|brand_id|"id"|day_rate|Drop 4|Rivet/.test(JSON.stringify(ep)));
  ok('this week on Embr: totals only, no titles, ids, names or rates; a role line needs 2 or more briefs');
  await fails(call(rivet, 'embr_pulse'), /not allowed/i); await fails(call(rivet, 'talent_pulse'), /not allowed/i);
  await fails(as(amara, (q) => q('select * from profile_views')), /permission denied/);
  await fails(as(amara, (q) => q('select * from briefs')), /permission denied/);
  ok('only talent get these totals, and talent still can\'t read briefs or view logs');
  const conf = await call(amara, 'confirm_dates');
  assert.ok(conf); assert.ok((await call(amara, 'talent_pulse')).dates_confirmed_at);
  await fails(call(rivet, 'confirm_dates'), /not allowed/i); ok('talent confirm their free dates in one tap');

  // --- Shoot Thread: one shoot brief, one offer each, talent can ask for a change, only the brand changes an offer
  await fails(call(amara, 'create_shoot', { title: 'x', shoot_date: today(75) }), /not allowed/i);
  ok('talent can\'t create a shoot');
  await fails(call(rivet, 'create_shoot', { title: 'Mood', shoot_date: today(75), moodboard: [jay.id + '/1.jpg'] }), /isn't yours/);
  await fails(call(rivet, 'create_shoot', { title: 'Mood', shoot_date: today(75), board_link: 'javascript:alert(1)' }), /https/);
  ok('a moodboard only takes the brand\'s own uploads and https links');
  const shootId = await call(rivet, 'create_shoot', { title: 'Autumn shoot', shoot_date: today(75), days: 1, location: 'Mayfield Depot', call_time: '8am',
    brief: 'Warm tones, knitwear', moodboard: [rivet.id + '/mood-1.jpg'], board_link: 'https://example.com/board', usage_terms: { where: ['social'], months: 12, area: 'uk' }, day_hours: 8 });
  await fails(call(amara, 'shoot_offer', shootId, { talent_id: amara.id, day_rate: 250, agree: true }), /not allowed/i);
  const so1 = await call(rivet, 'shoot_offer', shootId, { talent_id: amara.id, day_rate: 250, role: 'Model', title: 'ignored', location: 'ignored', agree: true });
  const so2 = await call(rivet, 'shoot_offer', shootId, { talent_id: jay.id, day_rate: 200, agree: true });
  const sb1 = await call(rivet, 'booking_detail', so1);
  assert.equal(sb1.title, 'Autumn shoot'); assert.equal(sb1.location, 'Mayfield Depot'); assert.equal(sb1.call_time, '8am'); assert.equal(sb1.usage, 'Own social posts · 12 months · UK');
  assert.equal(sb1.day_hours, 8); assert.deepEqual(sb1.usage_terms, { where: ['social'], months: 12, area: 'uk' });
  ok('every offer in a shoot takes the shared title, date, place, call time and usage from the shoot');
  let sd = await call(rivet, 'shoot_detail', shootId);
  assert.equal(sd.people.length, 2); assert.equal(sd.moodboard[0], rivet.id + '/mood-1.jpg'); assert.equal(sd.free_cancel_days, 3);
  await fails(call(walkin, 'shoot_detail', shootId), /not found/); await fails(call(amara, 'shoot_detail', shootId), /not allowed/i);
  ok('only the brand that made the shoot sees the whole thread');
  const seenBy = await call(amara, "booking_shoot", so1);
  assert.equal(seenBy.shoot.brief, 'Warm tones, knitwear');
  assert.ok(!JSON.stringify(seenBy).includes("Jay") && !JSON.stringify(seenBy).includes('20000'));
  await fails(call(jay, 'booking_shoot', so1), /not found/);
  ok('each creative sees the shoot brief on their own booking, never the others on it or their rates');
  await fails(call(amara, 'ask_change', so1, {}), /Say what/);
  await fails(call(jay, 'ask_change', so1, { day_rate: 300 }), /not found/);
  await fails(call(rivet, 'ask_change', so1, { day_rate: 300 }), /not allowed/i);
  await call(amara, 'ask_change', so1, { day_rate: 280, note: 'Knitwear needs a fitting first' });
  await fails(call(amara, 'ask_change', so1, { day_rate: 290 }), /already asked/);
  ok('the booked talent can ask once for a change to an unanswered offer; nobody else can');
  sd = await call(rivet, 'shoot_detail', shootId);
  const ch = sd.people.find((p) => p.id === so1).changes[0];
  assert.equal(ch.status, 'open'); assert.equal(ch.day_rate, 280); assert.equal(ch.was_day_rate, 250);
  await fails(call(amara, 'answer_change', ch.id, true), /not allowed/i);
  await fails(call(walkin, 'answer_change', ch.id, true), /not found/);
  sd = await call(rivet, 'answer_change', ch.id, true);
  const up = await call(rivet, 'booking_detail', so1);
  assert.equal(up.day_rate, 280); assert.equal(up.talent_fee_p, 28000); assert.equal(up.status, 'offer');
  const qUp = await call(rivet, 'quote', amara.id, 280, 1, 0);
  assert.equal(up.total_p, qUp.total_p); assert.equal(up.deposit_p, qUp.deposit_p);
  assert.match(up.agreement_text, /£280/); assert.match(up.agreement_text, /booked as: Model/);
  assert.equal(sd.people.find((p) => p.id === so1).changes[0].status, 'accepted');
  ok('accepting a change re-prices the offer with the same fee rules and rewrites its agreement; it stays an offer for the talent to answer');
  await fails(call(rivet, 'answer_change', ch.id, false), /already been answered/);
  await call(amara, 'ask_change', so1, { note: 'Could call time be 9am?' });
  const ch2 = (await call(rivet, 'shoot_detail', shootId)).people.find((p) => p.id === so1).changes[1];
  await call(rivet, 'answer_change', ch2.id, false);
  assert.equal((await call(rivet, 'booking_detail', so1)).day_rate, 280);
  ok('declining a change keeps the offer as it is');
  const twoDay = await call(rivet, 'create_shoot', { title: 'Two-day shoot', shoot_date: today(90), days: 2, usage_terms: { where: ['social', 'web'], months: 18, area: 'uk' } });
  await fails(call(rivet, 'shoot_offer', twoDay, { talent_id: jay.id, day_rate: 200, start_day: 1, days: 2, agree: true }), /inside the shoot/);
  await fails(call(rivet, 'shoot_offer', twoDay, { talent_id: jay.id, day_rate: 200, usage_fee: -1, agree: true }), /below £0/);
  const day2 = await call(rivet, 'shoot_offer', twoDay, { talent_id: jay.id, day_rate: 200, usage_fee: 120, start_day: 1, days: 1, roles: ['Photographer'], agree: true });
  const both = await call(rivet, 'shoot_offer', twoDay, { talent_id: amara.id, day_rate: 250, agree: true, roles: ['Model', 'UGC creator'] });
  const dd2 = await call(rivet, 'booking_detail', day2), db2 = await call(rivet, 'booking_detail', both);
  assert.equal(dd2.shoot_date, today(91)); assert.equal(dd2.days, 1); assert.equal(dd2.usage_fee, 120); assert.equal(dd2.talent_fee_p, 32000);
  assert.equal(db2.shoot_date, today(90)); assert.equal(db2.days, 2); assert.deepEqual(db2.roles, ['Model', 'UGC creator']);
  assert.match(db2.usage, /18 months/);
  const sd2 = await call(rivet, 'shoot_detail', twoDay);
  assert.equal(sd2.people.find((p) => p.id === day2).usage_fee, 120); assert.equal(sd2.people.find((p) => p.id === day2).phone, null);
  await call(rivet, 'withdraw_offer', day2); await call(rivet, 'withdraw_offer', both);
  ok('on a two-day shoot each person can be booked for one day or both, with their own usage fee and several skills');
  await call('service', 'svc_identity_result', jay.id, 'vs_j', 'verified', '1997-01-01');
  await db.query('update talents set payouts_enabled = true, age_verified = true where id = $1', [jay.id]);
  await call(jay, 'respond_offer', so2, true, true, null, 'Jay Patel');
  await fails(call(jay, 'ask_change', so2, { day_rate: 250 }), /before you answer/);
  ok('no changes once the offer is answered, so nothing changes after money can move');
  const n = await call(rivet, 'shoot_message_all', shootId, 'Call sheet attached: parking at the back');
  assert.equal(n, 2);
  assert.equal((await call(jay, 'booking_detail', so2)).messages.at(-1).body, 'Call sheet attached: parking at the back');
  assert.ok(!(await call(jay, 'booking_detail', so2)).messages.some((m) => /fitting/.test(m.body)));
  ok('"message everyone" posts into each creative\'s own booking');
  const ms = await call(rivet, 'my_shoots');
  const autumn = ms.find((x) => x.title === 'Autumn shoot'); assert.ok(autumn); assert.equal(autumn.to_pay, 1);
  sd = await call(rivet, 'update_shoot', shootId, { brief: 'Warm tones, chunky knitwear', moodboard: [rivet.id + '/mood-1.jpg', rivet.id + '/mood-2.jpg'] });
  assert.equal(sd.moodboard.length, 2); assert.equal((await call(rivet, 'booking_detail', so1)).call_time, '8am');
  ok('the brand can update the moodboard and brief; the agreed date, place and call time stay as agreed');
  await fails(as(amara, (q) => q('select * from shoots')), /permission denied/);
  await fails(as(rivet, (q) => q('select * from offer_changes')), /permission denied/);
  ok('shoots and change requests are only reachable through the functions');
  await call(rivet, 'withdraw_offer', so1); await call(rivet, 'withdraw_offer', so2);

  // --- brand snag list 2: several roles per brief, day-rate ranges, editing, gender, options, link rate, 48 hours
  const notesOf = async (u) => (await db.query('select text from notifications where user_id = $1 order by created_at desc, id desc', [u.id])).rows.map((r) => r.text);
  const mr = await call(rivet, 'create_brief', { title: 'Spring campaign', city: 'Manchester', shoot_date: today(40), days: 2, usage_terms: { where: ['social'], months: 6, area: 'uk' },
    roles: [{ category: 'Model', spots: 1, days: 1, rate_min: 200, rate_max: 300, usage_fee: 1000, travel: 'covered' },
            { category: 'UGC creator', spots: 1, days: 2, rate_min: 100, rate_max: 150, usage_fee: 0, travel: 'local' },
            { category: 'Nail technician', spots: 1, days: 2, rate_min: 100, rate_max: 200, travel: 'local' }] });
  let mb = await call(rivet, 'brief_detail', mr);
  assert.equal(mb.roles.length, 3); assert.deepEqual(mb.roles.map((r) => r.category), ['Model', 'UGC creator', 'Nail technician']);
  assert.equal(mb.roles[0].rate_min, 200); assert.equal(mb.roles[0].rate_max, 300); assert.equal(mb.roles[0].usage_fee, 1000); assert.equal(mb.roles[1].days, 2);
  ok('a brief holds several roles, each with its own head count, days, day-rate range, usage fee and travel');
  const amaraM = mb.roles[0].ranked.find((t) => t.name === 'Amara Okafor'); assert.equal(amaraM.in_range, true);
  const amaraU = mb.roles[1].ranked.find((t) => t.name === 'Amara Okafor'); assert.equal(amaraU.in_range, false);
  ok('people outside a role\'s day-rate range still show, marked out of range');
  await fails(call(rivet, 'create_brief', { title: 'x', city: 'Manchester', shoot_date: today(40), roles: [{ category: 'Model', rate_min: 300, rate_max: 200 }] }), /below the bottom/);
  await fails(call(rivet, 'create_brief', { title: 'x', city: 'Manchester', shoot_date: today(40), roles: [{ category: 'Juggler', rate_min: 100, rate_max: 200 }] }), /who you're looking for/);
  ok('a range with its top below its bottom, or an unknown role, is refused');
  await call(rivet, 'update_brief', mr, { title: 'Spring campaign v2', city: 'Manchester', shoot_date: today(40), days: 2, only_in_range: true, usage_terms: { where: ['social'], months: 6, area: 'uk' },
    roles: [{ id: mb.roles[0].id, category: 'Model', spots: 1, days: 1, rate_min: 200, rate_max: 300, usage_fee: 1000, travel: 'covered' },
            { id: mb.roles[1].id, category: 'UGC creator', spots: 1, days: 2, rate_min: 100, rate_max: 150, travel: 'local' }] });
  mb = await call(rivet, 'brief_detail', mr);
  assert.equal(mb.title, 'Spring campaign v2'); assert.equal(mb.roles.length, 2); assert.equal(mb.only_in_range, true);
  assert.ok(!mb.roles[1].ranked.some((t) => t.name === 'Amara Okafor'));
  assert.ok(mb.roles[0].ranked.some((t) => t.name === 'Amara Okafor'));
  ok('a posted brief can be edited (roles kept, added or removed), and "only within range" hides people outside it');
  await fails(call(amara, 'update_brief', mr, { title: 'x', shoot_date: today(40), roles: [{ category: 'Model', rate_min: 1, rate_max: 2 }] }), /not allowed/i);

  await call(amara, 'save_gender', 'woman');
  await fails(call(amara, 'save_gender', 'robot'), /Pick one/);
  assert.equal((await call(rivet, 'talent_detail', amara.id)).gender, 'woman');
  const gb = await call(rivet, 'create_brief', { title: 'Menswear', city: 'Manchester', shoot_date: today(41), roles: [{ category: 'Model', rate_min: 5, rate_max: 900, travel: 'covered', gender: 'man' }] });
  let gr = (await call(rivet, 'brief_detail', gb)).roles[0].ranked;
  assert.ok(!gr.some((t) => t.name === 'Amara Okafor')); assert.equal(gr.find((t) => t.name === 'Jay Patel')?.gender_unstated, true);
  const ga = await call(rivet, 'create_brief', { title: 'Any', city: 'Manchester', shoot_date: today(41), roles: [{ category: 'Model', rate_min: 5, rate_max: 900, travel: 'covered' }] });
  assert.ok((await call(rivet, 'brief_detail', ga)).roles[0].ranked.some((t) => t.name === 'Amara Okafor'));
  ok('optional gender: a brief casting men leaves out women, keeps people who didn\'t say (after matches), and "any" shows everyone');

  // --- no separate availability check (Decision (Luke, 2026-12-02)): a brief's matches only hold people free on
  // its dates, because talent block out the days they can't do. Brands go straight from the matches to an offer.
  {
    const gaRanked = (await call(rivet, 'brief_detail', ga)).roles[0].ranked;
    assert.ok(gaRanked.some((t) => t.id === amara.id));
    assert.ok(gaRanked.every((t) => !('check' in t)));
    await call(amara, 'toggle_off_day', today(41));
    assert.ok(!(await call(rivet, 'brief_detail', ga)).roles[0].ranked.some((t) => t.id === amara.id));
    await call(amara, 'toggle_off_day', today(41));
    assert.ok((await call(rivet, 'brief_detail', ga)).roles[0].ranked.some((t) => t.id === amara.id));
    ok('a brief\'s matches leave out anyone who has blocked out its date, and bring them back when they free it');
    for (const [fn, args] of [['check_availability', [ga, [amara.id], null]], ['my_checks', []], ['brief_checks', [ga]]]) {
      await fails(call(fn === 'my_checks' ? amara : rivet, fn, ...args), /does not exist|could not find/i);
    }
    await fails(as(rivet, (q) => q('select * from availability_checks')), /does not exist/);
    ok('the availability check functions and table are gone');
  }

  // options
  const ob1 = await call(rivet, 'create_brief', { title: 'Options test', city: 'Manchester', shoot_date: today(45), days: 1,
    roles: [{ category: 'Model', spots: 1, days: 1, rate_min: 100, rate_max: 900, travel: 'covered' }] });
  const role1 = (await call(rivet, 'brief_detail', ob1)).roles[0].id;
  await call(rivet, 'option_add', role1, amara.id);
  let od = await call(rivet, 'option_add', role1, jay.id);
  let opts = od.roles[0].options;
  assert.deepEqual(opts.map((o) => [o.rank, o.talent.name, o.status]), [[1, 'Amara Okafor', 'held'], [2, 'Jay Patel', 'held']]);
  await fails(call(rivet, 'option_add', role1, jay.id), /already on your list/);
  ok('a brand options people for a role in order (1st, 2nd)');
  const mo = await call(amara, 'my_options');
  assert.equal(mo.length, 1); assert.ok(mo[0].brand); assert.equal(mo[0].role, 'Model');
  assert.equal(mo[0].rank, undefined); assert.equal(mo[0].title, undefined); assert.equal(mo[0].day_rate, undefined);
  assert.match((await notesOf(amara))[0], /has optioned you for model work/); assert.doesNotMatch((await notesOf(amara))[0], /option (1|2|number)|first|second/i);
  ok('talent see "optioned" with brand, role and dates, never their number, the brief or the rate');
  await fails(as(amara, (q) => q('select * from brief_options')), /permission denied/);
  await fails(call(amara, 'option_add', role1, amara.id), /not allowed/i);
  ok('talent can\'t read the options list or add options');
  od = await call(rivet, 'option_up', opts[1].id);
  assert.deepEqual(od.roles[0].options.map((o) => o.talent.name), ['Jay Patel', 'Amara Okafor']);
  od = await call(rivet, 'option_up', od.roles[0].options[1].id);
  opts = od.roles[0].options; assert.equal(opts[0].talent.name, 'Amara Okafor'); ok('the brand can reorder its options');

  const offerP = { title: 'Options test', shoot_date: today(45), days: 1, day_rate: 250, usage_terms: { where: ['social'], months: 6, area: 'uk' }, agree: true };
  const ob1k = await call(rivet, 'option_offer', opts[0].id, offerP, 24);
  od = await call(rivet, 'brief_detail', ob1);
  assert.equal(od.roles[0].options[0].status, 'offered'); assert.equal(od.roles[0].options[0].lapsed, false);
  assert.equal((await call(amara, 'my_options')).length, 0); assert.equal((await call(jay, 'my_options')).length, 1);
  ok('the offer goes to option 1; option 2 stays "optioned"');
  await db.query("update brief_options set respond_by = now() - interval '1 minute' where id = $1", [opts[0].id]);
  assert.equal(await call('service', 'svc_option_nudge'), 1); assert.equal(await call('service', 'svc_option_nudge'), 0);
  assert.match((await notesOf(rivet))[0], /hasn't answered your offer .* in time\. Move to your next option, Jay Patel\?/);
  od = await call(rivet, 'brief_detail', ob1); assert.equal(od.roles[0].options[0].lapsed, true);
  assert.equal((await call(rivet, 'my_briefs')).find((b) => b.id === ob1).needs_you, 1);
  ok('when option 1 doesn\'t answer in time, Embr asks the brand (once) whether to move to option 2');
  await fails(call('anon', 'svc_option_nudge'), /permission denied/);
  od = await call(rivet, 'option_pass', opts[0].id);
  assert.equal((await call(rivet, 'booking_detail', ob1k)).status, 'withdrawn');
  assert.deepEqual(od.roles[0].options.map((o) => o.talent.name), ['Jay Patel']);
  ok('moving on withdraws the unanswered offer');
  const jayOpt = od.roles[0].options[0].id;
  const ob1j = await call(rivet, 'option_offer', jayOpt, offerP, 12);
  await call(jay, 'respond_offer', ob1j, false, false, 'Away that week');
  od = await call(rivet, 'brief_detail', ob1);
  assert.equal(od.roles[0].options[0].status, 'declined');
  assert.ok((await notesOf(rivet)).slice(0, 2).some((t) => /^You have no more options for model on “Options test”/.test(t)));
  ok('a declined offer marks the option and tells the brand there are no more options');

  // booking option 1 releases the rest
  const ob2 = await call(rivet, 'create_brief', { title: 'Release test', city: 'Manchester', shoot_date: today(46), roles: [{ category: 'Model', rate_min: 100, rate_max: 900, travel: 'covered' }] });
  const role2 = (await call(rivet, 'brief_detail', ob2)).roles[0].id;
  await call(rivet, 'option_add', role2, amara.id);
  od = await call(rivet, 'option_add', role2, jay.id);
  const ob2k = await call(rivet, 'option_offer', od.roles[0].options[0].id, { ...offerP, title: 'Release test', shoot_date: today(46) });
  await call(amara, 'respond_offer', ob2k, true, true, null, 'Amara Okafor');
  assert.equal((await call(jay, 'my_options')).length, 1);
  await call('service', 'svc_deposit_paid', ob2k, 'pi_o2', 'ch_o2', 'pm_o2');
  od = await call(rivet, 'brief_detail', ob2);
  assert.equal(od.roles[0].options[0].status, 'booked'); assert.equal(od.roles[0].options.length, 1);
  assert.equal((await call(jay, 'my_options')).length, 0);
  assert.match((await notesOf(jay))[0], /has released your option for model work .* Your dates are free again\./);
  ok('once the role is booked, everyone still optioned is released and told their dates are free');

  const ob3 = await call(rivet, 'create_brief', { title: 'Unavailable test', city: 'Manchester', shoot_date: today(47), roles: [{ category: 'Model', rate_min: 100, rate_max: 900, travel: 'covered' }] });
  od = await call(rivet, 'option_add', (await call(rivet, 'brief_detail', ob3)).roles[0].id, jay.id);
  const myo = await call(jay, 'my_options');
  await fails(call(amara, 'option_unavailable', myo[0].id), /not found/);
  assert.equal((await call(jay, 'option_unavailable', myo[0].id)).length, 0);
  assert.match((await notesOf(rivet))[0], /Jay can't do “Unavailable test” and has come off your options/);
  od = await call(rivet, 'option_add', (await call(rivet, 'brief_detail', ob3)).roles[0].id, jay.id);
  await call(rivet, 'close_brief', ob3);
  assert.equal((await call(jay, 'my_options')).length, 0);
  ok('talent can say they can\'t do held dates, and closing a brief releases everyone held');

  // booking links cost the brand the same flat 10%, whoever they are
  const link2 = await call(amara, 'create_link', { ...linkP, title: 'Second link', shoot_date: today(50), sign_name: 'Amara Okafor' });
  assert.equal((await call('anon', 'public_link', link2.code)).fee_rate, 0.10);
  assert.equal((await call(rivet, 'public_link', link2.code)).fee_rate, 0.10);
  const fresh = await user('new@brand.test');
  await call(fresh, 'create_profile', 'brand', null, link2.code, null, { name: 'Fresh Brand', city: 'Manchester' });
  assert.equal((await call(fresh, 'public_link', link2.code)).fee_rate, 0.10);
  const b4 = await call(fresh, 'accept_link', link2.code, true, {});
  assert.equal((await call(fresh, 'booking_detail', b4)).fee_rate, 0.10);
  ok('booking links are 10% for new and existing brands alike');

  // founding pilot brands: no Embr fee on their first booking, then the usual 10%
  await db.query('update settings set founding_open = true');
  const link3 = await call(amara, 'create_link', { ...linkP, title: 'Founding link', shoot_date: today(52), sign_name: 'Amara Okafor' });
  const fb = await user('founding@brand.test');
  await call(fb, 'create_profile', 'brand', null, link3.code, null, { name: 'Founding Brand', city: 'Manchester' });
  let fme = await call(fb, 'me');
  assert.equal(fme.brand.founding, true); assert.equal(fme.brand.first_booking_free, true);
  let fq = await call(fb, 'quote', amara.id, 250, 1, 0);
  assert.equal(fq.fee_rate, 0); assert.equal(fq.embr_fee_p, 0); assert.equal(fq.total_p, 25000);
  assert.equal(fq.fee_label, "No fee on a founding brand's first booking");
  assert.equal((await call(fb, 'public_link', link3.code)).fee_rate, 0);
  assert.equal((await call('anon', 'public_link', link3.code)).fee_rate, 0.10);
  ok('a founding brand sees no Embr fee on its first booking; anyone else sees 10%');
  const fo = await call(fb, 'create_offer', { talent_id: amara.id, title: 'Founding offer', shoot_date: today(53), day_rate: 250, agree: true });
  assert.equal((await call(fb, 'quote', jay.id, 200, 1, 0)).fee_rate, 0.10);
  await call(amara, 'respond_offer', fo, false, false, 'Not that day');
  assert.equal((await call(fb, 'quote', amara.id, 250, 1, 0)).fee_rate, 0);
  ok('while the first offer is out, the next is 10%; if it is declined, the next booking is still fee-free');
  const fbk = await call(fb, 'accept_link', link3.code, true, {});
  bk = await call(fb, 'booking_detail', fbk);
  assert.equal(bk.fee_rate, 0); assert.equal(bk.embr_fee_p, 0); assert.equal(bk.total_p, 24200 - 2200);
  assert.match(bk.agreement_text, /Embr booking fee, paid by the Client: £0 \(0\.0%, no fee on a founding brand's first booking\)/);
  fme = await call(fb, 'me'); assert.equal(fme.brand.first_booking_free, false);
  assert.equal((await call(fb, 'quote', amara.id, 250, 1, 0)).fee_rate, 0.10);
  ok('the fee-free first booking is used once; the agreement says so; after it, every booking is 10%');
  await db.query('update settings set founding_open = false');
  const late = await user('late@brand.test');
  const link4 = await call(amara, 'create_link', { ...linkP, title: 'Late link', shoot_date: today(54), sign_name: 'Amara Okafor' });
  await call(late, 'create_profile', 'brand', null, link4.code, null, { name: 'Late Brand', city: 'Manchester' });
  assert.equal((await call(late, 'me')).brand.founding, false);
  assert.equal((await call(late, 'quote', amara.id, 250, 1, 0)).fee_rate, 0.10);
  ok('once founding places close, new brands pay 10% from their first booking');

  // 48-hour cancellation (draft)
  const st = (await db.query('select free_cancel_hours, free_cancel_days from settings')).rows[0];
  assert.deepEqual(st, { free_cancel_hours: 48, free_cancel_days: 3 });
  const b4d = await call(fresh, 'booking_detail', b4);
  assert.match(b4d.agreement_text, /cancels at least 48 hours before the shoot day begins \(by 11:59pm UK time on /);
  assert.equal(b4d.free_cancel_until, today(47));
  ok('free cancellation ends 48 hours before the shoot day begins, in the agreement and on the booking');

  // --- public Book-me page
  const bm = await call('anon', 'public_talent', 'AMARA');
  assert.equal(bm.name, 'Amara Okafor'); assert.equal(bm.off_days, undefined); ok('public Book-me page by handle');
  assert.equal(await call('anon', 'public_talent', 'nobody'), null);
  await fails(call('anon', 'me'), /permission denied/); ok('signed-out visitors can only see public pages');

  // --- brand snag list 3: logo, and the group deposit helpers are server-only
  await fails(call(rivet, 'save_brand', { logo: amara.id + '/logo-x.jpg' }), /isn't one you uploaded/);
  const withLogo = await call(rivet, 'save_brand', { logo: rivet.id + '/logo-1.jpg' });
  assert.equal(withLogo.brand.logo, rivet.id + '/logo-1.jpg');
  const amaraRows = await call(amara, 'my_bookings');
  assert.ok(amaraRows.some((r) => r.brand.logo === rivet.id + '/logo-1.jpg')); assert.ok('shoot_id' in amaraRows[0]);
  assert.equal((await call(rivet, 'save_brand', { logo: '' })).brand.logo, null);
  ok('brands set a logo from their own folder only, and talent see it on their bookings');
  await fails(call(rivet, 'svc_shoot_deposits_due', '00000000-0000-0000-0000-000000000000', rivet.id), /permission denied/);
  await fails(call(rivet, 'svc_set_shoot_checkout', 'cs_x', []), /permission denied/);
  ok('only the server can see or set group deposit payments');

  // --- optional: offers lapse after the reply window (settings.offer_reply_hours, 48 by default)
  {
    const P = (d) => ({ talent_id: amara.id, title: 'Reply window ' + d, shoot_date: today(d), days: 1, day_rate: 200, usage_terms: { where: ['social'], months: 6, area: 'uk' }, agree: true });
    assert.equal((await call(rivet, 'me')).settings.offer_reply_hours, 48);
    const e1 = await call(rivet, 'create_offer', P(120));
    const hrs = async (id) => +(await db.query('select extract(epoch from reply_by - now()) / 3600 h from bookings where id = $1', [id])).rows[0].h;
    assert.ok(Math.abs(await hrs(e1) - 48) < 0.1, 'a new offer has 48 hours');
    const d1 = await call(amara, 'booking_detail', e1);
    assert.ok(Math.abs((new Date(d1.reply_by) - Date.now()) / 3.6e6 - 48) < 0.1); ok('a new offer gets a 48-hour reply window, from the one setting');
    // the brand changes the terms: the clock restarts
    await db.query("update bookings set reply_by = now() + interval '2 hours' where id = $1", [e1]);
    await db.query('update bookings set day_rate = 210 where id = $1', [e1]);
    assert.ok(Math.abs(await hrs(e1) - 48) < 0.1);
    await db.query("update bookings set reply_by = now() + interval '2 hours' where id = $1", [e1]);
    await db.query("update bookings set location = 'Studio B' where id = $1", [e1]);
    assert.ok(Math.abs(await hrs(e1) - 2) < 0.1); ok('changing the money, date or usage restarts the reply window; other edits don\'t');
    // time runs out: talent can't accept, and opening the booking lapses it
    await db.query("update bookings set reply_by = now() - interval '1 minute' where id = $1", [e1]);
    await fails(call(amara, 'respond_offer', e1, true, true, null, 'Amara Okafor'), /lapsed/);
    const lapsed = await call(rivet, 'booking_detail', e1);
    assert.equal(lapsed.status, 'withdrawn'); assert.equal(lapsed.reply_by, null);
    assert.match(lapsed.cancel_reason || '', /Not accepted within 48 hours/);
    assert.match((await notesOf(rivet))[0], /Amara didn't reply to “Reply window 120” in time, so the offer has lapsed\. Nothing was charged\./);
    assert.match((await notesOf(amara))[0], /offer for “Reply window 120” has lapsed/);
    ok('an offer not accepted in time can\'t be accepted, lapses to withdrawn, and both sides are told');
    // the 15-minute job lapses the rest; only the server can run it
    const e2 = await call(rivet, 'create_offer', P(121));
    await db.query("update bookings set reply_by = now() - interval '1 minute' where id = $1", [e2]);
    await fails(call(rivet, 'svc_expire_offers'), /permission denied/);
    assert.equal((await db.query('select public.svc_expire_offers() n')).rows[0].n, 1);
    assert.equal((await db.query('select status from bookings where id = $1', [e2])).rows[0].status, 'withdrawn');
    ok('svc_expire_offers lapses overdue offers and is server-only');
    // option offers keep their own respond_by, so they never lapse here
    const opt = (await db.query("select count(*)::int n from bookings b join brief_options o on o.booking_id = b.id where b.reply_by is not null")).rows[0].n;
    assert.equal(opt, 0);
    assert.ok((await db.query('select count(*)::int n from brief_options where booking_id is not null')).rows[0].n > 0, 'there are option offers to check');
    ok('offers sent to an option from a brief have no reply window of their own');
    // the setting changes the window
    await db.query('update settings set offer_reply_hours = 24 where id = 1');
    const e3 = await call(rivet, 'create_offer', P(122));
    assert.ok(Math.abs(await hrs(e3) - 24) < 0.1);
    await db.query('update settings set offer_reply_hours = 48 where id = 1');
    await call(rivet, 'withdraw_offer', e3).catch(() => db.query("update bookings set status = 'withdrawn' where id = $1", [e3]));
    ok('the reply window follows settings.offer_reply_hours');
  }

  // --- private star reviews (Decision (Luke, 2026-12-02): brands rate after sign-off; talent never see stars;
  // ratings only feed ranking)
  {
    const done = (await db.query("select id, brand_id from bookings where talent_id = $1 and status = 'completed' order by created_at", [amara.id])).rows;
    const rivetDone = done.filter((x) => x.brand_id === rivet.id).map((x) => x.id);
    const walkinDone = done.filter((x) => x.brand_id === walkin.id).map((x) => x.id);
    assert.ok(rivetDone.length >= 3 && walkinDone.length >= 1, 'completed bookings to rate');
    const open = await call(rivet, 'create_offer', { talent_id: amara.id, title: 'Not done yet', shoot_date: today(140), day_rate: 250, agree: true });

    // the ranking fixture: Amara and Jay tie on everything before portfolio depth, with equal depth, so the
    // earlier sign-up (Amara) comes first. Restored at the end of this block.
    const keep = (await db.query('select id, city, day_rate, age_verified, gender from talents where id = any($1)', [[amara.id, jay.id]])).rows;
    const ka = keep.find((x) => x.id === amara.id);
    await db.query('update talents set city = $2, day_rate = $3, age_verified = $4, gender = $5 where id = $1', [jay.id, ka.city, ka.day_rate, ka.age_verified, ka.gender]);
    const depth = async (id) => +(await db.query("select (select count(*) from talent_photos where talent_id = $1 and role = 'Model') + (select count(*) from talent_links where talent_id = $1 and role = 'Model') n", [id])).rows[0].n;
    const gap = (await depth(amara.id)) - (await depth(jay.id));
    const pad = gap > 0 ? jay.id : amara.id;
    for (let i = 0; i < Math.abs(gap); i++) await db.query("insert into talent_links (talent_id, role, url) values ($1, 'Model', 'https://example.com/pad')", [pad]);
    assert.equal(await depth(amara.id), await depth(jay.id));
    const rb = await call(rivet, 'create_brief', { title: 'Ranking check', city: ka.city, shoot_date: today(150), roles: [{ category: 'Model', rate_min: 5, rate_max: 900, travel: 'covered' }] });
    const order = async () => (await call(rivet, 'brief_detail', rb)).roles[0].ranked.map((t) => t.id).filter((id) => id === amara.id || id === jay.id);
    assert.deepEqual(await order(), [amara.id, jay.id]);

    // the one place for the threshold and weight
    const nudge = async (n, avg) => (await db.query('select public._review_nudge_for($1, $2) v', [n, avg])).rows[0].v;
    assert.equal(await nudge(0, null), 0); assert.equal(await nudge(2, 5), 0); assert.equal(await nudge(2, 1), 0);
    assert.equal(await nudge(3, 5), 4); assert.equal(await nudge(3, 1), -4); assert.equal(await nudge(3, 3), 0);
    assert.equal(await nudge(10, 4), 2); assert.equal(await nudge(50, 4.8), 4);
    ok('the ranking nudge is 0 below 3 reviews, then round((average - 3) x 2), never more than 4 either way');
    await fails(call(rivet, '_review_nudge', amara.id), /permission denied/);
    await fails(call(amara, '_review_nudge_for', 3, 5), /permission denied/);
    ok('nobody signed in can call the ranking nudge helpers');

    // who can rate what
    await fails(call(amara, 'submit_review', rivetDone[0], 5, 5, 5, null), /not allowed/i);
    await fails(call(amara, 'booking_review', rivetDone[0]), /not allowed/i);
    ok('talent can\'t rate or ask about ratings');
    await fails(call(rivet, 'submit_review', open, 5, 5, 5, null), /once the booking is signed off/);
    assert.deepEqual(await call(rivet, 'booking_review', open), { rated: false, can_rate: false });
    ok('only completed (signed-off) bookings can be rated');
    await fails(call(walkin, 'submit_review', rivetDone[0], 5, 5, 5, null), /Booking not found/);
    await fails(call(walkin, 'booking_review', rivetDone[0]), /Booking not found/);
    ok('a brand can only rate its own bookings');
    await fails(call(rivet, 'submit_review', rivetDone[0], 0, 5, 5, null), /star on each row/);
    await fails(call(rivet, 'submit_review', rivetDone[0], 5, null, 5, null), /star on each row/);
    await fails(call(rivet, 'submit_review', rivetDone[0], 5, 5, 5, 'x'.repeat(1001)), /1,000/);
    ok('each of the three rows needs 1 to 5 stars, and the note is capped');

    assert.deepEqual(await call(rivet, 'booking_review', rivetDone[0]), { rated: false, can_rate: true });
    const r1 = await call(rivet, 'submit_review', rivetDone[0], 1, 1, 1, '  Arrived an hour late.  ');
    assert.deepEqual(r1, { rated: true, can_rate: false });
    assert.deepEqual(await call(rivet, 'booking_review', rivetDone[0]), { rated: true, can_rate: false });
    await fails(call(rivet, 'submit_review', rivetDone[0], 5, 5, 5, null), /already rated/);
    const row = (await db.query('select * from reviews where booking_id = $1', [rivetDone[0]])).rows[0];
    assert.equal(row.note, 'Arrived an hour late.'); assert.equal(row.talent_id, amara.id); assert.equal(row.brand_id, rivet.id);
    ok('a brand rates a completed booking once, with an optional private note');

    // nobody but staff reads them
    for (const u of [amara, rivet, walkin]) await fails(as(u, (q) => q('select * from reviews')), /permission denied/);
    await fails(as('anon', (q) => q('select * from reviews')), /permission denied/);
    await fails(call(amara, 'ops_reviews'), /not allowed/i);
    await fails(call(rivet, 'ops_reviews'), /not allowed/i);
    ok('no one signed in can read the reviews table, and only staff see the ratings');
    const leak = /punctuality|as_profile|"(rating|ratings|reviews?|reviewed|stars|communication|nudge)"|hour late/i;
    for (const [u, fn, ...a] of [[amara, 'booking_detail', rivetDone[0]], [amara, 'me'], [amara, 'notifications'], [amara, 'my_bookings'],
      [rivet, 'booking_detail', rivetDone[0]], [rivet, 'talent_detail', amara.id], [walkin, 'talent_detail', amara.id], [rivet, 'search_talent', {}],
      [rivet, 'brief_detail', rb], ['anon', 'public_talent', 'AMARA']]) {
      assert.doesNotMatch(JSON.stringify(await call(u, fn, ...a)), leak, `${fn} must not carry ratings`);
    }
    assert.doesNotMatch((await notesOf(amara)).join(' '), /\bstars?\b|\brat(ed|ings?)\b|reviewed you|left a review|hour late/i);
    assert.equal((await db.query("select count(*)::int n from booking_events where booking_id = $1 and text ~* 'rat|review|star'", [rivetDone[0]])).rows[0].n, 0);
    ok('no booking, profile, card, ranked list, notification or booking history shows a rating to talent or brands');

    // walkin rates its own booking; rivet can't see it, and walkin can't see rivet's
    await call(walkin, 'submit_review', walkinDone[0], 1, 2, 1, null);
    await fails(call(rivet, 'booking_review', walkinDone[0]), /Booking not found/);
    ok('brands can\'t read or ask about other brands\' ratings');

    // two reviews: still below the threshold, so the ranking is unchanged
    assert.equal((await db.query('select public._review_nudge($1) v', [amara.id])).rows[0].v, 0);
    assert.deepEqual(await order(), [amara.id, jay.id]);
    ok('with fewer than 3 reviews the ranking doesn\'t move');
    // a third low review: the nudge applies and Amara drops below Jay, who is otherwise equal
    await call(rivet, 'submit_review', rivetDone[1], 1, 1, 2, null);
    assert.equal((await db.query('select public._review_nudge($1) v', [amara.id])).rows[0].v, -4);
    assert.deepEqual(await order(), [jay.id, amara.id]);
    ok('from 3 reviews the ratings nudge the ranking among otherwise equal matches');
    // bounded: it never beats a better day-rate fit
    await db.query('update talents set day_rate = 2000 where id = $1', [jay.id]);
    const rb2 = await call(rivet, 'create_brief', { title: 'Ranking range', city: ka.city, shoot_date: today(151), roles: [{ category: 'Model', rate_min: 5, rate_max: 900, travel: 'covered' }] });
    const r2 = (await call(rivet, 'brief_detail', rb2)).roles[0].ranked.map((t) => t.id);
    assert.ok(r2.indexOf(amara.id) < r2.indexOf(jay.id) || !r2.includes(jay.id));
    ok('the nudge is bounded: low ratings never put someone below a match outside the day-rate range');

    // staff see averages and notes
    const or = await call(ops, 'ops_reviews');
    const oa = or.find((x) => x.talent_id === amara.id);
    assert.equal(oa.count, 3); assert.equal(oa.nudge, -4);
    assert.equal(+oa.punctuality, 1); assert.equal(+oa.communication, 1.3); assert.equal(+oa.as_profile, 1.3);
    assert.deepEqual(oa.notes.map((n) => n.note), ['Arrived an hour late.']);
    ok('Embr staff see each person\'s average ratings and the notes, read-only');

    // restore the fixture
    await db.query("delete from talent_links where url = 'https://example.com/pad'");
    for (const k of keep) await db.query('update talents set city = $2, day_rate = $3, age_verified = $4, gender = $5 where id = $1', [k.id, k.city, k.day_rate, k.age_verified, k.gender]);
    await call(rivet, 'close_brief', rb); await call(rivet, 'close_brief', rb2);
    await call(rivet, 'withdraw_offer', open);
  }

  // --- ops
  const people = await call(ops, 'ops_people');
  assert.equal(people.talent.length, 2); assert.equal(people.brands.length, 5); // incl. the founding and late brands
  const ob = await call(ops, 'ops_briefs'); assert.ok(ob.length >= 4);
  await fails(call(rivet, 'ops_people'), /not allowed/i); ok('admin view is for Embr staff only');

  // --- brand invite links (Luke, 2026-12-02): a brand invites someone who isn't on Embr to a brief or a booking
  {
    const usage = { where: ['social'], months: 12, area: 'uk' };
    const ib = await call(rivet, 'create_brief', { title: 'Invite brief', city: 'Manchester', shoot_date: today(160), days: 2, usage_terms: usage,
      description: 'Private brief text', roles: [{ category: 'Model', days: 2, rate_min: 200, rate_max: 300, usage_fee: 150, travel: 'local' }] });
    const role = (await call(rivet, 'brief_detail', ib)).roles[0];
    await fails(call(amara, 'create_talent_invite', { brief_id: ib, role_id: role.id, day_rate: 250, agree: true }), /not allowed/i);
    await fails(call(walkin, 'create_talent_invite', { brief_id: ib, role_id: role.id, day_rate: 250, agree: true }), /Brief not found|brand name/);
    await fails(call(rivet, 'create_talent_invite', { brief_id: ib, role_id: role.id, day_rate: 250 }), /booking agreement/);
    ok('only the brief\'s own brand can make an invite link, and it must accept the booking agreement');

    const li = await call(rivet, 'create_talent_invite', { brief_id: ib, role_id: role.id, day_rate: 250, label: '@newface on Instagram', agree: true });
    assert.match(li.code, /^J-[A-Z2-9]{10}$/); assert.equal(li.closes_on, today(160));
    const pub = await call('anon', 'public_invite', li.code);
    assert.equal(pub.open, true); assert.equal(pub.brand.name, 'Rivet Studio'); assert.equal(pub.role, 'Model'); assert.equal(pub.days, 2);
    assert.equal(pub.talent_fee_p, (250 * 2 + 150) * 100);
    assert.doesNotMatch(JSON.stringify(pub), /newface|Private brief text/);
    ok('anyone with the link sees the brand and the offer, never the brand\'s private label or the brief text');

    const nf = await user('newface@test.com');
    assert.equal((await call(nf, 'check_invite', li.code)).ok, true);
    await fails(call(nf, 'create_profile', 'brand', li.code, null, null, { name: 'X' }), /professional account/);
    const meNf = await call(nf, 'create_profile', 'talent', li.code, null, null, { name: 'Nia Face', dob: '2000-01-01', roles: ['Model'], agency: 'yes' });
    assert.equal(meNf.role, 'talent');
    const nb = (await db.query('select * from bookings where talent_id = $1', [nf.id])).rows;
    assert.equal(nb.length, 1); assert.equal(nb[0].status, 'offer'); assert.equal(nb[0].brand_id, rivet.id); assert.equal(nb[0].brief_id, ib);
    assert.equal(nb[0].day_rate, 250); assert.equal(nb[0].days, 2); assert.equal(nb[0].usage_fee, 150); assert.equal(+nb[0].fee_rate, 0.1);
    assert.deepEqual(nb[0].roles, ['Model']);
    ok('joining through the link needs no other invite code and lands the person on the brand\'s offer, with the flat 10% brand fee');

    assert.equal(await call(nf, 'claim_invite', li.code), nb[0].id);
    const st = (await call(rivet, 'my_talent_invites', ib, null))[0];
    assert.equal(st.status, 'joined'); assert.equal(st.talent.name, 'Nia Face'); assert.equal(st.booking_id, nb[0].id);
    assert.match((await notesOf(rivet)).join(' '), /joined Embr from your invite link \(@newface on Instagram\)/);
    assert.match((await notesOf(nf)).join(' '), /Your offer from Rivet Studio is waiting/);
    ok('opening the link again finds the same offer; the brand is told who joined and sees it on the brief');

    await fails(call(nf, 'respond_offer', nb[0].id, true, true, null, 'Nia Face'), /Verify your ID/);
    ok('the person still verifies their ID and sets up payouts before accepting');

    const other = await user('other@test.com');
    assert.equal((await call(other, 'check_invite', li.code)).ok, false);
    await fails(call(other, 'create_profile', 'talent', li.code, null, null, { name: 'O', dob: '2000-01-01', roles: ['Model'], agency: 'yes' }), /isn't valid or has been used/);
    await fails(call(jay, 'claim_invite', li.code), /already been used/);
    ok('a link works once: a second person can\'t use it');

    // withdrawn and closed links
    const l2 = await call(rivet, 'create_talent_invite', { brief_id: ib, role_id: role.id, day_rate: 300, agree: true });
    await fails(call(walkin, 'withdraw_talent_invite', l2.code), /not found|not allowed/i);
    assert.equal((await call(rivet, 'withdraw_talent_invite', l2.code)).status, 'withdrawn');
    assert.equal((await call('anon', 'public_invite', l2.code)).status, 'withdrawn');
    await fails(call(other, 'create_profile', 'talent', l2.code, null, null, { name: 'O', dob: '2000-01-01', roles: ['Model'], agency: 'yes' }), /closed/);
    await fails(call(rivet, 'withdraw_talent_invite', li.code), /already joined/);
    const l3 = await call(rivet, 'create_talent_invite', { brief_id: ib, role_id: role.id, day_rate: 300, agree: true });
    await call(rivet, 'close_brief', ib);
    assert.equal((await call('anon', 'public_invite', l3.code)).open, false);
    await fails(call(rivet, 'create_talent_invite', { brief_id: ib, role_id: role.id, day_rate: 300, agree: true }), /closed/);
    ok('a withdrawn link, or one on a closed brief, can\'t be used');

    // a group booking: the brand picks the role, the days inside the shoot and the usage fee
    const sh = await call(rivet, 'create_shoot', { title: 'Invite shoot', shoot_date: today(170), days: 3, usage_terms: usage, location: 'Ancoats' });
    await fails(call(rivet, 'create_talent_invite', { shoot_id: sh, role: 'Model', start_day: 2, days: 2, day_rate: 200, agree: true }), /inside the shoot/);
    await fails(call(rivet, 'create_talent_invite', { shoot_id: sh, role: 'Juggler', day_rate: 200, agree: true }), /role/);
    const l4 = await call(rivet, 'create_talent_invite', { shoot_id: sh, role: 'Hair stylist', start_day: 1, days: 2, day_rate: 180, usage_fee: 0, agree: true });
    await fails(call(nf, 'create_talent_invite', { shoot_id: sh, role: 'Model', day_rate: 200, agree: true }), /not allowed/i);
    const sb = await call(nf, 'claim_invite', l4.code);
    const sbr = (await db.query('select * from bookings where id = $1', [sb])).rows[0];
    assert.equal(sbr.shoot_id, sh); assert.equal(sbr.days, 2); assert.equal(sbr.location, 'Ancoats');
    assert.equal(sbr.shoot_date.toISOString().slice(0, 10) <= today(171), true);
    assert.equal((await call(rivet, 'shoot_detail', sh)).people.length, 1);
    ok('a link on a group booking adds the person to that booking, on the days the brand chose');

    // someone not free on those dates (blocked out, or already booked) can't take it
    const l5 = await call(rivet, 'create_talent_invite', { shoot_id: sh, role: 'Model', start_day: 0, days: 1, day_rate: 200, agree: true });
    await db.query('insert into talent_off_days (talent_id, day) values ($1, $2)', [nf.id, today(170)]);
    await fails(call(nf, 'claim_invite', l5.code), /aren't free on those dates/);
    await fails(call(rivet, 'claim_invite', l5.code), /not allowed/i);
    ok('a link can\'t double-book someone, and brand accounts can\'t claim it');

    // tidy up: these extra people and offers would change the staff counts above on a re-run
    await db.query('delete from bookings where talent_id = $1', [nf.id]);
    await db.query('delete from talent_off_days where talent_id = $1', [nf.id]);
  }

  console.log(`\n${passed} checks passed`);
  await db.end();
}
main().catch(async (e) => { console.error('\n✗ FAILED:', e.message); console.error(e.stack); await db.end(); process.exit(1); });
