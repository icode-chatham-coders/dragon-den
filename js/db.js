// db.js: the Dragon Den database kit (handed out: you do not type this file)
//
// It uses sql.js (SQLite that runs inside the browser, see lib/sql-asm.js).
// The whole database is saved in the browser's localStorage under "dragonDB",
// so the dragons are still there after Reload.
//
// What students use (always inside db.ready.then(function () { ... })):
//   db.ready                          a Promise that finishes when the database is open
//   db.rows(sql, params)              SELECT: gives an array of objects, one object per row
//   db.run(sql, params)               INSERT, UPDATE, DELETE: gives {changes: N}, and saves
//   db.show(sql, elementId, params)   SELECT: draws a <table> inside #elementId
//   db.value(sql, params)             the first column of the first row (good for COUNT(*))
//   db.reset()                        back to the 12 starter dragons
// params is an optional array that fills the ? slots in the SQL, in order.

const db = (function () {
  const STORAGE_KEY = "dragonDB";
  let database = null; // the open sql.js database

  // The 12 starter dragons: 3 fire, 3 water, 3 sky, 3 earth (names and rarities from js/dragons.js).
  // Rarity gives the power: common 1, rare 2, epic 4, legendary 8 (the same rule as the game).
  const SETUP_SQL =
    "DROP TABLE IF EXISTS dragons;" +
    "CREATE TABLE dragons (" +
    "id INTEGER PRIMARY KEY AUTOINCREMENT," +
    "name TEXT, element TEXT, rarity TEXT, power INTEGER, level INTEGER);" +
    "INSERT INTO dragons (name, element, rarity, power, level) VALUES " +
    "('Ember', 'fire', 'common', 1, 1)," +
    "('Blaze', 'fire', 'common', 1, 1)," +
    "('Cinder', 'fire', 'rare', 2, 1)," +
    "('Splash', 'water', 'common', 1, 1)," +
    "('Tide', 'water', 'common', 1, 1)," +
    "('Abyss', 'water', 'epic', 4, 1)," +
    "('Gust', 'sky', 'common', 1, 1)," +
    "('Zephyr', 'sky', 'rare', 2, 1)," +
    "('Aurora', 'sky', 'legendary', 8, 1)," +
    "('Pebble', 'earth', 'common', 1, 1)," +
    "('Boulder', 'earth', 'rare', 2, 1)," +
    "('Geode', 'earth', 'epic', 4, 1);";

  // ---------- saving and loading ----------

  // Turn the database into text (base64) so localStorage can keep it
  function toText(bytes) {
    let text = "";
    for (let i = 0; i < bytes.length; i += 8192) {
      text += String.fromCharCode.apply(null, bytes.subarray(i, i + 8192));
    }
    return btoa(text);
  }

  // Turn the saved text back into bytes
  function toBytes(text) {
    const raw = atob(text);
    const bytes = new Uint8Array(raw.length);
    for (let i = 0; i < raw.length; i++) {
      bytes[i] = raw.charCodeAt(i);
    }
    return bytes;
  }

  function save() {
    try {
      localStorage.setItem(STORAGE_KEY, toText(database.export()));
    } catch (e) {
      console.log("The database could not be saved: " + e.message);
    }
  }

  // ---------- friendly error messages ----------

  // SQLite's own messages are hard to read, so we add a hint
  function friendly(message) {
    let hint = "";
    let match;
    if ((match = message.match(/no such table: (\S+)/))) {
      hint = "There is no table called " + match[1] + ". Our table is called dragons.";
    } else if ((match = message.match(/no such column: (.+)/))) {
      hint = "I do not know a column called " + match[1] + ". Check the spelling. " +
        "Words you want to match need quotes, like 'fire'.";
    } else if (message.indexOf("unrecognized token") !== -1) {
      hint = "A quote mark may be missing. A word needs a quote at the start and at the end.";
    } else if (message.indexOf("incomplete input") !== -1) {
      hint = "The query stopped too early. Did you forget something at the end?";
    } else if ((match = message.match(/near "(.*)": syntax error/))) {
      hint = "Something is out of order near " + match[1] +
        ". Check your spelling, your commas and the order of the words.";
    } else if (message.indexOf("syntax error") !== -1) {
      hint = "Check your spelling, your commas and the order of the words.";
    } else if (message.indexOf("You must provide the SQL") !== -1) {
      hint = "The query is empty.";
    }
    if (hint === "") {
      return message;
    }
    return message + ". Hint: " + hint;
  }

  // ---------- the database ----------

  const ready = initSqlJs().then(function (SQL) {
    let saved = null;
    try {
      saved = localStorage.getItem(STORAGE_KEY);
    } catch (e) {
      saved = null;
    }
    if (saved !== null) {
      try {
        database = new SQL.Database(toBytes(saved));
        database.exec("SELECT COUNT(*) FROM dragons"); // is the table really there?
        return;
      } catch (e) {
        console.log("The saved database was broken, so we start fresh.");
      }
    }
    database = new SQL.Database();
    database.exec(SETUP_SQL);
    save();
  });

  // Run ONE statement and give back every row as a plain object
  function rows(sql, params) {
    const list = [];
    let statement;
    try {
      statement = database.prepare(sql);
    } catch (e) {
      throw new Error(friendly(e.message));
    }
    try {
      statement.bind(params || []);
      while (statement.step()) {
        list.push(statement.getAsObject());
      }
    } catch (e) {
      throw new Error(friendly(e.message));
    } finally {
      statement.free();
    }
    return list;
  }

  // Run ONE statement that changes data, then save
  function run(sql, params) {
    let statement;
    try {
      statement = database.prepare(sql);
    } catch (e) {
      throw new Error(friendly(e.message));
    }
    try {
      statement.bind(params || []);
      statement.step();
    } catch (e) {
      throw new Error(friendly(e.message));
    } finally {
      statement.free();
    }
    const changes = database.getRowsModified();
    save();
    return { changes: changes };
  }

  function value(sql, params) {
    const list = rows(sql, params);
    if (list.length === 0) {
      return null;
    }
    const first = list[0];
    return first[Object.keys(first)[0]];
  }

  // Draw a table. The cells use textContent, so names can never sneak in HTML.
  function show(sql, elementId, params) {
    const box = document.querySelector("#" + elementId);
    if (box === null) {
      console.log("db.show: I can't find an element with the id " + elementId);
      return;
    }
    box.innerHTML = "";
    let list;
    try {
      list = rows(sql, params);
    } catch (e) {
      const oops = document.createElement("p");
      oops.className = "sql-error";
      oops.style.color = "red";
      oops.style.fontWeight = "bold";
      oops.textContent = "Oops! SQL says: " + e.message;
      box.appendChild(oops);
      return;
    }
    if (list.length === 0) {
      const none = document.createElement("p");
      none.className = "sql-empty";
      none.textContent = "No rows found.";
      box.appendChild(none);
      return;
    }
    const table = document.createElement("table");
    const head = document.createElement("tr");
    const names = Object.keys(list[0]);
    for (let i = 0; i < names.length; i++) {
      const th = document.createElement("th");
      th.textContent = names[i];
      head.appendChild(th);
    }
    table.appendChild(head);
    for (let r = 0; r < list.length; r++) {
      const tr = document.createElement("tr");
      for (let c = 0; c < names.length; c++) {
        const td = document.createElement("td");
        td.textContent = list[r][names[c]];
        tr.appendChild(td);
      }
      table.appendChild(tr);
    }
    box.appendChild(table);
  }

  // Put the 12 starter dragons back
  function reset() {
    database.exec(SETUP_SQL);
    save();
  }

  return {
    ready: ready,
    rows: rows,
    run: run,
    show: show,
    value: value,
    reset: reset
  };
})();
