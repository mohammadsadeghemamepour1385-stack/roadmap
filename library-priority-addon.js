/* ==========================================================================
   Library Priority, Reading Rounds & Monthly Priority-1 Sync
   ========================================================================== */
(function () {
  'use strict';

  function ensureBookDefaults() {
    if (!window.STATE || !Array.isArray(STATE.books)) return;
    STATE.books.forEach(function (b) {
      if (b.readCount === undefined || b.readCount === null || Number(b.readCount) < 1) {
        b.readCount = 1;
      }
      if (b.queueOrder === undefined || b.queueOrder === null) {
        b.queueOrder = 0;
      }
    });
  }

  function applyBookPriority(targetBook, desiredOrder) {
    const ord = Number(desiredOrder) || 0;
    targetBook.queueOrder = ord;
    if (ord <= 0) return;

    let current = ord;
    const others = STATE.books
      .filter(function (b) {
        return b.id !== targetBook.id && Number(b.queueOrder) >= ord;
      })
      .sort(function (a, b) {
        return Number(a.queueOrder) - Number(b.queueOrder);
      });

    others.forEach(function (b) {
      if (Number(b.queueOrder) === current) {
        current += 1;
        b.queueOrder = current;
      }
    });
  }

  window.getPriorityOneBook = function () {
    ensureBookDefaults();
    if (!Array.isArray(STATE.books) || !STATE.books.length) return null;

    const p1 = STATE.books.find(function (b) { return Number(b.queueOrder) === 1; });
    if (p1) return p1;

    const queued = STATE.books
      .filter(function (b) { return Number(b.queueOrder) > 0; })
      .sort(function (a, b) { return Number(a.queueOrder) - Number(b.queueOrder); });
    if (queued.length) return queued[0];

    return STATE.books.find(function (b) { return b.status === 'در حال مطالعه'; }) || STATE.books[0];
  };

  window.setBookAsPriorityOne = function (bookId) {
    ensureBookDefaults();
    const b = STATE.books.find(function (x) { return x.id === bookId; });
    if (!b) return;
    applyBookPriority(b, 1);
    if (b.status === 'شروع نشده' || b.status.indexOf('صف') !== -1) {
      b.status = 'در حال مطالعه';
    }
    saveState();
    renderPage();
    showToast('کتاب «' + b.title + '» به عنوان اولویت ۱ ماه و روز انتخاب شد.');
  };

  window.startNewReadingRound = function (bookId) {
    ensureBookDefaults();
    const b = STATE.books.find(function (x) { return x.id === bookId; });
    if (!b) return;
    const nextRound = (Number(b.readCount) || 1) + 1;
    b.readCount = nextRound;
    b.readPages = 0;
    b.status = 'در حال مطالعه';
    saveState();
    renderPage();
    showToast('مطالعه کتاب «' + b.title + '» برای بار ' + nextRound + ' آغاز شد.');
  };

  /* -------------------- Override Library Page ----------------------------- */
  window.renderLibrary = function () {
    ensureBookDefaults();
    const sorted = STATE.books.slice().sort(function (a, b) {
      const qa = Number(a.queueOrder) || 9999;
      const qb = Number(b.queueOrder) || 9999;
      return qa - qb;
    });

    const list = sorted.filter(function (b) {
      return UI.libraryFilterStatus === 'همه' || b.status === UI.libraryFilterStatus;
    });

    const p1 = window.getPriorityOneBook();
    const statuses = ['در حال مطالعه', 'در صف مطالعه', 'شروع نشده', 'خوانده‌شده'];

    return (
      '<div class="page-header">' +
        '<div>' +
          '<h2 class="page-title">۱۴. کتابخانه و مدیریت منابع (' + STATE.books.length + ' کتاب)</h2>' +
          '<p class="page-sub">کتاب اولویت ۱ فعلی: <strong>' + (p1 ? esc(p1.title) + ' (بار ' + p1.readCount + ')' : 'انتخاب نشده') + '</strong> — به‌صورت خودکار در بخش ماهانه و روزانه نمایش داده می‌شود.</p>' +
        '</div>' +
        '<div style="display:flex;gap:8px;flex-wrap:wrap;">' +
          '<select style="width:auto;" onchange="UI.libraryFilterStatus=this.value;renderPage()">' +
            '<option value="همه">همه وضعیت‌ها</option>' +
            statuses.map(function (s) {
              return '<option' + (s === UI.libraryFilterStatus ? ' selected' : '') + '>' + s + '</option>';
            }).join('') +
          '</select>' +
          '<button class="btn btn-green" onclick="openBookModal()">+ افزودن کتاب جدید</button>' +
        '</div>' +
      '</div>' +

      '<div class="grid grid-2">' +
        list.map(function (b) {
          const total = Math.max(1, Number(b.totalPages) || 1);
          const read = Math.max(0, Number(b.readPages) || 0);
          const pct = Math.min(100, Math.round((read / total) * 100));
          const isP1 = p1 && p1.id === b.id;
          const priBadge = Number(b.queueOrder) > 0
            ? '<span class="badge ' + (isP1 ? 'badge-gold' : 'badge-navy') + '">' + (isP1 ? '⭐ اولویت ۱ (اصلی)' : 'اولویت ' + b.queueOrder) + '</span>'
            : '<span class="badge badge-navy">بدون اولویت</span>';

          return (
            '<div class="card" style="margin-bottom:0;' + (isP1 ? 'border-right:4px solid var(--gold);background:#fffdf8;' : '') + '">' +
              '<div class="card-header">' +
                '<div>' +
                  '<h3 class="card-title">' + esc(b.title) + '</h3>' +
                  '<div style="font-size:0.78rem;color:var(--slate);">' + esc(b.author || 'نویسنده نامشخص') + ' • ' + esc(b.domain) + '</div>' +
                '</div>' +
                '<div style="display:flex;gap:5px;flex-wrap:wrap;">' +
                  priBadge +
                  '<span class="badge badge-green">بار ' + (b.readCount || 1) + '</span>' +
                '</div>' +
              '</div>' +

              '<div style="display:flex;justify-content:space-between;font-size:0.78rem;margin-bottom:4px;">' +
                '<span>' + read + ' از ' + total + ' صفحه • وضعیت: <strong>' + esc(b.status) + '</strong></span>' +
                '<strong>' + pct + '%</strong>' +
              '</div>' +
              '<div class="progress-track" style="margin-bottom:10px;"><div class="progress-fill" style="width:' + pct + '%"></div></div>' +
              (b.summary ? '<p style="font-size:0.8rem;color:var(--slate);margin-bottom:8px;">' + esc(b.summary) + '</p>' : '') +

              '<div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">' +
                '<input type="number" id="bp_' + b.id + '" value="10" min="1" style="width:66px;padding:4px 8px;" />' +
                '<button class="btn btn-sm btn-green" onclick="quickAddBookPages(\'' + b.id + '\',\'bp_' + b.id + '\')">+ ثبت صفحه</button>' +
                (!isP1 ? '<button class="btn btn-sm btn-gold" onclick="setBookAsPriorityOne(\'' + b.id + '\')">⭐ اولویت ۱</button>' : '') +
                '<button class="btn btn-sm btn-outline" onclick="startNewReadingRound(\'' + b.id + '\')" title="شروع مطالعه مجدد از صفحه صفر">🔄 دور بعدی</button>' +
                '<button class="btn btn-sm btn-outline" onclick="openBookModal(\'' + b.id + '\')">✏️ ویرایش</button>' +
                '<button class="btn btn-sm btn-danger" onclick="deleteBookById(\'' + b.id + '\')">حذف</button>' +
              '</div>' +
            '</div>'
          );
        }).join('') +
      '</div>'
    );
  };

  window.deleteBookById = function (bookId) {
    openConfirmModal('حذف کتاب', 'آیا از حذف این کتاب از کتابخانه مطمئن هستید؟', function () {
      STATE.books = STATE.books.filter(function (x) { return x.id !== bookId; });
      saveState();
      renderPage();
      showToast('کتاب حذف شد.');
    });
  };

  /* -------------------- Add / Edit Book Modal ----------------------------- */
  window.openBookModal = function (bookId) {
    ensureBookDefaults();
    const b = bookId
      ? STATE.books.find(function (x) { return x.id === bookId; })
      : {
          id: '', title: '', author: '', domain: 'علوم اسلامی',
          status: 'در صف مطالعه', totalPages: 250, readPages: 0,
          queueOrder: 0, readCount: 1, summary: ''
        };

    const statuses = ['در حال مطالعه', 'در صف مطالعه', 'شروع نشده', 'خوانده‌شده'];

    openModal(bookId ? 'ویرایش کتاب در کتابخانه' : 'افزودن کتاب جدید به کتابخانه',
      '<div class="form-grid">' +
        '<div class="form-group"><label>عنوان کتاب *</label><input id="bk_t" value="' + esc(b.title) + '" /></div>' +
        '<div class="form-group"><label>نویسنده</label><input id="bk_a" value="' + esc(b.author) + '" /></div>' +
        '<div class="form-group"><label>حوزه علمی</label><select id="bk_d">' +
          CATEGORIES.map(function (c) {
            return '<option' + (c === b.domain ? ' selected' : '') + '>' + c + '</option>';
          }).join('') +
        '</select></div>' +
        '<div class="form-group"><label>اولویت زمانی مطالعه (۱ = کتاب اصلی ماه و روز)</label>' +
          '<input id="bk_ord" type="number" min="0" max="50" value="' + (Number(b.queueOrder) || 0) + '" placeholder="۰ = بدون اولویت، ۱ = اولویت اول" />' +
        '</div>' +
        '<div class="form-group"><label>وضعیت مطالعه</label><select id="bk_st">' +
          statuses.map(function (s) {
            return '<option' + (s === b.status ? ' selected' : '') + '>' + s + '</option>';
          }).join('') +
        '</select></div>' +
        '<div class="form-group"><label>تعداد دفعات / نوبت مطالعه (مثلاً ۲ برای بار دوم)</label>' +
          '<input id="bk_rc" type="number" min="1" max="50" value="' + (Number(b.readCount) || 1) + '" />' +
        '</div>' +
        '<div class="form-group"><label>تعداد کل صفحات</label><input id="bk_p" type="number" min="1" value="' + (Number(b.totalPages) || 250) + '" /></div>' +
        '<div class="form-group"><label>صفحات خوانده‌شده در این نوبت</label><input id="bk_rp" type="number" min="0" value="' + (Number(b.readPages) || 0) + '" /></div>' +
        '<div class="form-group full"><label>خلاصه یا یادداشت</label><textarea id="bk_s">' + esc(b.summary || '') + '</textarea></div>' +
      '</div>' +
      '<div class="modal-actions">' +
        '<button class="btn btn-outline" onclick="closeModal()">انصراف</button>' +
        '<button class="btn btn-green" onclick="saveBookModal(\'' + (bookId || '') + '\')">ذخیره کتاب</button>' +
      '</div>'
    );
  };

  window.saveBookModal = function (bookId) {
    const title = document.getElementById('bk_t').value.trim();
    if (!title) {
      showToast('عنوان کتاب را وارد کنید.');
      return;
    }
    const desiredOrder = Number(document.getElementById('bk_ord').value || 0);
    const totalPages = Math.max(1, Number(document.getElementById('bk_p').value || 200));
    const readPages = Math.min(totalPages, Math.max(0, Number(document.getElementById('bk_rp').value || 0)));
    const readCount = Math.max(1, Number(document.getElementById('bk_rc').value || 1));

    let target = null;
    if (bookId) {
      target = STATE.books.find(function (x) { return x.id === bookId; });
    }
    if (target) {
      target.title = title;
      target.author = document.getElementById('bk_a').value.trim();
      target.domain = document.getElementById('bk_d').value;
      target.status = document.getElementById('bk_st').value;
      target.totalPages = totalPages;
      target.readPages = readPages;
      target.readCount = readCount;
      target.summary = document.getElementById('bk_s').value.trim();
    } else {
      target = {
        id: uid('b'),
        title: title,
        author: document.getElementById('bk_a').value.trim(),
        domain: document.getElementById('bk_d').value,
        priority: desiredOrder === 1 ? 'ضروری' : 'مهم',
        status: document.getElementById('bk_st').value,
        totalPages: totalPages,
        readPages: readPages,
        readCount: readCount,
        queueOrder: desiredOrder,
        summary: document.getElementById('bk_s').value.trim()
      };
      STATE.books.unshift(target);
    }

    applyBookPriority(target, desiredOrder);
    saveState();
    closeModal();
    renderPage();
    showToast('اطلاعات کتاب ذخیره شد.');
  };

  /* -------------------- Inject Priority-1 Book in Monthly Page ------------ */
  const origRenderMonthly = window.renderMonthly;
  window.renderMonthly = function () {
    const baseHtml = origRenderMonthly ? origRenderMonthly() : '';
    const p1 = window.getPriorityOneBook();
    if (!p1) return baseHtml;

    const total = Math.max(1, Number(p1.totalPages) || 1);
    const read = Math.max(0, Number(p1.readPages) || 0);
    const pct = Math.min(100, Math.round((read / total) * 100));

    const p1Card =
      '<div class="card" style="border-right:4px solid var(--gold);background:#fffdf8;">' +
        '<div class="card-header">' +
          '<h3 class="card-title">⭐ کتاب اولویت ۱ این ماه (متصل به کتابخانه)</h3>' +
          '<div style="display:flex;gap:6px;flex-wrap:wrap;">' +
            '<span class="badge badge-gold">اولویت ۱</span>' +
            '<span class="badge badge-green">مطالعه بار ' + (p1.readCount || 1) + '</span>' +
            '<button class="btn btn-sm btn-outline" onclick="navigate(\'library\')">تغییر اولویت در کتابخانه</button>' +
            '<button class="btn btn-sm btn-green" onclick="navigate(\'daily\')">ثبت مطالعه امروز</button>' +
          '</div>' +
        '</div>' +
        '<div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:6px;">' +
          '<div><strong>' + esc(p1.title) + '</strong> <span style="color:var(--slate);font-size:0.84rem;">(' + esc(p1.author || '') + ')</span></div>' +
          '<span style="font-size:0.84rem;font-weight:700;">' + read + ' از ' + total + ' صفحه (' + pct + '%)</span>' +
        '</div>' +
        '<div class="progress-track"><div class="progress-fill" style="width:' + pct + '%"></div></div>' +
      '</div>';

    return baseHtml.replace('<div class="card"', p1Card + '<div class="card"');
  };
})();
