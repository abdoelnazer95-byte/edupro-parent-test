// ============== طلبات التسجيل (من لينك ولي الأمر) ==============
// بيتحمّل بعد سكربت البوابة. index.html فيه renderRegistrations() اللي بتنادي الدالة هنا.

function regPublicLink(){
  return location.origin + location.pathname.replace(/[^\/]*$/, '') + 'register.html#' + STATE.code;
}

function copyRegLink(){
  const v = regPublicLink();
  const fallback = function(){ alert('اللينك: ' + v); };
  if(navigator.clipboard && navigator.clipboard.writeText){
    navigator.clipboard.writeText(v).then(function(){ alert('اتنسخ ✓'); }).catch(fallback);
  } else {
    fallback();
  }
}

function regStatusPill(st){
  const s = String(st || 'جديد');
  if(s === 'تم') return '<span class="pill good">تم</span>';
  if(s === 'ملغي') return '<span class="pill bad">ملغي</span>';
  return '<span class="pill warn">' + s + '</span>';
}

async function markRegDone(regCode){
  const res = await apiPost({ action:'setRegistrationStatus', code: STATE.code, regCode: regCode, status: 'تم' });
  if(!res || res.status !== 'ok'){ alert((res && res.message) || 'حصل خطأ'); return; }
  await refreshData();
}

function renderRegistrationsImpl(){
  const el = document.getElementById('tab-registrations');
  if(!el) return;
  const all = (STATE.data.registrations || []).slice().reverse();
  const fresh = all.filter(function(r){ return String(r['الحالة'] || 'جديد') !== 'تم'; });
  const link = regPublicLink();

  let html = '<div class="card"><h3>لينك التسجيل</h3>'
    + '<p class="muted">ابعت اللينك ده لأولياء الأمور. بيسجلوا بنفسهم: يختاروا باكدج أو مادة، يشوفوا السعر، ويختاروا طريقة الدفع. الطلب بينزل هنا وفي تاب «طلبات تسجيل» في الشيت.</p>'
    + '<div class="row cols-2"><div><input id="reg_public_link" readonly dir="ltr" value="' + link.replace(/"/g, '&quot;') + '"></div>'
    + '<div><button class="btn gold" onclick="copyRegLink()">نسخ اللينك</button></div></div>'
    + '<p class="muted" style="margin-top:10px;">الأسعار بتتظبط من تاب «الأسعار» في الشيت: النوع (باكدج/مادة) + الاسم + السعر.</p></div>';

  html += '<div class="card"><h3>طلبات التسجيل <span class="pill warn">' + fresh.length + ' جديد</span></h3>';

  if(!all.length){
    html += '<p class="muted">مفيش طلبات لسه. أول ما ولي أمر يسجّل من اللينك، الطلب هيظهر هنا.</p>';
  } else {
    html += all.map(function(r){
      const isDone = String(r['الحالة'] || '') === 'تم';
      const code = String(r['كود الطلب'] || '').replace(/'/g, '');
      return '<div style="border:1px solid var(--border);border-radius:12px;padding:12px;margin-bottom:10px;background:var(--surface-2);">'
        + '<div style="display:flex;justify-content:space-between;gap:8px;align-items:center;flex-wrap:wrap;">'
        + '<b>' + (r['اسم الطالب'] || '—') + '</b>' + regStatusPill(r['الحالة']) + '</div>'
        + '<div class="muted" style="margin-top:6px;">ولي الأمر: ' + (r['اسم ولي الأمر'] || '—') + ' — ' + (r['رقم الهاتف'] || '—') + '</div>'
        + '<div style="margin-top:6px;">' + (r['النوع'] || '') + ': <b>' + (r['الاختيار'] || '—') + '</b> — <b>' + money(r['السعر (ج.م)']) + ' ج.م</b></div>'
        + '<div class="muted" style="margin-top:4px;">طريقة الدفع: ' + (r['طريقة الدفع'] || '—') + ' — ' + (r['التاريخ'] || '') + ' — ' + code + '</div>'
        + (isDone ? '' : '<div style="margin-top:8px;"><button class="btn sm gold" onclick="markRegDone(\'' + code + '\')">تم التسجيل</button></div>')
        + '</div>';
    }).join('');
  }

  html += '</div>';
  el.innerHTML = html;
}
