/* The district can be years ahead of its newest fighter. Read the two clocks
   independently. This module never changes a dialogue gate or a seat outcome. */
(function () {
  "use strict";
  const TONES = {
    defiant: {label:"Defiant", bonus:"Perfect blocks earn 5 extra Hype.", line:"They heard you tell the Box where to stick its thumb. Do it again."},
    pragmatic: {label:"Pragmatic", bonus:"+6 stamina and 3d off a bought edge.", line:"Count the exits first. I like that about you."},
    kind: {label:"Kind", bonus:"The clinic restores 6 HP at the bell. Start with 6 Hype.", line:"Someone left clean wraps for you. Word gets around when you help."},
    greedy: {label:"Greedy", bonus:"+0.15× on your own bets. Paid dives earn 8d more.", line:"Even the boys who sweep the stands know your price."}
  };
  function personality(state) {
    const scores=state?.reputation || {};
    const rank=Object.keys(TONES).sort((a,b)=>(scores[b]|0)-(scores[a]|0));
    const id=rank[0];
    return scores[id]>=2 && scores[id]>(scores[rank[1]]|0) ? {id,...TONES[id]} : null;
  }
  function chair(state) {
    if (!state?.cycleCount) return null;
    const name=state.campaignArchive?.at(-1)?.winningPrisoner || state.previousCrownName;
    return name ? String(name).trim().slice(0,24) : null;
  }
  const people=["smith","healer","yard","market","tavern","bookie"];
  const gossip={
    valeria:[
      "She asked me to take the bell off her guard. Now you hear the point first.",
      "All her cuts go between ribs. She taught the rich how to do that.",
      "Count past the first opening. The Widow keeps a second beat for fools.",
      "Sold her a watch with no hands. She said her pupils kept checking it.",
      "She stirs her drink once. Waits. Then stabs the olive.",
      "Three men backed a quick finish. The Widow made me money on all three."
    ],
    musca:[
      "Six knives on the invoice. You can see two.",
      "Pull the blade out sideways and I have to stitch you twice.",
      "Leave him room to run. Cut across the throw instead of chasing.",
      "He bought one boot a size too big. Guess where the steel goes.",
      "He ran out on his tab. Left a knife in the door from across the street.",
      "Half the stand thinks he is running scared. I take their money every time."
    ],
    marius:[
      "Look under that shield. The rim is heavier than your whole kit.",
      "Broken collarbones all morning. Give that shield a clear road.",
      "He still marches on the fourth count. Step aside on three.",
      "I can get you his drill book. Page one just says FORWARD.",
      "Ordered wine for his whole unit. Sat alone until dawn.",
      "Charge goes straight. My odds go sideways the moment he misses."
    ],
    euclid:[
      "He asked me for a blade the length of your stride.",
      "Two cuts in the same place. Change direction before he makes it three.",
      "Dodge left twice and he needs no eyes for the third.",
      "I sold him chalk. He marked your footprints between bouts.",
      "Plays dice with the cups upside down. Still wins.",
      "His figures are perfect until somebody does something stupid. Surprise him."
    ],
    cassian:[
      "Gold leaf comes off in a hot room. So does his nerve.",
      "He paid for a bruise painted on his jaw. Give him the matching set.",
      "When he turns to the seats, hit him before he gets the last word out.",
      "His cheering section came with a receipt.",
      "He's been rehearsing that toast in my mirror for a week.",
      "He can sell a full house. Take his applause away and see what that buys him."
    ],
    lucius:[
      "Inside that guard I found scores for every weapon in town.",
      "He studies your last wound. Change the way you protect it.",
      "He learns every habit. Switch from light cuts to a special when he settles.",
      "Offered him a lucky charm. He wanted a list of your last six attacks.",
      "He watches the fights in the reflection of his cup.",
      "Whatever worked last time, I would put money on you changing it."
    ]
  };
  const timeLines=[
    "I kept the old moulds. Your hands are smaller.",
    "Your file is new. The beds are still full.",
    "Fresh chain. Same watch. I'll show you where the others stood.",
    "All the old debts are here. I put a clean page underneath.",
    "Their cup is still on the shelf. Pick your own.",
    "Your number starts at one. My books go back further."
  ];
  const clocks={
    II:"The first bets are in.",III:"The district knows the Brotherhood.",
    IV:"The Blood Games still stand.",V:"The Chair still holds court."
  };
  const climbs={I:"Your first card is protected.",II:"Earn your way up the provincial card.",III:"The stands are testing you.",IV:"This climb has reached the Blood Games.",V:"The Box has called you up."};
  function localWords(id,world,arena) {
    if(world===arena || !people.includes(id)) return "";
    return timeLines[people.indexOf(id)]+" "+(clocks[world] || "The district wakes.")+" "+climbs[arena];
  }
  function rumor(id,champ) {
    const line=gossip[champ?.id]?.[people.indexOf(id)];
    return line ? champ.name+" · “"+line+"”" : "";
  }
  function occupants(state) {
    const S=window.GS_SEATS;
    return S.SEAT_ORDER.map(seat=>S.championMeta(state.seats[seat]?.occupantId,state.champions)).filter(Boolean);
  }
  function node(tag,cls,text) {
    const n=document.createElement(tag);
    if(cls)n.className=cls;
    if(text!=null)n.textContent=text;
    return n;
  }
  function notes(head,id,state) {
    const story=window.GS_STORY;
    const words=localWords(id,story.worldAct(),story.arenaAct());
    const tone=personality(state);
    const cast=occupants(state).filter(c=>gossip[c.id]);
    if (!words && !tone && !cast.length) return;
    const box=node("details","street-news");
    const title=node("summary","", "Word on the street"+(cast.length?" · "+cast.length+" new champions":""));
    box.append(title);
    if(words)box.append(node("p","",words));
    if(tone)box.append(node("p","",tone.label+" · “"+tone.line+"”"));
    for(const fighter of cast)box.append(node("p","",rumor(id,fighter)));
    head.after(box);
  }
  const drills={
    step:["Footwork","+4 maximum stamina per barracks level.",0],
    chant:["Call and response","+5 opening Hype per barracks level.",1],
    steel:["Heavy bag","+1 attack damage at levels II and III.",2]
  };
  function prepare(p,state) {
    const level=state.brotherhood.barracksLevel|0;
    const drill=state.brotherhood.drill || "step";
    const tone=personality(state)?.id;
    p.reputation=tone;
    p.stamMax+=(tone==="pragmatic"?6:0)+(drill==="step"?level*4:0);
    p.stam=p.stamMax;
    if(drill==="steel" && level>=2)p.dmg++;
    if(tone==="kind")p.hp=Math.min(p.hpMax,p.hp+6);
    return (tone==="kind"?6:0)+(drill==="chant"?level*5:0);
  }
  const upgrades=[
    ["Lamplighters","Hang bronze lamps over the benches.",20],
    ["Quartermaster","Stock the racks and open the heavy bag.",40],
    ["Standard bearers","Raise the banner and finish the hall.",60]
  ];
  function invest(state) {
    const b=state.brotherhood;
    const level=b.barracksLevel|0;
    const item=upgrades[level];
    if(!item || b.chest<item[2])return false;
    b.chest-=item[2]; b.barracksLevel=level+1;
    window.GS_BROTHERHOOD.addJournalEntry(b,{prisoner:state.prisonerNumber,name:state.prisoner?.name,text:item[0]+" · Barracks improved with "+item[2]+" denarii."});
    return true;
  }
  const stations=[
    ["wall","Fallen Wall"],["armory","Armory"],["yard","Training Yard"],
    ["board","Conspiracy Board"],["chest","Brotherhood Chest"],["journal","Journal"]
  ];
  const ranks=["The cellar","Safe house","Stronghold","House of blades"];
  function barracks(root,state,run,page,seat) {
    const story=window.GS_STORY,B=window.GS_BROTHERHOOD,S=window.GS_SEATS;
    const b=state.brotherhood;
    B.syncBrotherhoodTier(b,{deaths:state.deaths,prisonerNumber:state.prisonerNumber,
      worldAct:story.worldAct(),lifetimeWins:state.lifetimeWins,bloodGamesAnnounced:story.bloodGamesActive(),knownVarro:state.hasSeenVarroReveal});
    const level=b.barracksLevel|0;
    function open(target,id){barracks(root,state,run,target,id)}
    function button(title,go,cls) {
      const btn=node("button",cls,title);
      btn.type="button";btn.addEventListener("click",go);
      return btn;
    }
    const shell=node("section","barracks");
    shell.setAttribute("role","dialog");shell.setAttribute("aria-modal","true");
    shell.setAttribute("aria-label","Prisoner Barracks");
    shell.dataset.level=level;
    const header=node("header");
    const block=node("div");
    block.append(node("small","","Brotherhood  /  Tier "+b.tier+"   ·   "+ranks[level]),node("h2","","Prisoner Barracks"));
    const back=button(page?"← Barracks":"← Street",page?()=>open(""):story.close,"bh-back");
    header.append(block,back);shell.append(header);
    const map=node("div","bh-map");
    if(level>=2) {
      for(const side of ["left","right"]) {
        const standard=node("span","bh-standard "+side);
        standard.setAttribute("aria-hidden","true");
        map.append(standard);
      }
    }
    for(const [i,[key,title]] of stations.entries()) {
      const btn=button(title,()=>open(key),"bh-pin");
      btn.dataset.station=key;btn.prepend(node("i","",String(i+1).padStart(2,"0")));
      if(page)btn.tabIndex=-1;
      map.append(btn);
    }
    shell.append(map);
    const footer=node("footer");
    footer.append(node("span","","Barracks "+level+"/3  ·  "+b.chest+"d in chest"),
      node("span","",story.bloodGamesActive()?"Blood Games open":"Protected seats"),
      button("Ledger →",story.paintLedger,"bh-link"));
    shell.append(footer);
    if(page) {
      map.inert=true;
      const panel=node("article","bh-detail");
      panel.tabIndex=0;
      panel.setAttribute("aria-label",stations.find(s=>s[0]===page)[1]);
      panel.append(node("h3","",stations.find(s=>s[0]===page)[1]));
      const line=(t,cls)=>panel.appendChild(node("p",cls,t));
      const entry=(title,body)=>{const n=node("div","bh-entry");n.append(node("b","",title),node("p","",body));panel.append(n)};
      if(page==="wall") {
        const fallen=state.fallenPrisoners||[];
        line(fallen.length ? fallen.length+(fallen.length===1?" name":" names")+" cut into the stone. The next fighter inherits the hall."
          : "No names on the wall yet. Bring your chain back in one piece.");
        for(const f of fallen.slice().reverse())entry("#"+f.number+" · "+f.name,"Act "+(f.actReached||"I")+" · "+(f.wins||0)+(f.wins===1?" win · ":" wins · ")+(f.killedBy||f.cause||"The pit"));
      }
      if(page==="armory") {
        line("Weapons and refits die with the prisoner. The Smith can forge what the Brotherhood learns, even in a new cycle.");
        for(const [key,title] of [["blueprints","Blueprints"],["trophies","Trophies"],["techniques","Techniques"]]){
          const list=b.armory[key]||[];
          entry(title,list.map(t=>t.label+(t.desc?" — "+t.desc:"")).join(" / ") || "Empty. Win career bouts or decide a champion’s fate in the Blood Games.");
        }
      }
      if(page==="yard") {
        const trait=personality(state);
        line(trait?trait.label+" · "+trait.bonus:"Build a reputation by choosing the same dialogue tone twice. A tie suspends the perk.");
        line("Choose one drill for career fights. It stays active until you change it.");
        for(const [key,[name,desc,unlock]] of Object.entries(drills)){
          const btn=button(name+" · "+desc+(level<unlock?" Unlock at level "+unlock:""),()=>{
            b.drill=key;story.save(state);open(page);
          },"bh-drill");
          btn.disabled=level<unlock;
          btn.setAttribute("aria-pressed",String((b.drill||"step")===key));panel.append(btn);
        }
        if(!level)line("Level I unlocks with two fallen prisoners, ten wins, Act III or a funded upgrade.");
      }
      if(page==="board"){
        const holders=occupants(state);
        const index=Math.max(0,holders.findIndex(c=>c.id===seat));
        const tiles=node("div","bh-seats");
        holders.forEach((c,i)=>{
          const tile=button(c.name,()=>open(page,c.id),"bh-seat");
          tile.prepend(story.makePortraitImg(c.id,"bh-face"));
          tile.setAttribute("aria-pressed",String(i===index));tiles.append(tile);
        });
        panel.append(tiles);
        const champ=holders[index], record=champ.record||{};
        const office=state.seats[champ.seatId];
        entry(S.SEATS[champ.seatId].title+" / "+champ.name+" · "+(champ.epithet||champ.title),
          (record.wins||0)+" wins · "+(record.losses||0)+" losses · "+(champ.prisonersKilled||0)+" prisoners killed");
        line(champ.tip||champ.specialMove||champ.hook);
        line((office.history||[]).map(h=>h.name+(h.leftHow && h.leftHow!=="current"?" ("+h.leftHow+")":"")).join(" → "),"bh-history");
        if(state.rivalPerks.drugWreck)line("Aurelius · The Executioner tips his shield toward the next weighted gate. Watch for the red mark.");
        if(state.rivalPerks.veteranKeepsake)line("Decimus scratched a counter into his buckle. Answer the raised glove with Q.");
        line("District "+story.worldAct()+" · Arena "+story.arenaAct()+" · "+(story.bloodGamesActive()?"The decree stands. Permanent choices start on your fourth act.":"The Chair still protects the Six."));
      }
      if(page==="chest"){
        line(b.chest+" denarii in reserve · "+run.gold+" in your purse");
        line("The chest survives a fallen prisoner. Contributions stay here. Campaign milestones can also improve the hall for free.");
        const give=button("Contribute 10d",()=>{
          if(run.gold<10)return;
          run.gold-=10;B.addChest(b,10);window.GS_CAREER.saveRun(run);story.save(state);open(page);
        },"bh-drill");
        give.disabled=run.gold<10;panel.append(give);
        const up=upgrades[level];
        if(up){
          entry(up[0],up[1]+" Each level strengthens your drills.");
          const build=button("Upgrade to level "+(level+1)+" · "+up[2]+"d",()=>{if(invest(state))story.save(state);open(page)},"bh-drill");
          build.disabled=b.chest<up[2];panel.append(build);
        }else line("Level III · The hall is fully equipped.");
      }
      if(page==="journal"){
        const p=state.prisoner;
        if(p)entry("#"+p.number+" · "+(run.name||p.name),[p.origin,p.occupation,p.trait?.name].filter(Boolean).join(" · "));
        if(chair(state))line("Last bearer of the crown · "+chair(state));
        if(!b.journal.length)line("The first page is yours. The Brotherhood records changes of guard and the fall of each prisoner.");
        for(const j of b.journal.slice().reverse())entry("Prisoner #"+j.prisoner+" · "+j.name,j.text);
      }
      shell.append(panel);
    }
    root.replaceChildren(shell);
    const focus=seat?shell.querySelector('.bh-seat[aria-pressed="true"]'):shell.querySelector(".bh-detail")||back;
    focus.focus({preventScroll:true});
  }
  window.GS_DISTRICT={personality,localWords,rumor,notes,prepare,barracks,invest,chair,occupants};
})();
