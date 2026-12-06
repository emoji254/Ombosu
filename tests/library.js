/* Nyaega exercise library test. Run it like smoke.js: open the app from localhost, open the browser console, paste this
   whole file and press Enter (or run all the tests with tests/run.js). It puts the library and the page's tab choice back
   as they were afterwards.
   Covers the Exercise library screen: the three equipment tabs list every movement once, groups by main muscle that
   fold (no counts), the count in the header, every row with Edit and Archive, search by name, category and equipment
   (across all three tabs), Add, Edit and a row opening their pages, Archive asking first (Cancel keeps it), Archive and
   Restore, and Show / Hide archived. */
(async () => {
  const results = [], ok = (name, pass, info) => results.push({ check: name, result: pass ? 'PASS' : 'FAIL', info: info === undefined ? '' : String(info) });
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const original = S.exercises.slice(), main = () => document.getElementById('main');
  const VIEW_KEY = 'nyaega:exView', savedView = localStorage.getItem(VIEW_KEY);
  const rows = () => main().querySelectorAll('[data-exrow]');
  const search = async q => { const box = document.getElementById('search_exercises'); box.value = q; box.dispatchEvent(new Event('input', { bubbles: true })); await wait(400); };
  const dlg = () => document.getElementById('dlg'), dlgButton = label => [...document.querySelectorAll('#dlg[open] #dlgFoot button')].find(b => b.textContent === label);
  const show = async (side, by = 'muscle') => { localStorage.setItem(VIEW_KEY, JSON.stringify({ side, by })); S.sel = {}; S.view = 'exercises'; S.search.exercises = ''; render(); await wait(100); };
  // What a search should find: every word in the name, category, equipment, main-muscle group or kind of equipment.
  const finds = q => activeExercises().filter(e => exSearchTest(q)([e.name, e.category, e.equipment, TS.groupOf(e), exSideName(TS.sideOf(e))].join(' '))).length;
  try {
    ok('app is ready', S.bootState === 'ready', S.bootState);
    const active = activeExercises();
    let listed = 0; const perTab = [];
    for (const [side] of TS.SIDES) {
      await show(side);
      const want = active.filter(e => TS.sideOf(e) === side).length;
      perTab.push(side + ' ' + rows().length + '/' + want); listed += rows().length;
      if (rows().length !== want) break;
    }
    ok('the three equipment tabs list every active movement once', listed === active.length, perTab.join(', ') + ' (' + active.length + ' in all)');

    await show('free');
    ok('the header shows the exercise count', main().querySelector('.ex-head').textContent.includes(active.length + ' exercises'));
    const groups = [...main().querySelectorAll('details.ex-group')];
    const want = [...new Set(active.filter(e => TS.sideOf(e) === 'free').map(e => TS.groupOf(e) || 'Not sorted'))];
    const heads = groups.map(d => d.querySelector('summary h3').textContent.trim());
    ok('one group per main muscle, with no count next to it', heads.length === want.length && heads.every(h => want.includes(h)) && heads.every(h => !/\d/.test(h)), heads.join(', '));
    ok('groups start folded and each has its picture', groups.every(d => !d.open && d.querySelector('summary .ex-gimg img')));
    groups[0].querySelector('summary').click(); await wait(50);
    ok('a group opens when tapped', groups[0].open);
    ok('every row has its Edit and Archive buttons', [...rows()].every(r => r.querySelector('[data-exedit]') && r.querySelector('[data-exarchive]')));

    await search('curl');
    ok('search by name (all three tabs)', rows().length === finds('curl') && rows().length > 0, finds('curl') + ' match');
    ok('a search opens the groups it finds', [...main().querySelectorAll('details.ex-group')].every(d => d.open));
    await search('core');
    ok('search by category', rows().length === finds('core') && rows().length > 0, finds('core') + ' match');
    await search('kettlebell');
    ok('search by equipment', rows().length === finds('kettlebell') && rows().length > 0, finds('kettlebell') + ' match');
    await search('zzz-nothing');
    ok('no match says so', !rows().length && /Nothing matches/.test(main().textContent));
    await search('');

    document.getElementById('newEx').click(); await wait(150);
    ok('Add exercise opens the Add exercise page', S.sel.exPage === 'add' && !!document.getElementById('exForm') && /Add exercise/.test(main().querySelector('.ex-page-head h2').textContent));
    main().querySelector('[data-exback]').click(); await wait(150);
    ok('Back returns to the library', !S.sel.exPage && !!main().querySelector('.ex-home'));
    const first = rows()[0], firstId = first.dataset.exrow.slice(2), firstEx = S.exercises.find(e => e.id === firstId);
    first.querySelector('[data-exedit]').click(); await wait(150);
    ok('Edit opens the edit page for that movement', S.sel.exPage === 'e:' + firstId && document.getElementById('exName').value === firstEx.name);
    main().querySelector('[data-exback]').click(); await wait(150);
    rows()[0].click(); await wait(150);
    ok('tapping a row opens its details', S.sel.exPage === 'd:' + firstId && main().querySelector('.ex-hero h2').textContent === firstEx.name);
    main().querySelector('[data-exback]').click(); await wait(150);

    // Archive asks first; Cancel keeps it; Archive archives it; Restore brings it back.
    const arch = () => main().querySelector(`[data-exarchive="${firstId}"]`);
    arch().click(); await wait(150);
    ok('Archive asks first', dlg().open && /^Archive /.test(document.querySelector('#dlgBody h2, #dlg h2').textContent));
    dlgButton('Cancel').click(); await wait(150);
    ok('Cancel keeps the movement', !S.exercises.find(e => e.id === firstId).archived && !!arch());
    arch().click(); await wait(150); dlgButton('Archive').click(); await wait(400);
    ok('Archive archives it and takes it off the list', !!S.exercises.find(e => e.id === firstId).archived && !arch());
    const toggle = document.getElementById('toggleArchivedExercises');
    ok('archived movements are hidden behind "Show archived"', !!toggle && /Show archived/.test(toggle.textContent) && !main().querySelector(`[data-restoreex="${firstId}"]`));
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
    if (savedView === null) localStorage.removeItem(VIEW_KEY); else localStorage.setItem(VIEW_KEY, savedView);
    S.search.exercises = ''; S.sel = {}; S.view = 'dashboard'; S.sub = 'today'; render();
    ok('the library is back as it was', S.exercises.length === original.length && S.exercises.every((e, i) => e === original[i]));
  } catch (e) { ok('clean-up', false, e && e.message); }
  console.table(results);
  const failed = results.filter(r => r.result === 'FAIL').length;
  console.log(failed ? failed + ' check(s) FAILED' : 'All ' + results.length + ' checks passed');
  return { total: results.length, failed, results };
})();
