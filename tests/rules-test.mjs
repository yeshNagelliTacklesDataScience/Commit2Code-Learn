import { initializeTestEnvironment, assertSucceeds as ok, assertFails as no } from '@firebase/rules-unit-testing';
import { readFileSync } from 'fs';
import { orderBy, limit, doc, setDoc, getDoc, updateDoc, deleteDoc, writeBatch, serverTimestamp, deleteField, collection, collectionGroup, query, where, getDocs } from 'firebase/firestore';
import { ref, set, update, get } from 'firebase/database';

const env = await initializeTestEnvironment({
  projectId: 'demo-c2c',
  firestore: { rules: readFileSync('firestore.rules', 'utf8'), host: '127.0.0.1', port: 8080 },
  database: { rules: readFileSync('database.rules.json', 'utf8'), host: '127.0.0.1', port: 9000 },
});
const acct = (uid, email, verified = true) => env.authenticatedContext(uid, { email, email_verified: verified, firebase: { sign_in_provider: 'password' } });
const guest = (uid) => env.authenticatedContext(uid, { firebase: { sign_in_provider: 'anonymous' } });
let pass = 0, fail = 0;
async function t(name, p) { try { await p; pass++; console.log('ok  ', name); } catch (e) { fail++; console.log('FAIL', name, e.message.slice(0, 200)); } }

const T = acct('teach', 't@x.org'), T2 = acct('teach2', 't2@x.org'), S = acct('stu', 's@x.org'), S2 = acct('stu2', 's2@x.org');
const U = acct('unv', 'u@x.org', false), G = guest('g1'), O = acct('gbN7BQhUOjTK3gDyH3NQju3t3d63', 'o@x.org');
// Start from empty databases, and keep one connection for each person.
await env.clearFirestore();
await env.clearDatabase();
const once = (open) => { const kept = new Map(); return (c) => { if (!kept.has(c)) kept.set(c, open(c)); return kept.get(c); }; };
const fs = once((c) => c.firestore()), db = once((c) => c.database());
const user = (kind, email, name) => ({ kind, displayName: name, email, createdAt: serverTimestamp() });

// ---------- Firestore ----------
await t('unverified cannot create profile', no(setDoc(doc(fs(U), 'users/unv'), user('student', 'u@x.org', 'U'))));
await t('guest cannot create profile', no(setDoc(doc(fs(G), 'users/g1'), user('student', 'g@x.org', 'G'))));
await t('teacher creates profile', ok(setDoc(doc(fs(T), 'users/teach'), user('teacher', 't@x.org', 'Ms T'))));
await t('teacher2 creates profile', ok(setDoc(doc(fs(T2), 'users/teach2'), user('teacher', 't2@x.org', 'Mr T'))));
await t('student creates profile', ok(setDoc(doc(fs(S), 'users/stu'), user('student', 's@x.org', 'Sam'))));
await t('student2 creates profile', ok(setDoc(doc(fs(S2), 'users/stu2'), user('student', 's2@x.org', 'Ana'))));
await t('wrong email on profile denied', no(setDoc(doc(fs(S2), 'users/stu2x'), user('student', 'other@x.org', 'A'))));
await t('student cannot change own kind', no(updateDoc(doc(fs(S), 'users/stu'), { kind: 'teacher' })));
await t('student can rename', ok(updateDoc(doc(fs(S), 'users/stu'), { displayName: 'Sammy' })));
await t('teacher cannot read student profile', no(getDoc(doc(fs(T), 'users/stu'))));
await t('owner lists users', ok(getDocs(collection(fs(O), 'users'))));
await t('teacher cannot list users', no(getDocs(collection(fs(T), 'users'))));
await t('owner looks up by email', ok(getDocs(query(collection(fs(O), 'users'), where('email', '==', 's@x.org')))));

await t('guest cannot save progress', no(setDoc(doc(fs(G), 'progress/g1'), { exercises: {}, updatedAt: serverTimestamp() })));
await t('student saves progress', ok(setDoc(doc(fs(S), 'progress/stu'), { exercises: { e1: { done: true } }, updatedAt: serverTimestamp() })));
await t('student saves code', ok(setDoc(doc(fs(S), 'progress/stu/code/e1'), { code: 'print(1)', updatedAt: serverTimestamp() })));
await t('student cannot read other progress', no(getDoc(doc(fs(S2), 'progress/stu'))));
await t('teacher cannot read progress directly', no(getDoc(doc(fs(T), 'progress/stu'))));

function makeClass(ctx, id, code, uid) {
  const b = writeBatch(fs(ctx));
  b.set(doc(fs(ctx), 'classes/' + id), { name: 'Period 3', teacherUid: uid, joinCode: code, createdAt: serverTimestamp(), archived: false });
  b.set(doc(fs(ctx), 'joinCodes/' + code), { classId: id, teacherUid: uid });
  return b.commit();
}
await t('student cannot create class', no(makeClass(S, 'cS', 'SSSSS2', 'stu')));
await t('teacher creates class', ok(makeClass(T, 'c1', 'ABCD23', 'teach')));
await t('teacher2 cannot reuse taken code', no(makeClass(T2, 'c2', 'ABCD23', 'teach2')));
await t('bad code format denied', no(makeClass(T, 'c3', 'abc', 'teach')));
await t('student cannot list join codes', no(getDocs(collection(fs(S), 'joinCodes'))));
await t('student looks up code', ok(getDoc(doc(fs(S), 'joinCodes/ABCD23'))));
await t('guest cannot look up code', no(getDoc(doc(fs(G), 'joinCodes/ABCD23'))));
const member = (uid, name, code) => ({ uid, displayName: name, joinCode: code, joinedAt: serverTimestamp(), progress: {}, updatedAt: serverTimestamp() });
await t('wrong code join denied', no(setDoc(doc(fs(S), 'classes/c1/members/stu'), member('stu', 'Sam', 'ZZZZZ2'))));
await t('student joins with code', ok(setDoc(doc(fs(S), 'classes/c1/members/stu'), member('stu', 'Sam', 'ABCD23'))));
await t('student cannot join as someone else', no(setDoc(doc(fs(S), 'classes/c1/members/stu2'), member('stu2', 'X', 'ABCD23'))));
await t('student reads class', ok(getDoc(doc(fs(S), 'classes/c1'))));
await t('non-member cannot read class', no(getDoc(doc(fs(S2), 'classes/c1'))));
await t('student updates summary', ok(updateDoc(doc(fs(S), 'classes/c1/members/stu'), { progress: { e1: { done: true } }, updatedAt: serverTimestamp() })));
await t('student cannot edit joinCode on member', no(updateDoc(doc(fs(S), 'classes/c1/members/stu'), { joinCode: 'X' })));
await t('teacher lists members', ok(getDocs(collection(fs(T), 'classes/c1/members'))));
await t('other teacher cannot list members', no(getDocs(collection(fs(T2), 'classes/c1/members'))));
await t('student cannot list members', no(getDocs(collection(fs(S), 'classes/c1/members'))));
await t('teacher lists own classes', ok(getDocs(query(collection(fs(T), 'classes'), where('teacherUid', '==', 'teach')))));
await t('teacher cannot list all classes', no(getDocs(collection(fs(T), 'classes'))));
await t('student lists own memberships', ok(getDocs(query(collectionGroup(fs(S), 'members'), where('uid', '==', 'stu')))));
await t('student cannot list others memberships', no(getDocs(query(collectionGroup(fs(S), 'members'), where('uid', '==', 'stu2')))));
// new code
{ const b = writeBatch(fs(T));
  b.update(doc(fs(T), 'classes/c1'), { joinCode: 'NEWC23' });
  b.set(doc(fs(T), 'joinCodes/NEWC23'), { classId: 'c1', teacherUid: 'teach' });
  await t('teacher makes new code', ok(b.commit())); }
await t('old code no longer joins', no(setDoc(doc(fs(S2), 'classes/c1/members/stu2'), member('stu2', 'Ana', 'ABCD23'))));
await t('new code joins', ok(setDoc(doc(fs(S2), 'classes/c1/members/stu2'), member('stu2', 'Ana', 'NEWC23'))));
await t('teacher removes student', ok(deleteDoc(doc(fs(T), 'classes/c1/members/stu2'))));
await t('student leaves', ok(deleteDoc(doc(fs(S), 'classes/c1/members/stu'))));
await t('owner changes kind', ok(updateDoc(doc(fs(O), 'users/stu'), { kind: 'teacher' })));
await t('student cannot block', no(setDoc(doc(fs(S), 'blocked/stu2'), { at: 1 })));
await t('owner blocks', ok(setDoc(doc(fs(O), 'blocked/stu2'), { at: 1 })));
await t('blocked cannot save', no(setDoc(doc(fs(S2), 'progress/stu2'), { exercises: {}, updatedAt: serverTimestamp() })));

// ---------- usernames, solo games, leaderboards ----------
function claim(ctx, uid, name, old) {
  const b = writeBatch(fs(ctx));
  b.update(doc(fs(ctx), 'users/' + uid), { username: name });
  b.set(doc(fs(ctx), 'usernames/' + name), { uid });
  if (old) b.delete(doc(fs(ctx), 'usernames/' + old));
  return b.commit();
}
await t('username without claim denied', no(updateDoc(doc(fs(S), 'users/stu'), { username: 'pyfox' })));
await t('bad username format denied', no(claim(S, 'stu', 'Py Fox!')));
await t('student claims username', ok(claim(S, 'stu', 'pyfox')));
await t('username already taken', no(claim(T, 'teach', 'pyfox')));
await t('claim name for another account denied', no(setDoc(doc(fs(T), 'usernames/zz_t'), { uid: 'stu' })));
await t('guest can check a name', ok(getDoc(doc(fs(G), 'usernames/pyfox'))));
await t('cannot list usernames', no(getDocs(collection(fs(S), 'usernames'))));
await t('cannot release name still in use', no(deleteDoc(doc(fs(S), 'usernames/pyfox'))));
await t('student renames', ok(claim(S, 'stu', 'codecat', 'pyfox')));
await t('old name is free again', ok(claim(T, 'teach', 'pyfox')));
await t('new account with username at sign-up', ok((async () => {
  const N = acct('newb', 'n@x.org'); const b = writeBatch(fs(N));
  b.set(doc(fs(N), 'users/newb'), { ...user('student', 'n@x.org', 'Nia'), username: 'nia_codes' });
  b.set(doc(fs(N), 'usernames/nia_codes'), { uid: 'newb' }); await b.commit(); })()));

await t('student saves game stats', ok(setDoc(doc(fs(S), 'gameStats/stu'), { gauntlet: { 'loops+strings': { best: 7 } }, daily: { streak: 3, lastSolved: '2026-12-21' }, golf: { g1: 42 }, updatedAt: serverTimestamp() })));
await t('guest cannot save game stats', no(setDoc(doc(fs(G), 'gameStats/g1'), { daily: {}, updatedAt: serverTimestamp() })));
await t('others cannot read game stats', no(getDoc(doc(fs(T), 'gameStats/stu'))));

const entry = (u, c) => ({ username: u, chars: c, at: serverTimestamp() });
await t('golf entry', ok(setDoc(doc(fs(S), 'golfBoards/g1/entries/stu'), entry('codecat', 42))));
await t('golf entry with someone elses name denied', no(setDoc(doc(fs(S), 'golfBoards/g2/entries/stu'), entry('pyfox', 42))));
await t('golf entry for another account denied', no(setDoc(doc(fs(S), 'golfBoards/g1/entries/teach'), entry('pyfox', 1))));
await t('golf worse score denied', no(setDoc(doc(fs(S), 'golfBoards/g1/entries/stu'), entry('codecat', 50))));
await t('golf better score', ok(setDoc(doc(fs(S), 'golfBoards/g1/entries/stu'), entry('codecat', 38))));
await t('golf extra fields denied', no(setDoc(doc(fs(S), 'golfBoards/g3/entries/stu'), { ...entry('codecat', 30), email: 's@x.org' })));
await t('account without username cannot post', no(setDoc(doc(fs(T2), 'golfBoards/g1/entries/teach2'), entry('x', 5))));
await t('guest reads site board', ok(getDocs(query(collection(fs(G), 'golfBoards/g1/entries'), orderBy('chars'), limit(20)))));
await t('guest cannot post to site board', no(setDoc(doc(fs(G), 'golfBoards/g1/entries/g1'), entry('g', 5))));
await t('owner removes entry', ok(deleteDoc(doc(fs(O), 'golfBoards/g1/entries/stu'))));

await t('rejoin class for board tests', ok(setDoc(doc(fs(S), 'classes/c1/members/stu'), member('stu', 'Sam', 'NEWC23'))));
await t('class board entry by member', ok(setDoc(doc(fs(S), 'classes/c1/golf/g1/entries/stu'), entry('codecat', 40))));
await t('class board entry by non-member denied', no(setDoc(doc(fs(T), 'classes/c1/golf/g1/entries/teach'), entry('pyfox', 40))));
await t('member reads class board', ok(getDocs(query(collection(fs(S), 'classes/c1/golf/g1/entries'), orderBy('chars'), limit(20)))));
await t('teacher reads class board', ok(getDocs(collection(fs(T), 'classes/c1/golf/g1/entries'))));
await t('outsider cannot read class board', no(getDocs(collection(fs(S2), 'classes/c1/golf/g1/entries'))));
await t('teacher removes class entry', ok(deleteDoc(doc(fs(T), 'classes/c1/golf/g1/entries/stu'))));
await t('owner clears a bad username', ok(updateDoc(doc(fs(O), 'users/stu'), { username: deleteField() })));

// ---------- guided projects ----------
const proj = (code, hints, complete) => ({ code, hintsOpened: hints, complete, updatedAt: serverTimestamp() });
await t('student autosaves project', ok(setDoc(doc(fs(S), 'progress/stu/projects/calculator'), proj('a = 1', [], false))));
await t('student opens hint', ok(updateDoc(doc(fs(S), 'progress/stu/projects/calculator'), { hintsOpened: [0], updatedAt: serverTimestamp() })));
await t('student completes project', ok(updateDoc(doc(fs(S), 'progress/stu/projects/calculator'), { complete: true, completedAt: serverTimestamp(), updatedAt: serverTimestamp() })));
await t('reset to template keeps completion', ok(updateDoc(doc(fs(S), 'progress/stu/projects/calculator'), { code: '# start here', hintsOpened: [], updatedAt: serverTimestamp() })));
await t('cannot un-complete', no(updateDoc(doc(fs(S), 'progress/stu/projects/calculator'), { complete: false, updatedAt: serverTimestamp() })));
await t('code over 50,000 chars denied', no(setDoc(doc(fs(S), 'progress/stu/projects/big'), proj('x'.repeat(50001), [], false))));
await t('history field denied', no(setDoc(doc(fs(S), 'progress/stu/projects/hist'), { ...proj('a', [], false), versions: ['a'] })));
await t('guest cannot save project', no(setDoc(doc(fs(G), 'progress/g1/projects/calculator'), proj('a', [], false))));
await t('teacher cannot read project code', no(getDoc(doc(fs(T), 'progress/stu/projects/calculator'))));

// ---------- deleting an account ----------
{ const D = acct('del', 'd@x.org');
  const stamp = () => ({ updatedAt: serverTimestamp() });
  const signUp = () => { const b = writeBatch(fs(D));
    b.set(doc(fs(D), 'users/del'), { ...user('student', 'd@x.org', 'Dee'), username: 'dee_codes' });
    b.set(doc(fs(D), 'usernames/dee_codes'), { uid: 'del' }); return b.commit(); };
  const remove = (ctx, ...paths) => { const b = writeBatch(fs(ctx)); paths.forEach((p) => b.delete(doc(fs(ctx), p))); return b.commit(); };
  await t('no saved work without a profile', no(setDoc(doc(fs(D), 'progress/del/code/e1'), { code: 'x', ...stamp() })));
  await signUp();
  await t('first save of a lot of guest work', ok((async () => { const b = writeBatch(fs(D));
    b.set(doc(fs(D), 'progress/del'), { exercises: {}, ...stamp() });
    b.set(doc(fs(D), 'gameStats/del'), { golf: {}, ...stamp() });
    for (let i = 1; i <= 30; i++) b.set(doc(fs(D), 'progress/del/code/e' + i), { code: 'x', ...stamp() });
    await b.commit(); })()));
  await setDoc(doc(fs(D), 'progress/del/projects/calculator'), proj('a', [], true));
  await setDoc(doc(fs(D), 'classes/c1/members/del'), member('del', 'Dee', 'NEWC23'));
  await setDoc(doc(fs(D), 'classes/c1/golf/g1/entries/del'), entry('dee_codes', 40));
  await t('cannot delete someone elses profile', no(remove(S, 'users/del', 'usernames/dee_codes')));
  await t('teacher cannot delete a students profile', no(remove(T, 'users/del', 'usernames/dee_codes')));
  await t('cannot delete someone elses saved code', no(remove(S, 'progress/del/code/e1')));
  await t('classmate cannot remove a member', no(remove(S, 'classes/c1/members/del')));
  await t('cannot delete profile and keep the username', no(remove(D, 'users/del')));
  await t('deletes own memberships and scores', ok(remove(D, 'classes/c1/members/del', 'classes/c1/golf/g1/entries/del', 'golfBoards/g1/entries/del')));
  await t('deletes own profile and username', ok(remove(D, 'users/del', 'usernames/dee_codes')));
  await t('still logged in: cannot save new work', no(setDoc(doc(fs(D), 'progress/del/code/new'), { code: 'x', ...stamp() })));
  await t('still logged in: cannot save new game stats', no((async () => { await remove(D, 'gameStats/del'); await setDoc(doc(fs(D), 'gameStats/del'), { golf: {}, ...stamp() }); })()));
  await t('still logged in: cannot rejoin class', no(setDoc(doc(fs(D), 'classes/c1/members/del'), member('del', 'Dee', 'NEWC23'))));
  await t('deletes own saved work', ok(remove(D, 'progress/del/code/e1', 'progress/del/projects/calculator', 'progress/del')));
  await t('username is free again', ok(claim(T, 'teach', 'dee_codes', 'pyfox')));
  // A blocked account can still delete itself, but that doesn't lift the block.
  const B = acct('blk', 'b@x.org');
  await setDoc(doc(fs(B), 'users/blk'), user('student', 'b@x.org', 'Bo'));
  await setDoc(doc(fs(O), 'blocked/blk'), { at: 1 });
  await t('blocked account deletes its profile', ok(remove(B, 'users/blk')));
  await t('blocked account cannot sign up again', no(setDoc(doc(fs(B), 'users/blk'), user('student', 'b@x.org', 'Bo'))));
  await t('blocked account cannot unblock itself', no(remove(B, 'blocked/blk')));
  await t('teacher deletes a whole class', ok((async () => { await remove(T, 'joinCodes/NEWC23'); await remove(T, 'classes/c1/members/stu'); await remove(T, 'classes/c1'); })()));
}

// ---------- Realtime Database ----------
const room = (uid) => ({ host: uid, createdAt: { '.sv': 'timestamp' }, status: 'lobby', game: 'debug' });
const open = (ctx, uid, code, slot) => update(ref(db(ctx)), { ['rooms/' + code]: room(uid), ['hosts/' + uid + '/' + slot]: code });
await t('rtdb: guest cannot host', no(open(G, 'g1', 'GGGGG', 's1')));
await t('rtdb: unverified cannot host', no(open(U, 'unv', 'UUUUU', 's1')));
await t('rtdb: room without slot denied', no(set(ref(db(S), 'rooms/NOSLT'), room('stu'))));
await t('rtdb: student hosts room 1', ok(open(S, 'stu', 'AAAAA', 's1')));
await t('rtdb: room 2', ok(open(S, 'stu', 'BBBBB', 's2')));
await t('rtdb: room 3', ok(open(S, 'stu', 'CCCCC', 's3')));
await t('rtdb: 4th room via used slot denied', no(open(S, 'stu', 'DDDDD', 's1')));
await t('rtdb: 4th slot name denied', no(open(S, 'stu', 'DDDDD', 's4')));
await t('rtdb: other user cannot edit room', no(update(ref(db(T), 'rooms/AAAAA'), { status: 'ended' })));
await t('rtdb: cannot list all rooms', no(get(ref(db(S), 'rooms'))));
await t('rtdb: guest joins as player', ok(set(ref(db(G), 'rooms/AAAAA/players/g1'), { name: 'Guest', online: true, joinedAt: 1 })));
await t('rtdb: host ends room and clears slot', ok(update(ref(db(S)), { 'rooms/AAAAA/status': 'ended', 'hosts/stu/s1': null })));
await t('rtdb: player cannot write to ended room', no(update(ref(db(G), 'rooms/AAAAA/players/g1'), { done: 1 })));
await t('rtdb: slot reused', ok(open(S, 'stu', 'DDDDD', 's1')));
await t('rtdb: ended room in slot can be replaced', ok((async () => { await update(ref(db(S)), { 'rooms/BBBBB/status': 'ended' }); await open(S, 'stu', 'EEEEE', 's2'); })()));
await t('rtdb: host deletes room', ok(set(ref(db(S), 'rooms/CCCCC'), null)));
await t('rtdb: slot pointing to deleted room can be reused', ok(open(S, 'stu', 'FFFFF', 's3')));
await t('rtdb: cannot steal existing room code', no(open(T, 'teach', 'FFFFF', 's1')));
await t('rtdb: cannot point slot at others room', no(set(ref(db(T), 'hosts/teach/s1'), 'FFFFF')));
await env.withSecurityRulesDisabled(c => set(ref(c.database(), 'blocked/teach'), true));
await t('rtdb: blocked cannot host', no(open(T, 'teach', 'HHHHH', 's1')));

console.log(`\n${pass} passed, ${fail} failed`);
await env.cleanup(); process.exit(fail ? 1 : 0);
