/* Test bot: ?bot=N plays the correct answers until step N, so the lab can be checked without clicking. */
(function () {
  const q = new URLSearchParams(location.search); if (!q.has('bot')) return;
  const stopAt = +q.get('bot'), sleep = async ms => { window.LAB.simulate(ms); await new Promise(r => setTimeout(r, 10)); };
  window.BOTSLEEP = sleep;
  window.BOTLOG = [];
  setInterval(async () => {
    const lab = window.LAB; if (lab && lab.i >= lab.steps.length && lab.steps.length && !lab._tail) { lab._tail = 1; lab.simulate(8000); return; }
    if (lab && lab.cur && lab.cur._auto) lab.simulate(1500);
    if (!lab || !lab.cur || lab.locked || lab.i >= stopAt) return;
    const s = lab.cur; if (s._bot) return; s._bot = true; BOTLOG.push('step ' + lab.i + ' ' + s.type);
    await sleep(1600);
    if (s.type === 'info') document.querySelector('#opts button').click();
    else if (s.type === 'choice') {
      const bad = s.options.findIndex(o => !o.ok); if (q.has('wrong') && bad >= 0) { document.querySelectorAll('#opts button')[bad].click(); await sleep(400); }
      document.querySelectorAll('#opts button')[s.options.findIndex(o => o.ok)].click();
    }
    else if (s.type === 'pick') lab.onPick(Object.keys(s.targets)[0]);
    else if (s.type === 'gauge') {
      const btn = document.querySelector('#gbtn'); btn.click();
      for (let k = 0; k < 400; k++) { await sleep(50); const v = parseFloat(document.querySelector('#gval').textContent); if (v >= s.lo && v <= s.hi) { btn.click(); await sleep(300); if (btn.disabled || lab.cur !== s) break; btn.click(); } }
    }
    else if (s.type === 'custom' && s.bot) await s.bot(lab);
    else if (s.type === 'custom') s._auto = true;
  }, 300);
})();
