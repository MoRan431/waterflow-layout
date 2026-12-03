import assert from "node:assert/strict";
import test from "node:test";
import { layoutCards, visibleCardsInRange } from "../src/components/FsVirtualWaterfall/layout.ts";

const item = (id, height) => ({ id, width: 100, height });
const items = [item("a", 200), item("b", 80), item("c", 60), item("d", 100)];
const ids = (cards) => cards.map(({ item }) => item.id);

test("places cards in the shortest column and excludes the trailing gap", () => {
  const { byColumn, height, shortest } = layoutCards(items, 100, 2, 10, new Map());
  assert.deepEqual(byColumn.map(ids), [["a"], ["b", "c", "d"]]);
  assert.deepEqual(byColumn[1].map(({ x, y, bottom }) => [x, y, bottom]), [
    [110, 0, 80], [110, 90, 150], [110, 160, 260],
  ]);
  assert.equal(height, 260);
  assert.equal(shortest, 200);
});

test("measured footer height changes placement and is specific to the assigned width", () => {
  const width = 100.25;
  const sizes = new Map([["b", { width, height: 230.625 }]]);
  const measured = layoutCards(items, width, 2, 10, sizes);
  assert.deepEqual(measured.byColumn.map(ids), [["a", "c"], ["b", "d"]]);
  assert.equal(measured.byColumn[1][1].y, 240.625);
  const resized = layoutCards(items, 100, 2, 10, sizes);
  assert.deepEqual(resized.byColumn.map(ids), [["a"], ["b", "c", "d"]]);
});

test("empty columns trigger more data and missing cover dimensions have a finite estimate", () => {
  const empty = layoutCards([], 100, 3, 10, new Map());
  assert.equal(empty.height, 0);
  assert.deepEqual(visibleCardsInRange(empty.byColumn, 0, 100), []);
  const partial = layoutCards([{ id: "a", width: 0, height: 200 }], 100, 3, 10, new Map());
  assert.equal(partial.height, 100);
  assert.equal(partial.shortest, 0);
});

test("a card touching a viewport edge is excluded and a tall card spanning it is included", () => {
  const { byColumn } = layoutCards(items, 100, 2, 10, new Map());
  assert.deepEqual(ids(visibleCardsInRange(byColumn, 80, 90)), ["a"]);
  assert.deepEqual(ids(visibleCardsInRange(byColumn, 95, 105)), ["a", "c"]);
  assert.deepEqual(ids(visibleCardsInRange(byColumn, 100, 100)), []);
  assert.deepEqual(ids(visibleCardsInRange(byColumn, 260, 360)), []);
});

test("indexed visibility matches a full scan for 10,000 records across responsive layouts", () => {
  const data = Array.from({ length: 10_000 }, (_, i) => item(i, 40 + (i * 71) % 550));
  for (const columns of [1, 2, 3, 6, 8]) {
    const { byColumn, height } = layoutCards(data, 150, columns, 15, new Map());
    const all = byColumn.flat().sort((a, b) => a.index - b.index);
    for (let step = 0; step <= 100; step++) {
      const top = Math.floor(height * step / 100);
      const bottom = top + 812;
      const expected = all.filter((card) => card.y < bottom && card.bottom > top);
      assert.deepEqual(ids(visibleCardsInRange(byColumn, top, bottom)), ids(expected));
    }
  }
});
