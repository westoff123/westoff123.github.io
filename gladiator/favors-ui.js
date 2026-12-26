/* One modal for choosing a favor, inspecting a build and browsing the roster.
   Only the draft can commit a choice. Escape from the book returns to it. */
(function () {
  "use strict";
  const F = window.GS_FAVORS;
  const dialog = document.getElementById("favors");
  let run, choose, view, riot;

  function node(tag, cls, text) {
    const el = document.createElement(tag);
    if (cls) el.className = cls;
    if (text) el.textContent = text;
    return el;
  }
  function button(cls, text, action) {
    const btn = node("button",cls,text);
    btn.type = "button";
    btn.addEventListener("click", action);
    return btn;
  }
  function portrait(patron) {
    const img = node("img");
    img.src = "assets/portraits/" + patron + ".webp";
    img.alt = "";
    img.draggable = false;
    return img;
  }
  function rank(p) {
    const label = node("span","favor-rank",F.rarities[p.rank]);
    const stars = node("span",null,"◆".repeat(p.rank + 1));
    stars.setAttribute("aria-hidden","true");
    label.prepend(stars);
    return label;
  }
  function linksFor(id) {
    return F.links.filter(l => l.pair.includes(id) && l.pair.every(key => id === key || run.favors.includes(key)));
  }
  // Closing the modal can put a fight or a story choice under the pointer.
  // A new target can reset click.detail, so match the original position too.
  function guardRepeat({clientX,clientY,timeStamp}) {
    const guard = new AbortController();
    const options = {capture:true,signal:guard.signal};
    const duration = 500;
    let pressed = false;
    function block(e) {
      if (e.button !== 0 || (e.type === "click" && !e.detail)) return;
      const expired = e.timeStamp-timeStamp >= duration;
      if (e.type === "pointerdown") {
        if (expired || Math.hypot(e.clientX-clientX,e.clientY-clientY) > 16) return guard.abort();
        pressed = true;
      }
      e.preventDefault();
      e.stopImmediatePropagation();
      if (e.type === "click") {
        pressed = false;
        if (expired) guard.abort();
      }
    }
    // The street canvas acts on press. Buttons act on release.
    for (const type of ["pointerdown","mousedown","click","dblclick"]) {
      document.addEventListener(type,block,options);
    }
    // Suppress the whole press even if the player holds it past the deadline.
    setTimeout(() => { if (!pressed) guard.abort(); },duration);
  }
  function pick(id, event) {
    if (view !== "offer" || !choose || !run.favorOffer.includes(id)) return;
    const commit = choose;
    if (event?.detail) guardRepeat(event);
    close();
    commit(id);
  }
  function card(id, i) {
    const p = F.powers[id];
    const el = button("favor-card",null,e => pick(id,e));
    el.dataset.favor = id;
    el.dataset.rank = p.rank;
    el.setAttribute("aria-keyshortcuts",String(i+1));
    const art = node("span","favor-art");
    art.append(portrait(p.patron),node("span","favor-patron",F.patrons[p.patron]),rank(p));
    el.append(art,node("strong",null,p.name),node("span","favor-description",p.text));
    for (const link of linksFor(id)) {
      const bonus = node("span","favor-bonus");
      bonus.append(node("b",null,link.name + "  +  "),link.text);
      el.append(bonus);
    }
    const action = node("span","favor-claim");
    action.append(node("kbd",null,String(i+1)), "Take this favor");
    el.append(action);
    return el;
  }
  function book() {
    const body = node("div","favor-book");
    body.tabIndex = 0;
    if (view === "pairs") {
      for (const l of F.links) {
        const row = node("article","favor-pair");
        for (const id of l.pair) row.append(portrait(F.powers[id].patron));
        const info = node("div");
        const names = node("div","pair-names");
        l.pair.forEach((id,i) => {
          if (i) names.append(" + ");
          names.append(node("span",run.favors.includes(id) ? "owned" : "",F.powers[id].name));
        });
        info.append(node("strong",null,l.name),names,node("p",null,l.text));
        row.append(info);
        if (l.pair.every(id => run.favors.includes(id))) row.append(node("mark",null,"Active"));
        body.append(row);
      }
    } else {
      const owned = view === "held";
      const list = owned ? run.favors.map(id => F.powers[id]) : Object.values(F.powers);
      if (!list.length) body.append(node("p","favor-empty",riot ? "No favors equipped for this attempt." : "Win a career bout to claim your first favor."));
      for (const p of list) {
        const row = node("article");
        row.dataset.rank = p.rank;
        const info = node("div");
        const caption = node("div","favor-byline",F.patrons[p.patron]);
        caption.append(rank(p));
        info.append(caption,node("strong",null,p.name),node("p",null,p.text));
        row.append(portrait(p.patron),info);
        if (run.favors.includes(p.id)) row.append(node("mark",null,"Held"));
        body.append(row);
      }
    }
    return body;
  }
  function show(page) {
    view = page;
    dialog.dataset.view = page;
    const draft = page === "offer";
    const heading = node("h2");
    heading.id = "favor-heading";
    heading.append("Favors ",node("em",null,"of Rome"));
    const head = node("header");
    const intro = draft ? (run.wins ? "Victory   /   Choose one" : "Freedom   /   Choose one") :
      riot ? "Riot Run   /   This attempt" : "Career   /   " + run.name;
    head.append(node("div","favor-eyebrow",intro),heading);
    // Don't autofocus the first card. A held verdict-skip key must not pick it.
    heading.tabIndex = -1;
    heading.autofocus = true;
    dialog.replaceChildren(head);
    const nav = node("nav");
    nav.setAttribute("aria-label","Favor collection");
    const tabs = [["held","My favors · " + run.favors.length],["all","All " + Object.keys(F.powers).length],["pairs","Pairs · " + F.links.length]];
    for (const [id,label] of tabs) {
      const btn = button("favor-tab",label,() => show(id));
      btn.setAttribute("aria-pressed",String(view === id));
      nav.append(btn);
    }
    if (draft) {
      head.append(node("p",null,"Keep each favor until this gladiator dies or retires."));
      const cards = node("div","favor-cards");
      cards.append(...run.favorOffer.map(card));
      dialog.append(cards,nav);
    } else {
      head.append(node("p",null,(riot ? "These favors last for this attempt. " : "Win career bouts to choose another favor. ") +
        "Pairs activate when you hold both favors."));
      nav.append(button("favor-back",choose ? "Back to choices" : "Close",back));
      dialog.append(nav,book());
    }
    if (!dialog.open) dialog.showModal();
    if (draft) heading.focus();
    else nav.querySelector('[aria-pressed="true"]').focus();
  }
  function open(career, commit, inRiot = false) {
    riot = inRiot;
    run = career;
    choose = commit;
    show(choose ? "offer" : run.favors.length ? "held" : "all");
  }
  function close() {
    if (dialog.open) dialog.close();
    dialog.replaceChildren();
    run = choose = view = null;
  }
  function back() {
    if (choose) {
      if (view !== "offer") show("offer");
    } else close();
  }
  dialog.addEventListener("cancel", e => { e.preventDefault(); back(); });
  dialog.addEventListener("keydown", e => {
    e.stopPropagation();
    // Repeated Escape can issue a non-cancelable native close. Handle it
    // before the browser dismisses an outstanding victory reward.
    if (e.key === "Escape") {
      e.preventDefault();
      if (!e.repeat) back();
      return;
    }
    if (e.repeat && ["Space","Enter"].includes(e.code)) e.preventDefault();
    if (view !== "offer" || e.repeat || e.ctrlKey || e.altKey || e.metaKey) return;
    if (/^[1-3]$/.test(e.key)) {
      e.preventDefault();
      pick(run.favorOffer[Number(e.key)-1]);
    }
  });
  window.GS_FAVORS_UI = { open, close, isOpen: () => dialog.open };
})();
