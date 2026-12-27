/** A stable slight rotation for a card, from a hash of its id: between -0.5 and 0.5 degrees. */
export function cardRotation(id: string): number {
  let hash = 0;
  for (let i = 0; i < id.length; i++) {
    hash = (hash * 31 + id.charCodeAt(i)) >>> 0;
  }
  const unit = (hash % 1000) / 999; // 0..1
  return Math.round((unit - 0.5) * 100) / 100;
}
