/* Riot Run menus. A setup is a local preview until a fight is started. */
(function () {
  "use strict";
  const A = window.GS_ARMORY, F = window.GS_FAVORS, R = window.GS_RIOT;
  const $ = id => document.getElementById("riot-" + id);
  const screen = document.getElementById("panel-riot");
  const back = document.getElementById("btn-riot-back");
  const powers = Object.values(F.powers);
  const patrons = Object.keys(F.patrons);
  const pairs = ids => F.links.filter(link => link.pair.every(id => ids.includes(id)));
  let build;

  function node(tag,cls,label) {
    const el = document.createElement(tag);
    if (cls) el.className = cls;
    if (label != null) el.textContent = label;
    return el;
  }
  function button(text,cls,action) {
    const b = node("button",cls,text);
    b.type = "button";
    if (typeof action === "string") b.dataset.choice = action;
    else if (action) b.onclick = action;
    return b;
  }
  function toggle(key,text,pressed,action) {
    const b = button(text,"riot-toggle",action);
    b.dataset.pick = key;
    b.setAttribute("aria-pressed",String(pressed));
    return b;
  }
  function face(patron) {
    const img = node("img");
    img.src = "assets/portraits/" + patron + ".webp";
    img.alt = "";
    return img;
  }
  function drawTrack(state,round,choose) {
    const track = $("track");
    track.replaceChildren();
    state.cards.forEach((card,i)=>{
      const done = !choose && i < round && i >= (state.startRound || 0);
      const el = choose ? toggle("bout-"+i,"",round===i,()=>choose(i)) : node("div");
      el.className = done ? "cleared" : i===round ? "current" : "";
      el.title = R.hazards[card.hazard];
      el.append(node("b",null,done ? "✓" : "0"+(i+1)),node("span",null,card.title));
      track.append(el);
    });
  }
  function metrics(entries) {
    const row = node("div","riot-metrics");
    for (const [name,value] of entries) {
      const cell = node("div");
      cell.append(node("strong",null,value),node("small",null,name));
      row.append(cell);
    }
    return row;
  }
  function weaponPreview(w,fit,changeFit) {
    const p = A.profile(w,fit);
    const art = window.GS_ASSETS.portrait(w.style+"0");
    const preview = $("preview");
    preview.replaceChildren();
    preview.style.setProperty("--steel",w.color);
    if (art) preview.append(art);
    const hit = fit==="light" ? Math.round(p.hit*.85) : p.hit;
    const cost = p.specialStam - (changeFit && build.favors.includes("tongs") ? 6 : 0);
    preview.append(node("h3",null,w.name),metrics([["Base hit",hit],["Stamina",p.stam],["Reach",p.range],["Guard",p.def]]),
      node("b","riot-special",p.specialName + " · " + cost + " ST · " + p.specialCd + "s"),
      node("p",null,w.effect || p.tip));
    if (changeFit) {
      const row = node("div","riot-refits");
      for (const [id,r] of Object.entries(A.refits)) {
        const el = toggle("fit-"+id,r.name,fit===id,()=>changeFit(id));
        el.title = r.tip;
        row.append(el);
      }
      preview.append(row,node("p","riot-fit-info",A.refits[fit].tip));
    }
  }
  function setup(state,initial) {
    const record = R.records(state.day);
    build = {weapon:"arena",refit:"standard",gold:100,round:0,favors:[],...initial};
    let testing = !!initial, tab = "weapons", patron = patrons[0];
    function setTab(name) {
      tab = name;
      paint();
    }
    function change(ids) {
      const remove = ids.every(id=>build.favors.includes(id));
      const others = build.favors.filter(id=>!ids.includes(id));
      build.favors = remove ? others : [...others,...ids];
      paint();
    }
    function steel() {
      const inspect = id => {
        weaponPreview(A.weapons[id],testing ? build.refit : "standard",testing ? fit=>{
          build.refit = fit;
          paint();
        } : null);
      };
      for (const w of R.weapons) {
        const b = testing ? toggle("weapon-"+w.id,"",build.weapon===w.id,()=>{
          build.weapon = w.id;
          paint();
        }) : button("",null,w.id);
        b.className = "riot-weapon";
        b.dataset.weapon = w.id;
        b.style.setProperty("--steel",w.color);
        const art = window.GS_ASSETS.portrait(w.style+"0");
        if (art) b.append(art);
        const copy = node("span");
        copy.append(node("b",null,w.name),node("small",null,A.styles[w.style].specialName));
        b.append(copy);
        if (!testing) b.onpointerenter = b.onfocus = ()=>inspect(w.id);
        $("choices").append(b);
      }
      inspect(testing ? build.weapon : R.weapons[0].id);
    }
    function held() {
      const list = node("div","riot-equipped");
      const active = pairs(build.favors);
      for (const l of active) list.append(node("div","riot-link","◆ " + l.name));
      for (const id of build.favors) {
        const p = F.powers[id];
        const b = button(p.name+"  ×","riot-remove",()=>change([id]));
        b.title = p.text;
        b.setAttribute("aria-label","Remove "+p.name);
        list.append(b);
      }
      if (!build.favors.length) list.append(node("p",null,"Choose a favor or take both powers in a pair. Tap a held favor here to remove it."));
      $("preview").append(node("small","riot-label","Equipped · " + build.favors.length + " favors"),
        node("h3",null,A.weapons[build.weapon].name),node("b","riot-special",A.refits[build.refit].name+" · "+active.length+" active pairs"),list);
    }
    function collection() {
      const choices = $("choices");
      if (tab === "favors") {
        const bar = node("div","riot-patrons");
        for (const id of patrons) {
          const b = toggle("patron-"+id,F.patrons[id],id===patron,()=>{patron=id;paint();});
          b.prepend(face(id));
          bar.append(b);
        }
        choices.append(bar);
        for (const p of powers.filter(p=>p.patron===patron)) {
          const selected = build.favors.includes(p.id);
          const b = toggle("favor-"+p.id,"",selected,()=>change([p.id]));
          b.className = "riot-power";
          b.dataset.favor = p.id;
          b.dataset.rank = p.rank;
          b.append(node("small",null,F.rarities[p.rank]),node("b",null,p.name),node("span",null,p.text));
          choices.append(b);
        }
      } else {
        for (const l of F.links) {
          const active = l.pair.every(id=>build.favors.includes(id));
          const b = toggle("pair-"+l.id,"",active,()=>change(l.pair));
          b.className = "riot-power riot-pair";
          b.dataset.pair = l.id;
          const portraits = node("div","riot-faces");
          for (const id of l.pair) portraits.append(face(F.powers[id].patron));
          b.append(portraits,node("small",null,l.pair.map(id=>F.powers[id].name).join(" + ")),
            node("b",null,l.name),node("span",null,l.text));
          choices.append(b);
        }
      }
      held();
    }
    function purse() {
      const label = node("label","riot-purse","Starting denarii");
      const amount = node("input");
      amount.type = "number";
      amount.min = 0;
      amount.max = 9999;
      amount.id = "riot-gold";
      amount.value = build.gold;
      const effect = node("span");
      const update = ()=>{
        build.gold = Math.min(9999,Math.max(0,Math.floor(+amount.value || 0)));
        const boost = Math.min(6,Math.floor(build.gold/50))*3;
        effect.textContent = build.favors.includes("loaded") ? "Heavy Purse +"+boost+"%" : "+40 per win";
      };
      amount.oninput = update;
      amount.onchange = ()=>{ amount.value = build.gold; };
      update();
      label.append(amount,effect);
      return label;
    }
    function paint() {
      const focus = document.activeElement?.dataset.pick;
      const heldScroll = $("preview").querySelector(".riot-equipped")?.scrollTop;
      screen.dataset.setup = testing ? "test" : "daily";
      screen.dataset.tab = testing ? tab : "weapons";
      for (const id of ["tools","choices","preview","build","actions"]) $(id).replaceChildren();
      $("modes").replaceChildren(toggle("daily","Daily run",!testing,()=>{testing=false;paint();}),
        toggle("test","Test a build",testing,()=>{testing=true;paint();}));
      $("tag").textContent = testing ? "Unranked   /   Career safe" : state.day + "   /   Daily card";
      $("title").textContent = "Riot Run";
      $("copy").textContent = testing ? "Pick a starting bout below. Mix any weapon, refit and favors. Test scores stay off the board." :
        "Choose a weapon to fight. Take one favor or perk after each win on the way to Vesper.";
      drawTrack(state,testing ? build.round : 0,testing ? i=>{build.round=i;paint();} : null);
      if (testing) {
        for (const [id,text] of [["weapons","Weapons · "+R.weapons.length],["favors","Favors · "+build.favors.length+"/"+powers.length],["pairs","Pairs · "+pairs(build.favors).length+"/"+F.links.length]]) {
          $("tools").append(toggle(id,text,tab===id,()=>setTab(id)));
        }
        if (tab !== "weapons") {
          const takeAll = button("All "+powers.length,"riot-all",()=>{build.favors=powers.map(p=>p.id);paint();});
          const clear = button("Clear","riot-clear",()=>{build.favors=[];paint();});
          $("tools").append(takeAll,clear);
        }
        $("build").append(purse());
        $("actions").append(button("Fight bout "+(build.round+1)+"  ›","riot-primary","test"));
      } else {
        $("build").textContent = "Today’s best  " + record.today + "    /    All-time  " + record.best + "    /    Resets at midnight UTC";
      }
      if (!testing || tab==="weapons") steel();
      else collection();
      const equipped = $("preview").querySelector(".riot-equipped");
      if (equipped && heldScroll) equipped.scrollTop = heldScroll;
      if (focus) screen.querySelector('[data-pick="'+focus+'"]')?.focus({preventScroll:true});
    }
    paint();
  }

  function draft(state,run) {
    const picks = R.draft(state);
    for (const id of picks.favors) {
      const p = F.powers[id];
      const b = button("","riot-power",id);
      b.dataset.rank = p.rank;
      b.dataset.favor = id;
      const label = node("small",null,F.patrons[p.patron]+" · "+F.rarities[p.rank]);
      label.prepend(face(p.patron));
      b.append(label,node("b",null,p.name),node("span",null,p.text));
      for (const l of F.links) {
        if (l.pair.includes(id) && l.pair.every(k=>id===k || run.favors.includes(k))) {
          b.append(node("em","riot-link",l.name+" · "+l.text));
        }
      }
      $("choices").append(b);
    }
    for (const [id,name,description] of picks.perks) {
      const b = button("","riot-power riot-perk",id);
      b.append(node("small",null,"Riot perk"),node("b",null,name),node("span",null,description));
      $("choices").append(b);
    }
  }

  function summary(state,run) {
    const last = state.last;
    const perks = state.deck.filter(p=>state.perks.includes(p[0])).map(p=>p[1]);
    const label = node("div","riot-loadout");
    label.append(node("b",null,A.weapons[run.weapon].name),node("span",null,
      [A.refits[run.refits[run.weapon] || "standard"].name,...perks].join(" · ")));
    const purse = node("div","riot-winnings",run.gold+" denarii");
    if (last.won) purse.append(node("small",null,["Purse +40",...last.bonuses.map(([name,n])=>name+" +"+n)].join(" · ")));
    $("build").append(label,purse);
  }

  function scoreText(state) {
    return state.score + " pts from wins";
  }

  function results(state,view,run,odds) {
    const test = state.testing, next = state.cards[state.round], last = state.last;
    const win = view === "champion", retry = view === "mercy", end = win || view === "blood";
    const record = state.record || R.records(state.day);
    $("tag").textContent = test ? "Riot Run   /   Test build" : "Riot Run   /   " + scoreText(state);
    $("title").textContent = view==="draft" ? "Choose one power" : win ? "Vesper falls" :
      retry ? "Mercy!" : view==="blood" ? "Blood!" : "Bout "+(last.round+1)+" won";
    $("copy").textContent = retry ? "Retry with 45 HP and your powers. "+odds :
      end ? (win ? "You beat the champion. " : "Fell to "+next.title+". ") +
        (test ? "This test leaves daily records untouched." : (win && record.high ? "New daily best! " : "") +
        "Today’s best "+record.today+" · All-time "+record.best) :
        "Up next · "+next.title+"  /  "+state.hp+" HP  /  "+R.hazards[next.hazard];
    drawTrack(state,state.round);
    $("modes").append(button("View favors · "+run.favors.length,"riot-review","review"));
    if (view === "draft") {
      draft(state,run);
    } else {
      const report = (label,r)=>{
        $("choices").append(node("small","riot-label",label),
          metrics([["Time",r.seconds.toFixed(1)+"s"],["Damage",Math.round(r.damage)],["Biggest hit",Math.round(r.biggest)],
            ["Damage taken",Math.round(r.taken)],["Damage/s",r.seconds>0 ? (r.damage/r.seconds).toFixed(1) : "—"]]));
      };
      report(state.cards[last.round].title+"   /   Last bout",last);
      const prev = state.previous;
      if (test && prev?.opponent === last.opponent) {
        report("Previous · "+A.weapons[prev.weapon].name+" · "+A.refits[prev.refit].name+
          " · "+prev.favors.length+" favors · "+prev.gold+" denarii",prev);
        const added = last.favors.filter(id=>!prev.favors.includes(id));
        const removed = prev.favors.filter(id=>!last.favors.includes(id));
        const changes = [...added.map(id=>"+ "+F.powers[id].name),...removed.map(id=>"− "+F.powers[id].name)];
        if (changes.length) {
          const line = node("p","riot-link",changes.length<=4 ? changes.join("   /   ") :
            "Favors changed · "+added.length+" added · "+removed.length+" removed");
          line.title = changes.join("\n");
          $("choices").append(line);
        }
      }
      $("choices").append(node("p",null,"Best combo ×"+state.peak+"    /    "+state.dares+(state.dares===1 ? " dare" : " dares")+"    /    "+
        state.time.toFixed(1)+"s in the arena"+(test ? "    /    Damage includes overkill" : "")));
      if (test) {
        $("actions").append(button("Edit build","riot-edit","edit"),
          button("Repeat bout","riot-repeat"+(end ? " riot-primary" : ""),"repeat"));
      }
      if (end && !test) $("actions").append(button("New attempt","riot-primary","replay"));
      if (retry) $("actions").append(button("Fight again","riot-primary","retry"));
      if (view==="result") $("actions").append(button("Next bout  ›","riot-primary","next"));
    }
    summary(state,run);
    back.textContent = end ? "Title" : "End run";
  }

  function panel(state,view,run,odds,initial) {
    screen.dataset.view = view;
    delete screen.dataset.setup;
    delete screen.dataset.tab;
    for (const id of ["modes","tools","choices","preview","build","actions"]) $(id).replaceChildren();
    back.textContent = "Title";
    if (view==="weapon") setup(state,initial);
    else results(state,view,run,odds);
    screen.scrollTop = 0;
  }

  function pauseText(state,run,stats,seconds) {
    const perks = state.deck.filter(p=>state.perks.includes(p[0])).map(p=>p[1]+" — "+p[2]);
    return [state.testing ? "Test build" : "Riot Run · "+scoreText(state),A.weapons[run.weapon].name,
      A.refits[run.refits[run.weapon] || "standard"].name,run.gold+" denarii"].join(" · ")+". "+
      R.hazards[state.cards[state.round].hazard]+" "+(state.testing ?
        Math.round(stats.dealt)+" damage in "+seconds.toFixed(1)+"s. Biggest hit "+(stats.biggest || 0)+". Edit and retry starts this bout at full HP." :
        "Mercy grants a rematch with 45 HP. "+perks.join(" "));
  }
  window.GS_RIOT_UI = {panel,selection:()=>build,pauseText,scoreText};
})();
