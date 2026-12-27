/* ==========================================================================
   Daily Book Reading Tracker & Reusable Task Templates Manager
   (daily-reading-tasks-addon.js v2)
   ========================================================================== */
(function () {
  'use strict';

  const TPL_UI = {
    search: '',
    onlyFav: false
  };

  function safeStr(v) {
    return v == null ? '' : String(v);
  }

  /* ========================================================================
     A. DAILY BOOK READING SECTION (CONNECTED TO MONTHLY MAIN BOOK)
     ======================================================================== */
  function getTodayBookContext() {
    if (!window.ReadingManager) return null;
    ReadingManager.ensureData();
    const book = ReadingManager.getMonthlyMainBook(
      STATE.settings.currentYear,
      STATE.settings.currentMonth
    );
    if (!book) return null;
    const round = ReadingManager.getActiveRound(book);
    const stats = ReadingManager.getRoundStats(book, round);
    return { book: book, round: round, stats: stats };
  }

  window.drtUpdateCalc = function () {
    const f = Number(document.getElementById('drt_from')?.value || 0);
    const t = Number(document.getElementById('drt_to')?.value || 0);
    const out = document.getElementById('drt_calc');
    if (out) {
      out.value = (f >= 1 && t >= f) ? ((t - f + 1) + ' صفحه') : 'بازه نامعتبر';
    }
  };

  window.drtSubmitDailyReading = function (allowOverlap) {
    const ctx = getTodayBookContext();
    if (!ctx) {
      showToast('ابتدا یک کتاب اصلی برای ماه انتخاب کنید.');
      return;
    }

    const payload = {
      date: document.getElementById('drt_date')?.value || UI.selectedDate || todayISO(),
      fromPage: Number(document.getElementById('drt_from')?.value || 0),
      toPage: Number(document.getElementById('drt_to')?.value || 0),
      note: document.getElementById('drt_note')?.value || ''
    };

    const res = ReadingManager.addOrUpdateLog(ctx.book.id, ctx.round.id, payload, !!allowOverlap);

    if (!res.ok && res.overlap) {
      const ov = res.overlap;
      openConfirmModal(
        'هشدار ثبت تکراری بازه صفحات',
        'بازه صفحه <strong>' + payload.fromPage + ' تا ' + payload.toPage + '</strong> با مطالعه قبلی شما (صفحه ' + ov.fromPage + ' تا ' + ov.toPage + ' در تاریخ ' + formatPersianDate(ov.date) + ') همپوشانی دارد. آیا مایلید به‌عنوان بازخوانی یا اصلاح ثبت شود؟',
        function () {
          const r2 = ReadingManager.addOrUpdateLog(ctx.book.id, ctx.round.id, payload, true);
          if (r2.ok) {
            renderPage();
            showToast(r2.pages + ' صفحه به‌عنوان بازخوانی/اصلاح ثبت شد.');
          }
        },
        'بله، ثبت کن'
      );
      return;
    }

    if (!res.ok) {
      showToast(res.error || 'خطا در ثبت مطالعه روزانه');
      return;
    }

    renderPage();
    if (res.completedNow) {
      showToast('تبریک! مطالعه کتاب «' + res.book.title + '» (نوبت ' + res.round.roundNumber + ') تکمیل شد.');
    } else {
      showToast(res.pages + ' صفحه از کتاب «' + res.book.title + '» با موفقیت ثبت شد.');
    }
  };

  /* -------------------- Inject Daily Book Card in renderDaily ------------- */
  const origRenderDaily = window.renderDaily;
  window.renderDaily = function () {
    const baseHtml = origRenderDaily ? origRenderDaily() : '';
    const d = UI.selectedDate || todayISO();
    const ctx = getTodayBookContext();

    let bookCardHtml = '';
    if (!ctx) {
      bookCardHtml =
        '<div class="card" style="border-right:4px solid var(--gold);background:#fffdf8;">' +
          '<div class="card-header">' +
            '<h3 class="card-title">📖 مطالعه کتاب</h3>' +
            '<button class="btn btn-sm btn-gold" onclick="navigate(\'monthly\')">انتخاب کتاب اصلی ماه</button>' +
          '</div>' +
          '<p style="font-size:0.84rem;color:var(--slate);">هنوز کتابی برای ماه جاری انتخاب نشده است. از بخش «برنامه ماهانه» یا «کتابخانه» یک کتاب انتخاب کنید.</p>' +
        '</div>';
    } else {
      const book = ctx.book;
      const round = ctx.round;
      const st = ctx.stats;
      const pri = ReadingManager.PRIORITY_MAP[book.priorityLevel] || ReadingManager.PRIORITY_MAP[0];

      const dayLogs = (round.logs || []).filter(function (lg) { return lg.date === d; });
      const todayPages = dayLogs.reduce(function (sum, lg) { return sum + (Number(lg.pages) || 0); }, 0);

      const defFrom = Math.min(book.totalPages, st.lastToPage + 1);
      const defTo = Math.min(book.totalPages, defFrom + 9);
      const defCount = Math.max(1, defTo - defFrom + 1);

      const dayLogsHtml = dayLogs.length
        ? '<div style="margin-top:12px;padding-top:10px;border-top:1px solid var(--border);">' +
            '<div style="font-size:0.8rem;font-weight:700;color:var(--navy);margin-bottom:6px;">رکوردهای مطالعه ثبت‌شده در ' + formatPersianDate(d) + ':</div>' +
            dayLogs.map(function (lg) {
              return '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;padding:6px 10px;background:var(--white);border:1px solid var(--border);border-radius:9px;margin-bottom:6px;font-size:0.82rem;">' +
                '<div><strong>صفحه ' + lg.fromPage + ' تا ' + lg.toPage + '</strong> <span class="badge badge-green">' + lg.pages + ' صفحه</span>' +
                (lg.note ? '<span style="color:var(--slate);margin-right:8px;">— ' + esc(lg.note) + '</span>' : '') + '</div>' +
                '<div style="display:flex;gap:5px;">' +
                  '<button class="btn btn-sm btn-outline" onclick="rmOpenLogModal(\'' + book.id + '\',\'' + round.id + '\',\'' + lg.id + '\')" title="ویرایش">✏️</button>' +
                  '<button class="btn btn-sm btn-danger" onclick="rmConfirmDeleteLog(\'' + book.id + '\',\'' + round.id + '\',\'' + lg.id + '\')" title="حذف">🗑️</button>' +
                '</div>' +
              '</div>';
            }).join('') +
          '</div>'
        : '';

      bookCardHtml =
        '<div class="card" style="border-right:4px solid var(--gold);background:#fffdf8;">' +
          '<div class="card-header">' +
            '<div>' +
              '<h3 class="card-title">📖 مطالعه کتاب: ' + esc(book.title) + '</h3>' +
              '<div style="font-size:0.78rem;color:var(--slate);margin-top:2px;">' +
                esc(book.author || '') +
                ' • <span class="badge ' + pri.badge + '">' + pri.label + '</span>' +
                ' • <span class="badge badge-green">نوبت ' + round.roundNumber + '</span>' +
                ' • پیشرفت: <strong>' + st.readPages + ' از ' + st.totalPages + ' صفحه (' + st.pct + '%)</strong>' +
              '</div>' +
            '</div>' +
            '<div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;">' +
              '<span class="badge badge-gold">مطالعه امروز: ' + todayPages + ' صفحه</span>' +
              '<button class="btn btn-sm btn-outline" onclick="rmOpenBookDetail(\'' + book.id + '\')">📊 سابقه کتاب</button>' +
              '<button class="btn btn-sm btn-outline" onclick="navigate(\'monthly\')">تغییر کتاب ماه</button>' +
            '</div>' +
          '</div>' +

          '<div class="progress-track" style="margin-bottom:12px;"><div class="progress-fill" style="width:' + st.pct + '%"></div></div>' +

          '<div class="form-grid" style="grid-template-columns:repeat(4,minmax(0,1fr));gap:10px;align-items:end;">' +
            '<div class="form-group"><label>تاریخ</label><input id="drt_date" type="date" value="' + esc(d) + '" /></div>' +
            '<div class="form-group"><label>از صفحه</label><input id="drt_from" type="number" min="1" max="' + book.totalPages + '" value="' + defFrom + '" oninput="drtUpdateCalc()" /></div>' +
            '<div class="form-group"><label>تا صفحه (کل: ' + book.totalPages + ')</label><input id="drt_to" type="number" min="1" max="' + book.totalPages + '" value="' + defTo + '" oninput="drtUpdateCalc()" /></div>' +
            '<div class="form-group"><label>تعداد صفحات</label><input id="drt_calc" type="text" readonly value="' + defCount + ' صفحه" style="background:var(--cream);font-weight:700;" /></div>' +
            '<div class="form-group" style="grid-column:1 / span 3;"><label>توضیحات و یادداشت روزانه (اختیاری)</label><input id="drt_note" type="text" placeholder="نکته مهم، فصل خوانده‌شده یا برداشت امروز..." /></div>' +
            '<div class="form-group"><button class="btn btn-green" style="width:100%;" onclick="drtSubmitDailyReading(false)">+ ثبت مطالعه</button></div>' +
          '</div>' +
          dayLogsHtml +
        '</div>';
    }

    if (baseHtml.indexOf('<!-- EXAM MODE BANNER -->') !== -1) {
      return baseHtml.replace('<!-- EXAM MODE BANNER -->', bookCardHtml + '<!-- EXAM MODE BANNER -->');
    }
    return bookCardHtml + baseHtml;
  };

  /* ========================================================================
     B. REUSABLE PREVIOUS TASKS & FAVORITE TEMPLATES IN DAILY PLAN
     ======================================================================== */
  function ensureTaskTemplates() {
    if (!window.STATE) return [];
    if (!Array.isArray(STATE.taskTemplates)) STATE.taskTemplates = [];

    const existingTitles = {};
    STATE.taskTemplates.forEach(function (tpl) {
      const k = safeStr(tpl.title).trim().toLowerCase();
      if (k) existingTitles[k] = true;
    });

    if (Array.isArray(STATE.tasks)) {
      STATE.tasks.forEach(function (t) {
        const title = safeStr(t.title).trim();
        const key = title.toLowerCase();
        if (!title || existingTitles[key]) return;
        existingTitles[key] = true;
        STATE.taskTemplates.push({
          id: uid('tpl'),
          title: title,
          category: t.category || 'علوم اسلامی',
          startTime: t.startTime || '10:00',
          duration: Number(t.duration) || 60,
          priority: t.priority || 'مهم',
          linkedMonthlyGoalId: t.linkedMonthlyGoalId || '',
          description: t.description || '',
          favorite: false,
          useCount: 1
        });
      });
    }
    return STATE.taskTemplates;
  }

  function syncTaskIntoTemplates(title, data) {
    ensureTaskTemplates();
    const cleanTitle = safeStr(title).trim();
    if (!cleanTitle) return;
    const key = cleanTitle.toLowerCase();
    const exists = STATE.taskTemplates.find(function (x) {
      return safeStr(x.title).trim().toLowerCase() === key;
    });
    if (!exists) {
      STATE.taskTemplates.unshift({
        id: uid('tpl'),
        title: cleanTitle,
        category: data.category || 'علوم اسلامی',
        startTime: data.startTime || '10:00',
        duration: Number(data.duration) || 60,
        priority: data.priority || 'مهم',
        linkedMonthlyGoalId: data.linkedMonthlyGoalId || '',
        description: data.description || '',
        favorite: false,
        useCount: 1
      });
    }
  }

  function renderTemplatesListHtml() {
    const all = ensureTaskTemplates();
    const q = TPL_UI.search.trim().toLowerCase();

    const filtered = all.filter(function (tpl) {
      if (TPL_UI.onlyFav && !tpl.favorite) return false;
      if (q) {
        const hay = (tpl.title + ' ' + tpl.category + ' ' + tpl.description).toLowerCase();
        if (hay.indexOf(q) === -1) return false;
      }
      return true;
    }).sort(function (a, b) {
      if (!!a.favorite !== !!b.favorite) return a.favorite ? -1 : 1;
      return (Number(b.useCount) || 0) - (Number(a.useCount) || 0);
    });

    if (!filtered.length) {
      return '<div style="font-size:0.8rem;color:var(--slate);padding:8px 0;">وظیفه‌ای مطابق این فیلتر در فهرست قبلی یافت نشد.</div>';
    }

    return filtered.map(function (tpl) {
      return (
        '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;padding:7px 9px;background:var(--white);border:1px solid var(--border);border-radius:9px;margin-bottom:6px;">' +
          '<div style="flex:1;min-width:170px;">' +
            '<div style="font-weight:700;font-size:0.84rem;color:var(--navy);">' +
              (tpl.favorite ? '⭐ ' : '') + esc(tpl.title) +
            '</div>' +
            '<div style="font-size:0.74rem;color:var(--slate);">' +
              esc(tpl.category) + ' • ' + (tpl.duration || 60) + ' دقیقه • اولویت: ' + esc(tpl.priority) +
            '</div>' +
          '</div>' +
          '<div style="display:flex;gap:4px;flex-wrap:wrap;">' +
            '<button type="button" class="btn btn-sm btn-green" onclick="drtQuickAddTemplateToToday(\'' + tpl.id + '\')" title="افزودن مستقیم به برنامه امروز">+ به امروز</button>' +
            '<button type="button" class="btn btn-sm btn-outline" onclick="drtFillFormFromTemplate(\'' + tpl.id + '\')" title="قرار دادن در فرم برای تغییر قبل از ذخیره">انتخاب</button>' +
            '<button type="button" class="btn btn-sm ' + (tpl.favorite ? 'btn-gold' : 'btn-outline') + '" onclick="drtToggleTemplateFav(\'' + tpl.id + '\')" title="نشان‌دار کردن به‌عنوان محبوب/ثابت">' + (tpl.favorite ? '★' : '☆') + '</button>' +
            '<button type="button" class="btn btn-sm btn-outline" onclick="drtEditTemplate(\'' + tpl.id + '\')" title="ویرایش قالب">✏️</button>' +
            '<button type="button" class="btn btn-sm btn-danger" onclick="drtDeleteTemplate(\'' + tpl.id + '\')" title="حذف از فهرست قبلی">🗑️</button>' +
          '</div>' +
        '</div>'
      );
    }).join('');
  }

  function refreshTemplateBox() {
    const box = document.getElementById('drt_tpl_list');
    if (box) box.innerHTML = renderTemplatesListHtml();
  }

  window.drtFilterTemplates = function (field, val) {
    TPL_UI[field] = val;
    refreshTemplateBox();
  };

  window.drtQuickAddTemplateToToday = function (tplId) {
    const list = ensureTaskTemplates();
    const tpl = list.find(function (x) { return x.id === tplId; });
    if (!tpl) return;

    const targetDate = document.getElementById('tk_date')?.value || UI.selectedDate || todayISO();
    STATE.tasks.push({
      id: uid('t'),
      title: tpl.title,
      date: targetDate,
      startTime: tpl.startTime || '10:00',
      endTime: '',
      duration: Number(tpl.duration) || 60,
      category: tpl.category || 'علوم اسلامی',
      priority: tpl.priority || 'مهم',
      status: 'انجام‌نشده',
      description: tpl.description || '',
      goal: tpl.title,
      output: '',
      linkedYear: UI.selectedYear,
      linkedMonth: UI.selectedMonth,
      linkedMonthlyGoalId: tpl.linkedMonthlyGoalId || '',
      recurrence: 'بدون تکرار',
      reportNote: '',
      isCustomized: false
    });

    tpl.useCount = (Number(tpl.useCount) || 0) + 1;
    saveState();
    renderPage();
    showToast('وظیفه «' + tpl.title + '» به برنامه ' + formatPersianDate(targetDate) + ' اضافه شد (می‌توانید موارد دیگر را هم اضافه کنید).');
  };

  window.drtFillFormFromTemplate = function (tplId) {
    const list = ensureTaskTemplates();
    const tpl = list.find(function (x) { return x.id === tplId; });
    if (!tpl) return;

    const setVal = function (id, val) {
      const el = document.getElementById(id);
      if (el && val !== undefined && val !== null) el.value = val;
    };

    setVal('tk_title', tpl.title);
    setVal('tk_cat', tpl.category);
    setVal('tk_st', tpl.startTime || '10:00');
    setVal('tk_dur', tpl.duration || 60);
    setVal('tk_pri', tpl.priority || 'مهم');
    setVal('tk_mg', tpl.linkedMonthlyGoalId || '');
    setVal('tk_desc', tpl.description || '');
    showToast('اطلاعات وظیفه در فرم پایین قرار گرفت؛ در صورت نیاز ویرایش و ذخیره کنید.');
  };

  window.drtToggleTemplateFav = function (tplId) {
    const list = ensureTaskTemplates();
    const tpl = list.find(function (x) { return x.id === tplId; });
    if (!tpl) return;
    tpl.favorite = !tpl.favorite;
    saveState();
    refreshTemplateBox();
    showToast(tpl.favorite ? 'به وظایف محبوب/ثابت اضافه شد.' : 'از وظایف محبوب حذف شد.');
  };

  window.drtDeleteTemplate = function (tplId) {
    ensureTaskTemplates();
    STATE.taskTemplates = STATE.taskTemplates.filter(function (x) { return x.id !== tplId; });
    saveState();
    refreshTemplateBox();
    showToast('از فهرست وظایف ذخیره‌شده حذف شد (وظایف ثبت‌شده در روزها دست‌نخورده ماندند).');
  };

  window.drtEditTemplate = function (tplId) {
    const list = ensureTaskTemplates();
    const tpl = list.find(function (x) { return x.id === tplId; });
    if (!tpl) return;

    openModal('ویرایش وظیفه ذخیره‌شده در فهرست قبلی',
      '<div class="form-grid">' +
        '<div class="form-group full"><label>عنوان وظیفه *</label><input id="etpl_title" value="' + esc(tpl.title) + '" /></div>' +
        '<div class="form-group"><label>دسته‌بندی</label><select id="etpl_cat">' +
          CATEGORIES.map(function (c) { return '<option' + (c === tpl.category ? ' selected' : '') + '>' + c + '</option>'; }).join('') +
        '</select></div>' +
        '<div class="form-group"><label>اولویت</label><select id="etpl_pri">' +
          PRIORITIES.map(function (p) { return '<option' + (p === tpl.priority ? ' selected' : '') + '>' + p + '</option>'; }).join('') +
        '</select></div>' +
        '<div class="form-group"><label>ساعت پیش‌فرض</label><input id="etpl_st" type="time" value="' + esc(tpl.startTime || '10:00') + '" /></div>' +
        '<div class="form-group"><label>مدت (دقیقه)</label><input id="etpl_dur" type="number" value="' + (Number(tpl.duration) || 60) + '" /></div>' +
        '<div class="form-group full"><label>توضیحات</label><textarea id="etpl_desc">' + esc(tpl.description || '') + '</textarea></div>' +
      '</div>' +
      '<div class="modal-actions">' +
        '<button class="btn btn-outline" onclick="openTaskModal()">بازگشت</button>' +
        '<button class="btn btn-green" onclick="drtSaveTemplateEdit(\'' + tpl.id + '\')">ذخیره تغییرات</button>' +
      '</div>'
    );
  };

  window.drtSaveTemplateEdit = function (tplId) {
    const list = ensureTaskTemplates();
    const tpl = list.find(function (x) { return x.id === tplId; });
    if (!tpl) return;
    const title = document.getElementById('etpl_title')?.value.trim();
    if (!title) { showToast('عنوان وظیفه الزامی است.'); return; }
    tpl.title = title;
    tpl.category = document.getElementById('etpl_cat')?.value || tpl.category;
    tpl.priority = document.getElementById('etpl_pri')?.value || tpl.priority;
    tpl.startTime = document.getElementById('etpl_st')?.value || tpl.startTime;
    tpl.duration = Number(document.getElementById('etpl_dur')?.value || 60);
    tpl.description = document.getElementById('etpl_desc')?.value.trim() || '';
    saveState();
    showToast('قالب وظیفه ویرایش شد.');
    openTaskModal();
  };

  /* -------------------- Hook openTaskModal & saveTask --------------------- */
  const origOpenTaskModal = window.openTaskModal;
  window.openTaskModal = function (taskId) {
    if (origOpenTaskModal) origOpenTaskModal(taskId);
    if (taskId) return; // فقط در حالت افزودن وظیفه جدید نمایش داده شود

    ensureTaskTemplates();
    const body = document.getElementById('modalBody');
    if (!body) return;

    const wrapper = document.createElement('div');
    wrapper.style.cssText = 'background:var(--cream);border:1px solid var(--border);border-right:4px solid var(--green);border-radius:12px;padding:12px;margin-bottom:16px;';
    wrapper.innerHTML =
      '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:8px;">' +
        '<strong style="font-size:0.86rem;color:var(--green);">♻️ انتخاب از وظایف قبلی و محبوب</strong>' +
        '<label class="switch-wrap" style="margin:0;font-size:0.78rem;">' +
          '<input type="checkbox"' + (TPL_UI.onlyFav ? ' checked' : '') + ' onchange="drtFilterTemplates(\'onlyFav\',this.checked)" />' +
          '<span>فقط محبوب‌ها (⭐)</span>' +
        '</label>' +
      '</div>' +
      '<input type="text" placeholder="جست‌وجو در وظایف قبلی..." value="' + esc(TPL_UI.search) + '" oninput="drtFilterTemplates(\'search\',this.value)" style="margin-bottom:8px;" />' +
      '<div id="drt_tpl_list" style="max-height:190px;overflow-y:auto;">' + renderTemplatesListHtml() + '</div>';

    body.insertBefore(wrapper, body.firstChild);
  };

  const origSaveTask = window.saveTask;
  window.saveTask = function (taskId) {
    const title = document.getElementById('tk_title')?.value.trim();
    const data = {
      category: document.getElementById('tk_cat')?.value,
      startTime: document.getElementById('tk_st')?.value,
      duration: document.getElementById('tk_dur')?.value,
      priority: document.getElementById('tk_pri')?.value,
      linkedMonthlyGoalId: document.getElementById('tk_mg')?.value,
      description: document.getElementById('tk_desc')?.value.trim()
    };
    if (origSaveTask) origSaveTask(taskId);
    if (title) {
      syncTaskIntoTemplates(title, data);
      saveState();
    }
  };
})();
