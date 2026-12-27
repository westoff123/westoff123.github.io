// Print a standalone Worker module for the rooms Site. The game shares
// one implementation of dealing, turns, voting and scoring across both modes.
import {readFile} from "node:fs/promises";

for (const file of ["../words.mjs","../game.mjs","worker.mjs"]) {
  const text=await readFile(new URL(file,import.meta.url),"utf8");
  console.log(text.replace(/^import .*;$/gm,"").replace(/^export (?!default)/gm,""));
}
