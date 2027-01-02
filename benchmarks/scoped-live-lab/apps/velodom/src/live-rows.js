// App-owned model: immutable membership, identity-preserved mutable row views.
// Only an explicit, single query value opts into the adaptive arm.
export function modeForQuery(mode) {
  if(mode==="snapshot" || mode==="adaptive") return mode;
  return "delta";
}
export const emptyLive = () => ({rows:[],total:0,revision:0});
export function scopeForHash(hash) {
  switch(hash) {
    case "":
    case "#":
    case "#catalog": return "catalog-home";
    case "#office": return "catalog-office";
    case "#all": return "catalog";
    case "#detail": return "detail-1";
    default: return "inactive";
  }
}
function copyAuthoritative(row, source) {
  row.name = source.name;
  row.category = source.category;
  row.price = source.price;
  row.stock = source.stock;
  row.rating = source.rating;
  row.description = source.description ?? "";
}
export function applyChange(current,change,drafts) {
  if (change.type === "delta" && change.baseRevision !== current.revision) throw new Error("Wrong live base");
  const existing = new Map(current.rows.map(row=>[row.id,row]));
  const incoming = change.type==="snapshot" ? change.items : change.upserts;
  const incomingById = new Map(incoming.map(row=>[row.id,row]));
  if (incomingById.size !== incoming.length) throw new Error("Duplicate live row");
  const next = change.type==="snapshot" ? new Map() : new Map(existing);
  for (const id of change.removals ?? []) next.delete(id);
  // Verify exact membership/order before touching retained row objects.
  for (const row of incoming) next.set(row.id, existing.get(row.id) ?? {id:row.id,draft:drafts.get(row.id)??""});
  const ids = [...next.keys()].sort((a,b)=>a-b);
  if (change.order && (change.order.length!==ids.length || ids.some((id,i)=>id!==change.order[i]))) throw new Error("Wrong live order");
  for (const [id,source] of incomingById) copyAuthoritative(next.get(id),source);
  return {rows:ids.map(id=>next.get(id)),total:change.total,revision:change.revision};
}
