const test = require("node:test");
const assert = require("node:assert/strict");
const {
  initial,
  recordPurchase,
  purchasePlan,
  snackTotals,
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
  assert.equal(Object.fromEntries(deficits(s, date, date)).Feijão, 1);
  s.ready[date + "-1"] = {};
  assert.equal(Object.fromEntries(deficits(s, date, date)).Feijão, undefined);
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

test("previsão distribui as porções por dia e horário sem alterar o estoque", () => {
  const {portionForecast}=require("../app/src/main/assets/model.js");
  const state=initial(), tue="2026-12-08", wed="2026-12-09";
  for(const day of [2,3])for(const slot of [0,1,2,3])state.menu[day+"-"+slot]=null;
  const dish="Arroz, feijão e legumes";
  state.menu["2-1"]={name:dish,time:"12:00"};
  state.menu["3-1"]={name:dish,time:"18:00"};
  state.menu["3-4"]={name:dish,time:"08:00"};
  state.stock.Arroz=2;
  const forecast=()=>portionForecast(state,wed,wed,tue);
  assert.equal(forecast().meals.get(wed+"-4").get("Arroz"),1);
  assert.equal(forecast().meals.get(wed+"-1").get("Arroz"),0);
  assert.equal(forecast().shortages.get("Arroz"),1);
  assert.equal(state.stock.Arroz,2);
  state.ready[tue+"-1"]={used:["Arroz"]};
  state.stock.Arroz--;
  assert.equal(forecast().meals.get(wed+"-4").get("Arroz"),1);
  assert.equal(forecast().shortages.get("Arroz"),1);
});

test("adiar mantém horário, rotina e ocorrências distintas no mesmo dia",()=>{
  const {postponeTask,taskOccurrences,taskTime}=require("../app/src/main/assets/model.js");
  const t={repeat:"daily",time:"09:00",times:{2:"12:00"}};
  postponeTask(t,"2026-12-08","2026-12-08");
  assert.deepEqual(taskOccurrences(t,"2026-12-08"),[]);
  assert.deepEqual(taskOccurrences(t,"2026-12-09"),["2026-12-08","2026-12-09"]);
  assert.equal(taskTime(t,"2026-12-08"),"12:00");
  postponeTask(t,"2026-12-08","2026-12-09");
  assert.deepEqual(taskOccurrences(t,"2026-12-09"),["2026-12-09"]);
  const single={repeat:"once",date:"2026-12-31"};
  postponeTask(single,single.date,single.date);
  assert.equal(single.date,"2027-01-01");
});

test("compras somam os ovos dos dois lanches e descontam compras parciais", () => {
  const eggs = {name: "Ovos", checked: true, unit: "un", have: 0};
  assert.equal(purchasePlan(eggs).remaining, 8);
  assert.equal(recordPurchase(eggs, 0), false);
  assert.equal(recordPurchase(eggs, 5), true);
  assert.equal(eggs.have, 5);
  assert.equal(eggs.checked, true);
  assert.equal(purchasePlan(eggs).remaining, 3);
  recordPurchase(eggs, 7);
  assert.equal(eggs.have, 12);
  assert.equal(eggs.checked, false);
  assert.equal(recordPurchase(eggs, 7), false);
});

test("ingredientes dos lanches usam medidas compatíveis e respeitam o estoque", () => {
  const flour = {name: "Farinha de aveia", checked: true, unit: "un", have: 0};
  assert.deepEqual(purchasePlan(flour), {unit: "colheres de sopa", remaining: 12});
  recordPurchase(flour, 6);
  assert.equal(purchasePlan(flour).remaining, 6);
  const meat = {name: "Carne moída", checked: true, unit: "kg", have: 0.2};
  assert.equal(purchasePlan(meat).remaining, 0.3);
  recordPurchase(meat, 0.3);
  assert.equal(meat.have, 0.5);
  assert.equal(meat.checked, false);
});

test("lanches distinguem as fatias do toast do queijo ralado e do chocolate por forma", () => {
  const plan = name => purchasePlan({name, unit: "un", have: 0});
  assert.deepEqual(plan("Pão de forma"), {unit: "fatias", remaining: 9});
  assert.deepEqual(plan("Mussarela"), {unit: "fatias", remaining: 9});
  assert.ok(snackTotals.get("mussarela").uses.some(use => use.description.includes("1 xícara")));
  assert.equal(plan("Fermento").remaining, 2);
  assert.equal(snackTotals.get("chocolate").uses[0].description, "1 quadradinho por forminha");
});
