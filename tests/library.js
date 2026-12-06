/* Nyaega exercise library test. Run it like smoke.js: open the app from localhost, open the browser console, paste this
   whole file and press Enter (or run all the tests with tests/run.js). It puts the library back as it was afterwards.
   Covers the Exercise library screen: the three equipment tabs listing every exercise once, in folded groups (by main
   muscle or category) with Edit and Archive on each row, search across all three, Add, details and Edit pages,
   Archive asking first (Cancel keeps it), Archive and Restore, and Show / Hide archived. */
(async () => {
  const results = [], ok = (name, pass, info) => results.push({ check: name, result: pass ? 'PASS' : 'FAIL', info: info === undefined ? '' : String(info) });
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const original = S.exercises.slice(), main = () => document.getElementById('main');
  const search = async q => { const box = document.getElementById('search_exercises'); box.value = q; box.dispatchEvent(new Event('input', { bubbles: true })); await wait(400); };
  const dlg = () => document.getElementById('dlg'), dlgButton = label => [...document.querySelectorAll('#dlg[open] #dlgFoot button')].find(b => b.textContent === label);
  try {
    ok('app is ready', S.bootState === 'ready', S.bootState);
    const go = async () => { S.sel = { exOpen: {} }; S.view = 'exercises'; render(); await wait(100); };
    S.search.exercises = ''; await go();
    const active = activeExercises(), rowsIn = () => [...main().querySelectorAll('.ex-group [data-exrow]')];
    ok('the title shows the exercise count', main().querySelector('.ex-head-sub').textContent.startsWith(active.length + ' exercises'), main().querySelector('.ex-head-sub').textContent);
    ok('one tab per kind of equipment', main().querySelectorAll('[data-exside]').length === TS.SIDES.length);

    // Every active exercise is listed once, under the tab for its equipment, in a group with a heading.
    const seen = [];
    for (const [side] of TS.SIDES) {
      setExView({ side, by: 'muscle' }); await go();
      rowsIn().forEach(r => seen.push(r.dataset.exrow.slice(2)));
      ok(`${exSideName(side)}: every group has a heading and its rows have Edit and Archive`, [...main().querySelectorAll('details[data-exgroup]')].every(d => {
        const n = d.querySelectorAll('[data-exrow]').length;
        return d.querySelector('summary h3').textContent.trim() === d.dataset.exgroup && n > 0 && d.querySelectorAll('[data-exedit]').length === n && d.querySelectorAll('[data-exarchive]').length === n;
      }));
    }
    ok('every active exercise is listed once across the three tabs', seen.length === active.length && new Set(seen).size === active.length, seen.length + ' of ' + active.length);
    setExView({ side: 'free', by: 'category' }); await go();
    ok('browsing by category groups the same exercises', rowsIn().length === active.filter(e => TS.sideOf(e) === 'free').length && [...main().querySelectorAll('details[data-exgroup]')].some(d => EX_CAT_ORDER.includes(d.dataset.exgroup)));
    setExView({ side: 'free', by: 'muscle' }); await go();
    const g = main().querySelector('details[data-exgroup]');
    ok('groups start folded and open on a tap', !g.open && (g.querySelector('summary').click(), await wait(50), g.open));

    // Search looks through all three kinds of equipment: every word typed must appear.
    const expect = q => { const t = exSearchTest(q); return active.filter(e => t([e.name, e.category, e.equipment, TS.groupOf(e), exSideName(TS.sideOf(e))].join(' '))).length; };
    for (const q of ['curl', 'kettlebell', 'db bench']) {
      await search(q);
      ok(`search "${q}" finds every match, folded groups opened`, rowsIn().length === expect(q) && expect(q) > 0 && [...main().querySelectorAll('details[data-exgroup]')].every(d => d.open), rowsIn().length + ' of ' + expect(q));
    }
    await search('zzz-nothing');
    ok('no match says so', /Nothing matches/.test(main().textContent));
    await search('');

    document.getElementById('newEx').click(); await wait(150);
    ok('Add exercise opens the exercise form', S.sel.exPage === 'add' && !!main().querySelector('form'));
    openExercisePage(''); await wait(100);
    const firstRow = rowsIn()[0], firstId = firstRow.dataset.exrow.slice(2), firstEx = S.exercises.find(e => e.id === firstId);
    firstRow.click(); await wait(150);
    ok('a row opens that exercise\'s details', S.sel.exPage === 'd:' + firstId && main().textContent.includes(firstEx.name));
    openExercisePage(''); await wait(100);
    main().querySelector(`[data-exedit="${firstId}"]`).click(); await wait(150);
    ok('Edit opens the form for that exercise', S.sel.exPage === 'e:' + firstId && !!main().querySelector('form'));
    openExercisePage(''); await wait(100);

    // Archive asks first; Cancel keeps it; Archive archives it; Restore brings it back.
    const arch = () => main().querySelector(`[data-exarchive="${firstId}"]`);
    arch().click(); await wait(150);
    ok('Archive asks first', dlg().open && /^Archive /.test(document.querySelector('#dlgBody h2').textContent));
    dlgButton('Cancel').click(); await wait(150);
    ok('Cancel keeps the exercise', !S.exercises.find(e => e.id === firstId).archived && !!arch());
    arch().click(); await wait(150); dlgButton('Archive').click(); await wait(400);
    ok('Archive archives it and takes it off the list', !!S.exercises.find(e => e.id === firstId).archived && !arch());
    const toggle = document.getElementById('toggleArchivedExercises');
    ok('archived exercises are hidden behind "Show archived"', !!toggle && /Show archived/.test(toggle.textContent) && !main().querySelector(`[data-restoreex="${firstId}"]`));
    toggle.click(); await wait(150);
    const restore = main().querySelector(`[data-restoreex="${firstId}"]`);
    ok('Show archived lists it with Restore', !!restore);
    restore.click(); await wait(400);
    ok('Restore brings it back to the list', !S.exercises.find(e => e.id === firstId).archived && !!arch());
  } catch (e) {
    ok('test ran without an exception', false, e && e.message);
  }
  try {
    if (dlg().open) dlg().close();
    if (!(await saveExerciseList(original))) throw new Error('could not put the library back');
    S.search.exercises = ''; S.sel = {}; setExView({ side: 'free', by: 'muscle' }); S.view = 'dashboard'; S.sub = 'today'; render();
    ok('the library is back as it was', S.exercises.length === original.length && S.exercises.every((e, i) => e === original[i]));
  } catch (e) { ok('clean-up', false, e && e.message); }
  console.table(results);
  const failed = results.filter(r => r.result === 'FAIL').length;
  console.log(failed ? failed + ' check(s) FAILED' : 'All ' + results.length + ' checks passed');
  return { total: results.length, failed, results };
})();
