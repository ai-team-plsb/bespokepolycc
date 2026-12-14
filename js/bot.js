/* Test bot: ?bot=N plays the correct answers until step N, so the lab can be checked without clicking. */
(function () {
  const q = new URLSearchParams(location.search); if (!q.has('bot')) return;
  const stopAt = +q.get('bot'), sleep = async ms => { window.LAB.simulate(ms); await new Promise(r => setTimeout(r, 10)); };
  window.BOTSLEEP = sleep;
  window.BOTLOG = [];
  window.PICKFAIL = [];
  /* Click the way a person does: project the object onto the screen and pick there. If something else is in the way,
     record a PICKFAIL so the test fails instead of silently passing. */
  window.BOTCLICK = id => {
    const lab = window.LAB, sc = lab.scene, eng = lab.engine, cam = lab.cam;
    const ms = sc.meshes.filter(m => m.metadata && m.metadata.id === id && m.isEnabled());
    const vp = cam.viewport.toGlobal(eng.getRenderWidth(), eng.getRenderHeight()), tm = cam.getViewMatrix(true).multiply(cam.getProjectionMatrix(true));
    for (const m of ms) {
      m.computeWorldMatrix(true); const bb = m.getBoundingInfo().boundingBox, c = bb.centerWorld;
      const pts = [c].concat(bb.vectorsWorld.map(v => B.Vector3.Lerp(c, v, 0.5)));
      for (const p of pts) {
        const s = B.Vector3.Project(p, B.Matrix.Identity(), tm, vp);
        if (s.z < 0 || s.z > 1) continue;
        const hit = lab.pickAt(s.x, s.y);
        if (hit && hit.metadata.id === id) { lab.onPick(id, hit); return true; }
      }
    }
    const step = lab.cur ? lab.cur.short : '?'; window.PICKFAIL.push(step + ':' + id); console.log('PICKFAIL ' + step + ' ' + id + ' n=' + ms.length + ' ' + ms.map(m => m.name + '@' + m.getBoundingInfo().boundingBox.centerWorld.toString()).join(';'));
    lab.onPick(id); return false;
  };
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
    else if (s.type === 'pick') window.BOTCLICK(Object.keys(s.targets)[0]);
    else if (s.type === 'gauge') {
      const btn = document.querySelector('#gbtn'); btn.click();
      for (let k = 0; k < 400; k++) { await sleep(50); const v = parseFloat(document.querySelector('#gval').textContent); if (v >= s.lo && v <= s.hi) { btn.click(); await sleep(300); if (btn.disabled || lab.cur !== s) break; btn.click(); } }
    }
    else if (s.type === 'custom' && s.bot) await s.bot(lab);
    else if (s.type === 'custom') s._auto = true;
  }, 300);
})();
