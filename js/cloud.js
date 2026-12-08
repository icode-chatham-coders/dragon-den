// cloud.js: the Cloud Den kit (handed out: you do not type this file)
//
// It connects to your own online database (Supabase) using js/config.js.
// The database lives on the internet, so every question takes a moment:
// put "await" in front of it to wait for the answer.
//
// What students use:
//   cloud.ready                         a Promise that finishes when the kit is ready
//   cloud.table()                       your dragon table, ready for a question
//   cloud.show(result, elementId)       draws the answer as a <table> inside #elementId
//   cloud.say(result, elementId, text)  writes text inside #elementId (or the error, if there was one)
//   cloud.reset()                       back to the 12 starter dragons
//
// A question is built from pieces joined with dots, like Supabase's own JavaScript:
//   .select("name, power")   .eq("element", "fire")   .in("rarity", ["epic", "legendary"])
//   .gt / .gte / .lt / .lte  .order("power", { ascending: false })   .limit(3)
//   .insert({ ... })   .update({ ... })   .delete()
// The answer is { data, error, count }.

const cloud = (function () {
  // Wait until config.js has loaded
  const ready = new Promise(function (resolve) {
    function check() {
      if (typeof SUPABASE_URL !== "undefined" && typeof MY_TABLE !== "undefined") {
        resolve();
      } else {
        setTimeout(check, 50);
      }
    }
    check();
  });

  // One question for the database. Each method adds a piece and gives the question back.
  function Question(table) {
    this.table = table;
    this.method = "GET";
    this.params = [];
    this.body = null;
    this.prefer = [];
  }
  Question.prototype.select = function (columns, options) {
    this.params.push(["select", (columns || "*").replace(/\s+/g, "")]);
    if (options && options.count) this.prefer.push("count=" + options.count);
    if (options && options.head) this.method = "HEAD";
    return this;
  };
  function filter(op) {
    return function (column, value) {
      this.params.push([column, op + "." + value]);
      return this;
    };
  }
  Question.prototype.eq = filter("eq");
  Question.prototype.gt = filter("gt");
  Question.prototype.gte = filter("gte");
  Question.prototype.lt = filter("lt");
  Question.prototype.lte = filter("lte");
  Question.prototype.in = function (column, list) {
    const words = list.map(function (w) { return "\"" + String(w).replace(/"/g, "") + "\""; });
    this.params.push([column, "in.(" + words.join(",") + ")"]);
    return this;
  };
  Question.prototype.order = function (column, options) {
    const way = options && options.ascending === false ? "desc" : "asc";
    this.params.push(["order", column + "." + way]);
    return this;
  };
  Question.prototype.limit = function (n) {
    this.params.push(["limit", String(n)]);
    return this;
  };
  Question.prototype.insert = function (rows) {
    this.method = "POST";
    this.body = rows;
    return this;
  };
  Question.prototype.update = function (values) {
    this.method = "PATCH";
    this.body = values;
    return this;
  };
  Question.prototype.delete = function () {
    this.method = "DELETE";
    return this;
  };

  // Send the question over the internet and turn the reply into { data, error, count }
  Question.prototype.send = async function () {
    const query = this.params.map(function (p) {
      return encodeURIComponent(p[0]) + "=" + encodeURIComponent(p[1]);
    }).join("&");
    const url = SUPABASE_URL + "/rest/v1/" + this.table + (query ? "?" + query : "");
    const headers = { apikey: SUPABASE_KEY, "Content-Type": "application/json" };
    if (this.prefer.length > 0) headers.Prefer = this.prefer.join(",");
    try {
      const reply = await fetch(url, {
        method: this.method,
        headers: headers,
        body: this.body === null ? undefined : JSON.stringify(this.body)
      });
      let count = null;
      const range = reply.headers.get("content-range");
      if (range && range.includes("/") && !range.endsWith("*")) {
        count = Number(range.split("/")[1]);
      }
      const text = this.method === "HEAD" ? "" : await reply.text();
      if (!reply.ok) {
        let message = "status " + reply.status;
        try { message = JSON.parse(text).message || message; } catch (e) { }
        if (reply.status === 401 && message === "status 401") message = "Invalid API key";
        return { data: null, error: { message: message }, count: null };
      }
      const data = text ? JSON.parse(text) : null;
      return { data: data, error: null, count: count };
    } catch (e) {
      return { data: null, error: { message: e.message }, count: null };
    }
  };
  // This lets "await" wait for the answer
  Question.prototype.then = function (onDone, onFail) {
    return this.send().then(onDone, onFail);
  };

  // The 12 starter dragons (the same ones as the Collection page)
  const STARTERS = [
    { name: "Ember", element: "fire", rarity: "common", power: 1 },
    { name: "Blaze", element: "fire", rarity: "common", power: 1 },
    { name: "Cinder", element: "fire", rarity: "rare", power: 2 },
    { name: "Splash", element: "water", rarity: "common", power: 1 },
    { name: "Tide", element: "water", rarity: "common", power: 1 },
    { name: "Abyss", element: "water", rarity: "epic", power: 4 },
    { name: "Gust", element: "sky", rarity: "common", power: 1 },
    { name: "Zephyr", element: "sky", rarity: "rare", power: 2 },
    { name: "Aurora", element: "sky", rarity: "legendary", power: 8 },
    { name: "Pebble", element: "earth", rarity: "common", power: 1 },
    { name: "Boulder", element: "earth", rarity: "rare", power: 2 },
    { name: "Geode", element: "earth", rarity: "epic", power: 4 }
  ];

  // A friendly sentence for the most common problems
  function explain(error) {
    let text = error.message || String(error);
    if (text.includes("Invalid API key") || text.includes("No API key")) {
      return "The key in js/config.js is not right. Ask your teacher.";
    }
    if (text.includes("Could not find the table") || text.includes("relation")) {
      return "There is no table called " + MY_TABLE + ". Check MY_TABLE in js/config.js.";
    }
    if (text.includes("column")) {
      return "Oops! The database says: " + text + ". Check the spelling of the column names.";
    }
    if (text.includes("Failed to fetch")) {
      return "Could not reach the internet database. Check the internet and try Refresh.";
    }
    return "Oops! The database says: " + text;
  }

  function box(elementId) {
    const element = document.getElementById(elementId);
    if (!element) {
      console.log("cloud.js: there is no element with id=\"" + elementId + "\"");
    }
    return element;
  }

  function show(result, elementId) {
    const element = box(elementId);
    if (!element) return;
    element.innerHTML = "";
    if (result.error) {
      const oops = document.createElement("p");
      oops.style.color = "red";
      oops.style.fontWeight = "bold";
      oops.textContent = explain(result.error);
      element.appendChild(oops);
      return;
    }
    const rows = result.data || [];
    if (rows.length === 0) {
      element.innerHTML = "<p>No rows found.</p>";
      return;
    }
    const columns = Object.keys(rows[0]);
    // Rows that have an id are shown in id order (oldest dragon first)
    if (columns.includes("id")) {
      rows.sort(function (a, b) { return a.id - b.id; });
    }
    const table = document.createElement("table");
    const head = table.insertRow();
    columns.forEach(function (name) {
      const th = document.createElement("th");
      th.textContent = name;
      head.appendChild(th);
    });
    rows.forEach(function (row) {
      const tr = table.insertRow();
      columns.forEach(function (name) {
        tr.insertCell().textContent = row[name];
      });
    });
    element.appendChild(table);
  }

  function say(result, elementId, text) {
    const element = box(elementId);
    if (!element) return;
    if (result && result.error) {
      element.textContent = explain(result.error);
      element.style.color = "red";
    } else {
      element.textContent = text;
      element.style.color = "";
    }
  }

  async function reset() {
    await new Question(MY_TABLE).delete().gt("id", 0);
    return await new Question(MY_TABLE).insert(STARTERS);
  }

  return {
    ready: ready,
    table: function () { return new Question(MY_TABLE); },
    show: show,
    say: say,
    reset: reset
  };
})();
