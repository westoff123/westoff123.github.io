// A round number gives both screens the same punchline, even after a reload.
export function comment({game,winner,round,score,values=[],returns,phase,bait}) {
  const draw=winner===-1;
  const best=values[winner],other=values[1-winner];
  const close=best>=0 && other>=0 && !draw && Math.abs(best-other);
  const pick=(...lines)=>lines[(round-1)%lines.length];
  if(bait==="goose") return "That was a goose. It works here now.";
  if(bait==="goldfish") return "The goldfish got you. It’s already forgotten.";
  if(phase==="result") {
    if(score.includes(0)) return pick("The zero is egg-shaped. Breakfast is served.",
      "One of you was playing on airplane mode, emotionally.",
      "We checked. The other score button does work.");
    if(score.includes(2)) return pick("Best friends again in five minutes.",
      "Please unclench your jaw. The match is over.",
      "Nobody breathe on the replay.");
    return pick("The winner gets to explain why this counts as a sport.",
      "The trophy is dishwasher safe. Your phone is not.",
      "Enjoy the crown. It’s due back by Tuesday.");
  }
  if(game==="dash" && draw && values[0]===0) return pick(
    "The duck just beat both of you.", "Two runners. One duck. The duck advances.",
    "The duck has asked for tougher opponents.");
  if(game==="flash" && values.every(v=>v===-1) && values.length===2)
    return pick("The light would like to see you both after class.", "Two thumbs. No witnesses.");
  if(game==="aim" && draw && values[0]===0) return "Two perfectly clean faces. What a waste of pie.";
  if(draw) return pick("Please stop sharing a brain cell.", "Are you two wearing the same pants?",
    "We checked the photo finish. It’s a selfie.", "You’re going to have to split the sticker.");
  if(game==="puck") {
    if(returns>=6) return "After "+returns+" returns, the puck is looking for a desk job.";
    if(returns===0) return pick("The replay is just a photo.", "That puck has never felt so welcome.",
      "Someone left the little gate open.");
    return pick("The puck needs a minute.", "That puck just saw its whole life flash by.",
      "Please return the puck to its emotional support coaster.");
  }
  if(game==="aim") {
    if(best===100) return "Direct hit. That nose is 90% custard.";
    if(best<60) return pick("The wall behind you is delicious.", "Great day to be a face.");
    if(close && close<=3) return "That came down to a single sprinkle.";
    return pick("You’ve got a little something. Everywhere.", "Dessert has been delivered.",
      "That’s going to be in the eyebrows for days.");
  }
  if(game==="flash") {
    if(close && close<=25) return "You lost more time reading this than playing.";
    if(Number.isFinite(best) && best<150) return "Please show us your thumb’s search history.";
    return pick("Someone’s thumb was still buffering.", "One thumb is demanding a recount.",
      "That was faster than hitting Skip Ad.");
  }
  if(game==="dash") {
    if(other===0 && best>0) return "One of you owes that duck an apology.";
    if(best===15) return "All 15 cleared. Somebody go back for the shoe.";
    return pick("A proud day for competitive laundry.", "Somewhere, a sneaker is still airborne.",
      "The shoe went farther than either runner.");
  }
  if(close && close<80) return "The judge had to put on a second pair of glasses.";
  if(game==="echo") return pick("That’ll be stuck in your head until Thursday.",
    "The frog has agreed to do an encore.", "Four animals. One very confused neighbor.");
  return pick("The stars are asking for a union.", "Someone’s thumb needs a tiny ice bath.",
    "The bombs are upset you came so close.");
}
