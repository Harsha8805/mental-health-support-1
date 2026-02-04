document.addEventListener('DOMContentLoaded', () => {
  // Use per-user storage keys so dashboard shows only the current user's data
  const userEmail = localStorage.getItem('mh_user_email');
  const prefix = userEmail ? `mh_u_${encodeURIComponent(userEmail)}` : 'mh';
  const keys = { phq9: `${prefix}_phq9_history`, gad7: `${prefix}_gad7_history`, pss: `${prefix}_pss_history` };
  const getArr = k => { try { return JSON.parse(localStorage.getItem(k) || '[]'); } catch(e){ return []; } };
  const phq = getArr(keys.phq9);
  const gad = getArr(keys.gad7);
  const pss = getArr(keys.pss);

  const all = [
    ...phq.map(r => ({...r, key: 'PHQ-9'})),
    ...gad.map(r => ({...r, key: 'GAD-7'})),
    ...pss.map(r => ({...r, key: 'PSS'}))
  ];

  // Last assessment
  const lastEl = document.getElementById('last-assessment');
  if(all.length === 0){
    lastEl.innerHTML = '<p class="small-note">No assessments yet — <a href="assessments.html">take an assessment</a>.</p>';
  } else {
    all.sort((a,b) => new Date(b.date) - new Date(a.date));
    const last = all[0];
    lastEl.innerHTML = `<p><strong>${last.key}</strong> — <span class="stat-number">${last.score}</span></p>
      <p class="small-note">${last.level} — ${new Date(last.date).toLocaleDateString()}</p>
      <p><a href="assessments.html">View assessments</a></p>`;
  }

  // Completed tests
  const completedEl = document.getElementById('completed-tests');
  const total = phq.length + gad.length + pss.length;
  completedEl.innerHTML = `<p class="stat-number">${total}</p>
    <p class="small-note"><a href="assessments.html">Take an assessment</a> • <a href="assessments.html">View history</a></p>`;

  // Mood trend heuristic (compare last two of PHQ-9 or GAD-7)
  const moodEl = document.getElementById('mood-trend');
  function renderTrend(arr, label){
    if(!arr || arr.length < 2) return false;
    // sort desc by date
    const copy = arr.slice().sort((a,b) => new Date(b.date) - new Date(a.date));
    const last = copy[0];
    const prev = copy[1];
    const diff = last.score - prev.score;
    let trendText = 'Stable';
    if(diff <= -2) trendText = 'Improving';
    else if(diff >= 2) trendText = 'Worsening';
    moodEl.innerHTML = `<p class="small-note">${label} trend: <strong>${trendText}</strong> (last: ${last.score})</p>`;
    return true;
  }

  if(!renderTrend(phq, 'PHQ-9')){
    if(!renderTrend(gad, 'GAD-7')){
      moodEl.innerHTML = '<p class="small-note">Not enough data to show a trend yet.</p>';
    }
  }

  // Refresh dashboard content when an assessment is saved in another tab or the same tab
  function refreshDashboard(){
    const getArr = k => {
      try { return JSON.parse(localStorage.getItem(k) || '[]'); } catch (e) { console.warn('dashboard: parsing error for', k, e); return []; }
    };
    const phqNew = getArr(keys.phq9);
    const gadNew = getArr(keys.gad7);
    const pssNew = getArr(keys.pss);

    // Debugging info
    try{ console.log('dashboard.refreshDashboard: phq=', phqNew.length, 'gad=', gadNew.length, 'pss=', pssNew.length); } catch(e){}

    // Recompute lists and totals
    const allNew = [
      ...phqNew.map(r => ({...r, key: 'PHQ-9'})),
      ...gadNew.map(r => ({...r, key: 'GAD-7'})),
      ...pssNew.map(r => ({...r, key: 'PSS'}))
    ];

    // update last
    if(allNew.length === 0){
      lastEl.innerHTML = '<p class="small-note">No assessments yet — <a href="assessments.html">take an assessment</a>.</p>';
    } else {
      allNew.sort((a,b) => new Date(b.date) - new Date(a.date));
      const last = allNew[0];
      try{ console.log('dashboard: last assessment', last); } catch(e){}
      lastEl.innerHTML = `<p><strong>${last.key}</strong> — <span class="stat-number">${last.score}</span></p>
        <p class="small-note">${last.level} — ${new Date(last.date).toLocaleDateString()}</p>
        <p><a href="assessments.html">View assessments</a></p>`;
    }

    // update totals
    const totalNew = phqNew.length + gadNew.length + pssNew.length;
    completedEl.innerHTML = `<p class="stat-number">${totalNew}</p>
      <p class="small-note"><a href="assessments.html">Take an assessment</a> • <a href="assessments.html">View history</a></p>`;

    // refresh trend
    if(!renderTrend(phqNew, 'PHQ-9')){
      if(!renderTrend(gadNew, 'GAD-7')){
        moodEl.innerHTML = '<p class="small-note">Not enough data to show a trend yet.</p>';
      }
    }
  }

  window.addEventListener('mh:assessmentSaved', (ev) => {
    try{
      const user = ev?.detail?.user;
      // Only refresh if event is for current logged-in user (or no user info provided)
      if(!user || user === userEmail) refreshDashboard();
    } catch(e){ refreshDashboard(); }
  });

  window.addEventListener('storage', (ev) => {
    // only respond to changes for this user's keys
    if(ev.key && (ev.key === `${prefix}_last_saved` || ev.key.startsWith(`${prefix}_`))) refreshDashboard();
  });

  // Polling fallback: watch user-scoped last_saved for a short period to catch quick updates
  (function(){
    try{
      let lastSeen = localStorage.getItem(`${prefix}_last_saved`);
      const interval = setInterval(() => {
        const cur = localStorage.getItem(`${prefix}_last_saved`);
        if(cur && cur !== lastSeen){
          console.log('dashboard: detected user last_saved change via poll', cur);
          lastSeen = cur;
          refreshDashboard();
        }
      }, 600);
      // stop polling after 6 seconds
      setTimeout(() => clearInterval(interval), 6000);
    } catch(e){}
  })();

  // Populate profile from stored email (if available)
  try{
    const userEmail = localStorage.getItem('mh_user_email');
    const profileNameEl = document.getElementById('profile-name');
    const profileEmailEl = document.getElementById('profile-email');
    if(userEmail && profileNameEl && profileEmailEl){
      profileEmailEl.textContent = userEmail;
      // derive a friendly name from the email local-part
      const local = userEmail.split('@')[0] || userEmail;
      const formatted = String(local).replace(/[._\-]+/g, ' ').split(' ').map(s=> s.charAt(0).toUpperCase()+s.slice(1)).join(' ');
      profileNameEl.textContent = formatted;
    }
  } catch(e){}

  // Run a refresh on load so dashboard always reflects current storage
  try{ console.log('dashboard: initial refresh'); } catch(e){}
  refreshDashboard();
});