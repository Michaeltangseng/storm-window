import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createPowerGrid } from '../src/power.js';

function street() {
  return createPowerGrid(
    [{x:0,z:0,zone:0,seed:.2},{x:4,z:0,zone:1,seed:.5},{x:10,z:0,zone:2,seed:.5}],
    [
      {house:0,seed:.15,floor:0},{house:0,seed:.55,floor:3},
      {house:1,seed:.3,floor:0},{house:2,seed:.4,floor:0},
    ],
  );
}
function advance(grid, from, to, x) {
  for(let t=from+.05;t<to;t+=.05)grid.update(t,x);
  grid.update(to,x);
}

test('the closest windows awaken first and distant streets stay dark',()=>{
  const grid=street();
  grid.strike({x:0,z:0},0);
  advance(grid,0,.75,0);
  assert.ok(grid.glow[0]>.55);
  assert.equal(grid.glow[1],0);
  assert.equal(grid.glow[2],0);
  advance(grid,.75,3.3,0);
  assert.ok(grid.glow[1]>.9 && grid.glow[2]>.9);
  assert.equal(grid.glow[3],0);
});

test('rooms stay lit after the storm departs, then fade at different times',()=>{
  const grid=street();
  grid.strike({x:0,z:0},0);
  advance(grid,0,5,0);
  advance(grid,5,7,12);
  assert.ok(grid.glow[0]>.95 && grid.glow[1]>.95);
  advance(grid,7,10,12);
  assert.ok(grid.glow[0]<.34 && grid.glow[1]>.91);
  advance(grid,10,23,12);
  assert.equal(grid.glow[0],0);
  assert.equal(grid.glow[1],0);
});

test('returning before the last light goes out can renew a street',()=>{
  const grid=street();
  grid.strike({x:0,z:0},0);
  advance(grid,0,4,0);
  advance(grid,4,9,12);
  const fading=grid.glow[0];
  assert.ok(fading>.005 && fading<.8);
  grid.strike({x:0,z:0},9);
  advance(grid,9,9.05,0);
  assert.ok(grid.glow[0]>fading && grid.glow[0]<.75);
  advance(grid,9.05,11,0);
  assert.ok(grid.glow[0]>.95);
});

test('a second strike can wake a street after every room goes dark',()=>{
  const grid=street();
  grid.strike({x:0,z:0},0);
  advance(grid,0,22,12);
  assert.equal(grid.glow[0],0);
  grid.strike({x:0,z:0},22);
  advance(grid,22,22.14,0);
  assert.equal(grid.glow[0],0);
  advance(grid,22.14,24.9,0);
  assert.ok(grid.glow[0]>.9);
  grid.reset(24.9);
  assert.ok(grid.glow.every(x=>x===0));
});

test('charged lightning reaches more than a tap while keeping the staggered wake',()=>{
  const brief=street(), sustained=street();
  brief.strike({x:0,z:0},0,.15);
  sustained.strike({x:0,z:0},0,1);
  advance(brief,0,4,0);
  advance(sustained,0,4,0);
  assert.ok(brief.glow[0]>.9 && sustained.glow[0]>.9);
  assert.equal(brief.glow[2],0);
  assert.ok(sustained.glow[2]>.95);
});
