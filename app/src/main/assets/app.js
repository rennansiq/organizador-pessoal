"use strict";
const root = document.querySelector("#root"),
  dialog = document.querySelector("#dialog"),
  form = document.querySelector("#form");
const storage = window.DeviceStore;
const saved = storage ? storage.read() : localStorage.getItem("organizador");
let state = saved ? JSON.parse(saved) : initial();
state.goals2027 ??= [];
let page = "Início",
  date = localDate(),
  period = "Mês",
  market = "Lista";
let editingPage = false;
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
  document.querySelector("#stockUndo")?.remove();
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
  editingPage = false;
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
  editingPage = false;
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
function taskForm(id, occurrenceKey) {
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
      if(!f.get("name").trim()){
        const input=form.elements.name;
        input.setCustomValidity("Digite um nome para a tarefa.");
        input.reportValidity();
        input.addEventListener("input",()=>input.setCustomValidity(""),{once:true});
        return false;
      }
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
      if(t.repeat!==repeat || (repeat==="weekly" && ds.slice().sort().join()!==t.days.slice().sort().join()))delete t.deferred;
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
  if(id){
    const viewDate=["Hoje","Tarefas diárias","Tarefas"].includes(page)?localDate():date;
    let target=t.repeat==="once"?t.date:viewDate;
    let origin=occurrenceKey?.slice(t.id.length+1);
    if(!origin){
      // Seven days cover a weekly cycle; skipped dates may extend it.
      const limit=7*(1+Object.keys(t.deferred||{}).length);
      for(let n=0;n<=limit;n++){
        origin=taskOccurrences(t,target)[0];
        if(origin || t.repeat==="once")break;
        target=shift(target,1);
      }
    }
    if(origin && taskOccurrences(t,target).includes(origin) && !state.checks[t.id+"/"+origin]){
      const action=document.createElement("button");
      action.type="button";
      action.textContent="Adiar para "+(target===localDate()?"amanhã · ":"")+pretty(shift(target,1));
      action.onclick=()=>{postponeTask(t,origin,target);save();dialog.close()};
      form.querySelector(".actions").prepend(action);
    }
  }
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
function eventForm(courseId, event = null) {
  modal(event ? "Editar trabalho ou prova" : "Agendar trabalho ou prova",
    '<label>Tipo<select name="kind">'+options(["Trabalho","Prova"],event?.kind)+'</select></label>'+
    field("Título","name","text",event?.name || "","required")+
    field("Data","date","date",event?.date || date,"required")+
    field("Horário","time","time",event?.time || "08:00","required")+
    "<small>Aviso na Faculdade a partir de cinco dias antes.</small>",
    f=>{
      const values=Object.fromEntries(f);
      if (event) {
        if (values.date !== event.date) delete state.checks["evento:"+event.id+"/"+event.date];
        Object.assign(event,values);
      } else state.events.push({...values,id:uid(),course:courseId});
    });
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
    for(const origin of taskOccurrences(t,s))activities.push({time:taskTime(t,origin),cat:t.cat,name:t.name,detail:origin===s?t.cat:t.cat+" · Adiada de "+pretty(origin),key:t.id+"/"+origin,edit:t.id});
  }
  for(const c of state.courses){
    if(s<c.start||s>c.end||(c.archivedOn && s>=c.archivedOn))continue;
    for(const slot of c.slots.filter(x=>x.day===weekday(s))){
      activities.push({time:slot.a,cat:"Faculdade",name:"Aula de "+c.name,detail:slot.a+"–"+slot.b,key:"aula:"+c.id+":"+slot.a+"/"+s});
    }
  }
  for(const e of state.events.filter(e=>e.date===s && !courseArchivedAt(state,e.course,s))){
    activities.push({time:e.time,cat:"Faculdade",name:e.kind+" · "+e.name,detail:"Faculdade",key:"evento:"+e.id+"/"+s});
  }
  return activities;
}
function agenda(s, filter = "", groupByCategory = false, preview = false) {
  const rows=dayActivities(s).filter(x=>!filter||x.cat===filter).map(x=>{
    const done=!!state.checks[x.key];
    const edit=x.edit ? editRemove(x.name,x.edit,"task","deleteTask"):"";
    return [x.time,x.cat,`<div class="taskLine"><button data-act="check" data-arg="${esc(x.key)}" aria-label="Concluir ${esc(x.name)}" aria-pressed="${done}">${done?"✓":"○"}</button><span class="taskCategory">${icon(x.cat)}</span><span><strong class="${done?"completedTask":""}">${esc(x.name)}</strong><small>${esc(x.detail)}</small></span>${edit}</div>`,x.name,Number(state.checks[x.key] || 0),x.key];
  });
  rows.sort(
    (a, b) =>
      a[4] - b[4] || (groupByCategory ? a[1].localeCompare(b[1]) : 0) || a[0].localeCompare(b[0]),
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
        } else if (!completed && groupByCategory && cat !== group) {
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
    state.courses.filter(c=>!c.archivedOn)
      .map(
        (c) =>
          "<article><h3>" +
          esc(c.name) +
          "</h3><p>" +
          c.slots
            .map((s) => esc(days[s.day] + " " + s.a + "–" + s.b))
            .join(" · ") +
          "</p>" +
          state.events.filter(e=>e.course===c.id).map(e=>
            '<div class="row"><span>'+esc(e.kind+" · "+e.name+" · "+pretty(e.date)+" "+e.time)+'</span>'+
            editRemove(e.name,e.id,"editEvent","deleteEvent")+'</div>'
          )
            .join("") +
          '<div class="actions">' +
          (editingPage ? button("Editar", "course", c.id)+button("Arquivar matéria","archiveCourse",c.id) : "") +
          button("+ Trabalho ou prova", "event", c.id) +
          "</div></article>",
      )
      .join("") +
    (state.courses.some(c=>c.archivedOn)?'<details><summary>Matérias arquivadas</summary>'+state.courses.filter(c=>c.archivedOn).map(c=>'<article><h3>'+esc(c.name)+'</h3><small>Arquivada em '+esc(pretty(c.archivedOn))+'</small>'+state.events.filter(e=>e.course===c.id).map(e=>'<p>'+esc(e.kind+' · '+e.name+' · '+pretty(e.date)+' '+e.time)+'</p>').join('')+(editingPage?button("Restaurar matéria","restoreCourse",c.id):"")+'</article>').join("")+'</details>':"")+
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
          editRemove(e.note||e.cat,e.id,"expense","removeExpense") +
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
function expenseForm(id) {
  const expense=lookup(state.expenses,id);
  modal(
    expense?"Editar gasto":"Adicionar gasto",
    field(
      "Valor em reais",
      "value",
      "number",
      expense ? (expense.cents/100).toFixed(2) : "",
      'min="0.01" max="9999999" step=".01" required',
    ) +
      '<div class="categoryPicker"><label>Categoria<select name="cat">'+options(expenseCategories(),expense?.cat||"Mercado")+'</select></label><button type="button" aria-label="Adicionar categoria" data-act="categoryEdit">'+icon("name")+'</button></div><div id="categoryEditor" hidden>'+field("Nova categoria","newCat","text","","maxlength=60")+button("Adicionar categoria","categoryAdd")+'</div>'+
      field("Data", "date", "date", expense?.date||date, "required") +
      field("Descrição", "note", "text",expense?.note||""),
    (f) => {
      if(!form.querySelector("#categoryEditor").hidden && form.elements.newCat.value.trim())addExpenseCategory();
      let cat = form.elements.cat.value;
      if (!cat) return false;
      if (cat.toLowerCase() === "mercado") cat = "Mercado";
      const values={
        cat,
        date: f.get("date"),
        note: f.get("note"),
        cents: Math.round(Number(f.get("value")) * 100),
      };
      if(expense)Object.assign(expense,values);else state.expenses.push({id:uid(),...values});
    },
  );
}
function initShoppingCategories() {
  if (state.shoppingCategories) return;
  const defaults = [
    ["Despensa", ["Arroz", "Feijão", "Macarrão", "Aveia"]],
    ["Hortifruti", ["Cenoura", "Tomate", "Cebola", "Banana"]],
    ["Carnes e ovos", ["Frango", "Ovos"]],
  ];
  state.shoppingCategories = defaults.map(([name, names]) => {
    const id = uid();
    for (const item of state.items) {
      if (names.includes(item.name)) item.group = id;
    }
    return {id, name};
  });
}
function shoppingCategoryForm(id) {
  const category = lookup(state.shoppingCategories, id);
  modal(category ? "Editar categoria" : "Adicionar categoria",
    field("Nome da categoria","groupName","text",category?.name || "",'required maxlength="60"'), f => {
      const name = f.get("groupName").trim();
      if (!name || [ {name:"Sem categoria"}, ...state.shoppingCategories.filter(c=>c!==category)]
          .some(c=>c.name.localeCompare(name,"pt-BR",{sensitivity:"base"})===0)) {
        form.elements.groupName.setCustomValidity("Escolha um nome único para a categoria.");
        form.elements.groupName.reportValidity();
        return false;
      }
      if (category) category.name=name;
      else state.shoppingCategories.push({id:uid(),name});
    });
  form.elements.groupName.oninput=()=>form.elements.groupName.setCustomValidity("");
}
function removeShoppingCategory(id) {
  const category=lookup(state.shoppingCategories,id);
  if(!category)return;
  modal("Remover categoria?", "<p>"+esc(category.name)+" será removida. Seus itens ficarão em <b>Sem categoria</b>.</p>",()=>{
    for(const item of state.items) if(item.group===id) delete item.group;
    state.shoppingCategories=state.shoppingCategories.filter(c=>c.id!==id);
  });
  form.querySelector(".primary").textContent="Remover categoria";
}
function itemForm(id) {
  initShoppingCategories();
  const item = lookup(state.items, id) || {
    id: uid(),
    name: "",
    have: 0,
    unit: "un",
    checked: false,
  };
  const peers=group=>state.items.filter(x=>x.id!==item.id && (x.group||"")===group);
  let position=state.items.filter(x=>(x.group||"")===(item.group||"")).indexOf(item);
  modal(
    id ? "Editar item" : "Adicionar item",
    field("Item", "name", "text", item.name, "required") +
      '<label>Categoria<select name="group"><option value="">Sem categoria</option>'+
      state.shoppingCategories.map(c=>`<option value="${esc(c.id)}" ${item.group===c.id?"selected":""}>${esc(c.name)}</option>`).join("")+
      "</select></label>"+
      field(
        "Já tenho em casa",
        "have",
        "number",
        item.have ?? (item.checked || !id ? 0 : ""),
        'min="0" step="any" placeholder="Em casa"',
      ) +
      field("Unidade", "unit", "text", item.unit, "required") +
      (id ? '<div class="shopMoves"><button type="button" name="up">↑ Subir</button><button type="button" name="down">↓ Descer</button><output name="rank"></output></div>' : ""),
    (f) => {
      const normalize=value=>value.trim().replace(/\s+/g," ").toLocaleLowerCase("pt-BR");
      const duplicate=state.items.find(other=>other.id!==item.id && normalize(other.name)===normalize(f.get("name")) && normalize(other.unit)===normalize(f.get("unit")));
      if(duplicate){
        const amount=f.get("have")==="" ? null : Number(f.get("have"));
        modal("Item já cadastrado","<p>"+esc(duplicate.name)+" já está na lista. Atualizar o estoque de "+esc((duplicate.have||0)+" "+duplicate.unit)+" para "+esc(amount+" "+duplicate.unit)+"?</p>",()=>{
          duplicate.have=amount;
          duplicate.checked = amount === 0 || (amount !== null && purchasePlan(duplicate).remaining > 0);
          purchaseDrafts.delete(duplicate.id);
        });
        form.querySelector(".primary").textContent="Atualizar estoque";
        return false;
      }
      Object.assign(item, {
        name: f.get("name").trim(),
        group: f.get("group") || "",
        checked: f.get("have") !== "" && Number(f.get("have")) === 0,
        have: f.get("have") === "" ? null : Number(f.get("have")),
        unit: f.get("unit"),
      });
      purchaseDrafts.delete(item.id);
      if (item.have > 0 && purchasePlan(item).remaining) item.checked = true;
      if (!id) state.items.push(item);
      else {
        const ordered=peers(item.group);
        ordered.splice(position,0,item);
        let index=0;
        state.items=state.items.map(x=>(x.group||"")===item.group?ordered[index++]:x);
      }
    },
  );
  if(id){
    const sync=()=>{
      const last=peers(form.elements.group.value).length;
      form.elements.up.disabled=position<=0;
      form.elements.down.disabled=position>=last;
      form.elements.rank.value=(position+1)+" de "+(last+1);
    };
    form.elements.up.onclick=()=>{position--;sync()};
    form.elements.down.onclick=()=>{position++;sync()};
    form.elements.group.onchange=()=>{position=peers(form.elements.group.value).length;sync()};
    sync();
  }
}
const pantryGroups = {
  Despensa: "Feijão|Macarrão|Óleo|Arroz|Pasta de amendoim|Azeite|Mel|Sal|Açúcar|Farinha de trigo|Fermento|Farofa|Café|Batata palha|Ketchup|Maionese|Molho de tomate|Mostarda|Bolacha|Pão de forma|Bolacha de maisena|Toddy|Leite em pó|Aveia|Granola|Doce de leite",
  Hortifruti: "Batata-doce|Cebola|Alho|Batata|Maçã|Banana|Laranja|Limão|Vegetais",
  "Frios e laticínios": "Cream cheese|Margarina|Leite|Iogurte|Creme de leite|Presunto|Mussarela",
  "Carnes e ovos": "Ovos|Frango|Sobrecoxa|Atum|Nuggets|Linguiça|Frango para estrogonofe|Calabresa|Lombo|Peixe",
  "Casa e limpeza": "Papel toalha|Coador|Amaciante|Veja|Detergente|Bucha|Bombril|Desinfetante|Saco de lixo|Água sanitária|Sabão em pó|Vassoura|Rodo",
  Higiene: "Sabonete|Sabonete líquido|Papel higiênico|Pasta de dente|Escova de dente|Fio dental|Desodorante|Gillette|Shampoo",
  Piscina: "Cloro|pH Perfeito|Clarificante",
};
const missingItems = new Set("Margarina|Papel toalha|Coador|Cebola|Veja|Detergente|Bucha|Sabonete|Saco de lixo|Sabão em pó|Papel higiênico|Banana|Ovos|Cloro|pH Perfeito|Clarificante".split("|"));
const snackGroupName = "Lanches da semana";
const purchaseDrafts = new Map();
function getSnackGroup() {
  let group = state.shoppingCategories.find(g => g.name === snackGroupName);
  if (!group) {
    group = {id: uid(), name: snackGroupName};
    state.shoppingCategories.push(group);
  }
  return group;
}
function importPantry() {
  if (state.pantryImported) return;
  const pantry = new Set(Object.values(pantryGroups).flatMap(names => names.split("|")).map(ingredientKey));
  const extras = [...snackTotals.values()].map(entry => entry.name).filter(name => !pantry.has(ingredientKey(name)));
  for (const [name, names] of Object.entries({...pantryGroups, [snackGroupName]: extras.join("|")})) {
    let group = state.shoppingCategories.find(g => ingredientKey(g.name) === ingredientKey(name));
    for (const label of names.split("|")) {
      let item = snackItem(label);
      if (!item) {
        if (!group) {
          group = {id: uid(), name};
          state.shoppingCategories.push(group);
        }
        item = {id: uid(), name: label, group: group.id, unit: "un"};
        state.items.push(item);
      }
      if (item.have > 0) {
        if (purchasePlan(item).remaining) item.checked = true;
        continue;
      }
      if (item.checked) continue;
      item.checked = missingItems.has(label) || name === snackGroupName;
      item.have = item.checked ? 0 : null;
    }
  }
  state.pantryImported = true;
}
function snackItem(name) {
  return state.items.find(item => ingredientKey(item.name) === ingredientKey(name));
}
function purchaseControls(item) {
  const {unit, remaining} = purchasePlan(item);
  const value = purchaseDrafts.get(item.id) ?? (remaining || 1);
  return `<div class="buyControls">
    <label><input type="number" inputmode="decimal" step="any" min="0" required
      aria-label="Quantidade comprada de ${esc(item.name)} em ${esc(unit)}"
      data-purchase="${esc(item.id)}" value="${esc(value)}"><small>${esc(unit)}</small></label>
    ${button("Comprei", "bought", item.id, "primary")}</div>`;
}
function snackCards(showActions = true) {
  return Object.entries(weeklySnacks).map(([name, snack]) => {
    const lines = Object.entries(snack.ingredients).map(([label, portion]) => {
      const item = snackItem(label);
      const amount = portionDescription(portion);
      const action = !showActions ? "" : item?.checked ? purchaseControls(item) :
        button(item ? "Faltou" : "+ Comprar", "needSnack", label);
      const plan = showActions && item?.checked ? purchasePlan(item) : null;
      const total = plan?.remaining && Array.isArray(portion)
        ? "Comprar ao todo: " + formatAmount(plan.remaining, plan.unit) : "";
      return '<li><span>' + esc(label) + '<small>' + esc([amount, total].filter(Boolean).join(" · ")) + '</small></span>' + action + '</li>';
    }).join("");
    return '<details class="snackCard"><summary>' + esc(name) +
      '</summary><ul>' + lines + '</ul><p>' + esc(snack.steps) + '</p></details>';
  }).join("");
}
function marketRow(item, buying, showUses) {
  const need = snackTotals.get(ingredientKey(item.name));
  const plan = purchasePlan(item);
  const uses = showUses && need ? need.uses.map(use =>
    '<small>' + esc(use.recipe + (use.description ? " · " + use.description : "")) + '</small>'
  ).join("") : "";
  const target = item.checked && plan.remaining ? '<small class="toBuy">Comprar ' +
    esc(formatAmount(plan.remaining, plan.unit)) + '</small>' : "";
  const stock = item.have == null && !item.checked ? "Em casa" : formatAmount(Number(item.have || 0), plan.unit);
  const title = buying ? '<strong>' + esc(item.name) + '</strong>' :
    `<button class="shopToggle" data-act="itemCheck" data-arg="${esc(item.id)}" aria-pressed="${!!item.checked}">
      ${item.checked ? "✓" : "○"} <span class="${item.checked ? "done" : ""}">${esc(item.name)}</span></button>`;
  const actions = buying ? "" : '<b>' + esc(stock) + '</b>' + editRemove(item.name,item.id,"item","removeItem");
  const line = item.checked
    ? '<div class="purchaseLine">' + title + purchaseControls(item) + '</div>' +
      (actions ? '<div class="row">' + actions + '</div>' : "")
    : '<div class="shopLine">' + title + actions + '</div>';
  return '<div class="panel marketRow">' + line + uses + target + '</div>';
}
function categoryView(items) {
  const buying = market === "Compras";
  const snackGroup = state.shoppingCategories.find(group => group.name === snackGroupName);
  const snackItems = items.filter(item => snackTotals.has(ingredientKey(item.name)) ||
    (snackGroup && item.group === snackGroup.id));
  const groups = [...state.shoppingCategories, {id:"",name:"Sem categoria"}]
    .filter(group => group !== snackGroup)
    .map(group => ({...group, items:items.filter(item => (item.group || "") === group.id)}))
    .filter(group => group.items.length || (!buying && group.id));
  if (snackItems.length || !buying) groups.unshift({id:"snacks", name:snackGroupName, items:snackItems});
  const selected = state.marketFilters?.[market];
  const current = groups.find(g => g.id === selected || (g.id === "snacks" && snackGroup && selected === snackGroup.id)) || groups[0];
  if (!current) return "";
  const controls = groups.map(group => button(group.name + " · " + group.items.length,
    "filterMarket", group.id, group === current ? "active" : "")).join("");
  const snacks = current.id === "snacks";
  const edit = !buying && current.id && !snacks ?
    editRemove(current.name,current.id,"shopCategory","removeShopCategory") : "";
  const recipes = snacks && !buying ?
    '<details class="snackBook"><summary>Ver por receita</summary>' + snackCards(false) + '</details>' : "";
  return '<div class="marketFilters">' + controls + '</div><section class="shoppingGroup">' +
    '<header class="row"><h3>' + esc(current.name) + '</h3>' + edit + '</header>' + recipes +
    current.items.map(item => marketRow(item, buying, snacks || buying)).join("") + '</section>';
}
function purchases() {
  initShoppingCategories();
  const pending = state.items.filter(item => item.checked);
  return (state.pantryImported ? "" : button("Importar lista e lanches", "importPantry", "", "primary")) +
    '<h2>' + (pending.length ? pending.length + (pending.length === 1 ? " item para comprar" : " itens para comprar") : "Tudo em dia") +
    '</h2>' + button("+ Adicionar item", "item") + (pending.length ? categoryView(pending) : "");
}
function shopping() {
  initShoppingCategories();
  return budget(localDate())+'<h2>Estoque em casa</h2><p>Toque no que acabou para enviar a Compras.</p>'+button("+ Adicionar categoria","shopCategory")+
    categoryView(state.items)+
    '<div class="actions">'+button("+ Adicionar item","item","","primary")+button("Desmarcar itens","resetList")+'</div>';
}
function newRecipe() {
  const dayChoices=[1,2,3,4,5,6,0].map(day=>
    `<label><input type="checkbox" name="mealDay" value="${day}" ${day===weekday(date)?"checked":""}> ${days[day]}</label>`
  ).join("");
  const parts = [
    ...new Set([...Object.keys(prepSteps), ...Object.keys(state.stock)]),
  ];
  modal(
    "Adicionar refeição",
    field("Horário","time","time","12:00","required")+
    '<fieldset class="mealDays"><legend>Dias da semana</legend>'+dayChoices+'</fieldset>'+
    '<label>Receita<select name="source"><option value="">Criar uma receita</option>'+options(Object.keys(recipeBook(state)))+'</select></label><div id="recipeFields">'+field("Nome da receita", "name", "text", "", "required maxlength=100") +
      '<label>Modo de preparo<textarea name="steps" required></textarea></label><h3>Porções usadas do estoque</h3>' +
      parts
        .map(
          (p) =>
            `<label><input type="checkbox" name="part" value="${esc(p)}"> ${esc(p)}</label>`,
        )
        .join("")+"</div>",
    (f) => {
      const selectedDays=f.getAll("mealDay");
      if (!selectedDays.length) { alert("Selecione pelo menos um dia da semana."); return false; }
      let name=f.get("source");
      if (!name) {
        name=f.get("name").trim();
        const steps=f.get("steps").trim();
        if(!name || name in recipeBook(state) || !steps) {
          alert("Informe um nome novo e o modo de preparo."); return false;
        }
        state.customRecipes={...state.customRecipes,[name]:{steps,parts:f.getAll("part")}};
      }
      const series=uid();
      for(const day of selectedDays){
        const prefix=day+"-";
        const slots=Object.keys(state.menu).filter(k=>k.startsWith(prefix)).map(k=>Number(k.slice(prefix.length)));
        state.menu[prefix+(Math.max(3,...slots)+1)]={time:f.get("time"),name,series};
      }
    },
  );
  form.elements.source.onchange=()=>{
    const fields=form.querySelector("#recipeFields");
    fields.hidden=!!form.elements.source.value;
    fields.querySelectorAll("input,textarea").forEach(el=>el.disabled=fields.hidden);
  };
}
function newPrep(existing = "") {
  const names = [...new Set([...Object.keys(prepSteps), ...Object.keys(state.stock)])];
  const instructions = name => state.prepMethods?.[name] ?? prepSteps[name] ?? "";
  modal(existing ? "Editar modo de preparo" : "Adicionar preparo",
    field("Preparo", "part", "text", existing, existing ? "readonly" : "required maxlength=100 list=prepNames") +
    '<datalist id="prepNames">'+options(names)+'</datalist>'+
    '<label>Modo de preparo<textarea name="steps" required>'+esc(instructions(existing))+'</textarea></label>'+
    (existing ? "" : field("Porções já preparadas", "portions", "number", 0, 'min="0" step="1" required')),
    f => {
      const name=f.get("part").trim(), steps=f.get("steps").trim();
      if (!name || name in Object.prototype || !steps) {
        alert("Informe o nome e o modo de preparo."); return false;
      }
      state.hiddenMethods=(state.hiddenMethods||[]).filter(p=>p!==name);
      state.hiddenStock=(state.hiddenStock||[]).filter(p=>p!==name);
      state.prepMethods={...state.prepMethods,[name]:steps};
      state.stock[name]=(state.stock[name]||0)+Number(f.get("portions")||0);
    });
  form.elements.part.onchange=()=>{
    const method=instructions(form.elements.part.value.trim());
    if(method && !form.elements.steps.value.trim())form.elements.steps.value=method;
  };
}
function mealForm(i) {
  const m = mealAt(state, date, i);
  modal(
    "Editar refeição de " + days[weekday(date)],
    field("Horário", "time", "time", m.time, "required") +
      '<label>Receita<select name="name">' +
      options(Object.keys(recipeBook(state)), m.name) +
      '</select></label><label><input type="checkbox" name="allDays"> Aplicar receita e horário a todos os dias da semana</label>',
    (f) => {
      const changed={name:f.get("name"),time:f.get("time")};
      const ready=state.ready[date+"-"+i];
      if(ready && ready.meal.name!==changed.name)undoMeal(date,i);
      else if(ready)ready.meal={...changed};
      const day=weekday(date), key=day+"-"+i;
      if(i>=4)changed.series=m.series||uid();
      state.menu[key]=changed;
      if(f.has("allDays"))for(let dayIndex=0;dayIndex<7;dayIndex++){
        if(dayIndex===day)continue;
        if(i<4){state.menu[dayIndex+"-"+i]={...changed};continue}
        const keys=Object.keys(state.menu).filter(k=>k.startsWith(dayIndex+"-"));
        const target=keys.find(k=>state.menu[k]?.series===changed.series) ||
          dayIndex+"-"+(Math.max(3,...keys.map(k=>Number(k.split("-")[1])))+1);
        state.menu[target]={...changed};
      }
    },
  );
}
function menu() {
  const forecast = portionForecast(state, date).meals;
  return (
    week() +
    '<div class="marketActions">'+button("+ Adicionar refeição", "newRecipe") +
    "</div>"+
    mealSlots(state,date).sort((a,b)=>mealAt(state,date,a).time.localeCompare(mealAt(state,date,b).time))
      .map((i) => {
        const key = date + "-" + i;
        const m = state.ready[key]?.meal || mealAt(state, date, i),
          r = recipeBook(state)[m.name];
        return (
          "<article><time>" +
          esc(m.time) +
          "</time> · " +
          (["Café da manhã", "Almoço", "Jantar", "Café da tarde"][i] || "Refeição") +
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
          r.parts.map(part=>{
            if (state.ready[key]) return `<small class="prepStatus available">✓ ${esc(part)} · preparado</small>`;
            const stock=forecast.get(key)?.get(part) || 0;
            const availability=stock===1?"1 porção":stock+" porções";
            return `<small class="prepStatus ${stock?"available":"missing"}">${stock?"✓ ":""}${esc(part)} · ${stock?"só aquecer":"preparar"} · ${availability}</small>`;
          }).join("")+
          (r.fresh ? '<small class="prepStatus '+(state.ready[key]?'available':'missing')+'">'+(state.ready[key]?'✓ ':'')+esc(r.fresh)+'</small>' : '')+
          '<div class="actions">' +
          button(
            state.ready[key] ? "✓ Pronto · desfazer" : "Marcar como pronto",
            "mealReady",
            i,
            "primary",
          ) +
          editRemove(m.name,i,"meal","deleteMeal") +
          "</div></article>"
        );
      })
      .join("")
  );
}
function prep() {
  const needed=new Map(deficits(state,date));
  const stockNames=[...new Set([...Object.keys(prepSteps),...Object.keys(state.stock)])];
  const customNames=Object.keys(state.stock).filter(name=>!Object.prototype.hasOwnProperty.call(prepSteps,name));
  const cookNames=[...new Set([...needed.keys(),...Object.keys(state.prepMethods||{}),...customNames,...Object.keys(prepSteps)])];
  return '<h2>Porções disponíveis</h2>'+button("+ Adicionar preparo","newPrep","","primary")+
    stockNames.filter(name=>!state.hiddenStock?.includes(name)).map(name=>'<div class="panel row"><span>'+esc(name)+' · '+(state.stock[name]||0)+'</span>'+editRemove(name,name,"stock","deleteStock")+'</div>').join("")+
    '<h2>O que cozinhar</h2><p>Para '+esc(pretty(date))+' e o dia seguinte.</p>'+
    (cookNames.filter(name=>!state.hiddenMethods?.includes(name)).map(name=>{
      const n=needed.get(name)||0;
      const method=state.prepMethods?.[name] ?? prepSteps[name];
      return '<article class="hero"><h3>'+esc(name)+'</h3>'+
        (n?'<p>'+(n===1?'Falta 1 porção':'Faltam '+n+' porções')+' para o cardápio.</p>':'<p>Disponível: '+(state.stock[name]||0)+'</p>')+
        (method?'<p style="white-space:pre-line">'+esc(method)+'</p>':'')+
        '<div class="actions">'+button("Registrar preparo","registerPrep",name)+
        editRemove(name,name,"prepMethod","deleteMethod")+'</div></article>';
    }).join("")||'<p>As porções disponíveis cobrem as bases das próximas refeições.</p>');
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
function goalsSection() {
  const goals = state.goals2027;
  const rows = goals.map(goal => {
    const check = '<button type="button" class="goalCheck" data-act="toggleGoal" data-arg="' +
      esc(goal.id) + '" aria-pressed="' + goal.done + '"><span aria-hidden="true">' +
      (goal.done ? "✓" : "○") + '</span> ' + esc(goal.name) + '</button>';
    return '<div class="goalRow">' + check + editRemove(goal.name, goal.id, "goalForm", "removeGoal") + '</div>';
  }).join("");
  const completed = goals.filter(goal => goal.done).length;
  return '<article><h2>Metas para 2027</h2><p>' +
    (goals.length ? completed + " de " + goals.length + " concluídas" : "Nenhuma meta adicionada.") +
    '</p>' + button("Adicionar meta", "goalForm", "", "primary") + rows + '</article>';
}

function editRemove(name, id, editAction, removeAction) {
  if (!editingPage) return "";
  return `<span class="editRemove"><button type="button" data-act="${editAction}" data-arg="${esc(id)}" aria-label="Editar ${esc(name)}">${icon("name")}</button><button type="button" data-act="${removeAction}" data-arg="${esc(id)}" aria-label="Excluir ${esc(name)}">×</button></span>`;
}
function confirmRemoval(title, message, remove) {
  modal(title,"<p>"+esc(message)+"</p>",remove);
  const submit=form.querySelector(".primary");submit.textContent="Excluir";submit.className="removeExpense";
  form.querySelector("[data-act=close]").focus();
}
function undoMeal(date,slot) {
  const key=date+"-"+slot, done=state.ready[key];
  if(!done)return;
  for(const part of done.used)state.stock[part]=(state.stock[part]||0)+1;
  delete state.ready[key];
}
function taskCard(t) {
  return `<article class="row"><span class="libraryTask"><strong>${esc(t.name)}</strong><br><small>${esc(taskSchedule(t))}</small></span>${editRemove(t.name,t.id,"task","deleteTask")}</article>`;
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
  const expanded = [...root.querySelectorAll(".snackBook, .snackCard")]
    .filter(node => node.open).map(node => node.querySelector("summary").textContent.split(" · ")[0]);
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
      (editingPage ? button("Editar nome", "profileName") : "") +
      "<article><h2>" +
      esc(state.profileName || "Meu perfil") +
      "</h2><p>Organizador pessoal · versão 1.9</p></article>" + goalsSection();
  } else if (page === "Tarefas") {
    body = taskLibrary();
  } else if (page === "Faculdade") body = college();
  else if (["Casa", "Trabalho", "Cuidado pessoal"].includes(page)) body = categoryPage(page);
  else if (page === "Finanças") body = finance();
  else if (page === "Mercado")
    body =
      '<div class="tabs">' +
      ["Lista", "Compras", "Receitas", "Preparo da semana", "Tarefas"]
        .map((p) => button(p, "market", p, market === p ? "active" : ""))
        .join("") +
      "</div>" +
      (market === "Lista"
        ? shopping()
        : market === "Compras" ? purchases()
        : market === "Receitas"
          ? '<details class="snackBook"><summary>Lanches da semana · 4 receitas</summary>' + snackCards() + '</details>' + menu()
          : market === "Preparo da semana" ? prep() : week() +
            agenda(date, "Mercado") +
            button("+ Tarefa de mercado", "task"));
  else {
    const isToday = page === "Hoje" || page === "Tarefas diárias";
    body =
      (isToday ? "" : week()) +
      agenda(
        isToday ? localDate() : date,
        cats.includes(page) ? page : "",
        page === "Tarefas diárias" || page === "Semana",
      ) +
      button("+ Nova tarefa", "task", "", "primary");
  }
  root.innerHTML =
    "<header>" +
    (page === "Início" ? "" : button("‹ Voltar", "back")) +
    "<h1>" +
    esc(page) +
    "</h1>" +
    (!["Início","Avisos"].includes(page)?'<button class="pageEdit" data-act="togglePageEdit" aria-pressed="'+editingPage+'">'+(editingPage?"Concluir":"Editar")+'</button>':"") +
    (page === "Início"
      ? '<button class="bell" data-act="go" data-arg="Avisos" aria-label="Avisos">' +
        icon("Avisos") +
        "</button>"
      : "") +
    "</header>" +
    body +
    navigation();
  const active = root.querySelector(".marketFilters .active");
  if (active) active.parentElement.scrollLeft = active.offsetLeft - (active.parentElement.clientWidth - active.offsetWidth) / 2;
  for (const node of root.querySelectorAll(".snackBook, .snackCard")) {
    node.open = expanded.includes(node.querySelector("summary").textContent.split(" · ")[0]);
  }
}
document.addEventListener("input", (e) => {
  const id = e.target.dataset.purchase;
  if (!id) return;
  e.target.setCustomValidity("");
  purchaseDrafts.set(id, e.target.value);
  for (const input of root.querySelectorAll("[data-purchase]")) {
    if (input !== e.target && input.dataset.purchase === id) {
      input.value = e.target.value;
      input.setCustomValidity("");
    }
  }
});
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
    case "goalForm": {
      const goal = lookup(state.goals2027, a);
      modal(goal ? "Editar meta" : "Nova meta para 2027",
        field("Minha meta", "name", "text", goal?.name || "", 'required maxlength="160" pattern=".*\\S.*"'),
        f => {
          const name = f.get("name").trim();
          if (!name) return false;
          if (goal) goal.name = name;
          else state.goals2027.push({ id: uid(), name, done: false });
        });
      break;
    }
    case "toggleGoal": {
      const goal = lookup(state.goals2027, a);
      if (goal) {
        goal.done = !goal.done;
        save();
      }
      break;
    }
    case "removeGoal": {
      const goal = lookup(state.goals2027, a);
      if (goal) confirmRemoval("Excluir meta?", goal.name, () => {
        state.goals2027 = state.goals2027.filter(item => item.id !== a);
      });
      break;
    }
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
      date = localDate();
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
      taskForm(a,b.closest("[data-activity]")?.dataset.activity);
      break;
    case "archiveCourse": {
      const course=lookup(state.courses,a);
      modal("Arquivar matéria?", "<p>"+esc(course.name)+" ficará em Matérias arquivadas, com o histórico de trabalhos e provas.</p>",()=>{course.archivedOn=localDate()});
      form.querySelector(".primary").textContent="Arquivar";break;
    }
    case "restoreCourse": delete lookup(state.courses,a).archivedOn;save();break;
    case "course":
      courseForm(a);
      break;
    case "editEvent": {
      const event=lookup(state.events,a);
      if(event)eventForm(event.course,event);
      break;
    }
    case "deleteEvent": {
      const event=lookup(state.events,a);
      if(event)confirmRemoval("Excluir trabalho ou prova?",event.name+" será removido da matéria, da agenda e dos avisos.",()=>{
        state.events=state.events.filter(e=>e.id!==a);
        delete state.checks["evento:"+a+"/"+event.date];
      });
      break;
    }
    case "event":
      eventForm(a);
      break;
    case "check": {
      toggleActivity(a);
      document.querySelector("#dayCelebration")?.remove();
      const today=localDate(),activities=dayActivities(today);
      if(state.checks[a] && activities.some(x=>x.key===a) && activities.length && activities.every(x=>state.checks[x.key])){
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
      expenseForm(a);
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
    case "deleteTask": {
      const task=lookup(state.tasks,a);if(!task)break;
      confirmRemoval("Excluir tarefa?",task.name+" será excluída de todas as listas e datas.",()=>{
        state.tasks=state.tasks.filter(t=>t.id!==a);
        for(const k of Object.keys(state.checks))if(k.startsWith(a+"/"))delete state.checks[k];
      });break;
    }
    case "deleteMeal": {
      const slot=Number(a);
      confirmRemoval("Excluir refeição?",mealAt(state,date,slot).name+" sairá do cardápio deste dia da semana.",()=>{
        undoMeal(date,slot);state.menu[weekday(date)+"-"+slot]=null;
      });break;
    }
    case "deleteStock":
      confirmRemoval("Excluir porções?",a+" sairá da lista de porções disponíveis e o saldo será zerado.",()=>{
        state.stock[a]=0;state.hiddenStock=[...new Set([...(state.hiddenStock||[]),a])];
      });break;
    case "deleteMethod":
      confirmRemoval("Excluir preparo?",a+" sairá de O que cozinhar. As porções disponíveis serão mantidas.",()=>{
        if(state.prepMethods)delete state.prepMethods[a];
        state.hiddenMethods=[...new Set([...(state.hiddenMethods||[]),a])];
      });break;
    case "newRecipe":
      newRecipe();
      break;
    case "newPrep":
      newPrep();
      break;
    case "togglePageEdit": editingPage=!editingPage;render();break;
    case "filterMarket":
      state.marketFilters ??= {};
      state.marketFilters[market] = a;
      save();
      root.querySelector(".marketFilters")?.scrollIntoView({block:"nearest"});
      break;
    case "needSnack": {
      initShoppingCategories();
      let item = snackItem(a);
      if (!item) {
        item = {id:uid(), name:a, group:getSnackGroup().id, unit:"un"};
        state.items.push(item);
      }
      item.checked = true;
      if (!item.have || !purchasePlan(item).remaining) item.have = 0;
      save();
      break;
    }
    case "market":
      market = a;
      render();
      break;
    case "shopCategory": shoppingCategoryForm(a); break;
    case "removeShopCategory": removeShoppingCategory(a); break;
    case "item":
      itemForm(a);
      break;
    case "importPantry":
      modal("Importar lista e lanches", "<p>Importar os itens da lista e dos lanches. O estoque cadastrado será descontado das quantidades dos lanches.</p>", importPantry);
      break;
    case "bought": {
      const item = lookup(state.items, a);
      const input = b.closest(".buyControls").querySelector("input");
      const amount = input.valueAsNumber;
      if (!item?.checked) break;
      const previous = {...item};
      if (!recordPurchase(item, amount)) {
        input.setCustomValidity("Informe uma quantidade maior que zero.");
        input.reportValidity();
        break;
      }
      purchaseDrafts.delete(a);
      save();
      const toast = document.createElement("aside");
      toast.id = "stockUndo";
      toast.setAttribute("role", "status");
      toast.innerHTML = "<span>" + esc(item.name + " · +" + formatAmount(amount, item.unit)) +
        '</span><button type="button">Desfazer</button>';
      toast.querySelector("button").onclick = () => {
        Object.assign(item, previous);
        save();
      };
      document.body.append(toast);
      setTimeout(() => toast.remove(), 7000);
      break;
    }
    case "itemCheck": {
      const it = lookup(state.items, a);
      const previous=it.have||0;
      purchaseDrafts.delete(a);
      it.checked = !it.checked;
      if (it.checked) it.have = 0;
      else if (!previous) it.have = null;
      save();
      if(it.checked && previous>0){
        const toast=document.createElement("aside");toast.id="stockUndo";toast.setAttribute("role","status");
        toast.innerHTML="<span>"+esc(it.name)+" · Estoque zerado</span><button type='button'>Desfazer</button>";
        toast.querySelector("button").onclick=()=>{it.checked=false;it.have=previous;save()};
        document.body.append(toast);setTimeout(()=>toast.remove(),7000);
      }
      break;
    }
    case "removeItem":
      if (confirm("Excluir este item da lista?")) {
        state.items = state.items.filter((x) => x.id !== a);
        save();
      }
      break;
    case "resetList":
      purchaseDrafts.clear();
      for (const it of state.items.filter(x => x.checked)) {
        it.checked = false;
        if (!it.have) it.have = null;
      }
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
    case "prepMethod": newPrep(a); break;
    case "registerPrep":
    case "stock": {
      const adding = b.dataset.act === "registerPrep";
      const current = Number(state.stock[a] || 0);
      const missing = new Map(deficits(state, date)).get(a) || 1;
      modal(
        (adding ? "Registrar preparo · " : "Ajustar saldo · ") + a,
        "<p>Porções disponíveis: " + current + "</p>" +
          field(adding ? "Porções que preparei agora" : "Total disponível",
            "total", "number", adding ? missing : current,
            'min="' + (adding ? 1 : 0) + '" step="1" required'),
        (f) => {
          const quantity = Number(f.get("total"));
          state.stock[a] = adding ? current + quantity : quantity;
          state.hiddenStock=(state.hiddenStock||[]).filter(p=>p!==a);
        },
      );
      break;
    }
  }
});
render();
