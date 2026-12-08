// Dragon Collection: the SQL queries for collection.html (you type them)

// Show the dragon tables
function showAll() {
  db.show("SELECT * FROM dragons", "all-dragons");
  db.show("SELECT name, power FROM dragons", "power-board");
  db.show("SELECT name, element, rarity FROM dragons", "types");
  db.show("SELECT name, rarity FROM dragons WHERE element = 'fire'", "fire");
  db.show("SELECT name, element FROM dragons WHERE rarity = 'epic' OR rarity = 'legendary'", "rare");
  db.show("SELECT name, power FROM dragons ORDER BY power DESC LIMIT 3", "top3");
  let count = db.value("SELECT COUNT(*) FROM dragons");
  document.querySelector("#count").textContent = "You own " + count + " dragons.";
  db.show("SELECT name, level FROM dragons WHERE level > 1", "mine1");
  db.show("SELECT name, power FROM dragons WHERE power >= 2 ORDER BY name", "mine2");
}

// Wait for the database, then show the tables
db.ready.then(function () {
  showAll();
});

// Fire Festival: every fire dragon goes up one level (UPDATE)
document.querySelector("#fire-festival").addEventListener("click", function () {
  db.run("UPDATE dragons SET level = level + 1 WHERE element = 'fire'");
  showAll();
});

// Release the newest dragon (DELETE)
document.querySelector("#release").addEventListener("click", function () {
  db.run("DELETE FROM dragons WHERE id = (SELECT MAX(id) FROM dragons)");
  showAll();
});

// Search by element: the ? slot is filled in safely
document.querySelector("#search-button").addEventListener("click", function () {
  let choice = document.querySelector("#search-element").value;
  db.show("SELECT name, rarity, power FROM dragons WHERE element = ?", "search-results", [choice]);
  let found = db.value("SELECT COUNT(*) FROM dragons WHERE element = ?", [choice]);
  document.querySelector("#found").textContent = "I found " + found + " dragons.";
});

// Reset: back to the 12 starter dragons
document.querySelector("#reset-db").addEventListener("click", function () {
  db.reset();
  showAll();
});
