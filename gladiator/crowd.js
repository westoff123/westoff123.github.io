/* The audience reads the fight. It never rolls combat RNG, awards points,
   resolves a vote or writes a save. Only the current bout travels in a checkpoint. */
(function () {
  "use strict";

  const houses = {
    pit: {color:"#ff9956", noise:.025, seats:["Rail","Cheap seats","Dice man"],
      welcome:"“I had a copper on @ before anyone!”",
      arrivals:["“Who’s this one?”","“Move over. I can’t see.”","“Two coppers on the other one.”"],
      cheers:["“Again! I paid for the good seats!”","“There goes my bet!”"]},
    arena: {color:"#73eddc", noise:.09, seats:["Old guard","Trainer","Veteran"],
      welcome:"“Watch how @ does it.”",
      arrivals:["“Watch the feet, lad.”","“Let’s see some clean work.”","“One good pass. That’s all I ask.”"],
      cheers:["“No wasted motion.”","“That’s how it’s done!”"]},
    games: {color:"#ffce70", noise:.14, seats:["Patrician","Gold seats","Matron"],
      welcome:"“Pass the wine. @ is here.”",
      arrivals:["“Clear the rail. I want to see this.”","“The whole Senate’s gone quiet.”","“My rings against your villa.”"],
      cheers:["“Someone fetch the laurels!”","“Worth every denarius.”"]},
    crown: {color:"#ff5875", noise:.045, seats:["Upper tier","Whisper","Praetorian"],
      welcome:"“Hush. @ is in the ring.”",
      arrivals:["“Even the guards stopped talking.”","“I can hear the sand.”","“Nobody breathe.”"],
      cheers:["“The guard’s on its feet!”","“Listen. Even the Box.”"]},
  };
  const signatures = {
    gladius:["“A shield’s a weapon too!”","“Heard that bash from up here!”"],
    dual:["“Which hand did that?”","“Like a pair of sewing needles!”"],
    spear:["“That point’s halfway up the steps!”","“Watch the sweep!”"],
    trident:["“Got a live one!”","“Haul it in!”"],
    greatsword:["“Clear the whole bloody ring!”","“Mind the backswing!”"],
    hammer:["“Felt that in my teeth!”","“That’s how you ring a bell!”"],
    curved:["“Cut right past!”","“Like a scythe through barley!”"],
    fists:["“No steel. Just knuckles!”","“That’s a butcher’s fist!”"],
  };
  const gossip = {
    kind:"“That one looks after people.”", greedy:"“What’s the purse this time?”",
    pragmatic:"“Always watching the angles.”", defiant:"“Give the Box hell!”",
  };

  // Count decisions attributed to this prisoner, never the campaign-wide totals.
  function deed(st,number,rivals) {
    const outcomes = Object.entries(st?.rivalOutcomes || {}).filter(([id,o]) =>
      rivals?.[id]?.name && o?.byPrisoner === number && ["spared","killed"].includes(o.status));
    const last = outcomes.find(([,o])=>o.status==="spared") || outcomes.at(-1);
    return last ? last[1].status + " " + rivals[last[0]].name : "";
  }

  function tribute(record) {
    if (!record) return "";
    if (record.titles || record.champion) return "wore the crown";
    if (record.high >= 5) return "landed " + record.high + " in a row";
    if (record.title) return "was called " + record.title;
    if (record.dares >= 2) return "won " + record.dares + " dares";
    return "";
  }

  function memory(st,legend,rivals,opponent) {
    const wall = st?.fallenPrisoners || [];
    for (let i=wall.length-1;i>=0;i--) {
      const f = wall[i];
      if (!f.name || !f.number || f.number >= st.prisonerNumber) continue;
      if (opponent) {
        if (f.killerRivalId === opponent && rivals?.[opponent]?.name)
          return "“This one took " + f.name + " from the yard.”";
        continue;
      }
      // Exact wall entries survive Hall truncation. Use a matching Hall entry
      // for older games, never the current fighter's wins, title or fans.
      const old = f.tribute || deed(st,f.number,rivals) ||
        tribute(legend?.hall?.find(h=>h.name===f.name && h.record?.wins===f.wins)?.record);
      if (old) return "“Same yard as " + f.name + ", who " + old + ".”";
      if (f.wins>=3) return "“" + f.name + " won " + f.wins + " for that yard.”";
    }
    return "";
  }

  function begin({venue,card,act,run,riot,style,tone,st,legend,rivals,bloodGames,cold,round=0}) {
    const crown = card.act5 || card.kind === "vesper" || (venue==="finals" && !bloodGames) || venue==="rigged";
    const house = crown ? "crown" : bloodGames ? "games" :
      act===1 || venue==="street" || riot ? "pit" : "arena";
    const g = run?.glory;
    const wins = run?.wins || 0;
    const seed = (g?.bouts || wins) + round + (st?.prisonerNumber || 1) - 1;
    const title = g && window.GS_GLORY.title(g);
    const champion = !!(run?.titles || run?.crowned);
    const known = !!(title || champion || wins>=3 || (wins && run.fans>=12));
    const name = known ? title || run.name : "";
    const important = !!(card.storyRival || card.final || crown || bloodGames);
    const houseInfo = houses[house];
    let arrival = houseInfo.arrivals[seed%houseInfo.arrivals.length];
    const rematch = st && card.storyRival && memory(st,legend,rivals,card.storyRival);
    const echo = rematch || (st && (seed%4===0 || (act===1 && !round)) && memory(st,legend,rivals));
    const decision = st && deed(st,st.prisonerNumber,rivals);
    if (cold) arrival = "“The golden boy’s gone. Sit down.”";
    else if (champion) arrival = ["“Up! The champion’s back!”","“The crown returns!”","“I was here when they won it!”"][seed%3];
    else if (echo) arrival = echo;
    else if (decision && seed%2) arrival = "“That’s the one who " + decision + ".”";
    else if (known && tone && seed%3===1) arrival = gossip[tone] || arrival;
    else if (known && g.high>=4 && seed%3===2) arrival = "“I saw " + g.high + " straight hits once.”";
    else if (known && run.fans>=12 && seed%3!==0) arrival = "“" + name + " brought half the city!”";
    else if (known) arrival = houseInfo.welcome.replace("@",()=>name);
    else if (act===1 && !round) arrival = ""; // The first prisoner gets mostly silence.
    return {
      house,seed,style,arrival,name,champion,important,cold:!!cold,
      veteran:!!(wins>=3 || champion || (riot && round>=2)),
      time:0, serial:0, lastAt:-10, cooldown:{}, counts:{}, pending:null, current:null,
      idle:0, rolls:0, swings:0, danger:false, close:false, tense:false, behind:false, comeback:false,
      chant:0, ended:false,
    };
  }

  function chant(name,unison) {
    // Keep the name intact at small desktop sizes. Long names still get the
    // full three-beat response from the upper tiers.
    const repeats = name.length>14 ? 1 : unison && name.length<=8 ? 3 : 2;
    return Array(repeats).fill(name+"!").join("  ");
  }

  // Resolve all facts from one simulation step together. A net can win a dare,
  // earn a gift and trigger Frenzy at once. Only the strongest gets the floor.
  function offer(s,key,lines,priority,sound="gasp",cooldown=6) {
    if (!s || s.ended || (s.cooldown[key]||0)>s.time ||
        (s.pending && s.pending.priority>=priority)) return;
    const index = s.counts[key] || 0;
    const line = typeof lines==="string" ? lines : lines[(s.seed+index)%lines.length];
    s.pending = {key,line,priority,sound,cooldown};
  }

  function action(s,kind,n) {
    if (!s || s.ended) return;
    if (kind==="roll" || kind==="swing") {
      const k = kind==="roll" ? "rolls" : "swings";
      s[k]++;
      s.idle=0;
      if (s.veteran && s[k]>= (kind==="roll"?5:8)) {
        offer(s,"repeat",kind==="roll" ? ["“Rolling all the way home?”","“We’ve seen that trick!”"] :
          ["“What did the air do to you?”","“Try the other fighter!”"],1,"boo",15);
        s[k]=0;
      }
      return;
    }
    s.idle=s.rolls=s.swings=0;
    if (s.pending?.key==="repeat") s.pending=null;
    switch(kind) {
      case "hit":
        if (n>=6 && n%3===0) offer(s,"chain",n+" straight!  The tiers rise!",5,"roar",3);
        else if (n===4) offer(s,"four",["“Four! Keep counting!”","“Four without a breath!”"],4,"roar");
        else if (n===2) offer(s,"pair",["“One, two! Again!”","“Fast hands!”"],2,"clap",8);
        break;
      case "signature": offer(s,kind,signatures[s.style] || houses[s.house].cheers,3,"clap",8); break;
      case "evade": offer(s,kind,["“By a hair!”","“That close!”","“How did that miss?”"],3); break;
      case "parry": offer(s,kind,["“Right on the beat!”","“Turned it at the last instant!”"],4,"clap",4); break;
      case "block": offer(s,kind,["“That guard held!”","“Braced just in time!”"],2,"clap",8); break;
      case "dare": offer(s,kind,["“Pay up! They did it!”","“I owe you a drink!”"],4,"roar"); break;
      case "gift": offer(s,kind,houses[s.house].cheers,2,"clap"); break;
      case "salute":
        if (s.cold && !s.comeback) offer(s,kind,"“We haven’t forgotten!”",4,"boo");
        else offer(s,kind,s.name ? chant(s.name,false) : "“Back at you, stranger!”",4,s.name?"chant":"clap");
        break;
      case "frenzy": offer(s,kind,"The tiers erupt!",6,"roar"); break;
      case "steal": offer(s,kind,"“Stole the whole show!”",3,"roar"); break;
      case "turn": offer(s,kind,"“The stands have turned!”",3,"boo"); break;
      case "fall": offer(s,kind,"“One down!”",5,"roar",3); break;
    }
  }

  function take(s) {
    const event = s.pending;
    s.pending=null;
    if (!event) return;
    s.cooldown[event.key]=s.time+event.cooldown;
    s.counts[event.key]=(s.counts[event.key]||0)+1;
    s.lastAt=s.time;
    s.serial++;
    event.voice = ["chant","roar"].includes(event.sound) && !event.line.startsWith("“")
      ? event.sound==="chant" ? (s.chant===2?"All Rome":"The rail") : "Roar"
      : houses[s.house].seats[(s.seed+s.serial)%3];
    s.current=event;
    return event;
  }

  function tick(s,dt,hp,foe,hype) {
    if (!s || s.ended) return;
    const first = s.time===0;
    s.time+=dt;
    s.idle+=dt;
    s.tense=hp<=.23 || foe<=.2;
    const age=s.time-s.lastAt;
    if (age>=2.25) s.current=null;
    if (first && s.arrival) offer(s,"arrival",s.arrival,2,s.cold?"boo":s.champion?"roar":"murmur");
    if (hp<=.28 && foe>=.5) s.behind=true;
    if (s.behind && !s.comeback && hp>=foe) {
      s.comeback=true;
      offer(s,"comeback","“Back from the dead!”",6,"roar");
    }
    if (hp<=.23 && !s.danger) {
      s.danger=true;
      offer(s,"danger",foe<=.2?"“Either one could fall!”":"“Stay up. Stay up!”",4);
    }
    if (foe<=.2 && !s.close) {
      s.close=true;
      offer(s,"close",hp<=.23 ? "“Either one could fall!”" : "“On the ropes!”",4);
    }
    if (s.idle>=(s.veteran?9:16)) {
      s.idle=0;
      if (s.veteran) offer(s,"idle",["“We paid to see a fight!”","“My wine’s gone warm!”"],1,"boo",16);
      else offer(s,"wait","“Take your time, kid.”",1,"murmur",30);
    }

    // Allow an exceptional escalation to cut a quiet line short, never two
    // sounds for one strike. Discard stale commentary rather than queue it.
    if (age<2.7 && !(age>=.85 && s.pending?.priority>=3 && s.pending.priority>(s.current?.priority||0))) {
      s.pending=null;
      return;
    }
    if (s.name && !s.pending && (!s.cold || s.comeback || hype>=75) && s.chant<2) {
      const rising = s.champion || hype>=45 || (s.important && (s.time>3 || hp<=.28 || foe<=.3));
      if (rising && (!s.chant || ((s.important || hype>=75) && s.time-s.chantAt>=3.6))) {
        s.chant++;
        s.chantAt=s.time;
        offer(s,"name",chant(s.name,s.chant===2),4,"chant",3);
      }
    }
    return take(s);
  }

  function finish(s,won,combo,hype) {
    if (!s || s.ended) return;
    s.pending=null;
    if (won && s.behind) s.comeback=true;
    const big = won && (s.comeback || combo>=4 || hype>=70 || s.important);
    const line = !won ? "The stands gasp." : s.comeback ? "“Back from the brink!”" :
      combo>=4 ? combo+" straight to finish!" : big ? "Rome is on its feet!" : "“Down!”";
    offer(s,"finish",line,7,!won?"gasp":big?"roar":"clap");
    s.ended=true;
    return take(s);
  }

  // Swap the single timed dare only. Keep Nerve, crowd gifts and the first
  // bouts of both modes intact. A quick win also completes the survival dare.
  function dare(request,{round,wounded,weapon,stamina,gift,nerve,foeHp}) {
    if (round<2) return request;
    if (wounded) return ["survive","Survive 6s or win",1];
    if (gift!=="steel" && !nerve && weapon?.specialName && weapon.specialStam<=stamina &&
        (request[0]==="special" || round%4===2)) return ["special","Land "+weapon.specialName,1];
    if (gift!=="rose" && round%4===3 && foeHp>=120 && ["dual","fists","curved"].includes(weapon?.id))
      return ["combo","Keep a chain",4];
    return request;
  }

  window.GS_CROWD={houses,begin,action,tick,finish,dare,deed,tribute,memory};
})();
