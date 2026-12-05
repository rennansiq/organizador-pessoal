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
function taskTime(t, s) {
  return t.times[weekday(s)] || t.time;
}
function upcoming(events, s) {
  return events
    .filter((e) => e.date >= s && e.date <= shift(s, 5))
    .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
}
function mealAt(state, s, i) {
  const override = state.menu[weekday(s) + "-" + i];
  if (override) return override;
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
function deficits(state, s) {
  const need = {};
  for (const date of [s, shift(s, 1)])
    for (let i = 0; i < 3; i++) {
      if (state.ready[date + "-" + i]) continue;
      for (const part of recipes[mealAt(state, date, i).name].parts)
        need[part] = (need[part] || 0) + 1;
    }
  return Object.entries(need)
    .map(([p, n]) => [p, Math.max(0, n - (state.stock[p] || 0))])
    .filter(([, n]) => n > 0);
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
    initial,
    occurs,
    taskTime,
    upcoming,
    deficits,
    shift,
    monday,
    mealAt,
  };
