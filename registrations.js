// ============== طلبات التسجيل (من لينك ولي الأمر) ==============
// بيتحمّل بعد سكربت البوابة. index.html فيه renderRegistrations() اللي بتنادي الدالة هنا.
// ملاحظة: مفيش أي alert هنا — كل الرسائل بتظهر جوه الصفحة، عشان المتصفح على الموبايل بيمنع النوافذ المنبثقة.

var REG_MSG = {};   // رسائل لكل طلب: { كود الطلب: 'نص' }
var REG_BUSY = {};  // طلبات بيتغير حالتها دلوقتي

function regPublicLink(){
  return location.origin + location.pathname.replace(/[^\/]*$/, '') + 'register.html#' + STATE.code;
}

function copyRegLink(){
  const v = regPublicLink();
  const btn = document.getElementById('reg_copy_btn');
  const done = function(){
    if(!btn) return;
    btn.textContent = 'اتنسخ ✓';
    setTimeout(function(){ btn.textContent = 'نسخ اللينك'; }, 1800);
  };
  const manual = function(){
    const inp = document.getElementById('reg_public_link');
    if(inp){ inp.focus(); inp.select(); }
  };
  if(navigator.clipboard && navigator.clipboard.writeText){
    navigator.clipboard.writeText(v).then(done).catch(manual);
  } else {
    manual();
  }
}

function regStatusPill(st){
  const s = String(st || 'جديد');
  if(s === 'تم') return '<span class="pill good">تم</span>';
  if(s === 'ملغي') return '<span class="pill bad">ملغي</span>';
  return '<span class="pill warn">' + s + '</span>';
}

async function markRegDone(regCode){
  const code = String(regCode || '');
  if(REG_BUSY[code]) return;
  REG_BUSY[code] = true;
  REG_MSG[code] = 'بيتحفظ…';
  renderRegistrationsImpl();

  let ok = false, errText = '';
  try{
    const res = await apiPost({ action:'setRegistrationStatus', code: STATE.code, regCode: code, status: 'تم' });
    if(res && res.status === 'ok'){
      ok = true;
    } else {
      errText = (res && res.message) || 'السيرفر رفض التغيير';
    }
  }catch(err){
    errText = 'تعذر الاتصال بالسيرفر: ' + err.message;
  }

  delete REG_BUSY[code];

  if(ok){
    // نحدّث البيانات اللي في الصفحة نفسها فورًا (من غير أي نداء تاني)
    (STATE.data.registrations || []).forEach(function(r){
      if(String(r['كود الطلب'] || '') === code) r['الحالة'] = 'تم';
    });
    REG_MSG[code] = 'اتحفظ في الشيت ✓';
    try{ cacheSave(); }catch(e){}
    renderRegistrationsImpl();
    // تأكيد خفيف من السيرفر إن الصف اتغيّر فعلًا
    try{
      const check = await apiGet({ code: STATE.code });
      if(check && check.status === 'ok' && check.result){
        const row = (check.result.registrations || []).filter(function(r){ return String(r['كود الطلب'] || '') === code; })[0];
        STATE.data = check.result;
        if(row && String(row['الحالة'] || '') !== 'تم'){
          REG_MSG[code] = 'الصف في الشيت لسه «جديد» — جرّب تاني';
        }
        renderRegistrationsImpl();
      }
    }catch(e){}
  } else {
    REG_MSG[code] = errText;
    renderRegistrationsImpl();
  }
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
    + '<div><button class="btn gold" id="reg_copy_btn" onclick="copyRegLink()">نسخ اللينك</button></div></div>'
    + '<p class="muted" style="margin-top:10px;">الأسعار بتتظبط من تاب «الأسعار» في الشيت: النوع (باكدج/مادة) + الاسم + السعر.</p></div>';

  html += '<div class="card"><h3>طلبات التسجيل <span class="pill warn">' + fresh.length + ' جديد</span></h3>';

  if(!all.length){
    html += '<p class="muted">مفيش طلبات لسه. أول ما ولي أمر يسجّل من اللينك، الطلب هيظهر هنا.</p>';
  } else {
    html += all.map(function(r){
      const st = String(r['الحالة'] || 'جديد');
      const isDone = st === 'تم';
      const code = String(r['كود الطلب'] || '').replace(/'/g, '');
      const msg = REG_MSG[code] || '';
      const busy = !!REG_BUSY[code];
      let action = '';
      if(busy){
        action = '<div class="muted" style="margin-top:8px;">' + msg + '</div>';
      } else if(isDone){
        action = '<div style="margin-top:8px;"><span class="pill good">تم التسجيل</span>'
          + (msg ? ' <span class="muted">' + msg + '</span>' : '') + '</div>';
      } else {
        action = '<div style="margin-top:8px;"><button class="btn sm gold" onclick="markRegDone(\'' + code + '\')">تم التسجيل</button>'
          + (msg ? '<div class="muted" style="margin-top:6px;color:var(--critical);">' + msg + '</div>' : '')
          + '</div>';
      }
      return '<div style="border:1px solid var(--border);border-radius:12px;padding:12px;margin-bottom:10px;background:var(--surface-2);">'
        + '<div style="display:flex;justify-content:space-between;gap:8px;align-items:center;flex-wrap:wrap;">'
        + '<b>' + (r['اسم الطالب'] || '—') + '</b>' + regStatusPill(st) + '</div>'
        + '<div class="muted" style="margin-top:6px;">ولي الأمر: ' + (r['اسم ولي الأمر'] || '—') + ' — ' + (r['رقم الهاتف'] || '—') + '</div>'
        + '<div style="margin-top:6px;">' + (r['النوع'] || '') + ': <b>' + (r['الاختيار'] || '—') + '</b> — <b>' + money(r['السعر (ج.م)']) + ' ج.م</b></div>'
        + '<div class="muted" style="margin-top:4px;">طريقة الدفع: ' + (r['طريقة الدفع'] || '—') + ' — ' + (r['التاريخ'] || '') + ' — ' + code + '</div>'
        + action
        + '</div>';
    }).join('');
  }

  html += '</div>';
  el.innerHTML = html;
}
