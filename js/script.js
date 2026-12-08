// Dragon Den script
console.log("Hello from Dragon Den!");
console.log("Click the nest to earn coins.");
console.log("Buy eggs to hatch dragons.");

// The numbers of the game
const gameName = "Dragon Den";
let coins = 0;
let coinsPerClick = 1;
let nestEggCost = 10;
let spottedEggCost = 30;
let shinyEggCost = 75;

console.log("Welcome to " + gameName + "!");
console.log("You have " + coins + " coins.");
console.log("Each click gives " + coinsPerClick + " coin.");
console.log("A Nest Egg costs " + nestEggCost + " coins.");

// A decision: can I buy a Nest Egg?
if (coins >= nestEggCost) {
  console.log("You can buy a Nest Egg!");
} else {
  console.log("Not enough coins yet.");
}

// A decision with more choices: which egg can I buy?
if (coins >= shinyEggCost) {
  console.log("You can buy a Shiny Egg!");
} else if (coins >= spottedEggCost) {
  console.log("You can buy a Spotted Egg!");
} else if (coins >= nestEggCost) {
  console.log("You can buy a Nest Egg!");
} else {
  console.log("Keep clicking the nest.");
}

// Functions I can use again and again
function addCoins(amount) {
  coins = coins + amount;
  saveGame();
}

function showCoins() {
  return "Coins: " + coins;
}

function canBuy(cost) {
  return coins >= cost;
}

// A list of dragons (an array): the six fire dragons
let fireDragons = ["Ember", "Blaze", "Cinder", "Scorch", "Inferno", "Solaris"];
for (let i = 0; i < fireDragons.length; i++) {
  console.log("Dragon " + (i + 1) + ": " + fireDragons[i]);
}

// The hatchery (only on the hatchery page)
let nest = document.querySelector("#nest-img");
let coinsText = document.querySelector("#coins-text");
let buyButtons = document.querySelectorAll(".buy-egg");
let eggCards = document.querySelectorAll(".egg-card");

// The six eggs in the shop: a list of objects (a name and a price each)
let eggs = [
  { name: "Nest Egg", cost: 10 }, { name: "Spotted Egg", cost: 30 }, { name: "Shiny Egg", cost: 75 },
  { name: "Crystal Egg", cost: 150 }, { name: "Golden Egg", cost: 300 }, { name: "Mythic Egg", cost: 750 }
];

// Show the coins and the price on every Buy button
function showGame() {
  coinsText.textContent = showCoins();
  checkBadges();
  for (let i = 0; i < buyButtons.length; i++) {
    buyButtons[i].textContent = "Buy (" + eggs[i].cost + " coins)";
    if (coins >= eggs[i].cost) {
      eggCards[i].classList.add("can-buy");
    } else {
      eggCards[i].classList.remove("can-buy");
    }
  }
}

// Click the nest: coins go up
if (nest !== null) {
  nest.addEventListener("click", function () {
    addCoins(coinsPerClick);
    showGame();
  });
}

// The four elements, and the line that tells the player what happened
let elements = ["fire", "water", "sky", "earth"];
let hatchText = document.querySelector("#hatch-text");

// A random whole number from 0 up to (but not including) max
function randomNumber(max) {
  return Math.floor(Math.random() * max);
}

// The egg hatches: a dragon with a random element appears
async function hatch(i) {
  let element = elements[randomNumber(elements.length)];
  let rarity = rarities[pickRarity(eggOdds[i])];
  let dragon = findDragon(element, rarity);
  hatchImg.src = pictureFor(dragon.name);
  hatchImg.className = element;
  hatchFrame.className = rarity;
  flavorText.textContent = dragon.flavor;
  myDragons.push(dragon);
  showMyDragons();
  saveGame();
  let sql = "INSERT INTO dragons (name, element, rarity, power, level) VALUES (?, ?, ?, ?, 1)";
  db.run(sql, [dragon.name, element, rarity, power[rarity]]);
  await cloud.table().insert({ name: dragon.name, element: element, rarity: rarity, power: power[rarity] });
  let article = "a";
  if (rarity === "epic") {
    article = "an";
  }
  hatchText.textContent = "You hatched " + article + " " + capital(rarity) + " " + capital(element) + " Dragon: " + dragon.name + "!";
}

// Buy egg number i, but only if I have enough coins
function buyEgg(i) {
  if (coins >= eggs[i].cost) {
    coins = coins - eggs[i].cost;
    hatchText.textContent = "The egg is cracking...";
    hatchImg.src = pictureFor("egg");
    hatchImg.className = "cracking";
    setTimeout(function () {
      hatch(i);
      showGame();
    }, 1500);
  } else {
    hatchText.textContent = "Not enough coins yet";
  }
  showGame();
}

for (let i = 0; i < buyButtons.length; i++) {
  buyButtons[i].addEventListener("click", function () {
    buyEgg(i);
  });
}

// The rarities, and the odds of each egg in percent: common, rare, epic, legendary
let rarities = ["common", "rare", "epic", "legendary"];
let eggOdds = [
  [75, 22, 3, 0], [55, 35, 10, 0], [35, 47, 18, 0],
  [20, 45, 28, 7], [0, 50, 37, 13], [0, 0, 65, 35]
];

// Luck makes the roll bigger (the Lucky Charm will use it later)
let luck = 0;

// Roll for a rarity: add up the odds until the roll fits. It gives 0, 1, 2 or 3.
function pickRarity(odds) {
  let roll = Math.min(randomNumber(100) + luck, 99);
  let total = 0;
  for (let i = 0; i < odds.length; i++) {
    total = total + odds[i];
    if (roll < total) {
      return i;
    }
  }
}

// Pick a random dragon of this element and rarity (dragonList is in dragons.js)
function findDragon(element, rarity) {
  let matches = [];
  for (let i = 0; i < dragonList.length; i++) {
    if (dragonList[i].element === element && dragonList[i].rarity === rarity) {
      matches.push(dragonList[i]);
    }
  }
  return matches[randomNumber(matches.length)];
}

// Make the first letter big: fire becomes Fire
function capital(word) {
  return word.charAt(0).toUpperCase() + word.slice(1);
}

// The pictures wait on a hidden shelf in the page. Get one by name.
function pictureFor(name) {
  return document.querySelector("#pic-" + name).src;
}

// The picture of the new dragon, the frame around it and its one line story
let hatchImg = document.querySelector("#hatch-img");
let hatchFrame = document.querySelector("#hatch-frame");
let flavorText = document.querySelector("#flavor-text");

// The nest wobbles while the mouse is on it
if (nest !== null) {
  nest.addEventListener("mouseenter", function () {
    nest.classList.add("wobble");
  });
  nest.addEventListener("mouseleave", function () {
    nest.classList.remove("wobble");
  });
}

// My Dragons: a list of dragon objects
let myDragons = [];
let myDragonsList = document.querySelector("#my-dragons");
let dragonCount = document.querySelector("#dragon-count");

function showMyDragons() {
  myDragonsList.innerHTML = "";
  for (let i = 0; i < myDragons.length; i++) {
    let item = document.createElement("li");
    let d = myDragons[i];
    item.textContent = d.name + ": " + capital(d.rarity) + " " + capital(d.element);
    myDragonsList.appendChild(item);
  }
  dragonCount.textContent = "You have " + myDragons.length + " dragons.";
}

// A Helper Imp gives coins every second, by itself
let helpers = 1;
let helperText = document.querySelector("#helper-text");

if (nest !== null) {
  setInterval(function () {
    addCoins(helpers);
    helperText.textContent = "Helper Imps: " + helpers;
    showGame();
  }, 1000);
}

// A live clock in the header
let clockText = document.querySelector("#clock");
if (clockText !== null) {
  setInterval(function () {
    clockText.textContent = new Date().toLocaleTimeString();
  }, 1000);
}

// The greeting goes away after 3 seconds
let greeting = document.querySelector("#greeting");
if (greeting !== null) {
  setTimeout(function () {
    greeting.hidden = true;
  }, 3000);
}

// The upgrade shop: a list of objects
let upgrades = [
  { name: "Sharp Claws", cost: 10, owned: 0 },
  { name: "Helper Imp", cost: 50, owned: 0 },
  { name: "Lucky Charm", cost: 100, owned: 0 }
];
let upgradeButtons = document.querySelectorAll(".buy-upgrade");

function showShop() {
  for (let i = 0; i < upgradeButtons.length; i++) {
    let u = upgrades[i];
    upgradeButtons[i].textContent = u.name + ": " + u.cost + " coins (you have " + u.owned + ")";
  }
}

// Buy upgrade number i: pay, own one more, the price doubles
function buyUpgrade(i) {
  if (coins < upgrades[i].cost) {
    return;
  }
  coins = coins - upgrades[i].cost;
  upgrades[i].owned = upgrades[i].owned + 1;
  upgrades[i].cost = upgrades[i].cost * 2;
  coinsPerClick = 1 + upgrades[0].owned;
  helpers = 1 + upgrades[1].owned;
  luck = upgrades[2].owned * 5;
  saveGame();
  showShop();
  showGame();
}

for (let i = 0; i < upgradeButtons.length; i++) {
  upgradeButtons[i].addEventListener("click", function () {
    buyUpgrade(i);
  });
}

// Save the game in the browser (localStorage keeps words, so objects become JSON words)
function saveGame() {
  localStorage.setItem("coins", coins);
  localStorage.setItem("upgrades", JSON.stringify(upgrades));
  localStorage.setItem("myDragons", JSON.stringify(myDragons));
}

// Load the saved game after a refresh
function loadGame() {
  if (localStorage.getItem("coins") === null) {
    return;
  }
  coins = Number(localStorage.getItem("coins"));
  upgrades = JSON.parse(localStorage.getItem("upgrades"));
  myDragons = JSON.parse(localStorage.getItem("myDragons"));
  coinsPerClick = 1 + upgrades[0].owned;
  helpers = 1 + upgrades[1].owned;
  luck = upgrades[2].owned * 5;
}

// Start over: forget the save and load the page again
let startOver = document.querySelector("#start-over");
if (startOver !== null) {
  startOver.addEventListener("click", function () {
    localStorage.clear();
    location.reload();
  });
}

// Badges: light up a badge by its id
function earn(id) {
  document.querySelector(id).classList.add("earned");
}

function checkBadges() {
  if (myDragons.length > 0) {
    earn("#badge-first");
  }
  if (coins >= 100) {
    earn("#badge-rich");
  }
  for (let i = 0; i < myDragons.length; i++) {
    if (myDragons[i].rarity === "legendary") {
      earn("#badge-legend");
    }
  }
}

// Every dragon earns its power in coins every 10 seconds
let power = { common: 1, rare: 2, epic: 4, legendary: 8 };
if (nest !== null) {
  setInterval(function () {
    let total = 0;
    for (let i = 0; i < myDragons.length; i++) {
      total = total + power[myDragons[i].rarity];
    }
    addCoins(total);
    showGame();
  }, 10000);
}

// Start the game (keep this at the bottom of the file)
loadGame();
if (nest !== null) {
  showGame();
  showShop();
  showMyDragons();
}
