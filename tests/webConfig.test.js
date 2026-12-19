import test from 'node:test';
import assert from 'node:assert/strict';
import {resolveApiOrigin,allowedPage,previewEnabled} from '../src/webConfig.js';
test('website uses its HTTPS origin by default and permits local development proxy',()=>{
  assert.equal(resolveApiOrigin('', 'https://factory.example'), 'https://factory.example');
  assert.equal(resolveApiOrigin('', 'http://127.0.0.1:5173'), 'http://127.0.0.1:5173');
  assert.equal(resolveApiOrigin('https://api.example/', 'https://factory.example'), 'https://api.example');
});
test('rejects insecure nonlocal origins, credentials, paths and mixed content',()=>{
  for(const url of ['http://remote.example','https://user:secret@api.example','https://api.example/token','https://api.example?q=1','http://localhost:8001','file:///tmp/x'])assert.equal(resolveApiOrigin(url,'https://factory.example'),'');
  assert.equal(resolveApiOrigin('https://api.example','http://factory.example'),'');
});
test('only admins can navigate to registration and account management',()=>{
  for(const page of ['registry','users']) {
    assert.equal(allowedPage(page,'operator'),'dashboard');
    assert.equal(allowedPage(page,'admin'),page);
  }
  assert.equal(allowedPage('reports','operator'),'reports');
  assert.equal(allowedPage('bad','admin'),'dashboard');
});

test('temporary UI preview opens by default and can be turned off',()=>{
  assert.equal(previewEnabled(undefined),true);
  assert.equal(previewEnabled('true'),true);
  assert.equal(previewEnabled('false'),false);
  assert.equal(previewEnabled('invalid'),false);
});
