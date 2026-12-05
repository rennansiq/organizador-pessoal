const test = require("node:test");
const assert = require("node:assert/strict");
const {
  initial,
  occurs,
  taskTime,
  upcoming,
  deficits,
  monday,
  shift,
} = require("../app/src/main/assets/model.js");
test("recorrência e horários específicos", () => {
  const t = {
    repeat: "weekly",
    days: [2, 4],
    times: { 4: "14:00" },
    time: "08:00",
  };
  assert.ok(occurs(t, "2026-12-08"));
  assert.ok(!occurs(t, "2026-12-09"));
  assert.equal(taskTime(t, "2026-12-10"), "14:00");
  assert.equal(taskTime(t, "2026-12-08"), "08:00");
});
test("avisos incluem a data e os cinco dias anteriores", () => {
  const ds = ["2026-12-04", "2026-12-05", "2026-12-10", "2026-12-11"];
  assert.deepEqual(
    upcoming(
      ds.map((date) => ({ date, time: "09:00" })),
      ds[1],
    ).map((x) => x.date),
    ds.slice(1, 3),
  );
});
test("semana começa na segunda, inclusive na virada do ano", () => {
  assert.equal(monday("2027-01-03"), "2026-12-28");
  assert.equal(shift("2026-12-31", 1), "2027-01-01");
});
test("sugestões descontam porções e refeições prontas", () => {
  const s = initial();
  s.stock.Feijão = 1;
  const date = "2026-12-08";
  assert.equal(Object.fromEntries(deficits(s, date)).Feijão, 1);
  s.ready[date + "-1"] = {};
  assert.equal(Object.fromEntries(deficits(s, date)).Feijão, undefined);
});

test("compras acompanham o cardápio e respeitam ajuste manual", () => {
  const { suggestedQuantity } = require("../app/src/main/assets/model.js");
  const state = initial(),
    banana = state.items.find((i) => i.name === "Banana");
  assert.equal(suggestedQuantity(state, banana, "2026-12-07"), 7);
  state.menu["1-0"] = { name: "Omelete com legumes", time: "08:00" };
  assert.equal(suggestedQuantity(state, banana, "2026-12-07"), 6);
  assert.equal(
    suggestedQuantity(state, { ...banana, manual: true, qty: 4 }, "2026-12-07"),
    4,
  );
});
