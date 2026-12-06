"use strict";
const root = document.querySelector("#root"),
  dialog = document.querySelector("#dialog"),
  form = document.querySelector("#form");
const storage = window.DeviceStore;
const saved = storage ? storage.read() : localStorage.getItem("organizador");
let state = saved ? JSON.parse(saved) : initial();
let page = "Início",
  date = localDate(),
  period = "Mês",
  market = "Lista",
  editing = false;
const historyStack = [];
const esc = (v) =>
  String(v ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2);
const money = (n) =>
  (n / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const pretty = (s) =>
  dateObj(s).toLocaleDateString("pt-BR", {
    weekday: "short",
    day: "numeric",
    month: "short",
  });
const button = (label, act, arg = "", cls = "") =>
  `<button type="button" class="${cls}" data-act="${act}" data-arg="${esc(arg)}">${esc(label)}</button>`;
const field = (label, name, type, value = "", extra = "") =>
  `<label>${esc(label)}<input type="${type}" name="${name}" value="${esc(value)}" ${extra}></label>`;
const options = (values, selected) =>
  values
    .map(
      (v) => `<option ${v === selected ? "selected" : ""}>${esc(v)}</option>`,
    )
    .join("");
const lookup = (arr, id) => arr.find((x) => x.id === id);
const glyphs = {
  next: '<path d="m9 5 7 7-7 7"/>',
  back: '<path d="m15 4-8 8 8 8"/>',
  Semana:
    '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v5m10-5v5M3 11h18"/>',
  Casa: '<path d="m2 11 10-8 10 8M5 9v12h5v-6h4v6h5V9"/>',
  Trabalho:
    '<rect x="4" y="5" width="16" height="12" rx="1.5"/><path d="M2 18h20l1 2H1z"/>',
  Faculdade: '<path d="m1 9 11-6 11 6-11 6zM5 12v5q7 6 14 0v-5m3-2v7"/>',
  "Cuidado pessoal":
    '<path d="M12 21C7 17 2 13 2 8a5 5 0 0 1 10-1 5 5 0 0 1 10 1c0 5-5 9-10 13z"/>',
  Mercado:
    '<path d="M2 3h3l3 13h11l3-10H6"/><circle cx="9" cy="20" r="1"/><circle cx="18" cy="20" r="1"/>',
  Finanças:
    '<ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M3 5v14c0 4 18 4 18 0V5M3 12c0 4 18 4 18 0"/>',
  "Tarefas diárias":
    '<rect x="2" y="2" width="20" height="20" rx="4"/><path d="m6 12 4 4 8-9"/>',
  Tarefas: '<circle cx="12" cy="12" r="10"/><path d="m7 12 3 3 7-7"/>',
  Perfil: '<circle cx="12" cy="7" r="4"/><path d="M3 22c0-9 18-9 18 0z"/>',
  Avisos:
    '<path d="M3 18h18c-3-3-3-6-3-9a6 6 0 0 0-12 0c0 3 0 6-3 9zm6 3q3 3 6 0"/>',
  name: '<path d="m3 16 12-12a3 3 0 0 1 5 5L8 21l-6 1zM14 5l5 5"/>',
  cat: '<path d="m2 8 10-6 10 6-10 6zM2 13l10 6 10-6M2 18l10 5 10-5"/>',
  repeat:
    '<path d="M3 11a9 9 0 0 1 15-6l3 3m0-6v6h-6M21 13a9 9 0 0 1-15 6l-3-3m0 6v-6h6"/>',
  time: '<circle cx="12" cy="12" r="10"/><path d="M12 5v7l5 3"/>',
};
function icon(name) {
  return (
    '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">' +
    glyphs[name] +
    "</svg>"
  );
}
function tile(name) {
  return (
    '<button class="tile" data-act="go" data-arg="' +
    name +
    '">' +
    icon(name) +
    "<span>" +
    name +
    "</span>" +
    icon("next") +
    "</button>"
  );
}
function home() {
  return (
    '<button class="today" data-act="go" data-arg="Hoje"><span class="todayTitle">' +
    icon("Semana") +
    "Hoje" +
    icon("next") +
    "</span>" +
    agenda(localDate(), "", false, true) +
    '</button><section class="tiles shortcuts">' +
    ["Tarefas diárias", "Semana"].map(tile).join("") +
    '</section><section class="tiles categories">' +
    [...cats, "Finanças"].map(tile).join("") +
    "</section>"
  );
}
function navigation() {
  return (
    '<nav class="dock" aria-label="Navegação principal">' +
    [
      ["Início", "Casa", "Início"],
      ["Tarefas", "Tarefas", "Tarefas"],
      ["Agenda", "Semana", "Semana"],
      ["Perfil", "Perfil", "Perfil"],
    ]
      .map(
        ([label, glyph, target]) =>
          '<button data-act="go" data-arg="' +
          target +
          '" ' +
          (page === target ? 'aria-current="page"' : "") +
          ">" +
          icon(glyph) +
          label +
          "</button>",
      )
      .join("") +
    "</nav>"
  );
}
function save() {
  const data = JSON.stringify(state);
  try {
    if (storage) {
      if (!storage.write(data)) throw Error();
    } else localStorage.setItem("organizador", data);
  } catch (e) {
    alert("Falha ao gravar no aparelho. Verifique o espaço disponível.");
    throw e;
  }
  render();
}
function go(p) {
  historyStack.push(page);
  page = p;
  render();
  window.scrollTo(0, 0);
}
window.appBack = () => {
  if (dialog.open) {
    dialog.close();
    return true;
  }
  if (!historyStack.length) return false;
  page = historyStack.pop();
  render();
  return true;
};
function modal(title, html, submit) {
  dialog.classList.remove("taskEditor");
  form.innerHTML =
    "<h2>" +
    esc(title) +
    "</h2>" +
    html +
    '<div class="actions"><button class="primary">Salvar</button>' +
    button("Cancelar", "close") +
    "</div>";
  form.onsubmit = (e) => {
    e.preventDefault();
    if (submit(new FormData(form)) !== false) {
      save();
      dialog.close();
    }
  };
  if (!dialog.open) dialog.showModal();
}
function taskForm(id) {
  const t = lookup(state.tasks, id) || {
    id: uid(),
    name: "",
    cat: cats.includes(page) ? page : "Casa",
    repeat: page === "Tarefas diárias" ? "daily" : "once",
    date,
    time: "09:00",
    days: [],
    times: {},
  };
  modal(
    id ? "Editar tarefa" : "Nova tarefa",
    field(
      "Nome da tarefa",
      "name",
      "text",
      t.name,
      'required maxlength="120"',
    ) +
      '<label>Categoria<select name="cat">' +
      options(cats, t.cat) +
      '</select></label><label id="academicType">Tipo<select name="academicKind">' +
      options(
        ["Automático", "Tarefa", "Prova", "Trabalho"],
        t.academicKind || "Automático",
      ) +
      '</select></label><label>Repetir<select name="repeat">' +
      [
        ["once", "Data específica"],
        ["daily", "Todos os dias"],
        ["weekly", "Dias da semana"],
      ]
        .map(
          ([v, l]) =>
            `<option value="${v}" ${v === t.repeat ? "selected" : ""}>${l}</option>`,
        )
        .join("") +
      "</select></label>" +
      field("Data", "date", "date", t.date, "required") +
      field("Horário padrão", "time", "time", t.time, "required") +
      '<label id="adjust"><input type="checkbox" name="adjust" ' +
      (Object.keys(t.times).length ? "checked" : "") +
      '> Ajustar horário por dia</label><div id="dayRows">' +
      [1, 2, 3, 4, 5, 6, 0]
        .map(
          (i) =>
            `<div class="panel"><label><input type="checkbox" name="day" value="${i}" ${t.days.includes(i) ? "checked" : ""}> ${days[i]}</label><input aria-label="Horário de ${days[i]}" name="t${i}" type="time" value="${esc(t.times[i] || "")}"></div>`,
        )
        .join("") +
      "</div>",
    (f) => {
      const ds = f.getAll("day").map(Number),
        repeat = f.get("repeat");
      if (repeat === "weekly" && !ds.length) {
        alert("Escolha pelo menos um dia.");
        return false;
      }
      const times = {};
      if (repeat !== "once" && f.has("adjust"))
        days.forEach((_, i) => {
          if (f.get("t" + i) && !form.elements["t" + i].dataset.inherited)
            times[i] = f.get("t" + i);
        });
      Object.assign(t, {
        name: f.get("name").trim(),
        academicKind:
          f.get("academicKind") === "Automático"
            ? undefined
            : f.get("academicKind"),
        cat: f.get("cat"),
        repeat,
        date: f.get("date"),
        time: f.get("time"),
        days: ds,
        times,
      });
      if (!id) state.tasks.push(t);
    },
  );
  dialog.classList.add("taskEditor");
  const heading = form.querySelector("h2");
  heading.innerHTML =
    '<button type="button" data-act="close" aria-label="Voltar">' +
    icon("back") +
    "</button>" +
    heading.textContent;
  for (const [name, glyph] of Object.entries({
    name: "name",
    cat: "cat",
    repeat: "repeat",
    date: "Semana",
    time: "time",
    adjust: "Semana",
  })) {
    form.elements[name]
      .closest("label")
      .insertAdjacentHTML("afterbegin", icon(glyph));
  }
  form.querySelector(".actions .primary").textContent = "Salvar tarefa";
  for (const input of form.querySelectorAll("#dayRows input[type=time]")) {
    if (!input.value) {
      input.value = t.time;
      input.dataset.inherited = "true";
    }
    input.oninput = () => {
      delete input.dataset.inherited;
    };
  }
  form.elements.time.oninput = () => {
    for (const input of form.querySelectorAll("[data-inherited]"))
      input.value = form.elements.time.value;
  };
  function sync() {
    const r = form.elements.repeat.value,
      adj = form.elements.adjust.checked;
    form.elements.date.parentElement.hidden = r !== "once";
    form.querySelector("#adjust").hidden = r === "once";
    form.querySelector("#dayRows").hidden =
      r === "once" || (r === "daily" && !adj);
    form.querySelectorAll("[name=day]").forEach((el) => {
      el.style.display = r === "weekly" ? "" : "none";
    });
    form
      .querySelectorAll("#dayRows input[type=time]")
      .forEach((el) => (el.hidden = !adj));
  }
  const showAcademic = () => {
    form.querySelector("#academicType").hidden =
      form.elements.cat.value !== "Faculdade";
  };
  showAcademic();
  form.elements.cat.onchange = showAcademic;
  form.elements.repeat.onchange = sync;
  form.elements.adjust.onchange = sync;
  sync();
}
function courseForm(id) {
  const c = lookup(state.courses, id) || {
    id: uid(),
    name: "",
    start: date,
    end: shift(date, 120),
    slots: [],
  };
  modal(
    id ? "Editar matéria" : "Adicionar matéria",
    field("Matéria", "name", "text", c.name, 'required maxlength="120"') +
      field("Início", "start", "date", c.start, "required") +
      field("Término", "end", "date", c.end, "required") +
      "<h3>Dias e horários</h3>" +
      days
        .map((d, i) => {
          const s = c.slots.find((x) => x.day === i);
          return `<div class="panel"><label><input type="checkbox" name="day" value="${i}" ${s ? "checked" : ""}> ${d}</label><input aria-label="Início ${d}" type="time" name="a${i}" value="${s?.a || "08:00"}"> até <input aria-label="Fim ${d}" type="time" name="b${i}" value="${s?.b || "09:40"}"></div>`;
        })
        .join(""),
    (f) => {
      const slots = f
        .getAll("day")
        .map((v) => ({ day: Number(v), a: f.get("a" + v), b: f.get("b" + v) }));
      if (
        !slots.length ||
        slots.some((s) => !s.a || s.b <= s.a) ||
        f.get("end") < f.get("start")
      ) {
        alert(
          "Confira o período e selecione ao menos um dia com início e término válidos.",
        );
        return false;
      }
      Object.assign(c, {
        name: f.get("name").trim(),
        start: f.get("start"),
        end: f.get("end"),
        slots,
      });
      if (!id) state.courses.push(c);
    },
  );
}
function eventForm(id) {
  modal(
    "Agendar trabalho ou prova",
    '<label>Tipo<select name="kind">' +
      options(["Trabalho", "Prova"]) +
      "</select></label>" +
      field("Título", "name", "text", "", "required") +
      field("Data", "date", "date", date, "required") +
      field("Horário", "time", "time", "08:00", "required") +
      "<small>Aviso na Faculdade a partir de cinco dias antes.</small>",
    (f) =>
      state.events.push({ ...Object.fromEntries(f), id: uid(), course: id }),
  );
}
function week() {
  return (
    '<div class="row">' +
    button("‹", "shift", "-7") +
    "<b>" +
    esc(pretty(date)) +
    "</b>" +
    button("›", "shift", "7") +
    '</div><div class="week">' +
    Array.from({ length: 7 }, (_, i) => {
      const s = shift(monday(date), i);
      return button(
        days[weekday(s)] + " " + s.slice(-2),
        "date",
        s,
        s === date ? "active" : "",
      );
    }).join("") +
    "</div>"
  );
}
function dayActivities(s){
  const activities=[];
  for(const t of state.tasks){
    if(occurs(t,s))activities.push({time:taskTime(t,s),cat:t.cat,name:t.name,detail:t.cat,key:t.id+"/"+s,edit:t.id});
  }
  for(const c of state.courses){
    if(s<c.start||s>c.end)continue;
    for(const slot of c.slots.filter(x=>x.day===weekday(s))){
      activities.push({time:slot.a,cat:"Faculdade",name:"Aula de "+c.name,detail:slot.a+"–"+slot.b,key:"aula:"+c.id+":"+slot.a+"/"+s});
    }
  }
  for(const e of state.events.filter(e=>e.date===s)){
    activities.push({time:e.time,cat:"Faculdade",name:e.kind+" · "+e.name,detail:"Faculdade",key:"evento:"+e.id+"/"+s});
  }
  return activities;
}
function agenda(s, filter = "", daily = false, preview = false) {
  const rows=dayActivities(s).filter(x=>!filter||x.cat===filter).map(x=>{
    const done=!!state.checks[x.key];
    const edit=x.edit ? `<button data-act="task" data-arg="${esc(x.edit)}" aria-label="Editar ${esc(x.name)}">${icon("name")}</button>`:"";
    return [x.time,x.cat,`<div class="taskLine"><button data-act="check" data-arg="${esc(x.key)}" aria-label="Concluir ${esc(x.name)}" aria-pressed="${done}">${done?"✓":"○"}</button><span class="taskCategory">${icon(x.cat)}</span><span><strong class="${done?"completedTask":""}">${esc(x.name)}</strong><small>${esc(x.detail)}</small></span>${edit}</div>`,x.name,Number(state.checks[x.key] || 0),x.key];
  });
  rows.sort(
    (a, b) =>
      a[4] - b[4] || (daily ? a[1].localeCompare(b[1]) : 0) || a[0].localeCompare(b[0]),
  );
  if (preview)
    return (
      rows
        .filter(([, , , , completed]) => !completed)
        .slice(0, 2)
        .map(
          ([time, , , name]) =>
            '<span class="todayLine">' +
            esc(time) +
            " · " +
            esc(name) +
            "</span>",
        )
        .join("") ||
      (rows.length ? '<span class="todayLine">✓ Tudo concluído por hoje!</span>' : '<span class="todayLine muted">Nenhuma atividade para hoje.</span>')
    );
  let group = "", showingDone = false;
  return (
    rows
      .map(([time, cat, body, , completed, key]) => {
        let title = "";
        if (completed && !showingDone) {
          showingDone = true;
          title = "<h2>Concluídas</h2>";
        } else if (!completed && daily && cat !== group) {
          group = cat;
          title = "<h2>" + esc(cat) + "</h2>";
        }
        return (
          title +
          '<article data-activity="' + esc(key) + '"><time>' +
          esc(time) +
          "</time><div>" +
          body +
          "</div></article>"
        );
      })
      .join("") || '<p class="empty">Nenhuma atividade para este dia.</p>'
  );
}
function toggleActivity(key) {
  const cards = () => root.querySelectorAll("article[data-activity]");
  const animate = !matchMedia("(prefers-reduced-motion: reduce)").matches;
  const previous = new Map();
  if (animate) for (const card of cards()) {
    previous.set(card.dataset.activity, card.getBoundingClientRect().top);
  }
  state.checks[key] = state.checks[key] ? false : Date.now();
  save();
  for (const card of cards()) {
    const id = card.dataset.activity;
    const control = card.querySelector('[data-act="check"]');
    if (id === key) control.focus({preventScroll:true});
    if (!animate || !previous.has(id)) continue;
    const dy = previous.get(id) - card.getBoundingClientRect().top;
    const moved = id === key;
    if (dy) {
      const from = "translateY("+dy+"px)";
      card.animate([{transform:from},{transform:from,offset:0.28},{transform:"translateY(0)"}],
        {duration:550,easing:"ease-in-out"});
    }
    if (moved && state.checks[key]) {
      card.style.zIndex="1"; card.style.position="relative";
      const pulse=control.animate([{transform:"scale(.8)"},{transform:"scale(1.3)"},{transform:"scale(1)"}],{duration:240});
      pulse.finished.then(()=>{setTimeout(()=>{card.style.zIndex="";},320)}).catch(()=>{});
    }
  }
}
function college() {
  return (
    academicEvents(state, localDate())
      .map((e) => {
        const n = Math.round(
          (dateObj(e.date) - dateObj(localDate())) / 86400000,
        );
        return (
          '<article class="alert"><b>' +
          esc(
            e.kind + (n ? " em " + n + " dia" + (n > 1 ? "s" : "") : " hoje"),
          ) +
          "</b><p>" +
          esc(
            [e.name, lookup(state.courses, e.course)?.name]
              .filter(Boolean)
              .join(" · "),
          ) +
          "</p>" +
          esc(pretty(e.date) + " · " + e.time) +
          "</article>"
        );
      })
      .join("") +
    week() +
    agenda(date, "Faculdade") +
    "<h2>Minhas matérias</h2>" +
    button("+ Adicionar matéria", "course", "", "primary") +
    state.courses
      .map(
        (c) =>
          "<article><h3>" +
          esc(c.name) +
          "</h3><p>" +
          c.slots
            .map((s) => esc(days[s.day] + " " + s.a + "–" + s.b))
            .join(" · ") +
          "</p>" +
          state.events
            .filter((e) => e.course === c.id)
            .map(
              (e) =>
                "<p>" +
                esc(
                  e.kind +
                    " · " +
                    e.name +
                    " · " +
                    pretty(e.date) +
                    " " +
                    e.time,
                ) +
                "</p>",
            )
            .join("") +
          '<div class="actions">' +
          button("Editar", "course", c.id) +
          button("+ Trabalho ou prova", "event", c.id) +
          "</div></article>",
      )
      .join("") +
    button("+ Tarefa de faculdade", "task")
  );
}
function finance() {
  const colors = [
    "#b7ff41",
    "#66deeb",
    "#f495d5",
    "#b298ff",
    "#ffc77a",
    "#8cbaff",
  ];
  const list = state.expenses.filter((e) =>
    period === "Dia"
      ? e.date === date
      : period === "Semana"
        ? monday(e.date) === monday(date)
        : e.date.slice(0, 7) === date.slice(0, 7),
  );
  const totals = new Map();
  let sum = 0;
  for (const e of list) {
    totals.set(e.cat, (totals.get(e.cat) || 0) + e.cents);
    sum += e.cents;
  }
  let pct = 0;
  const segments = [],
    legend = [];
  [...totals]
    .sort((a, b) => b[1] - a[1])
    .forEach(([cat, n], i) => {
      const start = pct;
      pct += (100 * n) / sum;
      const color = colors[i % colors.length];
      segments.push(color + " " + start + "% " + pct + "%");
      legend.push(
        '<p><span style="color:' +
          color +
          '">●</span> ' +
          esc(cat) +
          " · " +
          money(n) +
          " · " +
          ((100 * n) / sum).toFixed(1) +
          "%</p>",
      );
    });
  return (
    button("+ Adicionar gasto", "expense", "", "primary") +
    '<div class="tabs">' +
    ["Dia", "Semana", "Mês"]
      .map((v) => button(v, "period", v, period === v ? "active" : ""))
      .join("") +
    "</div>" +
    field("Data de referência", "focusDate", "date", date) +
    "<article><h3>Total · " +
    money(sum) +
    "</h3>" +
    (sum
      ? '<div class="pie" role="img" aria-label="Distribuição de gastos por categoria" style="background:conic-gradient(' +
        segments.join(",") +
        ')"></div>' +
        legend.join("")
      : "Nenhum gasto no período.") +
    "</article>" +
    budget(date) +
    list
      .sort((a, b) => b.date.localeCompare(a.date))
      .map(
        (e) =>
          '<div class="panel row"><span>' +
          esc(e.note || e.cat) +
          "<br><small>" +
          esc(pretty(e.date) + " · " + e.cat) +
          "</small></span>" +
          money(e.cents) +
          button("Excluir", "removeExpense", e.id) +
          "</div>",
      )
      .join("")
  );
}
function budget(s) {
  const n = state.expenses
    .filter((e) => e.cat === "Mercado" && e.date.slice(0, 7) === s.slice(0, 7))
    .reduce((a, e) => a + e.cents, 0);
  return (
    "<article><b>Mercado · " +
    esc(dateObj(s).toLocaleDateString("pt-BR", { month: "long" })) +
    "</b><p>" +
    money(n) +
    ' de R$ 500,00</p><progress max="50000" value="' +
    n +
    '"></progress><small>' +
    (n > 50000
      ? "Acima da meta em " + money(n - 50000)
      : "Restam " + money(50000 - n)) +
    "</small></article>"
  );
}
function expenseCategories(){
 return [...new Set(["Mercado","Delivery","Transporte","Faculdade","Lazer","Outros",...(state.expenseCategories||[]),...state.expenses.map(e=>e.cat)])];
}
function addExpenseCategory(){
 const input=form.elements.newCat,name=input.value.trim();
 if(!name){input.focus();return false}
 const choices=expenseCategories();
 const selected=choices.find(c=>c.toLocaleLowerCase("pt-BR")===name.toLocaleLowerCase("pt-BR"))||name;
 state.expenseCategories=[...new Set([...(state.expenseCategories||[]),selected])];
 form.elements.cat.innerHTML=options(expenseCategories(),selected);
 form.querySelector("#categoryEditor").hidden=true;input.value="";return true;
}
function expenseForm() {
  modal(
    "Adicionar gasto",
    field(
      "Valor em reais",
      "value",
      "number",
      "",
      'min="0.01" max="9999999" step=".01" required',
    ) +
      '<div class="categoryPicker"><label>Categoria<select name="cat">'+options(expenseCategories(),"Mercado")+'</select></label><button type="button" aria-label="Adicionar categoria" data-act="categoryEdit">'+icon("name")+'</button></div><div id="categoryEditor" hidden>'+field("Nova categoria","newCat","text","","maxlength=60")+button("Adicionar categoria","categoryAdd")+'</div>'+
      field("Data", "date", "date", date, "required") +
      field("Descrição", "note", "text"),
    (f) => {
      if(!form.querySelector("#categoryEditor").hidden && form.elements.newCat.value.trim())addExpenseCategory();
      let cat = form.elements.cat.value;
      if (!cat) return false;
      if (cat.toLowerCase() === "mercado") cat = "Mercado";
      state.expenses.push({
        id: uid(),
        cat,
        date: f.get("date"),
        note: f.get("note"),
        cents: Math.round(Number(f.get("value")) * 100),
      });
    },
  );
}
function itemForm(id) {
  const item = lookup(state.items, id) || {
    id: uid(),
    name: "",
    qty: 1,
    unit: "un",
    checked: false,
  };
  modal(
    id ? "Editar item" : "Adicionar item",
    field("Item", "name", "text", item.name, "required") +
      (initialItems.some(
        ([name, , unit]) => name === item.name && unit === item.unit,
      )
        ? '<label><input name="autoQty" type="checkbox" ' +
          (item.manual ? "" : "checked") +
          "> Calcular pelo cardápio dos próximos sete dias</label>"
        : "") +
      field(
        "Necessário na semana",
        "qty",
        "number",
        suggestedQuantity(state, item, localDate()),
        'min="0" step="any" required',
      ) +
      field(
        "Já tenho em casa",
        "have",
        "number",
        item.have || 0,
        'min="0" step="any" required',
      ) +
      field("Unidade", "unit", "text", item.unit, "required"),
    (f) => {
      Object.assign(item, {
        name: f.get("name").trim(),
        manual: !f.has("autoQty"),
        qty: Number(f.get("qty")),
        have: Number(f.get("have")),
        unit: f.get("unit"),
      });
      if (!id) state.items.push(item);
    },
  );
  const auto = form.elements.autoQty;
  if (auto) {
    const sync = () => {
      form.elements.qty.readOnly = auto.checked;
    };
    auto.onchange = sync;
    sync();
  }
}
function shopping() {
  return (
    budget(localDate()) +
    '<div class="row"><h2>Compras da semana</h2>' +
    button(editing ? "Concluir" : "Editar", "editList") +
    '</div><p class="muted">Sugestão inicial para uma pessoa. A quantidade a comprar desconta o que você já tem.</p>' +
    state.items
      .map(
        (it) =>
          '<div class="panel row">' +
          button(it.checked ? "✓" : "○", "itemCheck", it.id) +
          '<span class="' +
          (it.checked ? "done" : "") +
          '">' +
          esc(it.name) +
          "</span><b>" +
          esc(
            Math.max(
              0,
              suggestedQuantity(state, it, localDate()) - (it.have || 0),
            ) +
              " " +
              it.unit,
          ) +
          "</b>" +
          (editing
            ? button("Editar", "item", it.id) +
              button("Excluir", "removeItem", it.id)
            : "") +
          "</div>",
      )
      .join("") +
    '<div class="actions">' +
    button("+ Adicionar item", "item", "", "primary") +
    button("Desmarcar compras", "resetList") +
    "</div>"
  );
}
function newRecipe() {
  const items = state.items;
  const parts = [
    ...new Set([...Object.keys(prepSteps), ...Object.keys(state.stock)]),
  ];
  modal(
    "Adicionar receita",
    field("Nome da receita", "name", "text", "", "required maxlength=100") +
      "<h3>Ingredientes por porção</h3>" +
      items
        .map(
          (item, i) =>
            `<div class="ingredient"><label><input type="checkbox" name="ingredient" value="${i}"> ${esc(item.name)}</label><label>Qtd. (${esc(item.unit)})<input type="number" name="qty${i}" min="0.01" step="any" value="1"></label></div>`,
        )
        .join("") +
      '<p><small>Para incluir outro ingrediente, adicione-o à lista de compras.</small></p><label>Modo de preparo<textarea name="steps" required></textarea></label><h3>Porções usadas do estoque</h3>' +
      parts
        .map(
          (p) =>
            `<label><input type="checkbox" name="part" value="${esc(p)}"> ${esc(p)}</label>`,
        )
        .join(""),
    (f) => {
      const name = f.get("name").trim(),
        steps = f.get("steps").trim();
      const indexes = f.getAll("ingredient");
      if (!name || name in recipeBook(state) || !steps || !indexes.length) {
        alert("Informe um nome novo, o preparo e ao menos um ingrediente.");
        return false;
      }
      const amounts = Object.create(null);
      for (const i of indexes) {
        const item = items[Number(i)],
          qty = Number(f.get("qty" + i));
        if (!(qty > 0)) {
          alert("Informe a quantidade do ingrediente.");
          return false;
        }
        amounts[item.name] = { qty, unit: item.unit };
      }
      state.customRecipes = {
        ...state.customRecipes,
        [name]: { steps, parts: f.getAll("part"), amounts },
      };
    },
  );
}
function newPrep() {
  modal(
    "Adicionar preparo",
    field(
      "Preparo",
      "part",
      "text",
      "",
      "required maxlength=100 list=prepNames",
    ) +
      '<datalist id="prepNames">' +
      options([
        ...new Set([...Object.keys(prepSteps), ...Object.keys(state.stock)]),
      ]) +
      "</datalist>" +
      field(
        "Porções preparadas",
        "portions",
        "number",
        1,
        'min="1" step="1" required',
      ),
    (f) => {
      const part = f.get("part").trim();
      if (!part || part in Object.prototype) return false;
      state.stock[part] = (state.stock[part] || 0) + Number(f.get("portions"));
    },
  );
}
function mealForm(i) {
  const m = mealAt(state, date, i);
  modal(
    "Editar refeição de " + days[weekday(date)],
    field("Horário", "time", "time", m.time, "required") +
      '<label>Receita<select name="name">' +
      options(Object.keys(recipeBook(state)), m.name) +
      "</select></label><small>Repete neste dia da semana.</small>",
    (f) => {
      state.menu[weekday(date) + "-" + i] = Object.fromEntries(f);
    },
  );
}
function menu() {
  return (
    week() +
    '<div class="marketActions">'+button("+ Adicionar receita", "newRecipe") +
    button("+ Adicionar preparo", "newPrep") + "</div>"+
    [0, 1, 3, 2]
      .map((i) => {
        const key = date + "-" + i;
        const m = state.ready[key]?.meal || mealAt(state, date, i),
          r = recipeBook(state)[m.name];
        return (
          "<article><time>" +
          esc(m.time) +
          "</time> · " +
          ["Café da manhã", "Almoço", "Jantar", "Café da tarde"][i] +
          "<h3>" +
          esc(m.name) +
          "</h3><p>" +
          esc(r.steps) +
          (r.amounts
            ? "<br><small>" +
              Object.entries(r.amounts)
                .map(([n, a]) => esc(n + " · " + a.qty + " " + a.unit))
                .join(", ") +
              "</small>"
            : "") +
          "</p>" +
          r.parts
            .map(
              (p) =>
                "<small>" +
                esc(p) +
                " · " +
                (state.ready[key]
                  ? "preparado"
                  : (state.stock[p] || 0) > 0
                    ? "só aquecer"
                    : "preparar") +
                "</small><br>",
            )
            .join("") +
          (r.fresh
            ? '<small class="accent">' + esc(r.fresh) + "</small>"
            : "") +
          '<div class="actions">' +
          button(
            state.ready[key] ? "✓ Pronto · desfazer" : "Marcar como pronto",
            "mealReady",
            i,
            "primary",
          ) +
          (state.ready[key] ? "" : button("Editar", "meal", i)) +
          "</div></article>"
        );
      })
      .join("") +
    button("Preparo da semana →", "go", "Preparo da semana")
  );
}
function prep() {
  return (
    "<p>Para " +
    esc(pretty(date)) +
    " e o dia seguinte.</p><h2>O que cozinhar</h2>" +
    (deficits(state, date)
      .map(
        ([p, n]) =>
          '<article class="hero"><h3>' +
          esc(p) +
          " · " +
          n +
          " porção(ões)</h3><p>" +
          esc(prepSteps[p] || "Prepare as porções para o cardápio.") +
          "</p>" +
          button("Registrar preparo", "stock", p, "primary") +
          "</article>",
      )
      .join("") ||
      "<p>As porções disponíveis cobrem as bases das próximas refeições.</p>") +
    "<h2>Porções disponíveis</h2>" +
    button("+ Adicionar preparo", "newPrep") +
    [...new Set([...Object.keys(prepSteps), ...Object.keys(state.stock)])]
      .map(
        (p) =>
          '<div class="panel row"><span>' +
          esc(p) +
          " · " +
          (state.stock[p] || 0) +
          "</span>" +
          button("Ajustar", "stock", p) +
          "</div>",
      )
      .join("")
  );
}
function taskSchedule(t) {
  if (t.repeat === "once") {
    const day = dateObj(t.date).toLocaleDateString("pt-BR", {weekday:"long",day:"numeric",month:"short",year:"numeric"});
    return day + " · " + t.time;
  }
  const groups = new Map();
  for (const day of [1,2,3,4,5,6,0]) {
    if (t.repeat === "weekly" && !t.days.includes(day)) continue;
    const time = t.times?.[day] || t.time;
    if (!groups.has(time)) groups.set(time, []);
    groups.get(time).push(days[day]);
  }
  return [...groups].map(([time, names]) =>
    (names.length === 7 ? "Todos os dias" : names.join(", ")) + " · " + time
  ).join(" / ");
}
function taskCard(t) {
  return `<article class="row"><span class="libraryTask"><strong>${esc(t.name)}</strong><br><small>${esc(taskSchedule(t))}</small></span><button data-act="task" data-arg="${esc(t.id)}" aria-label="Editar ${esc(t.name)}">${icon("name")}</button></article>`;
}
function categoryPage(category) {
  const tasks = state.tasks.filter(t => t.cat === category);
  return week() + "<h2>Atividades do dia</h2>" + agenda(date, category) +
    "<section><h2>Todas as atividades</h2>" + button("+ Nova tarefa", "task", "", "primary") +
    (tasks.map(taskCard).join("") || '<p class="empty">Nenhuma atividade cadastrada nesta categoria.</p>') + "</section>";
}
function taskLibrary() {
  const groups = new Map();
  for (const t of state.tasks) {
    if (!groups.has(t.cat)) groups.set(t.cat, []);
    groups.get(t.cat).push(t);
  }
  return button("+ Nova tarefa","task","","primary") + ([...groups.keys()]
    .sort((a,b)=>a.localeCompare(b,"pt-BR"))
    .map(cat => "<section><h2>"+esc(cat)+"</h2>"+groups.get(cat).map(taskCard).join("")+"</section>").join("") || '<p class="empty">Nenhuma tarefa cadastrada.</p>');
}
function render() {
  let body = "";
  if (page === "Início") {
    body = home();
  } else if (page === "Avisos") {
    body =
      academicEvents(state, localDate())
        .map(
          (e) =>
            "<article>" +
            esc(e.kind + " · " + e.name) +
            "<p>" +
            esc(pretty(e.date) + " · " + e.time) +
            "</p></article>",
        )
        .join("") || "<p>Nenhum trabalho ou prova nos próximos cinco dias.</p>";
  } else if (page === "Perfil") {
    body =
      button("Editar nome", "profileName") +
      "<article><h2>" +
      esc(state.profileName || "Meu perfil") +
      "</h2><p>Organizador pessoal · versão 1.3</p></article>";
  } else if (page === "Tarefas") {
    body = taskLibrary();
  } else if (page === "Faculdade") body = college();
  else if (["Casa", "Trabalho", "Cuidado pessoal"].includes(page)) body = categoryPage(page);
  else if (page === "Finanças") body = finance();
  else if (page === "Mercado")
    body =
      '<div class="tabs">' +
      ["Lista", "Receitas", "Tarefas"]
        .map((p) => button(p, "market", p, market === p ? "active" : ""))
        .join("") +
      "</div>" +
      (market === "Lista"
        ? shopping()
        : market === "Receitas"
          ? menu()
          : week() +
            agenda(date, "Mercado") +
            button("+ Tarefa de mercado", "task"));
  else if (page === "Preparo da semana") body = prep();
  else {
    const isToday = page === "Hoje" || page === "Tarefas diárias";
    body =
      (isToday ? "" : week()) +
      agenda(
        isToday ? localDate() : date,
        cats.includes(page) ? page : "",
        page === "Tarefas diárias",
      ) +
      button("+ Nova tarefa", "task", "", "primary");
  }
  root.innerHTML =
    "<header>" +
    (page === "Início" ? "" : button("‹ Voltar", "back")) +
    "<h1>" +
    esc(page) +
    "</h1>" +
    (page === "Início"
      ? '<button class="bell" data-act="go" data-arg="Avisos" aria-label="Avisos">' +
        icon("Avisos") +
        "</button>"
      : "") +
    "</header>" +
    body +
    navigation();
}
document.addEventListener("change", (e) => {
  if (e.target.name === "focusDate" && e.target.value) {
    date = e.target.value;
    render();
  }
});
document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-act]");
  if (!b) return;
  const a = b.dataset.arg;
  switch (b.dataset.act) {
    case "profileName":
      modal(
        "Nome do perfil",
        field(
          "Nome",
          "nickname",
          "text",
          state.profileName || "",
          "maxlength=80",
        ),
        (f) => {
          state.profileName = f.get("nickname").trim();
        },
      );
      break;
    case "go":
      if (page === a) break;
      if (a !== "Preparo da semana") date = localDate();
      go(a);
      break;
    case "back":
      appBack();
      break;
    case "close":
      dialog.close();
      break;
    case "date":
      date = a;
      render();
      break;
    case "shift":
      date = shift(date, Number(a));
      render();
      break;
    case "task":
      taskForm(a);
      break;
    case "course":
      courseForm(a);
      break;
    case "event":
      eventForm(a);
      break;
    case "check": {
      toggleActivity(a);
      document.querySelector("#dayCelebration")?.remove();
      const today=localDate(),activities=dayActivities(today);
      if(state.checks[a] && a.endsWith("/"+today) && activities.length && activities.every(x=>state.checks[x.key])){
        const toast=document.createElement("aside");toast.id="dayCelebration";toast.setAttribute("role","status");
        toast.innerHTML="<strong>✓ Parabéns!</strong><span>Você concluiu todas as atividades de hoje.</span>";
        document.body.append(toast);setTimeout(()=>toast.remove(),5500);
      }
      break;}
    case "period":
      period = a;
      render();
      break;
    case "categoryEdit":
      form.querySelector("#categoryEditor").hidden=false;form.elements.newCat.focus();break;
    case "categoryAdd":
      if(addExpenseCategory())save();break;
    case "expense":
      expenseForm();
      break;
    case "removeExpense":
      {
        const expense = lookup(state.expenses, a);
        if (!expense) break;
        modal(
          "Excluir gasto?",
          '<article class="expenseReview"><strong>' +
            money(expense.cents) +
            "</strong><p>" +
            esc(expense.note || expense.cat) +
            "</p><small>" +
            esc(expense.cat + " · " + pretty(expense.date)) +
            "</small></article>",
          () => {
            state.expenses = state.expenses.filter((x) => x.id !== a);
          },
        );
        const remove = form.querySelector(".primary");
        remove.textContent = "Excluir gasto";
        remove.className = "removeExpense";
        form.querySelector("[data-act=close]").focus();
      }
      break;
    case "newRecipe":
      newRecipe();
      break;
    case "newPrep":
      newPrep();
      break;
    case "market":
      market = a;
      render();
      break;
    case "editList":
      editing = !editing;
      render();
      break;
    case "item":
      itemForm(a);
      break;
    case "itemCheck": {
      const it = lookup(state.items, a);
      it.checked = !it.checked;
      save();
      break;
    }
    case "removeItem":
      if (confirm("Excluir este item da lista?")) {
        state.items = state.items.filter((x) => x.id !== a);
        save();
      }
      break;
    case "resetList":
      state.items.forEach((it) => (it.checked = false));
      save();
      break;
    case "meal":
      mealForm(Number(a));
      break;
    case "mealReady": {
      const k = date + "-" + a,
        done = state.ready[k];
      if (done) {
        done.used.forEach((p) => (state.stock[p] = (state.stock[p] || 0) + 1));
        delete state.ready[k];
      } else {
        const meal = mealAt(state, date, Number(a)),
          used = recipeBook(state)[meal.name].parts.filter(
            (p) => state.stock[p] > 0,
          );
        used.forEach((p) => state.stock[p]--);
        state.ready[k] = { meal: { ...meal }, used };
      }
      save();
      break;
    }
    case "stock": {
      const current = state.stock[a] || 0,
        n = deficits(state, date).find((x) => x[0] === a)?.[1] || 0;
      modal(
        "Porções de " + a,
        field(
          "Total disponível após o preparo",
          "total",
          "number",
          current + n,
          'min="0" step="1" required',
        ),
        (f) => {
          state.stock[a] = Number(f.get("total"));
        },
      );
      break;
    }
  }
});
render();
