// Builds each guided project one step at a time in real Python. After each step,
// that step and every one before it must pass, and the next one must not.
// Usage: node tests/check-projects.mjs   (needs python3)
import { readFileSync } from 'fs';
import { spawnSync } from 'child_process';

const window = { C2C: {} };
new Function('window', readFileSync(new URL('../project-data.js', import.meta.url), 'utf8'))(window);
const { PROJECTS } = window.C2C;

// Work on a project only saves if the security rules list its id.
const allowed = readFileSync(new URL('../firestore.rules', import.meta.url), 'utf8').match(/function projectIds\(\) \{ return \[(.*?)\]/)[1];
const unlisted = PROJECTS.filter((p) => !p.soon && !allowed.includes(`'${p.id}'`)).map((p) => p.id);
if (unlisted.length) {
  console.log('Add to projectIds() in firestore.rules, then publish the rules: ' + unlisted.join(', '));
  process.exit(1);
}

// Works like a check in projects.js: answers come from a list, and asking for
// one more than the list has ends the program.
const RUNNER = `
import sys, json
job = json.load(sys.stdin)
out = []
for run in job["runs"]:
    r = {"out": "", "end": "", "asked": False, "asking": False, "error": None}
    left = [str(x) for x in run]
    def show(*a, sep=" ", end="\\n"):
        r["out"] += sep.join(map(str, a)) + end
        r["end"] += sep.join(map(str, a)) + end
    def ask(prompt=""):
        r["asked"] = True
        if not left:
            r["asking"] = True
            r["out"] += str(prompt)
            raise EOFError()
        value = left.pop(0)
        r["out"] += str(prompt) + value + "\\n"
        r["end"] = ""
        return value
    try:
        exec(compile(job["code"], "<project>", "exec"), {"__name__": "__main__", "print": show, "input": ask})
    except EOFError:
        pass
    except Exception as e:
        r["error"] = repr(e)
    out.append(r)
print(json.dumps(out))
`;
const problemsWith = (code, step) => {
  const p = spawnSync('python3', ['-c', RUNNER], { input: JSON.stringify({ code, runs: step.runs.map((r) => r.inputs) }), encoding: 'utf8', timeout: 20000 });
  if (p.status !== 0) return ['crashed: ' + p.stderr];
  return JSON.parse(p.stdout).map((r, i) => r.error || step.runs[i].check(r)).filter(Boolean);
};

// What a student's code looks like after each step: [find, replace with].
const DRAW = `    print(board[3] + " | " + board[4] + " | " + board[5])
    print("--+---+--")
    print(board[6] + " | " + board[7] + " | " + board[8])
`;
const TOP = `    print(board[0] + " | " + board[1] + " | " + board[2])
    print("--+---+--")
`;
const wins = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]]
  .map(([a, b, c]) => `    if board[${a}] == board[${b}] == board[${c}]:\n        winner = player\n`).join('');
const EDITS = {
  tictactoe: [
    [[TOP, TOP + DRAW]],
    [['    # STEP 2: Ask for a spot.\n', '    spot = int(input("Player " + player + ", pick a spot: ")) - 1\n'],
      ['mark in that spot.\n', 'mark in that spot.\n    board[spot] = player\n'], [/    break.*\n/, '']],
    [['    turns = turns + 1\n', '    turns = turns + 1\n    if player == "X":\n        player = "O"\n    else:\n        player = "X"\n']],
    [['    board[spot] = player\n', '    while board[spot] == "X" or board[spot] == "O":\n        print("That spot is taken.")\n        spot = int(input("Pick another spot: ")) - 1\n    board[spot] = player\n']],
    [['    # STEP 5: Look for three in a row.\n', wins], ['while turns < 9:', 'while turns < 9 and winner == "":'], [/$/, 'if winner != "":\n    print(winner + " wins!")\n']],
    [['if winner != "":', (TOP + DRAW).replace(/^    /gm, '') + 'if winner != "":'], [/$/, 'else:\n    print("It\'s a tie!")\n']],
  ],
};
// Mistakes students are likely to make in a finished game, and the step that should catch each one.
const MISTAKES = {
  tictactoe: [
    ['forgets to take away 1', 2, [[/ - 1/g, '']]],
    ['switches players before looking for a winner', 5, [[wins, ''], ['        player = "X"\n', '        player = "X"\n' + wins]]],
    ['misses a diagonal', 5, [['board[2] == board[4] == board[6]', 'board[2] == board[4] == board[7]']]],
    ['only asks again once', 4, [['while board[spot] ==', 'if board[spot] ==']]],
    ['keeps playing after a win', 5, [[' and winner == ""', '']]],
    ['leaves out the last drawing', 6, [[/(# STEPS 5 AND 6.*\n)[\s\S]*?if winner/, '$1if winner']]],
  ],
};

const edit = (code, edits, what) => edits.reduce((c, [from, to]) => {
  const next = c.replace(from, to);
  if (next === c) throw new Error(what + ': nothing matched ' + from);
  return next;
}, code);
const problems = [];
let checks = 0;
const expect = (ok, text) => { checks++; if (!ok) problems.push(text); };

for (const p of PROJECTS.filter((x) => !x.soon)) {
  let code = p.starter;
  expect(problemsWith(code, p.steps[0]).length > 0, `${p.id}: the starter code already passes step 1`);
  p.steps.forEach((step, i) => {
    code = edit(code, EDITS[p.id][i], `${p.id} step ${i + 1}`);
    for (let j = 0; j <= i; j++) {
      const bad = problemsWith(code, p.steps[j]);
      expect(!bad.length, `${p.id}: after step ${i + 1}, step ${j + 1} fails: ${bad[0]}`);
    }
    if (p.steps[i + 1]) expect(problemsWith(code, p.steps[i + 1]).length > 0, `${p.id}: step ${i + 2} passes before it's written`);
    step.ref.forEach((id) => expect(p.reference.some((r) => r.id === id), `${p.id} step ${i + 1}: no reference card called ${id}`));
    expect(p.flow.nodes.some((n) => n.step === i + 1), `${p.id} step ${i + 1}: not on the flowchart`);
  });
  for (const [what, caughtBy, edits] of MISTAKES[p.id]) {
    const wrong = edit(code, edits, what);
    const first = p.steps.findIndex((s) => problemsWith(wrong, s).length) + 1;
    expect(first === caughtBy, `${p.id}: a student who ${what} is caught by step ${first}, not ${caughtBy}`);
  }
  // The account saves at most 20 opened hints per project (firestore.rules).
  expect(p.steps.reduce((n, s) => n + s.hints.length, 0) <= 20, `${p.id}: more than 20 hints`);
}
problems.forEach((p) => console.log('FAIL ' + p));
console.log(`${checks - problems.length} passed, ${problems.length} failed`);
process.exit(problems.length ? 1 : 0);
