// Dragon Quiz: true or false
let questions = [
  "A dragon's pile of treasure is called a hoard.",
  "The Komodo dragon breathes fire.",
  "In many Chinese stories, dragons bring rain.",
  "All dragons in stories have wings.",
  "Dragons appear in stories all over the world."
];
let answers = [true, false, true, false, true];

let current = 0;
let score = 0;

let questionText = document.querySelector("#question");
let feedbackText = document.querySelector("#feedback");
let scoreText = document.querySelector("#score");
let bonusText = document.querySelector("#bonus-text");

function showQuestion() {
  questionText.textContent = "Question " + (current + 1) + ": " + questions[current];
}

function checkAnswer(choice) {
  if (current >= questions.length) {
    return;
  }
  if (choice === answers[current]) {
    score = score + 1;
    feedbackText.textContent = "Correct! +5 bonus coins";
    addCoins(5);
    bonusText.textContent = "Bonus coins: " + score * 5;
  } else {
    feedbackText.textContent = "Not quite!";
  }
  scoreText.textContent = score;
  current = current + 1;
  if (current < questions.length) {
    showQuestion();
  } else {
    questionText.textContent = "Quiz over! You got " + score + " out of " + questions.length + ".";
  }
}

document.querySelector("#start-button").addEventListener("click", function () {
  current = 0;
  score = 0;
  scoreText.textContent = score;
  bonusText.textContent = "Bonus coins: 0";
  feedbackText.textContent = "";
  showQuestion();
});

document.querySelector("#true-button").addEventListener("click", function () {
  checkAnswer(true);
});

document.querySelector("#false-button").addEventListener("click", function () {
  checkAnswer(false);
});
