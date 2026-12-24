// View > Symbol Style: the menu offers US Style (zigzag) and IEC Style (rectangle) for resistors and potentiometers,
// one of them is always checked, and running the command switches what the symbol layer draws.
// Run: node --test ui/tests/symbol-style.test.mjs
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { loadCommandTable, textOf } from './command-table.mjs';

const { K, load, close } = await loadCommandTable();
after(close);
const U = await load('/src/state/ui.ts');
const S = await load('/src/editor/symbols/index.ts');
const TILES = await load('/src/panels/library/symbols.tsx');
const MB = await load('/src/shell/MenuBar.tsx');

test('View > Symbol Style has exactly the US Style and IEC Style options, mutually exclusive', () => {
  const us = K.getCommand('view.symStyle.us'), iec = K.getCommand('view.symStyle.iec');
  assert.ok(us && iec, 'both options are registered');
  assert.equal(us.menuPath, 'View/Symbol Style/US Style');
  assert.equal(iec.menuPath, 'View/Symbol Style/IEC Style');
  const sub = K.menuCommands('View').filter(c => c.menuPath?.startsWith('View/Symbol Style/'));
  assert.equal(sub.length, 2, 'the submenu has two options');
  assert.deepEqual(sub.map(c => c.menuPath.split('/')[2]), ['US Style', 'IEC Style']);
  for (const style of ['US', 'IEC']) {
    K.runCommand(`view.symStyle.${style.toLowerCase()}`);
    assert.equal(U.symbolStyle.value, style);
    assert.equal(us.checked(), style === 'US');
    assert.equal(iec.checked(), style === 'IEC');
  }
});

test('the View menu shows the Symbol Style fly-out with the two options and their checkmarks', () => {
  const tree = MB.MenuItems({ cmds: K.menuCommands('View'), onDone: () => {} });
  const subs = [];
  const walk = v => {
    if (!v || typeof v !== 'object') return;
    if (Array.isArray(v)) return v.forEach(walk);
    if (typeof v.type === 'function' && v.type.name === 'SubMenu') subs.push(v);
    if (v.props) walk(v.props.children);
  };
  walk(tree);
  const sub = subs.find(s => s.props.label === 'Symbol Style');
  assert.ok(sub, 'View > Symbol Style fly-out exists');
  const names = sub.props.kids.map(k => k.menuPath.split('/')[2]);
  assert.deepEqual(names, ['US Style', 'IEC Style']);
  const row = k => sub.props.item(k, k.menuPath.split('/')[2]);
  const check = k => textOf(row(k).props.children)[0];
  for (const style of ['US', 'IEC']) {
    K.runCommand(`view.symStyle.${style.toLowerCase()}`);
    assert.equal(check(K.getCommand('view.symStyle.us')), style === 'US' ? '✓' : '');
    assert.equal(check(K.getCommand('view.symStyle.iec')), style === 'IEC' ? '✓' : '');
  }
});

test('switching the style redraws every resistor and potentiometer drawing and tile', () => {
  try {
    K.runCommand('view.symStyle.us');
    assert.equal(S.iecStyle(), false);
    assert.equal(S.symbolSvg('res').includes('h32v10h-32Z'), false);
    assert.equal(S.symbolSvg('pot').includes('h32v10h-32Z'), false);
    assert.match(TILES.SYM.res, /^<path d="M2 16 L10 16 L12 11 L16 21 L20 11/);
    assert.match(TILES.SYM.pot, /^<path d="M2 20 L10 20 L12 15 L16 25 L20 15/);

    K.runCommand('view.symStyle.iec');
    assert.equal(S.iecStyle(), true);
    assert.match(S.symbolSvg('res'), /h32v10h-32Z/);
    assert.match(S.symbolSvg('pot'), /h32v10h-32Z/);
    assert.match(TILES.SYM.res, /^<path d="M2 16 L12 16 M12 11 L34 11 L34 21 L12 21 Z/);
    assert.match(TILES.SYM.pot, /^<path d="M2 20 L12 20 M12 15 L34 15 L34 25 L12 25 Z/);
    // the library tile must contain a drawable <path>, not raw path data text
    for (const name of ['res', 'pot']) {
      const sym = TILES.Sym({ name });
      assert.match(sym.props.dangerouslySetInnerHTML.__html, /^<path d="[^"]+"\/>$/, `${name} tile has a <path> element`);
    }
  } finally { U.pickSymbolStyle('IEC'); }
});
