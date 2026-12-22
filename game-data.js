// =====================================================================
// Game Room rounds
// ---------------------------------------------------------------------
// Every round has a "topic" that matches one of the TOPICS below.
// To add rounds for a new topic (like lists), add the topic to TOPICS,
// then add rounds below with that topic. The games pick them up
// automatically. Write each line of code as its own "..." in L( ).
// =====================================================================
(function () {
  "use strict";
  const L = (...lines) => lines.join("\n");

  const TOPICS = [
    { id: "print", label: "Print & Input" },
    { id: "variables", label: "Variables" },
    { id: "types", label: "Data Types" },
    { id: "conditionals", label: "If / Elif / Else" },
    { id: "loops", label: "Loops" },
    { id: "methods", label: "Methods" },
    { id: "collections", label: "Collections" },
  ];

  // ------------------------------------------------------------------
  // DEBUG RACE: broken code + the exact output it should print once fixed.
  // "inputs" are typed in automatically when the program asks a question.
  // ------------------------------------------------------------------
  const DEBUG = [
    // Print & Input
    { id: "p-d1", topic: "print", code: L('Print("Hello!")'), expected: "Hello!", hint: "Python only knows print with a lowercase p." },
    { id: "p-d2", topic: "print", code: L('print("Python is fun)'), expected: "Python is fun", hint: "Count the quotation marks." },
    { id: "p-d3", topic: "print", code: L('print("Ready, set, go!"'), expected: "Ready, set, go!", hint: "Every ( needs a matching )." },
    { id: "p-d4", topic: "print", code: L("print(Good job)"), expected: "Good job", hint: "Text needs quotes around it." },
    { id: "p-d5", topic: "print", code: L('print("My favorite color is" + "blue")'), expected: "My favorite color is blue", hint: "This one runs, but look closely at the output. Something is missing between the words." },
    { id: "p-d6", topic: "print", code: L('print("Line one")', 'print "Line two"'), expected: "Line one\nLine two", hint: "Compare line 2 to line 1." },
    { id: "p-d7", topic: "print", code: L('name = input("Name? ")', 'print("Hi " + Name)'), inputs: ["Sam"], expected: "Name? Sam\nHi Sam", hint: "Capital letters matter in names." },
    { id: "p-d8", topic: "print", code: L("print('Hello\")"), expected: "Hello", hint: "Both quotes have to be the same kind." },

    // Variables
    { id: "v-d1", topic: "variables", code: L('my name = "Ava"', "print(my name)"), expected: "Ava", hint: "Variable names can't have spaces. Use an underscore." },
    { id: "v-d2", topic: "variables", code: L("food = pizza", "print(food)"), expected: "pizza", hint: "The value is text, so it needs quotes." },
    { id: "v-d3", topic: "variables", code: L('color = "green"', 'print("color")'), expected: "green", hint: "Quotes print the exact word. No quotes print what's in the box." },
    { id: "v-d4", topic: "variables", code: L('pet = "dog"', "print(Pet)"), expected: "dog", hint: "Check the capital letters." },
    { id: "v-d5", topic: "variables", code: L('city = "Joliet"', 'print("I live in" + city)'), expected: "I live in Joliet", hint: "It runs, but the words are squished together." },
    { id: "v-d6", topic: "variables", code: L('1st_place = "Maya"', "print(1st_place)"), expected: "Maya", hint: "Variable names can't start with a number." },
    { id: "v-d7", topic: "variables", code: L('animal = "cat"', 'sound = "meow"', 'print(animal + " says " + Sound)'), expected: "cat says meow", hint: "One variable name is spelled differently." },
    { id: "v-d8", topic: "variables", code: L('game = "Minecraft"', 'print("I play " game)'), expected: "I play Minecraft", hint: "What joins two strings together?" },

    // Data types
    { id: "t-d1", topic: "types", code: L("age = 12", 'print("I am " + age)'), expected: "I am 12", hint: "You can't join a number to text. Use str()." },
    { id: "t-d2", topic: "types", code: L("print(6 x 7)"), expected: "42", hint: "Python uses a different symbol for multiply." },
    { id: "t-d3", topic: "types", code: L('print("5" + "5")'), expected: "10", hint: "It runs, but it's gluing text instead of adding numbers." },
    { id: "t-d4", topic: "types", code: L('age = input("Age? ")', "print(age + 1)"), inputs: ["12"], expected: "Age? 12\n13", hint: "input() always gives a string. Turn it into a number." },
    { id: "t-d5", topic: "types", code: L('num = int(input("Number? ")', "print(num * 2)"), inputs: ["4"], expected: "Number? 4\n8", hint: "Count the ( and the ) on line 1." },
    { id: "t-d6", topic: "types", code: L("price = 3", 'print("Total: " + str(price * 2)'), expected: "Total: 6", hint: "Count the parentheses." },
    { id: "t-d7", topic: "types", code: L('cookies = "12"', "kids = 4", "print(cookies / kids)"), expected: "3.0", hint: "You can't divide a string. Is cookies a number?" },
    { id: "t-d8", topic: "types", code: L('score = int("ten")', "print(score + 5)"), expected: "15", hint: "int() only understands digits." },

    // If / Elif / Else
    { id: "c-d1", topic: "conditionals", code: L("age = 13", "if age = 13:", '    print("Teen!")'), expected: "Teen!", hint: "One = stores. What compares?" },
    { id: "c-d2", topic: "conditionals", code: L('answer = "yes"', 'if answer == "yes"', '    print("Great!")'), expected: "Great!", hint: "The if line is missing something at the end." },
    { id: "c-d3", topic: "conditionals", code: L("x = 5", "if x > 3:", 'print("Big number")'), expected: "Big number", hint: "Code inside an if needs to be indented." },
    { id: "c-d4", topic: "conditionals", code: L("is_fun = true", "if is_fun:", '    print("Let\'s play!")'), expected: "Let's play!", hint: "Booleans start with a capital letter." },
    { id: "c-d5", topic: "conditionals", code: L("temp = 90", "if temp > 60:", '    print("Nice")', "elif temp > 85:", '    print("Hot!")'), expected: "Hot!", hint: "It runs, but Python stops at the first True check. Think about the order." },
    { id: "c-d6", topic: "conditionals", code: L('word = "Yes"', 'if word == "yes":', '    print("Matched!")', "else:", '    print("No match")'), expected: "Matched!", hint: "Is \"Yes\" the same as \"yes\" to Python?" },
    { id: "c-d7", topic: "conditionals", code: L("score = 75", "if score >= 90:", '    print("A")', "else score >= 70:", '    print("C")'), expected: "C", hint: "else can't have a condition. Which word can?" },
    { id: "c-d8", topic: "conditionals", code: L('age = input("Age? ")', "if age >= 13:", '    print("Teen")', "else:", '    print("Kid")'), inputs: ["15"], expected: "Age? 15\nTeen", hint: "You can't compare a string to a number. Use int()." },

    // Loops
    { id: "l-d1", topic: "loops", code: L("for i in range(3)", '    print("Hi")'), expected: "Hi\nHi\nHi", hint: "The for line is missing something at the end." },
    { id: "l-d2", topic: "loops", code: L("for i in range(1, 5):", "    print(i)"), expected: "1\n2\n3\n4\n5", hint: "It runs, but range stops before the last number." },
    { id: "l-d3", topic: "loops", code: L("count = 3", "while count > 0:", "    print(count)", "count = count - 1", 'print("Go!")'), expected: "3\n2\n1\nGo!", hint: "This loop never ends! Which line should be inside the loop?" },
    { id: "l-d4", topic: "loops", code: L("for i in range(3):", '    print("Number " + i)'), expected: "Number 0\nNumber 1\nNumber 2", hint: "i is a number. Turn it into text." },
    { id: "l-d5", topic: "loops", code: L("total = 0", "for n in range(1, 4):", "    total = total + n", "    print(total)"), expected: "6", hint: "It prints too many times. Should the print be inside the loop?" },
    { id: "l-d6", topic: "loops", code: L('for letter in "dog"', "    print(letter)"), expected: "d\no\ng", hint: "Look at the end of the first line." },
    { id: "l-d7", topic: "loops", code: L("n = 0", "while n < 3:", '    print("Loop!")'), expected: "Loop!\nLoop!\nLoop!", hint: "This never ends! n never changes." },
    { id: "l-d8", topic: "loops", code: L("for i in range(0, 10, 2):", "    print(i)"), expected: "2\n4\n6\n8\n10", hint: "It runs, but it starts and stops at the wrong numbers." },
  ];

  // ------------------------------------------------------------------
  // ESCAPE ROOM: students predict the output. The site runs the code to
  // get the answer, so you only write the code. Level 1 = easy, 3 = hard.
  // Avoid input() here.
  // ------------------------------------------------------------------
  const ESCAPE = [
    // Print & Input
    { id: "p-e1", topic: "print", level: 1, code: L('print("Hello")', 'print("World")') },
    { id: "p-e2", topic: "print", level: 1, code: L('print("Ha" + "ha")') },
    { id: "p-e3", topic: "print", level: 2, code: L('print("Go" + " " + "team")') },
    { id: "p-e4", topic: "print", level: 2, code: L('print("Hi" + "!" + "!")') },
    { id: "p-e5", topic: "print", level: 2, code: L('print("A")', 'print("B" + "C")') },
    { id: "p-e6", topic: "print", level: 3, code: L('print("3" + "4")') },
    { id: "p-e7", topic: "print", level: 3, code: L('print("abc" + "123" + "xyz")') },

    // Variables
    { id: "v-e1", topic: "variables", level: 1, code: L('x = "pizza"', "print(x)") },
    { id: "v-e2", topic: "variables", level: 1, code: L('pet = "cat"', 'print("pet")') },
    { id: "v-e3", topic: "variables", level: 2, code: L('a = "sun"', 'a = "moon"', "print(a)") },
    { id: "v-e4", topic: "variables", level: 2, code: L('first = "ice"', 'second = "cream"', "print(first + second)") },
    { id: "v-e5", topic: "variables", level: 2, code: L('name = "Leo"', 'print("Hi " + name + "!")') },
    { id: "v-e6", topic: "variables", level: 3, code: L('word = "bat"', 'word = word + "man"', "print(word)") },
    { id: "v-e7", topic: "variables", level: 3, code: L('a = "red"', "b = a", 'a = "blue"', "print(b)") },

    // Data types
    { id: "t-e1", topic: "types", level: 1, code: L("print(3 + 4)") },
    { id: "t-e2", topic: "types", level: 1, code: L('print("3" + "4")') },
    { id: "t-e3", topic: "types", level: 2, code: L("x = 5", "print(x * 3)") },
    { id: "t-e4", topic: "types", level: 2, code: L("age = 11", 'print("Age " + str(age + 1))') },
    { id: "t-e5", topic: "types", level: 2, code: L("print(7 / 2)") },
    { id: "t-e6", topic: "types", level: 3, code: L("print(10 / 2)") },
    { id: "t-e7", topic: "types", level: 3, code: L('print(int("7") + 3)') },
    { id: "t-e8", topic: "types", level: 3, code: L("print(str(2) + str(2))") },

    // If / Elif / Else
    { id: "c-e1", topic: "conditionals", level: 1, code: L("print(5 > 2)") },
    { id: "c-e2", topic: "conditionals", level: 1, code: L("print(4 == 5)") },
    { id: "c-e3", topic: "conditionals", level: 2, code: L("x = 10", "if x > 5:", '    print("big")', "else:", '    print("small")') },
    { id: "c-e4", topic: "conditionals", level: 2, code: L('print("cat" == "Cat")') },
    { id: "c-e5", topic: "conditionals", level: 2, code: L("score = 80", "if score >= 90:", '    print("A")', "elif score >= 70:", '    print("B")', "else:", '    print("C")') },
    { id: "c-e6", topic: "conditionals", level: 3, code: L("x = 7", "if x > 5:", '    print("one")', "if x > 6:", '    print("two")') },
    { id: "c-e7", topic: "conditionals", level: 3, code: L("temp = 50", "if temp > 80:", '    print("hot")', "elif temp > 60:", '    print("warm")', "else:", '    print("cold")') },
    { id: "c-e8", topic: "conditionals", level: 3, code: L("print(3 != 3)") },

    // Loops
    { id: "l-e1", topic: "loops", level: 1, code: L("for i in range(3):", '    print("hi")') },
    { id: "l-e2", topic: "loops", level: 1, code: L("for i in range(3):", "    print(i)") },
    { id: "l-e3", topic: "loops", level: 2, code: L("for i in range(1, 4):", "    print(i * 2)") },
    { id: "l-e4", topic: "loops", level: 2, code: L("count = 3", "while count > 0:", "    print(count)", "    count = count - 1") },
    { id: "l-e5", topic: "loops", level: 2, code: L('for letter in "hey":', "    print(letter)") },
    { id: "l-e6", topic: "loops", level: 3, code: L("total = 0", "for n in range(1, 5):", "    total = total + n", "print(total)") },
    { id: "l-e7", topic: "loops", level: 3, code: L("n = 1", "while n < 20:", "    n = n * 2", "print(n)") },
    { id: "l-e8", topic: "loops", level: 3, code: L("x = 0", "for i in range(4):", "    x = x + 2", "print(x)") },
  ];

  // ------------------------------------------------------------------
  // RELAY: a goal the team builds one line at a time.
  // The check can use any of these rules:
  //   expected:        the exact output (prompts and typed answers included)
  //   mustUse:         words that must appear in the code
  //   mustUseAny:      at least one of these words must appear
  //   minLines:        fewest lines of code
  //   minOutputLines:  fewest lines printed with print()
  //   outputIncludes:  text that must appear somewhere in the output
  //   inputs:          answers typed in automatically when checking
  // ------------------------------------------------------------------
  const RELAY = [
    { id: "p-r1", topic: "print", title: "Team poem", goal: "Print a poem that is at least 4 lines long. Each player adds one print() line.", example: "Roses are red\nPython is cool\nWe write our code\nAfter school", check: { mustUse: ["print"], minOutputLines: 4 } },
    { id: "p-r2", topic: "print", title: "Chatbot", goal: "Build a chatbot that asks at least 2 questions with input() and replies to each answer with print().", example: "What is your name? Sam\nHi Sam!\nFavorite food? tacos\ntacos are the best!", check: { mustUse: ["input", "print"], minLines: 4, minOutputLines: 2 }, inputs: ["Sam", "tacos", "blue", "soccer"] },

    { id: "v-r1", topic: "variables", title: "All about our team", goal: "Make 3 variables about your team (like a name, a color, and a food). Then print one sentence that uses all 3 variables.", example: "The Bug Squashers love blue and pizza!", check: { mustUse: ["=", "print", "+"], minLines: 4, minOutputLines: 1 } },
    { id: "v-r2", topic: "variables", title: "Mad Libs relay", goal: "Ask for 3 words with input(). Then print a silly story at least 2 lines long that uses all 3 words.", example: "Name an animal: llama\n...\nA purple llama ate 100 tacos!", check: { mustUse: ["input", "print"], minLines: 5, minOutputLines: 2 }, inputs: ["llama", "purple", "tacos", "jump", "Joliet"] },

    { id: "t-r1", topic: "types", title: "Future Me", goal: "Ask for an age (turn it into a number with int). Print how old they'll be in 10 years and in 20 years.", example: "How old are you? 12\nIn 10 years: 22\nIn 20 years: 32", check: { mustUse: ["input", "int(", "str(", "+"], minOutputLines: 2 }, inputs: ["12"] },
    { id: "t-r2", topic: "types", title: "Seconds machine", goal: "Print exactly these 3 numbers: seconds in a minute, in an hour, and in a day. Use math (*) instead of typing the answers.", example: "60\n3600\n86400", check: { expected: "60\n3600\n86400", mustUse: ["*"] } },

    { id: "c-r1", topic: "conditionals", title: "Password checker", goal: "Ask for a password. If it's right, print a welcome message. Otherwise, print a message telling them to go away.", example: "Password? banana\nGo away!", check: { mustUse: ["input", "if", "else", "=="], minOutputLines: 1 }, inputs: ["wrong-guess"] },
    { id: "c-r2", topic: "conditionals", title: "Grade machine", goal: "Ask for a score and turn it into a number. Print A for 90 and up, B for 80 and up, C for 70 and up, and \"Keep trying\" for anything lower.", example: "Score? 85\nB", check: { mustUse: ["int(", "if", "elif", "else"], outputIncludes: "B" }, inputs: ["85"] },

    { id: "l-r1", topic: "loops", title: "Count to 10", goal: "Use a loop to print the numbers 1 to 10, then print Done! at the end.", example: "1\n2\n...\n10\nDone!", check: { expected: "1\n2\n3\n4\n5\n6\n7\n8\n9\n10\nDone!", mustUseAny: ["for", "while"] } },
    { id: "l-r2", topic: "loops", title: "Blast off", goal: "Use a while loop to count down 5, 4, 3, 2, 1, then print Blast off!", example: "5\n4\n3\n2\n1\nBlast off!", check: { expected: "5\n4\n3\n2\n1\nBlast off!", mustUse: ["while"] } },
    { id: "l-r3", topic: "loops", title: "Times table", goal: "Use a for loop to print the 3 times table from 3 x 1 = 3 up to 3 x 5 = 15.", example: "3 x 1 = 3\n3 x 2 = 6\n...\n3 x 5 = 15", check: { expected: "3 x 1 = 3\n3 x 2 = 6\n3 x 3 = 9\n3 x 4 = 12\n3 x 5 = 15", mustUse: ["for"] } },
  ];

  // ------------------------------------------------------------------
  // GAUNTLET (solo): "What does this print?" with four answers.
  // tier 1 = warm-up, 2 = getting harder, 3 = tough, 4 = boss level.
  // "answer" is exactly what the code prints ("An error" if it crashes),
  // "wrong" has three other choices, and "why" explains the answer.
  // "ex" is the lesson exercise to practice after missing the question.
  // Run "node tests/check-game-data.mjs" to check every answer.
  // ------------------------------------------------------------------
  const GAUNTLET = [
    // Print & Input
    { topic: "print", ex: "e1", tier: 1, code: L('print("Hi", "there")'), answer: "Hi there", wrong: ["Hithere", '"Hi" "there"', "Hi, there"], why: "print puts a space between each thing you give it." },
    { topic: "print", ex: "e3", tier: 1, code: L('print("Go" + "Go")'), answer: "GoGo", wrong: ["Go Go", "Go + Go", "Go"], why: "+ joins strings with nothing in between." },
    { topic: "print", ex: "e1", tier: 1, code: L('print("2 + 2")'), answer: "2 + 2", wrong: ["4", "22", "An error"], why: "It's inside quotes, so Python prints the text and doesn't do the math." },
    { topic: "print", ex: "e3", tier: 2, code: L('print("A", "B" + "C")'), answer: "A BC", wrong: ["A B C", "ABC", "A, BC"], why: "The + joins B and C first. The comma adds a space after A." },
    { topic: "print", ex: "e1", tier: 2, code: L('print("ha" * 3)'), answer: "hahaha", wrong: ["ha ha ha", "ha3", "An error"], why: "A string times a number repeats the string." },
    { topic: "print", ex: "e1", tier: 2, code: L('print("Hello")', "print()", 'print("Bye")'), answer: "Hello\n\nBye", wrong: ["Hello\nBye", "HelloBye", "An error"], why: "An empty print() makes a blank line." },
    { topic: "print", ex: "e1", tier: 3, code: L('print("a", end="")', 'print("b")', 'print("c")'), answer: "ab\nc", wrong: ["abc", "a\nb\nc", "a b\nc"], why: 'end="" stops the first print from starting a new line.' },
    { topic: "print", ex: "e1", tier: 3, code: L('print("1", "2", sep="-")'), answer: "1-2", wrong: ["1 2", "1 2 -", "12"], why: "sep replaces the space that normally goes between things." },
    { topic: "print", ex: "e1", tier: 3, code: L('print("one\\ntwo")'), answer: "one\ntwo", wrong: ["one\\ntwo", "one two", "onentwo"], why: "\\n inside a string means start a new line." },
    { topic: "print", ex: "e1", tier: 4, code: L('print("x", "y", sep="", end="!")', 'print("z")'), answer: "xy!z", wrong: ["x y!z", "xy!\nz", "xy\n!z"], why: "sep is empty, so x and y touch. end is !, so z carries on along the same line." },
    { topic: "print", ex: "e3", tier: 4, code: L('print("a" + "b" * 2 + "c")'), answer: "abbc", wrong: ["ababc", "abab c", "ab2c"], why: "* happens before +, so only b is doubled." },
    { topic: "print", ex: "e1", tier: 4, code: L('print("-" * 3, "hi", "-" * 3)'), answer: "--- hi ---", wrong: ["---hi---", "- - - hi - - -", "-3 hi -3"], why: "Each - * 3 makes three dashes, and the commas add spaces." },

    // Variables
    { topic: "variables", ex: "e4", tier: 1, code: L("score = 4", "score = score + 3", "print(score)"), answer: "7", wrong: ["4", "43", "score + 3"], why: "The new value of score is the old value plus 3." },
    { topic: "variables", ex: "e4", tier: 1, code: L('pet = "dog"', 'pet = "cat"', "print(pet)"), answer: "cat", wrong: ["dog", "pet", "dogcat"], why: "A variable keeps only its newest value." },
    { topic: "variables", ex: "e5", tier: 1, code: L('name = "Ava"', 'print("name")'), answer: "name", wrong: ["Ava", '"name"', "An error"], why: "The quotes make it text, so Python never looks inside the variable." },
    { topic: "variables", ex: "e4", tier: 2, code: L("a = 2", "b = a", "a = 5", "print(b)"), answer: "2", wrong: ["5", "a", "7"], why: "b got a copy of 2. Changing a later doesn't change b." },
    { topic: "variables", ex: "e4", tier: 2, code: L("x = 10", "y = x - 4", "x = y", "print(x)"), answer: "6", wrong: ["10", "4", "y"], why: "y is 10 - 4, which is 6, and then x becomes 6." },
    { topic: "variables", ex: "e4", tier: 2, code: L("points = 1", "points += 5", "print(points)"), answer: "6", wrong: ["1", "5", "15"], why: "+= 5 adds 5 to what's already there." },
    { topic: "variables", ex: "e4", tier: 3, code: L("a = 1", "b = 2", "a = b", "b = a", "print(a, b)"), answer: "2 2", wrong: ["2 1", "1 2", "1 1"], why: "a = b replaces the 1, so it's gone before b = a runs." },
    { topic: "variables", ex: "e5", tier: 3, code: L('word = "na"', "word = word * 2", 'print(word + " batman")'), answer: "nana batman", wrong: ["na2 batman", "na na batman", "nabatman"], why: "word becomes nana, then the text is joined on." },
    { topic: "variables", ex: "e5", tier: 3, code: L("Lives = 3", "lives = 2", "print(Lives)"), answer: "3", wrong: ["2", "5", "An error"], why: "Capital letters matter, so these are two different variables." },
    { topic: "variables", ex: "e4", tier: 4, code: L("a, b = 3, 8", "a, b = b, a", "print(a - b)"), answer: "5", wrong: ["-5", "0", "11"], why: "The second line swaps them, so a is 8 and b is 3." },
    { topic: "variables", ex: "e4", tier: 4, code: L("x = 2", "y = x * 3", "x = 10", "print(x + y)"), answer: "16", wrong: ["40", "12", "60"], why: "y was worked out when x was 2, so it stays 6." },
    { topic: "variables", ex: "e4", tier: 4, code: L("n = 5", "n = n * 2 - n", "n += n", "print(n)"), answer: "10", wrong: ["5", "20", "15"], why: "5 * 2 - 5 is 5. Then n += n doubles it." },

    // Data types
    { topic: "types", ex: "e8", tier: 1, code: L('print("3" + "4")'), answer: "34", wrong: ["7", '"7"', "An error"], why: "Two strings joined with + stick together." },
    { topic: "types", ex: "e7", tier: 1, code: L("print(3 + 4 * 2)"), answer: "11", wrong: ["14", "342", "10"], why: "Python multiplies before it adds, just like in math class." },
    { topic: "types", ex: "e8", tier: 1, code: L('print(int("5") + 1)'), answer: "6", wrong: ["51", "5 + 1", "An error"], why: "int() turns the text 5 into a number." },
    { topic: "types", ex: "e7", tier: 2, code: L("print(8 / 4)"), answer: "2.0", wrong: ["2", "4", "0.5"], why: "/ always gives a float, even when it divides evenly." },
    { topic: "types", ex: "e7", tier: 2, code: L("print(7 // 2)"), answer: "3", wrong: ["3.5", "4", "1"], why: "// divides and drops anything after the decimal point." },
    { topic: "types", ex: "e9", tier: 2, code: L("age = 12", 'print("Age: " + age)'), answer: "An error", wrong: ["Age: 12", "Age:12", "Age: age"], why: "You can't join text and a number with +. Use str(age)." },
    { topic: "types", ex: "e7", tier: 3, code: L("print(17 % 5)"), answer: "2", wrong: ["3", "3.4", "12"], why: "% gives the remainder. 17 is three 5s with 2 left over." },
    { topic: "types", ex: "e8", tier: 3, code: L("print(int(4.9))"), answer: "4", wrong: ["5", "4.9", "An error"], why: "int() cuts off the decimal part. It doesn't round." },
    { topic: "types", ex: "e8", tier: 3, code: L('print("5" * 3)'), answer: "555", wrong: ["15", "5 5 5", "An error"], why: "The 5 is text, so * repeats it." },
    { topic: "types", ex: "e7", tier: 4, code: L("print(2 ** 3 + 1)"), answer: "9", wrong: ["7", "16", "10"], why: "** is a power. 2 to the power of 3 is 8, plus 1 is 9." },
    { topic: "types", ex: "e8", tier: 4, code: L('print(int("2" + "3") + 1)'), answer: "24", wrong: ["6", "231", "An error"], why: "The strings join into 23 first, then int() makes it a number." },
    { topic: "types", ex: "e7", tier: 4, code: L("print(9 // 2 + 9 % 2)"), answer: "5", wrong: ["5.5", "9", "4"], why: "9 // 2 is 4 and 9 % 2 is 1." },

    // If / Elif / Else
    { topic: "conditionals", ex: "e11", tier: 1, code: L("x = 3", "if x > 5:", '    print("big")', "else:", '    print("small")'), answer: "small", wrong: ["big", "big\nsmall", "3"], why: "3 is not over 5, so the else part runs." },
    { topic: "conditionals", ex: "e10", tier: 1, code: L("print(6 >= 6)"), answer: "True", wrong: ["False", "6", "An error"], why: ">= means greater than or equal to, and 6 is equal to 6." },
    { topic: "conditionals", ex: "e12", tier: 1, code: L("temp = 15", "if temp > 20:", '    print("Shorts")', "elif temp > 10:", '    print("Hoodie")', "else:", '    print("Coat")'), answer: "Hoodie", wrong: ["Shorts", "Coat", "Hoodie\nCoat"], why: "15 is not over 20, but it is over 10, so the elif runs and the rest is skipped." },
    { topic: "conditionals", ex: "e12", tier: 2, code: L("x = 8", "if x > 2:", '    print("A")', "if x > 5:", '    print("B")'), answer: "A\nB", wrong: ["A", "B", "AB"], why: "Two separate ifs both get checked. With elif, only A would print." },
    { topic: "conditionals", ex: "e12", tier: 2, code: L("score = 95", "if score > 60:", '    print("pass")', "elif score > 90:", '    print("wow")'), answer: "pass", wrong: ["wow", "pass\nwow", "95"], why: "Python stops at the first check that's True." },
    { topic: "conditionals", ex: "e11", tier: 2, code: L("ready = False", "if not ready:", '    print("Wait")', 'print("Go")'), answer: "Wait\nGo", wrong: ["Go", "Wait", "False"], why: "not False is True, so Wait prints. The last line isn't inside the if." },
    { topic: "conditionals", ex: "e12", tier: 3, code: L("x = 7", "if x % 2 == 0 and x > 5:", '    print("A")', "elif x > 5:", '    print("B")', "else:", '    print("C")'), answer: "B", wrong: ["A", "C", "A\nB"], why: "7 is odd, so the first test fails. 7 is over 5, so B prints." },
    { topic: "conditionals", ex: "e11", tier: 3, code: L("age = 10", "if age < 5 or age > 9:", '    print("yes")', "else:", '    print("no")'), answer: "yes", wrong: ["no", "yes\nno", "An error"], why: "With or, only one side has to be True, and 10 is over 9." },
    { topic: "conditionals", ex: "e12", tier: 3, code: L("x = 4", "if x > 1:", "    if x > 9:", '        print("A")', "    else:", '        print("B")', "else:", '    print("C")'), answer: "B", wrong: ["A", "C", "B\nC"], why: "x is over 1, so the inside if runs. It's not over 9, so its else prints B." },
    { topic: "conditionals", ex: "e10", tier: 4, code: L("a = 5", "b = 5", "print(a == b and not a > b)"), answer: "True", wrong: ["False", "5", "An error"], why: "a equals b, and a > b is False, so not makes it True. Both sides are True." },
    { topic: "conditionals", ex: "e12", tier: 4, code: L("n = 12", "if n % 3 == 0:", "    n = n + 1", "if n % 2 == 0:", "    n = n * 10", "print(n)"), answer: "13", wrong: ["120", "130", "12"], why: "12 divides by 3, so n becomes 13. 13 is odd, so the second if is skipped." },
    { topic: "conditionals", ex: "e11", tier: 4, code: L("x = 0", "if x:", '    print("on")', "else:", '    print("off")'), answer: "off", wrong: ["on", "0", "An error"], why: "Python treats 0 as False." },

    // Loops
    { topic: "loops", ex: "e13", tier: 1, code: L("for i in range(3):", "    print(i)"), answer: "0\n1\n2", wrong: ["1\n2\n3", "0\n1\n2\n3", "3"], why: "range(3) starts at 0 and stops before 3." },
    { topic: "loops", ex: "e23", tier: 1, code: L('for c in "cat":', '    print(c + "!")'), answer: "c!\na!\nt!", wrong: ["cat!", "c\na\nt!", "!cat"], why: "The loop goes through the word one letter at a time." },
    { topic: "loops", ex: "e14", tier: 1, code: L("for i in range(2):", '    print("Hey")', 'print("Bye")'), answer: "Hey\nHey\nBye", wrong: ["Hey\nBye\nHey\nBye", "Hey\nBye", "Hey\nHey"], why: "Only the indented line repeats." },
    { topic: "loops", ex: "e15", tier: 2, code: L("for i in range(2, 8, 2):", "    print(i)"), answer: "2\n4\n6", wrong: ["2\n4\n6\n8", "2\n8\n2", "4\n6\n8"], why: "It counts by 2s and stops before 8." },
    { topic: "loops", ex: "e18", tier: 2, code: L("total = 0", "for n in range(1, 5):", "    total = total + n", "print(total)"), answer: "10", wrong: ["15", "4", "5"], why: "1 + 2 + 3 + 4 is 10. range(1, 5) stops before 5." },
    { topic: "loops", ex: "e19", tier: 2, code: L("n = 3", "while n > 0:", "    n = n - 1", "print(n)"), answer: "0", wrong: ["1", "3", "2\n1\n0"], why: "The loop stops when n is 0, and the print is outside the loop." },
    { topic: "loops", ex: "e19", tier: 3, code: L("n = 10", "while n > 1:", "    n = n // 2", "print(n)"), answer: "1", wrong: ["0", "2", "5"], why: "10 becomes 5, then 2, then 1. At 1 the loop stops." },
    { topic: "loops", ex: "e24", tier: 3, code: L("for i in range(5):", "    if i == 3:", "        break", "print(i)"), answer: "3", wrong: ["4", "2", "0\n1\n2"], why: "break leaves the loop while i is still 3." },
    { topic: "loops", ex: "e15", tier: 3, code: L("for i in range(4, 0, -1):", '    print(i, end=" ")'), answer: "4 3 2 1 ", wrong: ["4 3 2 1 0 ", "1 2 3 4 ", "3 2 1 0 "], why: "A step of -1 counts down, and it stops before 0." },
    { topic: "loops", ex: "e18", tier: 4, code: L("count = 0", "for a in range(3):", "    for b in range(2):", "        count += 1", "print(count)"), answer: "6", wrong: ["5", "3", "2"], why: "The inside loop runs 2 times for each of the 3 outside trips." },
    { topic: "loops", ex: "e18", tier: 4, code: L("total = 0", "for i in range(6):", "    if i % 2 == 0:", "        continue", "    total += i", "print(total)"), answer: "9", wrong: ["15", "6", "12"], why: "continue skips the even numbers, so it adds 1 + 3 + 5." },
    { topic: "loops", ex: "e23", tier: 4, code: L('word = ""', 'for c in "abc":', "    word = c + word", "print(word)"), answer: "cba", wrong: ["abc", "c", "aabbcc"], why: "Each letter goes on the front, so the word comes out backwards." },

    // Methods
    { topic: "methods", tier: 1, code: L('print("hi".upper())'), answer: "HI", wrong: ["hi", "Hi", "hi.upper()"], why: ".upper() makes every letter a capital." },
    { topic: "methods", tier: 1, code: L('print("LOUD".lower())'), answer: "loud", wrong: ["LOUD", "Loud", "An error"], why: ".lower() makes every letter lowercase." },
    { topic: "methods", tier: 1, code: L('print("cat".replace("c", "b"))'), answer: "bat", wrong: ["cat", "bcat", "cb"], why: ".replace() swaps every c for a b." },
    { topic: "methods", tier: 2, code: L('name = "ava"', "name.upper()", "print(name)"), answer: "ava", wrong: ["AVA", "Ava", "An error"], why: ".upper() makes a new string. It has to be stored to keep it." },
    { topic: "methods", tier: 2, code: L('print("banana".count("a"))'), answer: "3", wrong: ["1", "2", "6"], why: ".count() counts how many times a appears." },
    { topic: "methods", tier: 2, code: L('print("  hi  ".strip() + "!")'), answer: "hi!", wrong: ["  hi  !", "hi  !", "  hi!"], why: ".strip() removes spaces from both ends." },
    { topic: "methods", tier: 3, code: L('print("python".find("t"))'), answer: "2", wrong: ["3", "t", "True"], why: "Python counts from 0, so p is 0, y is 1 and t is 2." },
    { topic: "methods", tier: 3, code: L('print("a-b-c".split("-"))'), answer: "['a', 'b', 'c']", wrong: ["a b c", "abc", "['a-b-c']"], why: ".split() cuts the string at each - and gives you a list." },
    { topic: "methods", tier: 3, code: L('print("hello".replace("l", ""))'), answer: "heo", wrong: ["helo", "he o", "hello"], why: "Every l is replaced with nothing, so both disappear." },
    { topic: "methods", tier: 4, code: L('print("Go Team".lower().replace(" ", "_"))'), answer: "go_team", wrong: ["Go_Team", "go team", "goteam"], why: "Methods run left to right: lowercase first, then the space becomes _." },
    { topic: "methods", tier: 4, code: L('print("-".join(["a", "b", "c"]))'), answer: "a-b-c", wrong: ["-a-b-c", "a-b-c-", "abc-"], why: ".join() puts the - between the items, not on the ends." },
    { topic: "methods", tier: 4, code: L('print("racecar".strip("r"))'), answer: "aceca", wrong: ["acecar", "racecar", "aeca"], why: ".strip() only takes letters off the ends." },

    // Collections
    { topic: "collections", tier: 1, code: L('pets = ["cat", "dog", "fish"]', "print(pets[1])"), answer: "dog", wrong: ["cat", "fish", "1"], why: "Lists count from 0, so spot 1 is the second item." },
    { topic: "collections", tier: 1, code: L("nums = [5, 6, 7]", "print(len(nums))"), answer: "3", wrong: ["2", "7", "18"], why: "len() counts how many items are in the list." },
    { topic: "collections", tier: 1, code: L("nums = [1, 2]", "nums.append(3)", "print(nums)"), answer: "[1, 2, 3]", wrong: ["[1, 2]", "[3, 1, 2]", "[1, 2, [3]]"], why: ".append() adds to the end of the list." },
    { topic: "collections", tier: 2, code: L("nums = [4, 8, 2]", "print(nums[-1])"), answer: "2", wrong: ["4", "8", "An error"], why: "-1 means the last item." },
    { topic: "collections", tier: 2, code: L('ages = {"Mia": 12, "Leo": 11}', 'print(ages["Leo"])'), answer: "11", wrong: ["12", "Leo", "1"], why: "A dictionary looks up the value that goes with the key Leo." },
    { topic: "collections", tier: 2, code: L("print(len({3, 3, 5}))"), answer: "2", wrong: ["3", "11", "An error"], why: "A set keeps only one of each value, so the extra 3 is dropped." },
    { topic: "collections", tier: 3, code: L("a = [1, 2]", "b = a", "b.append(3)", "print(a)"), answer: "[1, 2, 3]", wrong: ["[1, 2]", "[3]", "An error"], why: "a and b are two names for the same list." },
    { topic: "collections", tier: 3, code: L("nums = [10, 20, 30, 40]", "print(nums[1:3])"), answer: "[20, 30]", wrong: ["[10, 20, 30]", "[20, 30, 40]", "[10, 20]"], why: "A slice starts at spot 1 and stops before spot 3." },
    { topic: "collections", tier: 3, code: L("spot = (2, 5)", "spot[0] = 9", "print(spot)"), answer: "An error", wrong: ["(9, 5)", "(2, 5)", "(2, 9)"], why: "A tuple can't be changed after it's made." },
    { topic: "collections", tier: 4, code: L('bag = {"apple": 2}', 'bag["apple"] += 1', 'bag["pear"] = 5', "print(sum(bag.values()))"), answer: "8", wrong: ["7", "5", "3"], why: "apple goes up to 3 and pear is 5. 3 + 5 is 8." },
    { topic: "collections", tier: 4, code: L("nums = [3, 1, 2]", "nums.sort()", "nums.pop()", "print(nums)"), answer: "[1, 2]", wrong: ["[3, 1]", "[2, 3]", "[1, 2, 3]"], why: "Sorted, it's [1, 2, 3]. .pop() removes the last item." },
    { topic: "collections", tier: 4, code: L("nums = [1, 2, 3, 4]", "print([n * 2 for n in nums if n > 2])"), answer: "[6, 8]", wrong: ["[3, 4]", "[2, 4, 6, 8]", "[6, 8, 10]"], why: "It keeps only the numbers over 2, then doubles them." },
  ];

  // ------------------------------------------------------------------
  // DAILY CHALLENGE (solo): one fix-the-code puzzle a day. The date and
  // the topic decide which one, so everyone with the same topic gets the
  // same puzzle. New puzzles can go anywhere in the list for their topic.
  // ------------------------------------------------------------------
  const DAILY = [
    { topic: "print", title: "Knock knock", ask: "This should print a joke on two lines, but it won't run at all.", code: L('print("Knock knock")', 'print("Who\'s there?)'), expected: "Knock knock\nWho's there?", hint: "Look at the end of line 2. Is the text closed?" },
    { topic: "print", title: "A tidy box", ask: "Draw a box 5 stars wide and 3 rows tall. One row is the wrong size.", code: L('print("*" * 5)', 'print("*" * 4)', 'print("*" * 5)'), expected: "*****\n*****\n*****", hint: "Each row should have the same number of stars." },
    { topic: "print", title: "Dots, not spaces", ask: "The date should have slashes between the numbers.", code: L('print("12", "25", "2026")'), expected: "12/25/2026", hint: "print can take sep= to choose what goes between." },
    { topic: "print", title: "All on one line", ask: "These three words should print on one line, with a space between them.", code: L('print("ready")', 'print("set")', 'print("go")'), expected: "ready set go", hint: "One print can take several things, separated by commas." },
    { topic: "print", title: "Quote me", ask: "The word cool should show up inside double quotes.", code: L('print("Python is "cool"")'), expected: 'Python is "cool"', hint: "Try single quotes around the whole sentence." },

    { topic: "variables", title: "Score keeper", ask: "The player has 10 points and earns 5 more. The score should end up at 15.", code: L("score = 10", "score + 5", "print(score)"), expected: "15", hint: "Line 2 works out the answer but never stores it." },
    { topic: "variables", title: "Trading places", ask: "Swap the two drinks, so a is juice and b is milk.", code: L('a = "milk"', 'b = "juice"', "a = b", "b = a", "print(a, b)"), expected: "juice milk", hint: "Save the old a somewhere before you replace it." },
    { topic: "variables", title: "Name tag", ask: "This should greet Zoe by name.", code: L('player = "Zoe"', 'print("Welcome, player!")'), expected: "Welcome, Zoe!", hint: "Inside quotes, player is just a word. Close the quotes and join it with +." },
    { topic: "variables", title: "Pizza math", ask: "3 pizzas with 8 slices each should make 24 slices.", code: L("pizzas = 3", "slices = 8", "total = pizzas + slices", "print(total)"), expected: "24", hint: "Which symbol multiplies?" },
    { topic: "variables", title: "Too early", ask: "This should print 7, but Python says a name isn't defined.", code: L("print(lucky)", "lucky = 7"), expected: "7", hint: "Python runs from top to bottom." },

    { topic: "types", title: "Next birthday", ask: "Someone is 12 now. This should print the age they'll be next.", code: L('age = "12"', "print(age + 1)"), expected: "13", hint: "The quotes make 12 text. Turn it into a number." },
    { topic: "types", title: "Fair shares", ask: "20 cards for 4 players should print 5, without a decimal point.", code: L("cards = 20", "players = 4", "print(cards / players)"), expected: "5", hint: "There's a second kind of division with two slashes." },
    { topic: "types", title: "Level up", ask: "This should say Level 3, but it stops with an error.", code: L("level = 3", 'print("Level " + level)'), expected: "Level 3", hint: "Text and numbers don't join. str() can help." },
    { topic: "types", title: "What's left over", ask: "17 stickers go in packs of 5. Print how many are left over.", code: L("stickers = 17", "print(stickers // 5)"), expected: "2", hint: "// gives how many packs. Another operator gives the remainder." },
    { topic: "types", title: "Average", ask: "The average of 4, 6 and 8 is 6.0. This prints something else.", code: L("print(4 + 6 + 8 / 3)"), expected: "6.0", hint: "Python divides first. Parentheses can change the order." },

    { topic: "conditionals", title: "Roller coaster", ask: "You can ride if you're 48 inches or taller. Someone who is exactly 48 should be let on.", code: L("height = 48", "if height > 48:", '    print("Hop on!")', "else:", '    print("Not yet")'), expected: "Hop on!", hint: "How do you write greater than or equal to?" },
    { topic: "conditionals", title: "Gold medal", ask: "A score of 95 should earn Gold.", code: L("score = 95", "if score >= 50:", '    print("Bronze")', "elif score >= 70:", '    print("Silver")', "elif score >= 90:", '    print("Gold")'), expected: "Gold", hint: "Python stops at the first True check. Put the hardest one first." },
    { topic: "conditionals", title: "Weekend", ask: "Sunday counts as the weekend too.", code: L('day = "Sunday"', 'if day == "Saturday":', '    print("Sleep in")', "else:", '    print("School")'), expected: "Sleep in", hint: "or lets you check for two different days." },
    { topic: "conditionals", title: "Both keys", ask: "The door opens only with both keys. Right now one is enough.", code: L("red_key = True", "blue_key = False", "if red_key or blue_key:", '    print("Open")', "else:", '    print("Locked")'), expected: "Locked", hint: "Which word means both have to be True?" },
    { topic: "conditionals", title: "Odd one out", ask: "9 is an odd number, but this says even.", code: L("n = 9", "if n % 2 == 1:", '    print("even")', "else:", '    print("odd")'), expected: "odd", hint: "What's left over when you divide an even number by 2?" },

    { topic: "loops", title: "Count by threes, all the way to 15", ask: "This loop is supposed to print 3, 6, 9, 12 and 15, one per line. It stops one number short.", code: L("for n in range(3, 15, 3):", "    print(n)"), expected: "3\n6\n9\n12\n15", hint: "range stops before the second number. What does it need to be so 15 is included?" },
    { topic: "loops", title: "Three, two, one", ask: "Count down from 3 to 1, then print Liftoff! once.", code: L("n = 3", "while n > 0:", "    print(n)", "    n = n - 1", '    print("Liftoff!")'), expected: "3\n2\n1\nLiftoff!", hint: "Which line shouldn't repeat?" },
    { topic: "loops", title: "Staircase", ask: "Each step should be one # longer than the last, starting with one.", code: L("for i in range(4):", '    print("#" * i)'), expected: "#\n##\n###\n####", hint: "i starts at 0, so the first step has nothing on it." },
    { topic: "loops", title: "Running total", ask: "Add up 1, 2, 3, 4 and 5. The answer is 15.", code: L("for n in range(1, 6):", "    total = 0", "    total = total + n", "print(total)"), expected: "15", hint: "The total goes back to 0 on every trip. Should that line be in the loop?" },
    { topic: "loops", title: "Skip the 3", ask: "Print 1, 2, 4 and 5, one per line. This one gives up at 3.", code: L("for n in range(1, 6):", "    if n == 3:", "        break", "    print(n)"), expected: "1\n2\n4\n5", hint: "break ends the loop. Another word skips just one trip." },

    { topic: "methods", title: "Shout it", ask: "This should print the word in capital letters.", code: L('word = "goal"', "word.upper", "print(word)"), expected: "GOAL", hint: "Methods need parentheses, and you have to store what they give back." },
    { topic: "methods", title: "Two typos", ask: "Turn bad into dad.", code: L('word = "bad"', 'print(word.replace("d", "b"))'), expected: "dad", hint: "In .replace(), the old letter goes first and the new one second." },
    { topic: "methods", title: "Extra spaces", ask: "Someone typed spaces around their answer. It should still count as yes.", code: L('answer = "  yes "', 'if answer == "yes":', '    print("Correct")', "else:", '    print("Wrong")'), expected: "Correct", hint: "One method takes the spaces off both ends." },
    { topic: "methods", title: "Count the s", ask: "There are 4 of the letter s in mississippi. This counts something else.", code: L('word = "mississippi"', 'print(word.count("ss"))'), expected: "4", hint: "Count one letter, not two together." },
    { topic: "methods", title: "First name only", ask: "Print just Maya.", code: L('full = "Maya Rivera"', "parts = full.split()", "print(parts[1])"), expected: "Maya", hint: "Lists start counting at 0." },

    { topic: "collections", title: "Last in line", ask: "Print the last person in line, Sam.", code: L('line = ["Ana", "Leo", "Sam"]', "print(line[3])"), expected: "Sam", hint: "With 3 people, the spots are 0, 1 and 2." },
    { topic: "collections", title: "Snack list", ask: "Add grapes to the end of the list.", code: L('snacks = ["chips", "pretzels"]', 'snacks + "grapes"', "print(snacks)"), expected: "['chips', 'pretzels', 'grapes']", hint: "Lists have a method for adding one item to the end." },
    { topic: "collections", title: "Whose locker?", ask: "Look up Mia's locker number, which is 42.", code: L('lockers = {"Mia": 42, "Eli": 17}', "print(lockers[42])"), expected: "42", hint: "A dictionary is looked up by its key, not its value." },
    { topic: "collections", title: "No repeats", ask: "Three different colors are in this list. Print 3.", code: L('colors = ["red", "blue", "red", "green"]', "print(len(colors))"), expected: "3", hint: "One kind of collection never keeps repeats. Turn the list into one." },
    { topic: "collections", title: "Best score", ask: "Print the highest score.", code: L("scores = [70, 95, 88]", "scores.sort()", "print(scores[0])"), expected: "95", hint: "After sorting, the smallest is first. Where's the biggest?" },
  ];

  // ------------------------------------------------------------------
  // CODE GOLF (solo): print the goal in as few characters as possible.
  // "code" is a long version that works. "par" is a good score to aim for.
  // Never change or reuse an id: scores on the leaderboards belong to it.
  // ------------------------------------------------------------------
  const GOLF = [
    { id: "g-print-1", topic: "print", title: "Say it three times", ask: "Print bug on three lines.", code: L('print("bug")', 'print("bug")', 'print("bug")'), expected: "bug\nbug\nbug", par: 20, hint: "\\n starts a new line, and a string can be repeated." },
    { id: "g-print-2", topic: "print", title: "Draw a line", ask: "Print a line of 20 dashes.", code: L('print("--------------------")'), expected: "-".repeat(20), par: 13, hint: "A string times a number repeats it." },
    { id: "g-variables-1", topic: "variables", title: "The long name", ask: "Print 144 and 288, one per line.", code: L("the_number = 144", "print(the_number)", "print(the_number * 2)"), expected: "144\n288", par: 19, hint: "Short names help. Do you need a variable at all?" },
    { id: "g-variables-2", topic: "variables", title: "Echo", ask: "Print supercalifragilistic twice on one line, with a space between.", code: L('word = "supercalifragilistic"', 'print(word + " " + word)'), expected: "supercalifragilistic supercalifragilistic", par: 35, hint: "A comma in print adds the space for you." },
    { id: "g-types-1", topic: "types", title: "One million", ask: "Print 1000000.", code: L("number = 1000 * 1000", "print(number)"), expected: "1000000", par: 12, hint: "** is a power, and a million is 10 to the 6th." },
    { id: "g-types-2", topic: "types", title: "Seconds in a day", ask: "Print Seconds: 86400.", code: L("seconds = 60 * 60 * 24", 'print("Seconds: " + str(seconds))'), expected: "Seconds: 86400", par: 23, hint: "With a comma, print doesn't need str()." },
    { id: "g-conditionals-1", topic: "conditionals", title: "Odd or even", ask: "For the numbers 1 to 4, print odd or even, one per line.", code: L("for n in range(1, 5):", "    if n % 2 == 1:", '        print("odd")', "    else:", '        print("even")'), expected: "odd\neven\nodd\neven", par: 24, hint: "Look at the pattern. Does it repeat?" },
    { id: "g-conditionals-2", topic: "conditionals", title: "Fizz", ask: "Print 1 to 6, but print Fizz in place of 3 and 6.", code: L("for n in range(1, 7):", "    if n % 3 == 0:", '        print("Fizz")', "    else:", "        print(n)"), expected: "1\n2\nFizz\n4\n5\nFizz", par: 47, hint: "An if can fit on one line: a if test else b." },
    { id: "g-loops-1", topic: "loops", title: "Laugh five times", ask: "Print hahahahaha on one line.", code: L("for i in range(5):", '    print("ha", end="")'), expected: "hahahahaha", par: 13, hint: "A string times a number repeats it." },
    { id: "g-loops-2", topic: "loops", title: "Add to 100", ask: "Print the total of every number from 1 to 100.", code: L("total = 0", "for n in range(1, 101):", "    total = total + n", "print(total)"), expected: "5050", par: 21, hint: "sum() can add up a whole range." },
    { id: "g-methods-1", topic: "methods", title: "Snake case", ask: "Print i_love_python_code.", code: L('text = "I Love Python Code"', "text = text.lower()", 'text = text.replace(" ", "_")', "print(text)"), expected: "i_love_python_code", par: 27, hint: "Do you need the methods, or just what they make?" },
    { id: "g-methods-2", topic: "methods", title: "Dash it", ask: "Print the numbers 0 to 9 with dashes between them.", code: L("numbers = []", "for n in range(10):", "    numbers.append(str(n))", 'print("-".join(numbers))'), expected: "0-1-2-3-4-5-6-7-8-9", par: 27, hint: ".join() works on a string too, one letter at a time." },
    { id: "g-collections-1", topic: "collections", title: "Square list", ask: "Print a list of the squares of 0 to 9.", code: L("squares = []", "for n in range(10):", "    squares.append(n * n)", "print(squares)"), expected: "[0, 1, 4, 9, 16, 25, 36, 49, 64, 81]", par: 34, hint: "A list can be built in one line: [n for n in …]." },
    { id: "g-collections-2", topic: "collections", title: "Count to ten", ask: "Print the list of numbers from 1 to 10.", code: L("numbers = []", "for n in range(1, 11):", "    numbers.append(n)", "print(numbers)"), expected: "[1, 2, 3, 4, 5, 6, 7, 8, 9, 10]", par: 25, hint: "Can you unpack a range straight into a list?" },
  ];

  window.C2C_GAMES = { TOPICS, DEBUG, ESCAPE, RELAY, GAUNTLET, DAILY, GOLF };
})();
