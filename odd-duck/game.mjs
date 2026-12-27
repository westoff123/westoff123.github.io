import {allWords, decks, words} from "./words.mjs?v=recap";

export const limit = 12;
export const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ";
export const defaults = {deck:"mix", steal:false};
export const clueLimit = 40;

export class RuleError extends Error {
  constructor(message, status=409) {
    super(message);
    this.status=status;
  }
}
function check(ok,message,status) {
  if (!ok) throw new RuleError(message,status);
}

function pick(n) {
  return Math.floor(crypto.getRandomValues(new Uint32Array(1))[0] / 4294967296 * n);
}
export function roomCode() {
  return Array.from({length:5},()=>alphabet[pick(alphabet.length)]).join("");
}
function shuffled(items) {
  const copy=items.slice();
  for (let i=copy.length-1; i>0; i--) {
    const j=pick(i+1);
    [copy[i],copy[j]]=[copy[j],copy[i]];
  }
  return copy;
}

export function cleanName(name) {
  const text=typeof name==="string" ? name.normalize("NFC").replace(/[\p{Cc}\p{Cf}]/gu,"").trim().replace(/\s+/g," ") : "";
  check(text && [...text].length<=16, "Use a nickname with 1 to 16 characters.",400);
  return text;
}

function cleanClue(value="") {
  check(typeof value==="string","Enter a short clue or leave it blank.",400);
  const clue=value.normalize("NFC").replace(/\s+/gu," ").replace(/[\p{Cc}\p{Cf}]/gu,"").trim();
  check(clue.length<=clueLimit,`Use up to ${clueLimit} characters for your clue.`,400);
  return clue;
}

export function newGame() {
  return {host:null,sequence:0,players:[],options:{...defaults},round:0,
    phase:"lobby",used:[],first:null,scores:{}};
}
export function addPlayer(game,name) {
  check(game.phase==="lobby","That room is playing. Join when it returns to the lobby.");
  check(game.players.length<limit,"This room already has 12 ducks.");
  const safe=cleanName(name);
  check(!game.players.some(p=>p.name.toLowerCase()===safe.toLowerCase()),"That nickname is taken. Try another.");
  const id=String(++game.sequence);
  game.players.push({id,name:safe});
  game.scores[id]=0;
  game.host ||= id;
  return id;
}
function reset(game) {
  game.phase="lobby";
  delete game.play;
}

// Older rooms and pass-around tabs may still have a dealt word from the
// original packs. Keep their round intact until the next deal.
const retired={everyday:"Everyday things",chaos:"Pure chaos",drama:"Awkward moments"};
function category(game) {
  const id=game.play.deck ?? game.options.deck;
  return decks[id] ?? retired[id] ?? decks.mix;
}

function deal(game) {
  const ids=game.players.map(p=>p.id);
  check(ids.length>=3,"You need at least three players.");
  if (!Object.hasOwn(decks,game.options.deck)) game.options.deck="mix";
  const pool=words[game.options.deck] ?? allWords;
  const used=new Set(game.used);
  const available=pool.filter(w=>!used.has(w));
  if (!available.length) {
    const deck=new Set(pool);
    game.used=game.used.filter(w=>!deck.has(w));
    available.push(...pool);
  }
  const word=available[pick(available.length)];
  game.used.push(word);
  const deck=Object.keys(words).find(id=>words[id].includes(word));
  // Choose once per round, independently of the hidden role. Everyone
  // except the last starter has an equal chance, including the imposter.
  const eligible=ids.filter(id=>id!==game.first);
  game.first=eligible[pick(eligible.length)];
  const order=[game.first,...shuffled(ids.filter(id=>id!==game.first))];
  game.round++;
  game.phase="deal";
  game.play={deck,word,imposter:ids[pick(ids.length)],ready:[],order,turn:0,votes:{}};
}

function finish(game,escaped,reason) {
  const play=game.play;
  game.phase="result";
  play.reason=reason;
  play.escaped=escaped;
  play.gains={};
  for (const {id} of game.players) {
    const points=id===play.imposter ? (escaped ? 2 : 0) : (escaped ? 0 : 1);
    play.gains[id]=points;
    game.scores[id]+=points;
  }
}
function tally(game) {
  const play=game.play;
  const counts=Object.fromEntries(game.players.map(p=>[p.id,0]));
  for (const id of Object.values(play.votes)) counts[id]++;
  play.counts=counts;
  const high=Math.max(...Object.values(counts));
  const suspects=Object.keys(counts).filter(id=>counts[id]===high);
  if (suspects.length>1) return finish(game,true,"tie");
  if (suspects[0]!==play.imposter) return finish(game,true,"wrong");
  if (!game.options.steal) return finish(game,false,"caught");
  const deck=words[play.deck ?? game.options.deck] ?? allWords;
  const decoys=shuffled(deck.filter(w=>w!==play.word)).slice(0,5);
  play.choices=shuffled([...decoys,play.word]);
  game.phase="guess";
}

// This is the only state machine for both phone modes. The room service
// authenticates the acting seat before calling it and never sends game.play.
export function act(game,id,action) {
  const {type,target}=action;
  const host=id===game.host;
  const member=key=>game.players.some(p=>p.id===key);
  const {phase,play}=game;
  check(member(id),"Your seat is no longer in the room.",403);
  check(action.round===game.round && action.phase===phase,"The game moved on. Try again.");
  if (["settings","start","reset","remove"].includes(type)) check(host,"Only the host can do that.",403);
  switch (type) {
    case "settings":
      check(phase==="lobby","Choose settings in the lobby.");
      check(typeof action.deck==="string" && Object.hasOwn(decks,action.deck) &&
        typeof action.steal==="boolean","Check your game options.",400);
      game.options={deck:action.deck,steal:action.steal};
      return;
    case "start":
      check(phase==="lobby" || phase==="result","There’s already a round running.");
      deal(game);
      return;
    case "reset":
      reset(game);
      return;
    case "remove":
    case "leave": {
      const remove=type==="leave" ? id : target;
      check(member(remove) && (type==="leave" || remove!==id),"Choose another player.");
      game.players=game.players.filter(p=>p.id!==remove);
      delete game.scores[remove];
      if (remove===game.host) game.host=game.players[0]?.id || null;
      reset(game);
      return;
    }
    case "ready":
      check(phase==="deal","Cards have already been dealt.");
      if (!play.ready.includes(id)) play.ready.push(id);
      if (play.ready.length===game.players.length) game.phase="clue";
      return;
    case "next": {
      check(phase==="clue" && play.turn===action.turn,"The next speaker is already up.");
      const speaker=play.order[play.turn];
      check(id===speaker || host,"Wait for your turn.",403);
      const clue=cleanClue(action.clue);
      // Hosts may skip a turn, but only the speaker may supply its text.
      if (clue) {
        check(id===speaker,"Only the current speaker can enter a clue.",403);
        play.clues ??= {};
        play.clues[speaker]=clue;
      }
      if (++play.turn===game.players.length) game.phase="vote";
      return;
    }
    case "vote":
      check(phase==="vote" && member(target) && target!==id,"Choose another duck.");
      check(!play.votes[id],"Your vote is already in.");
      play.votes[id]=target;
      if (Object.keys(play.votes).length===game.players.length) tally(game);
      return;
    case "guess":
      check(phase==="guess" && play.imposter===id && play.choices.includes(target),"Only the imposter gets a guess.",403);
      play.guess=target;
      finish(game,target===play.word,target===play.word?"stolen":"missed");
      return;
    default: throw new RuleError("Unknown move.",400);
  }
}

export function card(game,id) {
  check(["deal","clue"].includes(game.phase) && game.players.some(p=>p.id===id),"That card is closed.");
  const hint=category(game);
  return id===game.play.imposter ? {imposter:true,category:hint} : {imposter:false,category:hint,word:game.play.word};
}

// Explicit projection. No other player's role, secret word, individual ballot,
// room credentials, unused words or upcoming order can leak in a poll.
export function view(game,id) {
  const {phase,play}=game;
  const {deck,steal}=game.options;
  const options={deck:Object.hasOwn(decks,deck)?deck:"mix",steal};
  const state={phase,me:id,host:game.host,round:game.round,options,players:game.players,scores:game.scores};
  if (play) state.category=category(game);
  if (phase==="deal") state.ready=play.ready;
  if (phase==="clue") Object.assign(state,{turn:play.turn,order:play.order});
  if (phase==="vote") Object.assign(state,{voted:!!play.votes[id],votes:Object.keys(play.votes).length});
  if (phase==="guess") {
    state.imposter=play.imposter;
    if (play.imposter===id) state.choices=play.choices;
  }
  if (phase==="result") {
    Object.assign(state,{word:play.word,imposter:play.imposter,
      counts:play.counts,gains:play.gains,escaped:play.escaped,reason:play.reason,guess:play.guess});
    if (play.clues) state.recap=play.order.map(id=>({id,clue:play.clues[id] ?? ""}));
  }
  return state;
}
