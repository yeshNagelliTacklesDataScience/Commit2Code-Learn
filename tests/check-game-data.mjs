// Runs every solo-game puzzle in real Python and checks its answer. Also checks
// that the lessons, their notes and the Gauntlet point at real exercises.
// Usage: node tests/check-game-data.mjs   (needs python3)
import { readFileSync } from 'fs';
import { spawnSync } from 'child_process';

const window = {};
new Function('window', readFileSync(new URL('../game-data.js', import.meta.url), 'utf8'))(window);
const { TOPICS, GAUNTLET, DAILY, GOLF } = window.C2C_GAMES;

// One Python process runs everything and prints the results as JSON.
const RUNNER = `
import sys, json, io, contextlib
out = []
for code in json.load(sys.stdin):
    buf = io.StringIO()
    try:
        with contextlib.redirect_stdout(buf):
            exec(compile(code, "<puzzle>", "exec"), {"__name__": "__main__"})
        out.append({"out": buf.getvalue(), "error": None})
    except Exception as e:
        out.append({"out": buf.getvalue(), "error": repr(e)})
print(json.dumps(out))
`;
// A solution at or under par for each golf puzzle.
const GOLF_SOLUTIONS = {
  'g-print-1': 'print("bug\\n"*3)', 'g-print-2': 'print("-"*20)',
  'g-variables-1': 'print("144\\n288")', 'g-variables-2': 'a="supercalifragilistic"\nprint(a,a)',
  'g-types-1': 'print(10**6)', 'g-types-2': 'print("Seconds:",86400)',
  'g-conditionals-1': 'print("odd\\neven\\n"*2)', 'g-conditionals-2': 'for n in 1,2,"Fizz",4,5,"Fizz":print(n)',
  'g-loops-1': 'print("ha"*5)', 'g-loops-2': 'print(5050)',
  'g-methods-1': 'print("i_love_python_code")', 'g-methods-2': 'print(*range(10),sep="-")',
  'g-collections-1': 'print([n*n for n in range(10)])', 'g-collections-2': 'print([*range(1,11)])',
};

const run = (codes) => JSON.parse(spawnSync('python3', ['-W', 'ignore', '-c', RUNNER], { input: JSON.stringify(codes), encoding: 'utf8' }).stdout);
const norm = (s) => s.split('\n').map((l) => l.trimEnd()).join('\n').replace(/\n+$/, '');
const problems = [];
const bad = (what, why) => problems.push(what + ': ' + why);

run(GAUNTLET.map((q) => q.code)).forEach((r, i) => {
  const q = GAUNTLET[i];
  const name = `gauntlet ${q.topic} ${q.tier} ${JSON.stringify(q.code)}`;
  const got = r.error ? 'An error' : norm(r.out);
  if (got !== norm(q.answer)) bad(name, `prints ${JSON.stringify(got)}, not ${JSON.stringify(q.answer)}`);
  if (new Set([q.answer, ...q.wrong].map(norm)).size !== 4) bad(name, 'needs four different choices');
});
run(DAILY.map((p) => p.code)).forEach((r, i) => {
  if (!r.error && norm(r.out) === norm(DAILY[i].expected)) bad('daily ' + DAILY[i].title, 'already works, nothing to fix');
});
run(GOLF.map((p) => p.code)).forEach((r, i) => {
  if (r.error || norm(r.out) !== norm(GOLF[i].expected)) bad('golf ' + GOLF[i].id, `starter prints ${JSON.stringify(r.out)} ${r.error || ''}`);
});
run(GOLF.map((p) => GOLF_SOLUTIONS[p.id] || 'raise Exception("no solution listed")')).forEach((r, i) => {
  const p = GOLF[i];
  const size = (GOLF_SOLUTIONS[p.id] || '').length;
  if (r.error || norm(r.out) !== norm(p.expected)) bad('golf ' + p.id, `solution prints ${JSON.stringify(r.out)} ${r.error || ''}`);
  if (size > p.par) bad('golf ' + p.id, `solution is ${size}, over par ${p.par}`);
});
TOPICS.forEach((t) => {
  [1, 2, 3, 4].forEach((tier) => { if (!GAUNTLET.some((q) => q.topic === t.id && q.tier === tier)) bad(t.id, 'no gauntlet questions at tier ' + tier); });
  if (!DAILY.some((p) => p.topic === t.id)) bad(t.id, 'no daily puzzles');
  if (!GOLF.some((p) => p.topic === t.id)) bad(t.id, 'no golf puzzles');
});
if (new Set(GOLF.map((p) => p.id)).size !== GOLF.length) bad('golf', 'two puzzles share an id');

// Every exercise in store.js has its box in index.html, and every link to one works.
const read = (name) => readFileSync(new URL('../' + name, import.meta.url), 'utf8');
const store = { localStorage: { getItem: () => null, setItem() {}, removeItem() {} } };
new Function('window', 'location', read('store.js'))(store, { hostname: '' });
const { LESSONS } = store.C2C;
const page = read('index.html');
const onPage = [...page.matchAll(/<article class="exercise" data-ex="(\w+)"/g)].map((m) => m[1]);
const listed = LESSONS.flatMap((l) => l.exercises.map((e) => e.id));
if ([...onPage].sort().join() !== [...listed].sort().join()) bad('lessons', 'index.html and store.js list different exercises');
[...page.matchAll(/data-practice="(.*?)"/g)].forEach((m) => m[1].split(' ').forEach((id) => { if (!listed.includes(id)) bad('notes', 'no exercise ' + id); }));
GAUNTLET.forEach((q) => {
  const lesson = LESSONS.find((l) => l.id === q.topic);
  if (!lesson.soon && !lesson.exercises.some((e) => e.id === q.ex)) bad('gauntlet ' + JSON.stringify(q.code), 'ex should be an exercise in the ' + q.topic + ' lesson');
});

console.log(problems.length ? problems.join('\n') : `${GAUNTLET.length} gauntlet, ${DAILY.length} daily and ${GOLF.length} golf puzzles all check out`);
process.exit(problems.length ? 1 : 0);
