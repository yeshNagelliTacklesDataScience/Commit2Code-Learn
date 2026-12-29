# Commit2Code Python Lab

A website where students read lessons, do practice exercises, play coding games,
and run real Python right in the browser. Accounts are free and optional: guests
can use every lesson and game. Live at **learn.commit2code.org**.

## What's in this folder

| File | What it does |
|---|---|
| `index.html` | The landing page and all the lesson content: every reference card and exercise |
| `styles.css` | Colors, fonts, lessons, and live games |
| `pages.css` | The landing page, sign-up, dashboard, class page, admin page, and solo games |
| `store.js` | The list of exercises, what counts as finishing each one, and the work saved in the browser |
| `app.js` | Moving between pages, Run/Stop buttons, hints, and Download |
| `lesson.js` | The lesson page: one exercise at a time, the notes, and the games at the end |
| `project-data.js` | The guided projects: steps, hints, flowchart, reference, and checks. **Edit this to change or add a project.** |
| `projects.js` | The Projects pages |
| `projects.css` | How the Projects pages look |
| `py-worker.js` | Runs the students' Python code (using Pyodide) |
| `email-link.js` | Opens the dashboard when someone clicks the link in the verification email |
| `cloud.js` | Accounts, saving work online, classes, and leaderboards (uses Firebase) |
| `pages.js` | The screens for sign-up, the dashboard, account settings, and teachers' classes |
| `admin.js` | The owner's admin page |
| `games.js` | Team games (Debug Race, Escape Room, Coding Relay) and the projector scoreboard |
| `solo.js` | Solo games (Gauntlet, Daily Challenge, Code Golf) |
| `game-data.js` | Every game round and puzzle, sorted by topic. **This is the file to edit to add rounds.** |
| `live.js` | Live games: the Join a game page and the host's live leaderboard (uses Firebase) |
| `firestore.rules` | Security rules for accounts, classes, saved work, and leaderboards |
| `database.rules.json` | Security rules for live game rooms |
| `firebase.json` | Settings for testing with a pretend Firebase on your own computer |
| `tests/` | Checks for the security rules, the puzzles and the projects |
| `CNAME` | Keeps the custom domain (learn.commit2code.org) working. Don't delete it. |
| `README.md` | These instructions |

## Accounts

- **Students** pick a username for the leaderboards. **Teachers** give the name
  their students will see. Both use an email and password, and have to click the
  link in an email before the account works.
- Sign-up asks for a birth year. Anyone under 13 is sent to guest mode instead.
  The birth year is never saved or sent anywhere.
- Work done as a guest moves into the account when someone signs up.
- **Google sign-in is built but off.** To turn it on, enable Google in the Firebase
  console (**Authentication → Sign-in method**), then set `googleSignIn: true` at the
  top of `cloud.js`.

### Links in the emails

`email-link.js` lets the link in the verification email open this site, verify the
email, and show the dashboard at once. It needs one setting in the Firebase console:
under **Authentication → Templates → Email address verification**, click the pencil,
then **Customize action URL**, and enter `https://learn.commit2code.org/`. Until then the link
opens Firebase's own page first, with a **Continue** button. Password reset links use
the same address, and `email-link.js` passes them on to Firebase's page.

Someone who opens the link in another browser or on their phone has to log in there. If
the page they signed up on is still open, it moves to the dashboard by itself.

### Classes

A teacher opens **My classes**, makes a class, and shares its 6-character join code.
Students type it on their dashboard, or when they sign up. The teacher sees each
student's class name, when they were last active, and which exercises they've
finished, but never their email or their code. **Make a new code** stops the old one
from working.

### Admin page

Go to `learn.commit2code.org/#admin` and log in with the owner account. It shows how
many accounts and classes there are, and looks up one account at a time by email. You
can send a password reset, clear a username, or block an account.

Blocking stops an account from saving work, joining classes, or hosting. To stop
someone from logging in at all, also disable them in the Firebase console
(**Authentication → Users**).

The owner is set by account id in both rules files (`gbN7…`), not by anything on the site.

### Privacy page

The page at `#privacy` says what the site saves and who can see it. It's in `index.html`
(look for `tab-privacy`). If you change what the site saves, or who can see it, update that page and its date.

### Deleting an account

Students and teachers can delete their own account at the bottom of the account page
(`#account`). They type their password, and it removes the login, username, saved work,
leaderboard scores and place in any class. For a teacher it also removes their classes.
Students in those classes keep their accounts. The owner's account can't be deleted this way.

When a parent asks and has the account's email and password, that's the easiest way. If
they don't, remove its data in the Firebase console under
its user id: `users`, `usernames`, `progress` (and the `code` and `projects` lists inside it), `gameStats`, the class member entry,
its `entries` in `golfBoards` and in each class's `golf`, then the account itself under
**Authentication → Users**. A blocked account's id stays in `blocked` in both databases.

To take a student out of one class, the teacher uses **Remove from class** on the class
page. The student keeps their account, but the class code won't let them back in. To undo
it, open **Removed students** under the class list and click **Let back in**, then have
them type the code again. Someone who makes a whole new account can still join, so make a
new code too if that's a worry.

### Security rules

The two rules files control who can read and change what. Changing them here doesn't
change Firebase. After editing one, paste the whole file into the Firebase console and
click **Publish**:

- `firestore.rules` goes in **Firestore Database → Rules**
- `database.rules.json` goes in **Realtime Database → Rules**

## Before each class

Open the site **on one of the club's computers** and run one exercise.

- The first time, the site downloads Python (about 10 MB), which can take 10–30
  seconds. The top bar says **Python ready** with an amber square when it's done. After
  that it loads much faster.
- If it stays on "Loading Python…" or shows an error, the club's network may be
  blocking `cdn.jsdelivr.net`. Ask whoever manages the network to allow that
  address.

## Getting back to the dashboard

Every lesson, project and game has a **← Dashboard** link at the top left, and **Dashboard**
is the first link in the header. For teachers the link says **← My classes**. If a student
leaves a team game or live game before it ends, their dashboard shows **Back to the game**.

## Lessons

A lesson shows one exercise at a time. The numbered boxes at the top jump to any
exercise, and turn black when it's done. Nothing is locked.

- **Notes** opens the lesson's notes beside the code. They stay open until the
  student closes them.
- **Play a game** opens the end of the lesson, where each game is already set to
  that topic. Finishing the last exercise goes there too.
- After a Gauntlet run, **Practice this** opens an exercise that matches the last
  question the student missed.

**Links you can share:** `#loops` opens the next exercise the student hasn't
finished, `#loops/e15` opens one exercise, and `#loops/notes` shows every note on
a full page, which works well on a projector.

## Projects

Click **Projects** at the top. A student gets code that already runs and adds one step
at a time. Beside the code there are four tabs:

- **This step**: what to add, what it should print, and hints that open one at a time.
- **Flowchart**: the whole program. Shapes turn black as steps are finished, and the
  amber ones are the step they're on.
- **Sample run**: part of a finished game.
- **Reference**: the Python they need, with this step's cards first.

**Run** plays the student's own program. **Check my code** plays it automatically with
set answers and checks off each step that works. Students can write their own messages
and draw the board their own way, as long as open spots keep their numbers. A step stays
checked off even if a later change breaks it.

**Links you can share:** `#projects/tictactoe` shows what they'll build, which works well
on a projector, and `#projects/tictactoe/3` opens step 3.

Code, opened hints and finished projects save to the student's account. The steps in between
are saved only in the browser, so on a different computer a student presses **Check my
code** once to get them back. Teachers can't see projects on the class page yet.

### Adding a project

Projects are in `project-data.js`. Copy `TICTACTOE`, change it, and add it to `PROJECTS`
(that's where the Quiz Game placeholder is). Keep its `id` the same once students use it.

- `starter` is the code students begin with.
- `flow` is the flowchart: each shape has a place, a size and the step it belongs to.
- `steps` has the instructions, a sample run, up to 20 hints in the whole project, and
  `runs`: the answers to type in and a check that returns what's wrong, or `null`.
  Every check must still pass on the finished program.
- `reference` has the cards. Use examples from a different topic, so they can't be pasted in.

Then add its answers to `tests/check-projects.mjs` and run `node tests/check-projects.mjs`.

Last, add its `id` to `projectIds()` near the top of `firestore.rules` and publish the rules
in Firebase. Until you do, students' work on it won't save to their accounts.

`input()` doesn't work inside a function on this site, so plan projects without that.

## Solo games

Click **Games** at the top. Students pick a game and the topics they want.

- **Gauntlet**: predict what the code prints. Levels get harder, and 3 wrong answers
  end the run.
- **Daily Challenge**: one broken program a day, with a streak for solving it every
  day.
- **Code Golf**: print the goal in as few characters as possible. Scores from
  accounts go on a leaderboard for everyone and one for each class. Only usernames
  are shown.

Code Golf scores are checked in the player's browser, so a determined student could
fake one. Clear the username from the admin page if that happens.

## Team games

Click **Games** at the top, then **play a team game** at the bottom of the page.
Students can play these anytime. In class, live games (below) are the main way to play.
There are three games, and each one works with any topic or a mix of topics:

- **Debug Race**: teams fix broken code. The site checks each fix automatically.
- **Escape Room**: teams predict what code prints to unlock each door. Easy doors
  come first.
- **Coding Relay**: one shared editor per team. Each player adds one line, then
  passes the keyboard. The site checks the finished program.

Every game shuffles its rounds, so playing again gives different ones.

**Sharing a game:** pick a game and topics, and the setup screen shows a link,
like `learn.commit2code.org/#games/debug/variables+loops`. Put it on a slide or
a QR code so every team lands on the right game.

**Check codes:** when a team finishes a round or a game, their screen shows a
3-letter check code. They call it out, and you can type it into **Check a code**
on the scoreboard to confirm it's real before awarding points.

### Projector scoreboard

In Team games, click **Projector scoreboard** on the computer hooked up to
the projector (or go to `#games/scoreboard`).

- Click a team name to rename it. Add up to 8 teams.
- **Keys:** 1–8 give that team a point, Shift + 1–8 take one away, Space
  starts/pauses the timer, Esc closes the scoreboard.
- Timer presets: 1, 3, 5, or 10 minutes, plus +30 seconds. The screen flashes and
  beeps when time runs out.
- **Show winner** puts the leading team on screen with confetti.
- Scores are saved on that computer, so a refresh won't lose them. Use **Reset
  scores** to start fresh.

### Live games (automatic leaderboard)

Students join from their own computers, and the projector's leaderboard updates
by itself. Students don't need accounts, but the host does.

1. On the projector computer, open **My classes** and click **Start a live
   game** (or use **Host a live game** in Team games). Log in if it asks. Any
   account with a verified email can host, with up to 3 rooms open at once.
2. Pick the game, topics, number of rounds, and scoring, then click **Create game**.
   For a **Coding Relay**, pick the challenge and time per turn. Every team gets the
   same challenge, and each team joins on one computer with their team name.
3. Students click **Join a game**, type the 5-letter
   code and their first name, or scan the QR code on the screen.
4. Click **Start game**. Everyone gets the same rounds in the same order, and
   the board shows each player's progress, points, and finishing place.
5. Click **End game** to show the podium. **Play again with the same players**
   starts a fresh round in the same room, and **New game** closes the room.

Scoring: points for each round solved (you choose 0, 1, or 2), plus an optional
bonus for the first three players to finish everything (+5, +3, +2).

- Click the × next to a name to remove a player. They could still come back as a new
  guest, so click **Lock game** once everyone is in. Players already in the game can still
  refresh and come back.
- A room holds up to 60 players. To change that, change `SEATS` in `live.js` and the
  `seats` line in `database.rules.json`.
- Finish times come from Firebase's clock, and a score can't go up before the game starts
  or faster than one round every 2 seconds. Answers are still checked on the player's own
  computer, so a determined student could fake a slower score.
- If a student refreshes the page, they rejoin automatically where they left off.
- On a shared computer, press **Log out** when you're done.
- Rooms delete themselves after 12 hours.
- Live games use Google's Firebase. If a club's network blocks it, students see
  a "Couldn't connect" message. You can still use the regular games with check codes.

Firebase project: `commit2code-games`.

### Adding game rounds

Open `game-data.js`. Each round is one line inside `DEBUG`, `ESCAPE`, `RELAY`,
`GAUNTLET`, `DAILY`, or `GOLF`, and each has a `topic`. Copy an existing round, give it a new `id`, and change
the code. Write each line of Python as its own `"..."` inside `L( )`, with 4
spaces for an indent.

- **Debug Race:** `code` is the broken code, and `expected` is exactly what the
  fixed program prints. Use `\n` between lines.
- **Escape Room:** just write the `code`. The site runs it to find the answer.
  Avoid `input()`.
- **Gauntlet:** `answer` is what the code prints, `wrong` has the other choices, and
  `tier` is 1 (easy) to 4 (hard). `ex` is the exercise to practice after missing it
  (leave it out if the topic has no lesson yet).
- **Daily Challenge:** `code` is broken, and `expected` is what the fixed program prints.
- **Code Golf:** `code` is a long version that works, and `par` is a good score. Don't
  change a puzzle's `id` or its goal later, because leaderboard scores belong to it.
- **New topic:** add it to `TOPICS` at the top of the file, then add
  rounds with that topic. The games will offer it automatically.

Run `node tests/check-game-data.mjs` afterwards. It runs every solo puzzle in Python
and tells you if an answer is wrong.

## How students' work is saved

- **Guests:** everything saves in that browser on that computer. If the browser data
  gets cleared, it's gone.
- **Accounts:** code, projects, finished exercises, and solo game scores also save online, a few
  seconds after each run and every 30 seconds while typing. Logging out removes the
  account's work from that computer, so shared computers are fine.

## Making changes later

To fix a typo or add a lesson, edit `index.html`, then upload it again on GitHub:
open the repository, click **Add file**, then **Upload files**, and drag in the
new version. The live site updates in a minute or two.

**If you change any `.css` or `.js` file,** also bump
the version number where `index.html` loads it (for example, change
`games.js?v=9` to `games.js?v=10`) and upload `index.html` too. Otherwise browsers
can keep the old copy for up to 10 minutes and the page may not load correctly.
(`py-worker.js` gets its number in `app.js`.)

Each lesson is a `<section class="tab-panel lesson">` in `index.html`, with its notes
in `lesson-notes` and its exercises in `lesson-work`. To add an exercise, copy an
existing `<article class="exercise">` and give it a unique `data-ex` value (the next
free one is `e25`). Then add it to `LESSONS` in `store.js` with a rule for what counts
as finished. The order in `LESSONS` is the order students see, and the numbers are
added for you. Put `data-practice="e25"` on a note's card to link it to an exercise.

To add a lesson, copy a whole section, give it a new `id` (like `tab-lists`), and add
it to `LESSONS` in `store.js`, `LESSON_TABS` in `app.js`, and `lessonPages` in
`pages.js`.

## Testing without touching the real Firebase

You need Node.js, Java, and Python 3. In a copy of this folder:

1. Run `npm install --no-save firebase@10.12.2 @firebase/rules-unit-testing@3 firebase-tools@13`.
2. Run `npx firebase emulators:start --project commit2code-games` and leave it open.
3. In another window, run `node tests/rules-test.mjs`. It should end with
   `186 passed, 0 failed`.
4. To click around the site with pretend accounts, run `python3 -m http.server 8000`
   and open `http://localhost:8000/?emulator`. Links from verification emails show up
   in the emulator's window.

## Keyboard tips for students

- **Ctrl + Enter** runs the code.
- **Tab** indents a line by 4 spaces, and **Shift + Tab** un-indents it. Select a few lines to
  move them all at once.
- After a line ending in `:`, pressing Enter indents the next line automatically.
- To leave a code box with the keyboard, press **Esc** and then **Tab**.
