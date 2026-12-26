/* Career screens and the no-stakes exhibition. Labels include saved fighter
   names, so construct DOM nodes and always treat their contents as text. */
(function () {
  "use strict";
  const G = window.GS_GLORY;
  const C = window.GS_CAREER;
  const $ = id => document.getElementById(id);

  function node(tag,cls,text) {
    const el = document.createElement(tag);
    if (cls) el.className = cls;
    if (text != null) el.textContent = text;
    return el;
  }
  function image(key) {
    return window.GS_ASSETS?.portrait(key) || node("i","mark steel");
  }
  function mark(icon) {
    const el = node("i","mark " + icon);
    el.setAttribute("aria-hidden","true");
    return el;
  }
  function button(text,action,arg,disabled=false) {
    const b = node("button","hub-btn",text);
    b.type = "button";
    b.dataset.act = action;
    b.dataset.arg = arg;
    b.disabled = disabled;
    return b;
  }

  function booked(sheet,run) {
    const g=run.glory;
    const pick=G.deals[g.choice];
    const line=node("div","street-links");
    if (pick) {
      line.append(button(pick.name + " · " + pick.desc + (pick.pay ? " +" + pick.pay : ""),"open","tavern"));
    } else line.append(button("Tavern · " + G.event(run).name + " →","open","tavern"));
    if (Object.values(g.records).some(r=>r.open)) {
      line.append(button("Vendetta →","open","rivals"));
    }
    sheet.append(line);
  }

  function tavern(sheet,run) {
    const g=run.glory, event=G.event(run);
    const art=node("div","tavern-art");
    art.append(node("small",null,"Juno  /  Bookmaker"),node("b",null,event.name));
    sheet.append(art,node("p","quote",event.story));
    if (g.choice) {
      const item=G.deals[g.choice];
      sheet.append(node("p","receipt","Signed · " + item.name + ". " + item.desc +
        (item.pay ? " Win for +" + item.pay + " denarii." : "") + " Juno returns after your next bout."),
        button("See the card →","open","gate"));
    } else {
      sheet.appendChild(node("p","fineprint","Pick one before your next career bout. No day spent. Bets pay only on a win. Endless doesn’t count."));
      for (const id of event.options) {
        const d=G.deals[id];
        const short=(d.cost||0)>run.gold;
        const full=d.heal && run.hp>=C.hpMax(run);
        const b=button("","sign",g.bouts+"/"+id,!!(short||full));
        b.classList.add("deal");
        const words=node("span");
        words.append(node("b",null,d.name),node("span",null,d.desc));
        b.append(words,node("strong",null,short ? "Need "+d.cost : full ? "Full HP" : d.pay ? "+"+d.pay+" denarii →" : "Accept →"));
        sheet.append(b);
      }
    }
    if (g.last?.receipt) sheet.appendChild(node("p","fineprint","Last deal · " + g.last.receipt));
  }

  function rivals(sheet,run) {
    const g=run.glory;
    const story = window.GS_STORY;
    const campaign = story?.getState();
    if (campaign) {
      sheet.append(node("h3",null,"Campaign rivals"));
      const rivals = story.listRivals().filter(r => r.met || r.beaten || story.outcomeStatus(r.id) !== "unresolved");
      if (!rivals.length) sheet.append(node("p",null,"The six champions enter your record when you meet them."));
      for (const rival of rivals) {
        const outcome = campaign.rivalOutcomes[rival.id];
        const successor = outcome?.successorId && campaign.champions[story.seatOccupantId(rival.id)];
        const status = outcome?.status === "killed" ? "Killed" : outcome?.status === "spared" ? "Spared" :
          rival.beaten ? "Defeated · Protected" : "Met";
        const row = node("p","history");
        row.append(node("b",null,rival.name), " · " + status);
        if (successor) row.append(" · Seat passed to " + successor.name);
        sheet.append(row);
      }
    }
    sheet.append(node("h3",null,"Arena duelists"));
    const roster = Object.keys(g.records).sort((a,b)=>Number(g.records[b].open)-Number(g.records[a].open) ||
      g.records[b].order-g.records[a].order);
    sheet.append(node("p",null,"A spared duelist can demand one Vendetta. Their return bout pays 30 extra denarii and counts toward talents. Your route to the crown stays the same."));
    if (!roster.length) {
      sheet.append(node("p",null,"No arena duels recorded this season. Campaign champions have a separate record."),button("View fights →","open","gate"));
    }
    for (const id of roster) {
      const f=C.fightById(id);
      const {record:r,read,voice}=G.scout(run,f);
      const box=node("div","fight-card ledger");
      const challenge=G.returnBout(run,id);
      const status=challenge ? "Vendetta" : r.fallen ? "Fallen" : r.beaten ? "Spared" : "Grudge";
      box.append(image(f.kind),node("small","risk",status+"  /  "+r.wins+"W "+r.losses+"L  /  S"+r.season),
        node("b",null,f.title),node("span","line","“"+voice+"”"),
        node("span",null,"Read "+read.seen+". "+read.tip));
      if (challenge) {
        box.append(node("span","scout","Faster · 18% more HP · Your career is at stake"),
          button("Fight · "+C.purseFor(run,challenge,false)+" denarii","return",id));
      } else if (!r.beaten && C.card(run).some(card=>card.id===id)) {
        box.append(button("On the fight card →","open","gate"));
      }
      sheet.append(box);
    }
    sheet.append(node("h3",null,"Ringside reports"));
    for (const report of g.reports) sheet.append(node("p","history",report));
  }

  function trophies(sheet,run) {
    const g=run.glory;
    sheet.append(node("p","fineprint","Equip one earned name. The first unlock is automatic. Your name and its perk travel together."));
    for (const [id,spec] of Object.entries(G.names)) {
      const amount=g.ranks[id], worn=id===g.title, locked=amount<spec.goal;
      const row=node("div","trophy"+(locked?" locked":"")+(worn?" worn":""));
      const text=node("div");
      text.append(node("b",null,spec.label),node("span",null,spec.bonus),
        node("small",null,amount+" / "+spec.goal+" "+spec.unit));
      row.append(mark(spec.icon),text);
      if (!locked) row.append(button(worn?"Equipped":"Equip","wear",id,worn));
      sheet.append(row);
    }
    sheet.append(node("h3",null,"Your rooms"));
  }

  function stats(r) {
    return [r.title,G.count(r.wins,"win"),G.count(r.fans,"fan"),r.high + "× best chain",
      G.count(r.dares,"dare"),G.count(r.settled,"vendetta")].filter(Boolean).join(" · ");
  }
  function record(host,run) {
    host.hidden=!run;
    if (run) host.textContent = stats(G.summary(run));
  }
  function hall(li,h) {
    const weapon=C.WEAPONS[h.record.weapon];
    li.className="hall-entry";
    li.replaceChildren(weapon ? image(weapon.style+"0") : mark("crown"),
      node("b",null,h.name),node("span",null,h.fate+" · +"+h.points+" Legend"),
      node("small",null,stats(h.record)));
  }

  function select(key,value,active) {
    const b=node("button","pick");
    b.type="button";
    b.dataset[key]=value;
    b.setAttribute("aria-pressed",String(active));
    return b;
  }
  function exhibition(state) {
    const host=$("ring-card");
    const focus=document.activeElement;
    const {pick,steel}=focus?.dataset || {};
    const f=state.cards[state.selected], crowd=G.crowds[f.venue];
    const art=f.echo ? f.echo+"0" : f.kind;
    const hero=C.WEAPONS[state.weapon].style;
    const prev=state.results[state.selected];
    const poster=node("div","match-art");
    poster.dataset.venue=f.venue;
    const headline=node("div","match-title");
    headline.append(node("small",null,f.echo ? "Hall of Legends" : f.kicker+"  /  "+f.risk),node("h2",null,f.title));
    const actors=node("div","versus");
    const foil=image(art);
    if (f.echo) foil.classList.add("echo");
    actors.append(image(hero+"0"),node("b",null,"VS"),foil);
    const record=node("div","match-score");
    record.append(node("strong",null,prev ? (prev.won?"Victory":"Defeat")+"  /  "+(prev.blood?"Blood":"Mercy") : crowd.name),
      node("span",null,prev ? Math.ceil(prev.seconds)+"s  ·  "+prev.hype+" Hype  ·  "+prev.combo+"× chain  ·  "+prev.parries+" parries" :
        crowd.goal + " to earn a gift  /  " + crowd.prize));
    poster.append(headline,actors,record);
    const side=node("div","match-side");
    const menu=node("div","match-opponents");
    state.cards.forEach((op,i)=>{
      const b=select("pick",i,i===state.selected);
      b.append(image(op.echo ? op.echo+"0" : op.kind),node("span",null,op.title),node("small",null,op.echo ? "Legend" : op.kicker));
      menu.append(b);
    });
    const weapons=node("div","match-weapons");
    for(const [key,name] of window.GS_RIOT.exhibitionWeapons) {
      const b=select("steel",key,key===state.weapon);
      b.append(image(C.WEAPONS[key].style+"0"),node("span",null,name));
      weapons.append(b);
    }
    const fight=node("button","bell",prev?"Fight again →":"Ring the bell →");
    fight.type="button";
    fight.dataset.play="";
    const memory=G.scout(state,f);
    side.append(node("small","pick-label","01   /   Choose a rival"),menu,
      node("p","ex-hint",memory ? "They read "+memory.read.seen+". "+memory.read.tip : f.echo ? f.sub+". "+f.tip : f.tip),
      node("small","pick-label","02   /   Choose your steel"),weapons,
      node("p","ex-hint","F   /   "+C.STYLES[hero].specialName+"     ·     Q   /   Salute"),
      fight,node("p","ex-footer", state.wins+"W  "+state.losses+"L   ·   Practice only. Your career stays safe."));
    host.replaceChildren(poster,side);
    if (pick != null || steel != null) {
      const target=pick!=null ? menu.children[Number(pick)] : [...weapons.children].find(b=>b.dataset.steel===steel);
      target?.focus({preventScroll:true});
    }
  }

  function update(el,text) {
    if (el.textContent!==text) el.textContent=text;
  }
  function stands(mode,rally,bout,player,seconds,hype,dare,stands) {
    const active = mode==="fight" || mode==="intro";
    const status=$("stand-rule"), salute=$("salute"), chant=$("chant");
    const showGoal = active && !!bout, showSalute = active && !!rally;
    const cry = stands?.current;
    const showChant = mode==="fight" && !!cry;
    if (status.hidden === showGoal) status.hidden = !showGoal;
    if (salute.hidden === showSalute) salute.hidden = !showSalute;
    if (chant.hidden === showChant) chant.hidden = !showChant;
    if (showChant && chant._cry!==cry) {
      chant._cry=cry;
      chant.dataset.sound=cry.sound;
      chant.style.setProperty("--silk",window.GS_CROWD.houses[stands.house].color);
      update(chant.firstElementChild,cry.voice);
      update(chant.lastElementChild,cry.line);
    }
    if (!active || !rally) return;
    if (bout) {
      update($("stand-crew"),bout.crowd.name+(bout.pleased?"  ✓":""));
      update($("stand-goal"),bout.pleased ? bout.crowd.prize : bout.crowd.goal);
      update($("stand-deal"),G.wager(bout,player,seconds,hype,dare));
      if (status.dataset.crew!==bout.crowd.gift) {
        status.dataset.crew=bout.crowd.gift;
        status.style.setProperty("--crew",bout.crowd.color);
      }
    }
    const busy=player.action==="salute";
    salute.classList.toggle("waiting",!!rally.saluteCd);
    update(salute.lastElementChild,busy?"Exposed…":rally.saluteCd?"Salute "+Math.ceil(rally.saluteCd)+"s":
      "Salute  +"+((bout?.title==="star"?35:20)+(player.favor?.toast?8:0))+" Hype");
  }

  window.GS_GLORY_UI = {booked,tavern,rivals,trophies,record,hall,exhibition,stands};
})();
