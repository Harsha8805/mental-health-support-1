const ASSESSMENTS = {
  phq9: {
    title: 'PHQ-9',
    items: [
      'Little interest or pleasure in doing things',
      'Feeling down, depressed, or hopeless',
      'Trouble falling or staying asleep, or sleeping too much',
      'Feeling tired or having little energy',
      'Poor appetite or overeating',
      'Feeling bad about yourself — or that you are a failure',
      'Trouble concentrating on things',
      'Moving or speaking slowly or could be fidgety',
      'Thoughts that you would be better off dead or hurting yourself'
    ],
    scoring: function(score){
      if(score >= 20) return {level: 'Severe', advice: 'Consider seeking immediate professional help.'};
      if(score >= 15) return {level: 'Moderately severe', advice: 'Consider speaking to a mental health professional.'};
      if(score >= 10) return {level: 'Moderate', advice: 'Consider reaching out to a provider or tracking symptoms.'};
      if(score >= 5) return {level: 'Mild', advice: 'Monitor symptoms and use self-help strategies.'};
      return {level: 'Minimal', advice: 'No immediate concern; maintain healthy habits.'};
    }
  },
  gad7: {
    title: 'GAD-7',
    items: [
      'Feeling nervous, anxious, or on edge',
      'Not being able to stop or control worrying',
      'Worrying too much about different things',
      'Trouble relaxing',
      'Being so restless it is hard to sit still',
      'Becoming easily annoyed or irritable',
      'Feeling afraid as if something awful might happen'
    ],
    scoring: function(score){
      if(score >= 15) return {level: 'Severe', advice: 'Consider professional assessment.'};
      if(score >= 10) return {level: 'Moderate', advice: 'Consider therapy or evaluation.'};
      if(score >= 5) return {level: 'Mild', advice: 'Monitor and use coping strategies.'};
      return {level: 'Minimal', advice: 'Symptoms are minimal.'};
    }
  },
  pss: {
    title: 'PSS-10',
    items: [
      'Been upset because of something that happened unexpectedly',
      'Felt unable to control the important things in your life',
      'Felt nervous and stressed',
      'Felt confident about your ability to handle personal problems',
      'Felt that things were going your way',
      'Found that you could not cope with all the things that you had to do',
      'Been able to control irritations in your life',
      'Felt that you were on top of things',
      'Been angered because of things that were outside of your control',
      'Felt difficulties were piling up so high that you could not overcome them'
    ],
    scoring: function(score){
      if(score >= 27) return {level: 'High stress', advice: 'Consider seeking support.'};
      if(score >= 14) return {level: 'Moderate stress', advice: 'Use stress management techniques.'};
      return {level: 'Low stress', advice: 'Keep up healthy coping strategies.'};
    }
  }
};

function renderQuestions(assessmentKey){
  const assessment = ASSESSMENTS[assessmentKey];
  const container = document.getElementById('questions');
  container.innerHTML = '';
  assessment.items.forEach((q, i) => {
    const div = document.createElement('div');
    div.className = 'question';
    div.innerHTML = `<label>${i+1}. ${q}</label>
      <div class="options">
        <label><input type="radio" name="q${i}" value="0" required> Not at all</label>
        <label><input type="radio" name="q${i}" value="1"> Several days</label>
        <label><input type="radio" name="q${i}" value="2"> More than half the days</label>
        <label><input type="radio" name="q${i}" value="3"> Nearly every day</label>
      </div>`;
    container.appendChild(div);
  });
}

function initForm(assessmentKey, formId){
  const form = document.getElementById(formId);
  const resultEl = document.getElementById('result');
  renderQuestions(assessmentKey);
  // show last result if available
  const last = showLastResult(assessmentKey);
  if(last){
    resultEl.innerHTML = `<p><strong>Last result:</strong> ${last.level} — Score ${last.score} <small>(${new Date(last.date).toLocaleString()})</small></p>`;
  }
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const inputs = form.querySelectorAll('input[type=radio]:checked');
    if(inputs.length < ASSESSMENTS[assessmentKey].items.length){
      resultEl.innerHTML = '<p class="form-error">Please answer all questions.</p>';
      return;
    }
    let score = 0;
    inputs.forEach(i => score += parseInt(i.value, 10));
    const interpretation = ASSESSMENTS[assessmentKey].scoring(score);
    const record = {score, level: interpretation.level, advice: interpretation.advice, date: new Date().toISOString()};
    saveResult(assessmentKey, record);
    // Dispatch an event so other parts of the app (dashboard) can update live
    try { window.dispatchEvent(new CustomEvent('mh:assessmentSaved', { detail: { key: assessmentKey, record } })); } catch (err) {}
    resultEl.innerHTML = `<h3>Result: ${interpretation.level}</h3><p>Score: ${score}</p><p>${interpretation.advice}</p><p><em>Saved to local history.</em></p>
      <p><a href="dashboard.html">View on dashboard</a></p>`;

    // Show a brief toast to confirm save (no redirect) and show inline totals
    try {
      const toast = document.createElement('div');
      toast.className = 'toast';
      toast.textContent = 'Result saved.';
      document.body.appendChild(toast);
      setTimeout(() => { toast.classList.add('show'); }, 20);
      setTimeout(() => {
        toast.classList.remove('show');
        setTimeout(() => toast.remove(), 300);
      }, 2000);
    } catch (err) {}

    // Update inline totals so user sees summary counts on the same page
    try {
      const phqCount = JSON.parse(localStorage.getItem('mh_phq9_history') || '[]').length;
      const gadCount = JSON.parse(localStorage.getItem('mh_gad7_history') || '[]').length;
      const pssCount = JSON.parse(localStorage.getItem('mh_pss_history') || '[]').length;
      const totals = `<p class="small-note">Totals — PHQ: ${phqCount}, GAD: ${gadCount}, PSS: ${pssCount}</p>`;
      resultEl.insertAdjacentHTML('beforeend', totals);
    } catch (err) {}
  });
}

function getUserPrefix(){
  try{ const email = localStorage.getItem('mh_user_email'); return email ? `mh_u_${encodeURIComponent(email)}` : 'mh'; } catch(e){ return 'mh'; }
}

function saveResult(key, record){
  const prefix = getUserPrefix();
  const k = `${prefix}_${key}_history`;
  const arr = JSON.parse(localStorage.getItem(k) || '[]');
  arr.unshift(record);
  localStorage.setItem(k, JSON.stringify(arr.slice(0,10))); // keep recent 10
  // Debug log to help trace saves
  try{ console.log('assessments.saveResult:', k, 'count=', arr.length); } catch(e){}
  // Also write a user-scoped last-saved marker to help tabs sync via storage event
  try { localStorage.setItem(`${prefix}_last_saved`, JSON.stringify({ key, date: new Date().toISOString() })); } catch (err) {}
  try { window.dispatchEvent(new CustomEvent('mh:assessmentSaved', { detail: { key, record, user: localStorage.getItem('mh_user_email') } })); } catch (err) {}
}

function showLastResult(key){
  const prefix = getUserPrefix();
  const k = `${prefix}_${key}_history`;
  const arr = JSON.parse(localStorage.getItem(k) || '[]');
  return arr[0] || null;
}

// Auto-init based on page
document.addEventListener('DOMContentLoaded', () => {
  if(document.getElementById('phq9-form')) initForm('phq9', 'phq9-form');
  if(document.getElementById('gad7-form')) initForm('gad7', 'gad7-form');
  if(document.getElementById('pss-form')) initForm('pss', 'pss-form');
});