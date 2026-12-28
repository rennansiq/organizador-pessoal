const cats = ["Casa", "Trabalho", "Faculdade", "Cuidado pessoal", "Mercado"];
const days = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];
const initialItems = [
  ["Arroz", 350, "g"],
  ["Feijão", 250, "g"],
  ["Macarrão", 250, "g"],
  ["Ovos", 6, "un"],
  ["Frango", 700, "g"],
  ["Cenoura", 3, "un"],
  ["Tomate", 4, "un"],
  ["Cebola", 2, "un"],
  ["Banana", 7, "un"],
  ["Aveia", 200, "g"],
];
const recipes = {
  "Ovo mexido": {
    steps: "Bata um ovo e mexa na frigideira até firmar.",
    parts: [],
    fresh: "Preparar na hora",
  },
  "Banana com aveia": {
    steps: "Corte a banana e misture com aveia.",
    fresh: "Montar na hora",
    parts: [],
  },
  "Arroz, feijão e legumes": {
    steps: "Aqueça as porções de arroz, feijão e cenoura e monte o prato.",
    parts: ["Arroz", "Feijão", "Cenoura"],
  },
  "Frango com arroz": {
    steps:
      "Aqueça o arroz. Tempere e grelhe o frango até ficar completamente cozido.",
    fresh: "Grelhar o frango",
    parts: ["Arroz"],
  },
  "Macarrão ao molho": {
    steps: "Cozinhe o macarrão e misture com o molho de tomate aquecido.",
    fresh: "Cozinhar o macarrão",
    parts: ["Molho de tomate"],
  },
  "Omelete com legumes": {
    steps:
      "Bata os ovos, junte cenoura cozida e cozinhe em frigideira até firmar.",
    fresh: "Fazer a omelete",
    parts: ["Cenoura"],
  },
};
const ingredients = {
  "Ovo mexido": { Ovos: 1 },
  "Banana com aveia": { Banana: 1, Aveia: 30 },
  "Arroz, feijão e legumes": {
    Arroz: 55,
    Feijão: 40,
    Cenoura: 0.5,
    Cebola: 0.15,
  },
  "Frango com arroz": { Frango: 150, Arroz: 55, Cebola: 0.15 },
  "Macarrão ao molho": { Macarrão: 80, Tomate: 2, Cebola: 0.25 },
  "Omelete com legumes": { Ovos: 2, Cenoura: 0.5, Cebola: 0.15 },
};
const weeklySnacks = {
  "Pão-pizza": {
    ingredients: {
      Ovos: [4, "un"],
      "Queijo cottage": [200, "g"],
      Tomate: [1, "un", "picado"],
      Mussarela: "1 xícara de queijo ralado (minas ou mussarela)",
      "Farinha de aveia": [6, "colheres de sopa"],
      "Milho cozido": [4, "colheres de sopa"],
      Sal: "a gosto",
      Orégano: "a gosto",
      "Pimenta calabresa": "a gosto",
      Fermento: [1, "colheres de chá", "químico"],
    },
    steps: "Misture bem os ovos com o cottage para suavizar o gosto de ovo. Acrescente o tomate picado, o queijo ralado, a farinha de aveia, o milho e os temperos. Incorpore o fermento químico por último. Distribua em formas de cupcake e asse em forno preaquecido por 20 a 25 minutos, até firmar."
  },
  "Bolinho de cenoura com chocolate": {
    ingredients: {
      Ovos: [4, "un"],
      Azeite: "¼ de xícara",
      Cenoura: [3, "un", "médias, cerca de 100 g cada"],
      Mel: [2, "colheres de sopa"],
      "Farinha de aveia": [6, "colheres de sopa"],
      Fermento: [1, "colheres de chá", "químico"],
      Chocolate: "1 quadradinho por forminha",
    },
    steps: "Bata os ovos, o azeite, as cenouras e o mel no liquidificador até a mistura ficar homogênea. Acrescente a farinha de aveia e bata novamente. A massa fica bem espessa. Desligue o liquidificador e misture o fermento à mão. Distribua em formas de cupcake, coloque um quadradinho de chocolate em cada uma e asse até o centro ficar firme."
  },
  "Torrada de carne moída": {
    ingredients: {
      "Carne moída": [500, "g", "patinho moído"],
      "Pão de forma": [9, "fatias"],
      Mussarela: [9, "fatias"],
      Sal: "ou outros temperos a gosto",
    },
    steps: "Para 9 toasts, refogue o patinho moído com temperos a gosto até ficar cozido e sequinho. Distribua de 40 a 50 g de carne pronta em cada fatia de pão. Cubra cada uma com uma fatia de mussarela e aqueça até o queijo derreter."
  },
  "Hambúrguer de frango": {
    ingredients: {Frango:"", Limão:"½", Sal:"", Páprica:"", "Pimenta calabresa":"", Chimichurri:"", "Pão de hambúrguer":"para servir"},
    steps: "Triture o frango em pequenas porções. Misture o limão e os temperos, modele os hambúrgueres e separe-os para congelar. Na hora de servir, grelhe até cozinhar completamente por dentro e monte no pão."
  }
};
for (const [name, snack] of Object.entries(weeklySnacks)) {
  recipes[name] = {steps: snack.steps, parts: [], fresh: "Preparar ou aquecer"};
}
function ingredientKey(name) {
  return name.trim().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .replace(/^ovo$/, "ovos");
}
function formatAmount(quantity, unit) {
  const label = quantity === 1 ? unit.replace(/^colheres/, "colher").replace(/^quadradinhos$/, "quadradinho") : unit;
  return quantity.toLocaleString("pt-BR", {maximumFractionDigits: 10}) + " " + label;
}
function portionDescription(portion) {
  if (!Array.isArray(portion)) return portion;
  const [quantity, unit, note] = portion;
  return [formatAmount(quantity, unit), note].filter(Boolean).join(" · ");
}
function snackRequirements(snacks) {
  const totals = new Map();
  for (const [recipe, snack] of Object.entries(snacks)) {
    for (const [name, portion] of Object.entries(snack.ingredients)) {
      const key = ingredientKey(name);
      if (!totals.has(key)) totals.set(key, {name, amounts: new Map(), uses: []});
      const entry = totals.get(key);
      if (Array.isArray(portion)) {
        const [quantity, unit] = portion;
        entry.amounts.set(unit, (entry.amounts.get(unit) || 0) + quantity);
      }
      entry.uses.push({recipe, description: portionDescription(portion)});
    }
  }
  return totals;
}
const snackTotals = snackRequirements(weeklySnacks);
function purchasePlan(item) {
  const need = snackTotals.get(ingredientKey(item.name));
  const unit = item.unit.trim();
  const normalized = unit.toLowerCase().replace(/^(unid|unidade|unidades|und|un)\.?$/, "un");
  const have = Number(item.have || 0);
  let target = need?.amounts.get(normalized);
  if (normalized === "kg" && need?.amounts.has("g")) target = need.amounts.get("g") / 1000;
  // Older snack imports used the default "un" even for ingredients measured by weight.
  if (normalized === "un" && !have && !target && need?.amounts.size === 1) {
    const [measure, quantity] = need.amounts.entries().next().value;
    return {unit: measure, remaining: quantity};
  }
  return {unit, remaining: target ? Math.max(0, Number((target - have).toFixed(10))) : 0};
}
function recordPurchase(item, amount) {
  if (!item.checked || !Number.isFinite(amount) || amount <= 0) return false;
  const plan = purchasePlan(item);
  item.unit = plan.unit;
  item.have = Number((Number(item.have || 0) + amount).toFixed(10));
  item.checked = purchasePlan(item).remaining > 0;
  delete item.snackNote;
  return true;
}
function recipeBook(state) {
  return { ...recipes, ...state.customRecipes };
}
function courseArchivedAt(state, courseId, date) {
  const course=state.courses.find(c=>c.id===courseId);
  return Boolean(course?.archivedOn && date>=course.archivedOn);
}
function academicEvents(state, start) {
  const events = state.events.filter(e=>!state.checks["evento:"+e.id+"/"+e.date] && !courseArchivedAt(state,e.course,e.date));
  for (const task of state.tasks) {
    if (task.cat !== "Faculdade") continue;
    const kind =
      task.academicKind ||
      (/\bprova\b/i.test(task.name)
        ? "Prova"
        : /\btrabalho\b/i.test(task.name)
          ? "Trabalho"
          : "Tarefa");
    if (kind === "Tarefa") continue;
    for (let i = 0; i <= 5; i++) {
      const date = shift(start, i);
      for (const origin of taskOccurrences(task,date))
        if (!state.checks[task.id + "/" + origin])
        events.push({
          name: task.name,
          kind,
          date,
          time: taskTime(task, origin),
        });
    }
  }
  return upcoming(events, start);
}
function suggestedQuantity(state, item, start) {
  const standard = initialItems.find(
    ([name, , unit]) => name === item.name && unit === item.unit,
  );
  const customUsed = Object.values(state.customRecipes || {}).some(
    (r) => r.amounts?.[item.name]?.unit === item.unit,
  );
  if ((!standard && !customUsed) || item.manual) return item.qty;
  let total = 0;
  for (let day = 0; day < 7; day++) {
    for (const slot of mealSlots(state,shift(start,day))) {
      const meal = mealAt(state, shift(start, day), slot);
      const custom = state.customRecipes?.[meal.name]?.amounts?.[item.name];
      total +=
        custom?.unit === item.unit
          ? custom.qty
          : ingredients[meal.name]?.[item.name] || 0;
    }
  }
  return Math.ceil(total);
}
const prepSteps = {
  Arroz: "Refogue o arroz e cozinhe com água até ficar macio.",
  Feijão: "Cozinhe o feijão até amaciar e tempere a gosto.",
  Cenoura: "Corte em cubos e cozinhe até ficar macia.",
  "Molho de tomate":
    "Refogue cebola, acrescente tomates picados e cozinhe até formar molho.",
};
function localDate(d = new Date()) {
  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, "0"),
    String(d.getDate()).padStart(2, "0"),
  ].join("-");
}
function dateObj(s) {
  return new Date(s + "T12:00:00");
}
function shift(s, n) {
  const d = dateObj(s);
  d.setDate(d.getDate() + n);
  return localDate(d);
}
function weekday(s) {
  return dateObj(s).getDay();
}
function monday(s) {
  return shift(s, -((weekday(s) + 6) % 7));
}
function occurs(t, s) {
  return t.repeat === "once"
    ? t.date === s
    : t.repeat === "daily" || t.days.includes(weekday(s));
}
function taskOccurrences(task, date) {
  const moved = task.deferred || {};
  const origins = Object.keys(moved).filter(origin => moved[origin] === date);
  if (occurs(task, date) && !moved[date]) origins.push(date);
  return origins;
}
function postponeTask(task, origin, date) {
  if (!taskOccurrences(task,date).includes(origin)) return;
  const next = shift(date,1);
  if (task.repeat === "once") task.date=next;
  else task.deferred={...task.deferred,[origin]:next};
}
function taskTime(t, s) {
  return t.times[weekday(s)] || t.time;
}
function upcoming(events, s) {
  return events
    .filter((e) => e.date >= s && e.date <= shift(s, 5))
    .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
}
function mealSlots(state, date) {
  const prefix=weekday(date)+"-";
  const slots=new Set([0,1,2,3]);
  for(const key of Object.keys(state.menu)){
    if(key.startsWith(prefix))slots.add(Number(key.slice(prefix.length)));
  }
  return [...slots].filter(i=>state.menu[prefix+i]!==null);
}
function mealAt(state, s, i) {
  const override = state.menu[weekday(s) + "-" + i];
  if (override) return override;
  if (i === 3) return { time: "16:00", name: "Ovo mexido" };
  return {
    time: ["07:30", "12:30", "19:30"][i],
    name:
      i === 0
        ? "Banana com aveia"
        : i === 1
          ? "Arroz, feijão e legumes"
          : ["Frango com arroz", "Macarrão ao molho", "Omelete com legumes"][
              weekday(s) % 3
            ],
  };
}
// Forecast from today's actual stock. Each pending meal uses one portion of each base.
function portionForecast(state, first, last = first, today = localDate()) {
  const remaining = new Map(Object.entries(state.stock));
  const meals = new Map();
  const shortages = new Map();
  const recipes = recipeBook(state);
  const start = first < today ? first : today;
  for (let date = start; date <= last; date = shift(date, 1)) {
    const slots = mealSlots(state, date).sort((a,b) =>
      mealAt(state,date,a).time.localeCompare(mealAt(state,date,b).time) || a-b);
    for (const slot of slots) {
      const key = date + "-" + slot;
      if (state.ready[key]) continue; // Already debited from actual stock.
      const balances = new Map();
      for (const part of recipes[mealAt(state,date,slot).name].parts) {
        const before = remaining.get(part) || 0;
        balances.set(part, before);
        if (before > 0) remaining.set(part, before - 1);
        else if (date >= first) shortages.set(part, (shortages.get(part) || 0) + 1);
      }
      if (date >= first) meals.set(key, balances);
    }
  }
  return { meals, shortages };
}
function deficits(state, first, today = localDate()) {
  return [...portionForecast(state, first, shift(first,1), today).shortages];
}
function initial() {
  return {
    tasks: [],
    courses: [],
    events: [],
    expenses: [],
    checks: {},
    items: initialItems.map(([name, qty, unit], id) => ({
      id: String(id),
      name,
      qty,
      unit,
      checked: false,
    })),
    stock: {},
    menu: {},
    ready: {},
  };
}
if (typeof module !== "undefined")
  module.exports = {
    purchasePlan, recordPurchase, snackTotals,
    postponeTask, taskOccurrences,
    academicEvents,
    suggestedQuantity,
    initial,
    occurs,
    taskTime,
    upcoming,
    deficits,
    portionForecast,
    shift,
    monday,
    mealAt,
  };
