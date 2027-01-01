import {createPuck} from "./puck.mjs?v=ice";

// Both phones paint the entire rink. A shot is expressed in the receiver's
// coordinates and only that phone can resolve a save, bank or goal.
export function createRelay({me,send,...options}) {
  let turn=-1;
  const rink=createPuck({...options,me,
    pass(x,vx) {
      const played=turn++;
      send({turn:played,x:360-x,vx:-vx});
    },
    point(){send({turn,miss:true});}
  });

  function receive(shot) {
    if (!shot || !Number.isSafeInteger(shot.turn) || shot.turn<=turn ||
        ![0,1].includes(shot.player) || !Number.isFinite(shot.x) || !Number.isFinite(shot.vx)) return;
    turn=shot.turn;
    const incoming=shot.player===me;
    rink.launch(turn,incoming?1:0,incoming?shot.x:360-shot.x,incoming?shot.vx:-shot.vx);
  }

  // Regardless of seat color, the local player faces up the ice.
  const control=action=>(i,x)=>{if(i===me) action(1,x);};
  return {receive,tick:rink.tick,draw:rink.draw,down:control(rink.down),
    move:control(rink.move),up:rink.up,key:control(rink.key)};
}
