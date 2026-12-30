import { test } from 'node:test';
import assert from 'node:assert/strict';
import { monthlyHeading, identifiedLineup } from './lib/monthly-games.mjs';
const games = ['Eins','Zwei','Drei'].map((title,i)=>({title,storeUrl:'https://store.playstation.com/de-de/product/TEST'+i}));
test('Headlines and platforms',()=>{
  assert.equal(monthlyHeading('S.T.A.L.K.E.R. 2: Mods ab sofort auf PS5 installierbar'),null);
  assert.equal(monthlyHeading('A | PS5 und mehr'),null);
  assert.deepEqual(monthlyHeading('Eins | PS5, PS4'),{title:'Eins',platform:'PS5 · PS4'});
  assert.equal(monthlyHeading('Zwei – PS4/PS5').title,'Zwei');
});
test('Reject incomplete lists without modifying the previous issue',()=>{
  const original=structuredClone(games);
  assert.deepEqual(identifiedLineup([...games.slice(0,2),{title:'Neu'}],games),[]);
  assert.deepEqual(identifiedLineup([...games.slice(0,2),{title:'Neu',storeUrl:games[0].storeUrl}],games),[]);
  assert.deepEqual(identifiedLineup(games.map(({title})=>({title})),games),original);
  assert.deepEqual(games,original);
});
test('Only unique Essential identities may supply missing links',()=>{
  const catalog=games.map((g,i)=>({...g,id:'product:TEST'+i,services:['essential']}));
  const titles=games.map(g=>({title:g.title}));
  assert.deepEqual(identifiedLineup(titles,[],catalog),games);
  assert.deepEqual(identifiedLineup(titles,[],[...catalog,catalog[0]]),[]);
  assert.deepEqual(identifiedLineup(titles,[],catalog.map(g=>({...g,services:['extra']}))),[]);
  assert.deepEqual(identifiedLineup(titles,[],catalog.map(g=>({...g,id:'product:WRONG'}))),[]);
});
