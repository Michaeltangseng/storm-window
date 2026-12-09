import { test } from 'node:test';
import assert from 'node:assert/strict';
import { chargeStep, createIdleLightning, createTramRoute, strikeEnergy, targetFor } from '../src/play.js';

test('a steady hold grows a strike and a moving cloud loses buildup',()=>{
  const brief=chargeStep(0,.4,true);
  const steady=chargeStep(brief,.95,true);
  assert.ok(strikeEnergy(steady)>strikeEnergy(brief));
  assert.ok(chargeStep(steady,.2,false)<steady);
  assert.equal(chargeStep(0,5,true),1);
  assert.equal(strikeEnergy(0,true),.15);
  assert.equal(strikeEnergy(0,false),0);
});

test('a strong strike can reach a roof that a small spark cannot',()=>{
  const left={tip:{x:0}}, right={tip:{x:6}};
  assert.equal(targetFor(2.75,.15,[left,right]),null);
  assert.equal(targetFor(2.75,1,[left,right]),left);
});

test('the tram waits at each dark gate and resumes when its next street wakes',()=>{
  const trip=createTramRoute();
  const step=(seconds,zones)=>{
    for(let i=0;i<seconds*60;i++)trip.update(1/60,zones);
  };
  step(2,[0,0,0]);
  assert.equal(trip.result.status,'waitStation');
  step(5,[.30,0,0]);
  assert.equal(trip.result.status,'waitMarket');
  step(7,[0,.28,0]);
  assert.equal(trip.result.status,'waitBridge');
  assert.equal(trip.result.arrived,false);
  step(7,[0,0,.32]);
  assert.equal(trip.result.status,'arrived');
  assert.equal(trip.result.moving,false);
  trip.reset();
  assert.equal(trip.result.status,'waitStation');
});


test('idle lightning waits, spaces out flashes, and gives charging priority',()=>{
  const samples=[0,.5,.25];
  const tick=createIdleLightning(()=>samples.shift());
  assert.equal(tick(0,true),false);
  assert.equal(tick(3.5,true),false);
  assert.equal(tick(3.6,true),true);
  assert.equal(tick(8,true),false);
  assert.equal(tick(10,false),false);
  assert.equal(tick(16,false),false);
  assert.equal(tick(17,true),false);
  assert.equal(tick(21.2,true),false);
  assert.equal(tick(21.5,true),true);
});
