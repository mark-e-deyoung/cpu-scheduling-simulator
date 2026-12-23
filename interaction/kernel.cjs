const fs=require('node:fs'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const base=fs.readFileSync('index.html','utf8'),r4=fs.readFileSync('interaction/index.html','utf8');
const k=base.slice(base.indexOf('  function simulate('),base.indexOf('  function colorFor'));
assert.ok(r4.includes(k));console.log('PASS byte-identical R3 kernel',crypto.createHash('sha256').update(k).digest('hex'));
