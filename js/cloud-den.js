// Cloud Den: questions for my online database (you type them)

// Show my dragons from the online database
async function showCloud() {
    let result = await cloud.table().select("*");
    cloud.show(result, "all-dragons");
    result = await cloud.table().select("name, power");
    cloud.show(result, "power-board");
    result = await cloud.table().select("name, element, rarity");
    cloud.show(result, "types");
    result = await cloud.table().select("name, rarity").eq("element", "fire");
    cloud.show(result, "fire");
    result = await cloud.table().select("name, element").in("rarity", ["epic", "legendary"]);
    cloud.show(result, "rare");
    result = await cloud.table().select("name, power").order("power", { ascending: false }).limit(3);
    cloud.show(result, "top3");
    result = await cloud.table().select("*", { count: "exact", head: true });
    cloud.say(result, "count", "My online den has " + result.count + " dragons.");
    result = await cloud.table().select("name, level").gt("level", 1);
    cloud.show(result, "mine1");
    result = await cloud.table().select("name, power").gte("power", 2).order("name");
    cloud.show(result, "mine2");
}

// Wait for the database kit, then ask the online database
cloud.ready.then(function () {
    showCloud();
});

// Add a dragon from the form (insert)
let power = { common: 1, rare: 2, epic: 4, legendary: 8 };
document.querySelector("#add-button").addEventListener("click", async function () {
    let rarity = document.querySelector("#new-rarity").value;
    let dragon = {
        name: document.querySelector("#new-name").value,
        element: document.querySelector("#new-element").value,
        rarity: rarity,
        power: power[rarity]
    };
    let result = await cloud.table().insert(dragon);
    cloud.say(result, "add-message", "Added " + dragon.name + " to the online den!");
    showCloud();
});

// Level up: find the dragon by name, then add 1 to its level (update)
document.querySelector("#level-up").addEventListener("click", async function () {
    let name = document.querySelector("#pick-name").value;
    let result = await cloud.table().select("id, level").eq("name", name).limit(1);
    let dragon = result.data[0];
    if (dragon === undefined) {
        cloud.say(null, "tool-message", "I can't find a dragon called " + name + ".");
        return;
    }
    result = await cloud.table().update({ level: dragon.level + 1 }).eq("id", dragon.id);
    cloud.say(result, "tool-message", name + " is now level " + (dragon.level + 1) + "!");
    showCloud();
});

// Release: let every dragon with that name go (delete)
document.querySelector("#release").addEventListener("click", async function () {
    let name = document.querySelector("#pick-name").value;
    let result = await cloud.table().delete().eq("name", name);
    cloud.say(result, "tool-message", "Goodbye, " + name + "!");
    showCloud();
});

// Search by element
document.querySelector("#search-button").addEventListener("click", async function () {
    let choice = document.querySelector("#search-element").value;
    let result = await cloud.table().select("name, rarity, power", { count: "exact" }).eq("element", choice);
    cloud.show(result, "search-results");
    cloud.say(result, "found", "I found " + result.count + " dragons.");
});

// Refresh: ask the online database again
document.querySelector("#refresh").addEventListener("click", function () {
    showCloud();
});

// Reset: back to the 12 starter dragons
document.querySelector("#reset-cloud").addEventListener("click", async function () {
    let result = await cloud.reset();
    cloud.say(result, "tool-message", "Back to the 12 starter dragons.");
    showCloud();
});