// Commit2Code: the guided projects. This is the file to edit to change a
// project or add one. projects.js draws the pages. How it all fits together is
// in README.md under "Adding a project".
(function () {
  "use strict";

  const C2C = window.C2C;

  // ------------------------------------------------- reading a program's output
  // Every 3-by-3 board in the text, as nine letters like "XO3456789". It ignores
  // the lines and spaces between spots, so students can draw the grid their way.
  function boardsIn(text) {
    const boards = [];
    let rows = [];
    text.split("\n").forEach((line) => {
      const spots = line.replace(/[^\p{L}\p{N}]/gu, "").toUpperCase();
      if (!spots) return; // a blank line or a row of dashes
      if (!/^[1-9XO]{3}$/.test(spots)) { rows = []; return; }
      rows.push(spots);
      if (rows.length === 3) { boards.push(rows.join("")); rows = []; }
    });
    return boards;
  }
  const saysWinner = (text, mark) => text.split("\n").some((l) => /\b(win|wins|won|winner)\b/i.test(l) && new RegExp("\\b" + mark + "\\b").test(l));
  const saysTie = (text) => /\b(tie|tied|draw)\b/i.test(text);

  // --------------------------------------------------------------- tic tac toe
  // A check looks at one run and returns what's wrong, or null if it's right.
  // r.out is everything on screen, r.end is what came after the last answer, and
  // r.asking is true when the program wanted another answer after the last one.
  const showsBoard = (want, why) => (r) => {
    const last = boardsIn(r.out).pop();
    if (!last) return "I couldn't find a full board. It needs 3 rows with 3 spots in each, and nothing else on those lines.";
    return last === want ? null : why;
  };
  const endsWith = (mark, where) => (r) => {
    const other = mark === "X" ? "O" : "X";
    if (r.asking) return mark + " got three in a row (" + where + "), but the game kept asking for another spot.";
    if (saysWinner(r.end, other)) return mark + " got three in a row (" + where + "), but the game said " + other + " won.";
    return saysWinner(r.end, mark) ? null : mark + " got three in a row (" + where + "), but the game didn't say that " + mark + " wins.";
  };

  const LINES = [
    [[1, 2, 3], "the top row"], [[4, 5, 6], "the middle row"], [[7, 8, 9], "the bottom row"],
    [[1, 4, 7], "the left column"], [[2, 5, 8], "the middle column"], [[3, 6, 9], "the right column"],
    [[1, 5, 9], "the diagonal 1, 5, 9"], [[3, 5, 7], "the diagonal 3, 5, 7"],
  ];
  const xWins = LINES.map(([line, where]) => {
    const others = [1, 2, 3, 4, 5, 6, 7, 8, 9].filter((n) => !line.includes(n));
    return { inputs: [line[0], others[0], line[1], others[1], line[2]], check: endsWith("X", where) };
  });

  const TICTACTOE = {
    id: "tictactoe",
    name: "Tic Tac Toe",
    file: "tic_tac_toe.py",
    blurb: "A two-player game on one keyboard. Your program draws the board, takes turns, and knows who won.",
    intro: "Build a game for two people on one keyboard. You get code that already runs, and you add one piece at a time until it can tell who won.",
    uses: [
      { name: "Print & Input", href: "#print", why: "to draw the board and ask for a spot" },
      { name: "Data Types", href: "#types", why: "to turn the typed answer into a number" },
      { name: "If / Elif / Else", href: "#conditionals", why: "to switch players and look for a win" },
      { name: "Loops", href: "#loops", why: "to keep the game going" },
      { name: "Lists", why: "to remember all 9 spots. This one is new, and the Reference tab explains it" },
    ],

    starter: `# Tic Tac Toe

# The setup. Each spot starts out as its own number.
board = ["1", "2", "3", "4", "5", "6", "7", "8", "9"]
player = "X"
winner = ""
turns = 0

while turns < 9:
    # STEP 1: Draw the board. The top row is done for you.
    print(board[0] + " | " + board[1] + " | " + board[2])
    print("--+---+--")


    # STEP 2: Ask for a spot.


    # STEP 4: Is that spot taken? Then ask again.


    # STEP 2 AGAIN: Put the player's mark in that spot.


    # STEP 5: Look for three in a row.


    # STEP 3: Count the turn, then switch players.
    turns = turns + 1

    break  # Stops after one turn. Delete this in step 2.

# STEPS 5 AND 6: The game is over. Say how it ended.
`,

    sample: `1 | 2 | 3
--+---+--
4 | 5 | 6
--+---+--
7 | 8 | 9
Player X, pick a spot: «5»
1 | 2 | 3
--+---+--
4 | X | 6
--+---+--
7 | 8 | 9
Player O, pick a spot: «5»
That spot is taken.
Pick another spot: «1»

(a few turns later)

O | O | X
--+---+--
4 | X | 6
--+---+--
X | 8 | 9
X wins!`,

    // The drawing is 580 wide. x and y are the middle of each shape. Kinds: "end",
    // "do" (a rectangle), "io" (slanted, shows or asks something), "ask" (a diamond).
    flow: {
      height: 985,
      nodes: [
        { id: "start", kind: "end", x: 210, y: 30, w: 120, h: 44, text: ["Start"] },
        { id: "setup", kind: "do", x: 210, y: 112, w: 230, h: 64, text: ["Make the board.", "X goes first."] },
        { id: "draw", kind: "io", step: 1, x: 210, y: 210, w: 230, h: 58, text: ["Draw the board"] },
        { id: "ask", kind: "io", step: 2, x: 210, y: 306, w: 230, h: 58, text: ["Ask for a spot"] },
        { id: "taken", kind: "ask", step: 4, x: 210, y: 422, w: 240, h: 118, text: ["Is that", "spot taken?"] },
        { id: "again", kind: "io", step: 4, x: 450, y: 422, w: 172, h: 64, text: ["Say it's", "taken"] },
        { id: "place", kind: "do", step: 2, x: 210, y: 546, w: 230, h: 64, text: ["Put their mark", "in that spot"] },
        { id: "win", kind: "ask", step: 5, x: 210, y: 668, w: 240, h: 118, text: ["Three in", "a row?"] },
        { id: "won", kind: "io", step: 5, x: 450, y: 668, w: 172, h: 58, text: ["Say who won"] },
        { id: "full", kind: "ask", step: 6, x: 210, y: 816, w: 240, h: 118, text: ["Is the", "board full?"] },
        { id: "tie", kind: "io", step: 6, x: 450, y: 816, w: 172, h: 58, text: ["Say it's a tie"] },
        { id: "switch", kind: "do", step: 3, x: 210, y: 944, w: 230, h: 58, text: ["Switch players"] },
        { id: "end", kind: "end", x: 450, y: 944, w: 120, h: 44, text: ["End"] },
      ],
      // Each arrow is a list of corners. "at" is where its yes or no goes.
      arrows: [
        { path: [[210, 52], [210, 80]] },
        { path: [[210, 144], [210, 181]] },
        { path: [[210, 239], [210, 277]] },
        { path: [[210, 335], [210, 363]] },
        { path: [[330, 422], [370, 422]], label: "yes", at: [345, 445] },
        { path: [[450, 390], [450, 306], [320, 306]] },
        { path: [[210, 481], [210, 514]], label: "no", at: [229, 502] },
        { path: [[210, 578], [210, 609]] },
        { path: [[330, 668], [370, 668]], label: "yes", at: [345, 691] },
        { path: [[210, 727], [210, 757]], label: "no", at: [229, 746] },
        { path: [[330, 816], [370, 816]], label: "yes", at: [345, 839] },
        { path: [[210, 875], [210, 915]], label: "no", at: [229, 899] },
        { path: [[95, 944], [36, 944], [36, 210], [100, 210]] },
        { path: [[531, 668], [562, 668], [562, 944], [510, 944]] },
        { path: [[450, 845], [450, 922]] },
      ],
    },

    // Hints open one at a time. Words in `backticks` show as code.
    steps: [
      {
        name: "Draw the board",
        task: [
          "The nine spots live in a list called `board`. The starter code prints the top row and a line under it. Print the middle row, another line, and the bottom row.",
          "A list counts from 0, so the spot a player calls 4 is `board[3]`. The small numbers below are the ones your code uses.",
        ],
        visual: "indexes",
        sample: "1 | 2 | 3\n--+---+--\n4 | 5 | 6\n--+---+--\n7 | 8 | 9",
        hints: [
          { text: "Copy the two lines that print the top row and paste them below. Then change which spots they use. The middle row starts at `board[3]`." },
          { text: "Here's the middle row. The bottom row works the same way, with 6, 7 and 8.", code: 'print(board[3] + " | " + board[4] + " | " + board[5])\nprint("--+---+--")' },
        ],
        ref: ["lists"],
        runs: [{ inputs: [], check: showsBoard("123456789", "I found a board, but its spots aren't 1 to 9 in order. Check the number in each `board[ ]`.") }],
      },
      {
        name: "Place a mark",
        task: [
          "Ask the player for a spot with `input()` and save the answer in a variable called `spot`. Lower down, at STEP 2 AGAIN, put `player` into that spot on the board.",
          "Players type 1 to 9, but the list counts 0 to 8. Turn the answer into a number and take away 1.",
          "Delete the `break` line too. Now the loop goes around again and draws the board with your mark on it. Every mark is an X for now.",
        ],
        visual: "minus",
        sample: "Player X, pick a spot: «5»\n1 | 2 | 3\n--+---+--\n4 | X | 6\n--+---+--\n7 | 8 | 9",
        hints: [
          { text: "`input()` always gives you text. Wrap it in `int( )` to get a number, then subtract 1 so it matches the list." },
          { text: "Fill in the blanks. The first line asks. The second line goes at STEP 2 AGAIN and changes one spot in the list.", code: 'spot = int(input("Player " + player + ", pick a spot: ")) - ___\nboard[___] = player' },
        ],
        ref: ["change", "int"],
        runs: [
          { inputs: [5], check: (r) => (r.asked ? showsBoard("1234X6789", boardsIn(r.out).length < 2 ? "The board wasn't drawn again after the move. Did you delete the `break` line?" : "The X didn't land on spot 5. Did you take away 1?")(r) : "Your program never asked for a spot.") },
          { inputs: [9], check: showsBoard("12345678X", "The X didn't land on spot 9. Did you take away 1?") },
        ],
      },
      {
        name: "Take turns",
        task: [
          "After each move, switch players. If `player` is X, make it O. Otherwise, make it X.",
          "Put this near the bottom of the loop, right after the line that counts the turn.",
        ],
        sample: "Player X, pick a spot: «1»\nX | 2 | 3\n--+---+--\n4 | 5 | 6\n--+---+--\n7 | 8 | 9\nPlayer O, pick a spot: «5»\nX | 2 | 3\n--+---+--\n4 | O | 6\n--+---+--\n7 | 8 | 9",
        hints: [
          { text: "This is an if and an else. Remember that `==` compares two things and `=` changes one." },
          { text: "Finish the else.", code: 'if player == "X":\n    player = "O"\nelse:\n    ___' },
        ],
        ref: ["flip"],
        runs: [
          { inputs: [1, 5], check: showsBoard("X234O6789", "The second player should be O. After spots 1 and 5, spot 1 is X and spot 5 is O.") },
          { inputs: [1, 5, 9], check: showsBoard("X234O678X", "The third turn should go back to X. After spots 1, 5 and 9, spot 9 is X.") },
        ],
      },
      {
        name: "Block taken spots",
        task: [
          "Right now a player can cover up the other player's mark. Try it: press Run and pick the same spot twice.",
          "After you ask for a spot, check whether it already has an X or an O. While it does, say it's taken and ask again.",
        ],
        sample: "Player X, pick a spot: «1»\n\nPlayer O, pick a spot: «1»\nThat spot is taken.\nPick another spot: «2»\nX | O | 3\n--+---+--\n4 | 5 | 6\n--+---+--\n7 | 8 | 9",
        hints: [
          { text: "Use a while loop, like the one in The locked door. It keeps asking as long as the spot has an X or an O in it." },
          { text: "Write the whole check on both sides of `or`. Inside the loop, ask again and save the new answer in `spot`.", code: 'while board[spot] == "X" or board[spot] == ___:\n    print("That spot is taken.")\n    spot = ___' },
        ],
        ref: ["or", "int"],
        runs: [
          { inputs: [1, 1, 2], check: (r) => {
            const last = boardsIn(r.out).pop();
            if (last === "XO3456789") return null;
            return last && last[0] === "O" ? "O took spot 1 from X. A taken spot shouldn't change." : "X picked 1. O tried 1, then picked 2. After that, spot 1 should be X and spot 2 should be O.";
          } },
          { inputs: [1, 2, 2, 1, 3], check: showsBoard("XOX456789", "X picked 2, then 1, and both were taken. The game should keep asking until X picks an open spot, and it should still be X's turn.") },
        ],
      },
      {
        name: "Find a winner",
        task: [
          "There are 8 ways to win. Check each one after a move. If all three spots match, save the player's mark in `winner`. Do this before you switch players.",
          "Then change the while line so the game also stops when there's a winner. After the loop, print who won. That code isn't indented.",
        ],
        visual: "lines",
        sample: "Player X, pick a spot: «3»\nX wins!",
        hints: [
          { text: "Each way to win is its own if. The top row wins when `board[0]`, `board[1]` and `board[2]` are all the same. Write that one, test it, then copy it 7 times and change the numbers." },
          { text: "Here's the top row, the new while line, and the end of the game.", code: 'if board[0] == board[1] == board[2]:\n    winner = player\n\nwhile turns < 9 and winner == "":\n\nif winner != "":\n    print(winner + " wins!")' },
        ],
        ref: ["three", "and"],
        runs: xWins.concat([{ inputs: [1, 4, 2, 5, 9, 6], check: endsWith("O", "the middle row") }]),
      },
      {
        name: "Finish the game",
        task: [
          "If all 9 spots fill up and nobody has three in a row, it's a tie. The loop already stops after 9 turns, so check for this after the loop.",
          "Draw the board one last time before you print how it ended, so the players can see the final move.",
        ],
        sample: "Player X, pick a spot: «9»\nX | O | X\n--+---+--\nX | O | O\n--+---+--\nO | X | X\nIt's a tie!",
        hints: [
          { text: "When the loop ends, either `winner` has a mark in it or it's still empty. An empty `winner` means a tie, so add an else." },
          { text: "Copy your drawing code to the spot after the loop and take away the indent. Then finish the else.", code: 'if winner != "":\n    print(winner + " wins!")\nelse:\n    ___' },
        ],
        ref: ["three"],
        runs: [
          { inputs: [1, 2, 3, 5, 4, 6, 8, 7, 9], check: (r) => {
            if (r.asking) return "All 9 spots were full, but the game kept asking for another one.";
            if (saysWinner(r.end, "X") || saysWinner(r.end, "O")) return "The board filled up with no three in a row, but the game said someone won.";
            if (!saysTie(r.end)) return "The board filled up with no three in a row, but the game didn't say it's a tie.";
            return showsBoard("XOXXOOOXX", "The game ended, but the last move isn't on the board. Draw the board again after the loop.")(r);
          } },
          { inputs: [1, 4, 2, 5, 6, 7, 8, 9, 3], check: (r) => endsWith("X", "the top row, on the very last turn")(r) || (saysTie(r.end) ? "X won on the last turn, but the game also said it's a tie." : null) },
          { inputs: [1, 1, 2, 3, 5, 4, 6, 8, 7, 9], check: (r) => (!r.asking && saysTie(r.end) ? null : "Someone picked a taken spot, and then the game ended at the wrong time. A taken spot shouldn't count as a turn.") },
        ],
      },
    ],

    done: {
      text: "You wrote a whole game. Download it to keep the file, or keep going:",
      ideas: ["Ask for both players' names and use them.", "Say something helpful when a player types 12.", "Swap X and O for two emojis.", "Keep score and ask to play again.", "Make the computer pick O's spot with random."],
    },

    // The reference. Examples use other topics on purpose, so nobody can paste them in.
    reference: [
      { id: "lists", name: "Lists hold many values", isNew: true, text: "A list keeps things in order inside one variable. Get one out with its number in square brackets. Counting starts at 0.", code: 'snacks = ["chips", "grapes", "pretzels"]\nprint(snacks[0])   # chips\nprint(snacks[2])   # pretzels' },
      { id: "change", name: "Change one thing in a list", isNew: true, text: "Put the spot you want on the left of the equals sign.", code: 'snacks = ["chips", "grapes", "pretzels"]\nsnacks[1] = "mango"\nprint(snacks[1])   # mango' },
      { id: "int", name: "Ask for a number", href: "#types/notes", text: "input() gives you text. int() turns it into a number you can do math with.", code: 'floor = int(input("Which floor? "))\nprint(floor - 1)' },
      { id: "flip", name: "Flip between two values", href: "#conditionals/notes", text: "Check what it is now, then change it to the other one.", code: 'if light == "on":\n    light = "off"\nelse:\n    light = "on"' },
      { id: "or", name: "or: is at least one true?", href: "#conditionals/notes", text: "Write a full comparison on both sides.", code: 'while pet == "shark" or pet == "bear":\n    print("Too dangerous!")\n    pet = input("Pick another pet: ")' },
      { id: "three", name: "Are three things the same?", text: "You can chain == to compare more than two things.", code: 'if dice1 == dice2 == dice3:\n    print("Triple!")' },
      { id: "and", name: "Loop while two things are true", href: "#loops/notes", text: "With and, the loop stops as soon as either one is false. An empty string \"\" is a good way to say nothing has happened yet.", code: 'found = ""\ntries = 0\nwhile tries < 5 and found == "":\n    found = input("Anything there? ")\n    tries = tries + 1' },
    ],
  };

  C2C.PROJECTS = [
    TICTACTOE,
    { id: "quiz", name: "Quiz Game", soon: true, blurb: "Write your own questions, then let the program ask them and keep score." },
  ];
  C2C.WIN_LINES = LINES.map(([line]) => line);
  // How far the student is: { done: [true, false, ...], count, next, started, complete, label, href }
  C2C.projectStatus = function (p) {
    if (p.soon) return { label: "Coming soon" };
    const saved = C2C.Store.projects()[p.id] || {};
    const done = p.steps.map((s, i) => !!saved.complete || !!(saved.steps || {})[i + 1]);
    const count = done.filter(Boolean).length;
    const next = done.indexOf(false) + 1 || p.steps.length; // the first step left to do
    const started = saved.code !== undefined;
    return {
      done, count, next, started, complete: count === p.steps.length,
      label: count === p.steps.length ? "Done" : started ? count + " of " + p.steps.length + " steps done" : "Not started",
      href: "#projects/" + p.id + "/" + next,
    };
  };
  C2C.project = (id) => C2C.PROJECTS.find((p) => p.id === id && !p.soon) || null;
})();
