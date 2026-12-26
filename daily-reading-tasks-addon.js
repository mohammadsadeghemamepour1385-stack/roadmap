/* ==========================================================================
   Daily Reading Tracker (Priority-1 Book) & Reusable Task Picker
   ========================================================================== */
(function () {
  'use strict';

  function getP1Book() {
    if (typeof window.getPriorityOneBook === 'function') {
      return window.getPriorityOneBook();
    }
    if (!window.STATE || !Array.isArray(STATE.books) || !STATE.books.length) return null;
    return STATE.books.find(function (b) { return Number(b.queueOrder) === 1; }) ||
      STATE.books.find(function (b) { return b.status === 'در حال مطالعه'; }) ||
      STATE.books[0];
  }

  function ensureDailyBookLogs(date) {
    if (!STATE.dailyBookLogs || typeof STATE.dailyBookLogs !== 'object') {
      STATE.dailyBookLogs = {};
    }
    if (!Array.isArray(STATE.dailyBookLogs[date])) {
      STATE.dailyBookLogs[date] = [];
    }
    return STATE.dailyBookLogs[date];
  }

  /* -------------------- Daily Book Reading Actions ------------------------ */
  window.logDailyBookPages = function (date) {
    const book = getP1Book();
    if (!book) {
      showToast('ابتدا یک کتاب در کتابخانه ثبت کنید.');
      return;
    }
    const input = document.getElementById('daily_book_pages');
    const pages = Number(input ? input.value : 0);
    if (!pages || pages <= 0) {
      showToast('تعداد صفحات خوانده‌شده را به درستی وارد کنید.');
      return;
    }

    const total = Math.max(1, Number(book.totalPages) || 1);
    const prevRead = Math.max(0, Number(book.readPages) || 0);
    const nextRead = Math.min(total, prevRead + pages);
    const actualAdded = nextRead - prevRead;

    book.readPages = nextRead;
    if (nextRead >= total) {
      book.status = 'خوانده‌شده';
    } else {
      book.status = 'در حال مطالعه';
    }

    if (book.id === 'b_maarefat' && STATE.pillars && Array.isArray(STATE.pillars.islamic)) {
      const ep = STATE.pillars.islamic.find(function (x) { return x.id === 'is3'; });
      if (ep) ep.progress = Math.round((nextRead / total) * 100);
    }

    const logs = ensureDailyBookLogs(date);
    logs.push({
      id: uid('dbl'),
      bookId: book.id,
      bookTitle: book.title,
      round: Number(book.readCount) || 1,
      pages: actualAdded > 0 ? actualAdded : pages
    });

    saveState();
    renderPage();
    if (nextRead >= total) {
      showToast('تبریک! مطالعه کتاب «' + book.title + '» (بار ' + (book.readCount || 1) + ') کامل شد.');
    } else {
      showToast(pages + ' صفحه از کتاب «' + book.title + '» برای امروز ثبت شد.');
    }
  };

  window.undoLastDailyBookLog = function (date) {
    const logs = ensureDailyBookLogs(date);
    if (!logs.length) return;
    const last = logs.pop();
    const book = STATE.books.find(function (b) { return b.id === last.bookId; });
    if (book) {
      book.readPages = Math.max(0, (Number(book.readPages) || 0) - Number(last.pages || 0));
      if (book.readPages < book.totalPages && book.status === 'خوانده‌شده') {
        book.status = 'در حال مطالعه';
      }
      if (book.id === 'b_maarefat' && STATE.pillars && Array.isArray(STATE.pillars.islamic)) {
        const ep = STATE.pillars.islamic.find(function (x) { return x.id === 'is3'; });
        if (ep && book.totalPages) ep.progress = Math.round((book.readPages / book.totalPages) * 100);
      }
    }
    saveState();
    renderPage();
    showToast('آخرین ثبت مطالعه امروز بازگردانی شد.');
  };

  /* -------------------- Inject Daily Book Card in renderDaily ------------- */
  const origRenderDaily = window.renderDaily;
  window.renderDaily = function () {
    const baseHtml = origRenderDaily ? origRenderDaily() : '';
    const d = UI.selectedDate;
    const book = getP1Book();
    if (!book) return baseHtml;

    const total = Math.max(1, Number(book.totalPages) || 1);
    const read = Math.max(0, Number(book.readPages) || 0);
    const pct = Math.min(100, Math.round((read / total) * 100));
    const logs = ensureDailyBookLogs(d);
    const todayPages = logs.reduce(function (sum, item) { return sum + Number(item.pages || 0); }, 0);

    const dailyBookCard =
      '<div class="card" style="border-right:4px solid var(--gold);background:#fffdf8;">' +
        '<div class="card-header">' +
          '<div>' +
            '<h3 class="card-title">📖 مطالعه کتاب اولویت ۱ امروز: ' + esc(book.title) + '</h3>' +
            '<div style="font-size:0.78rem;color:var(--slate);">' +
              esc(book.author || '') + ' • نوبت مطالعه: <strong>بار ' + (book.readCount || 1) + '</strong> • پیشرفت کل: <strong>' + read + ' از ' + total + ' صفحه (' + pct + '%)</strong>' +
            '</div>' +
          '</div>' +
          '<div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;">' +
            '<span class="badge badge-green">ثبت امروز: ' + todayPages + ' صفحه</span>' +
            '<button class="btn btn-sm btn-outline" onclick="navigate(\'library\')">کتابخانه</button>' +
          '</div>' +
        '</div>' +
        '<div class="progress-track" style="margin-bottom:12px;"><div class="progress-fill" style="width:' + pct + '%"></div></div>' +
        '<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">' +
          '<label style="margin:0;font-size:0.82rem;">تعداد صفحات خوانده‌شده امروز:</label>' +
          '<input type="number" id="daily_book_pages" min="1" max="500" value="10" style="width:95px;padding:6px 10px;" />' +
          '<button class="btn btn-sm btn-green" onclick="logDailyBookPages(\'' + d + '\')">+ ثبت مطالعه</button>' +
          (logs.length ? '<button class="btn btn-sm btn-outline" onclick="undoLastDailyBookLog(\'' + d + '\')">↩️ لغو آخرین ثبت</button>' : '') +
        '</div>' +
      '</div>';

    if (baseHtml.indexOf('<!-- EXAM MODE BANNER -->') !== -1) {
      return baseHtml.replace('<!-- EXAM MODE BANNER -->', dailyBookCard + '<!-- EXAM MODE BANNER -->');
    }
    return dailyBookCard + baseHtml;
  };

  /* -------------------- Reusable Previous Tasks in New Task Modal --------- */
  function getUniquePreviousTasks() {
    if (!window.STATE || !Array.isArray(STATE.tasks)) return [];
    const seen = {};
    const list = [];
    for (let i = STATE.tasks.length - 1; i >= 0; i--) {
      const t = STATE.tasks[i];
      const key = (t.title || '').trim();
      if (!key || seen[key]) continue;
      seen[key] = true;
      list.push(t);
    }
    return list;
  }

  window.fillTaskFromHistory = function (idxStr) {
    if (idxStr === '') return;
    const idx = Number(idxStr);
    const list = window.__taskHistoryCache || [];
    const item = list[idx];
    if (!item) return;

    const setVal = function (id, val) {
      const el = document.getElementById(id);
      if (el && val !== undefined && val !== null) el.value = val;
    };

    setVal('tk_title', item.title);
    setVal('tk_cat', item.category);
    setVal('tk_st', item.startTime || '10:00');
    setVal('tk_dur', item.duration || 60);
    setVal('tk_pri', item.priority || 'مهم');
    setVal('tk_mg', item.linkedMonthlyGoalId || '');
    setVal('tk_desc', item.description || '');
    showToast('اطلاعات کار قبلی در فرم قرار گرفت؛ روی «ذخیره وظیفه» بزنید.');
  };

  const origOpenTaskModal = window.openTaskModal;
  window.openTaskModal = function (taskId) {
    if (origOpenTaskModal) origOpenTaskModal(taskId);
    if (taskId) return; // فقط هنگام افزودن وظیفه جدید نمایش داده شود

    const history = getUniquePreviousTasks();
    window.__taskHistoryCache = history;
    if (!history.length) return;

    const body = document.getElementById('modalBody');
    if (!body) return;

    const picker = document.createElement('div');
    picker.style.cssText = 'background:var(--cream);border:1px solid var(--border);border-right:4px solid var(--green);border-radius:10px;padding:10px 12px;margin-bottom:14px;';
    picker.innerHTML =
      '<label style="margin-bottom:6px;color:var(--green);">♻️ انتخاب سریع از کارهایی که قبلاً ثبت کرده‌اید:</label>' +
      '<select onchange="fillTaskFromHistory(this.value)">' +
        '<option value="">— یک کار قبلی را انتخاب کنید (اختیاری) —</option>' +
        history.map(function (t, i) {
          return '<option value="' + i + '">' + esc(t.title) + ' (' + esc(t.category) + ' • ' + (t.duration || 60) + ' دقیقه)</option>';
        }).join('') +
      '</select>';

    body.insertBefore(picker, body.firstChild);
  };
})();
