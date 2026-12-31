// In-memory adapter for the small subset of the D1 API used by Odd Duck.
// Use a fresh store per test. Nothing here accesses deployed rooms.
const {DatabaseSync}=require("node:sqlite");
const {readFileSync}=require("node:fs");
const path=require("node:path");

const website="https://westoff123.github.io";
async function roomStore(t) {
  const worker=(await import("../odd-duck/service/worker.mjs")).default;
  const db=new DatabaseSync(":memory:");
  db.exec(readFileSync(path.join(__dirname,"../odd-duck/service/drizzle/0000_rooms.sql"),"utf8"));
  t.after(()=>db.close());
  const DB={
    prepare(query) {
      const q=db.prepare(query);
      return {bind(...args) {
        return {async first(){return q.get(...args)},async run(){return {meta:q.run(...args)}}};
      }};
    }
  };
  return {
    db,DB,
    send(data,origin=website,path="/api/room") {
      return worker.fetch(new Request("https://rooms.test"+path,{
        method:"POST",headers:{Origin:origin},body:JSON.stringify(data)
      }),{DB});
    }
  };
}
module.exports={roomStore,website};
