/* ==========================================================================
   Integrated Book Library, Multi-Round History, Monthly Reading Plan
   & Dashboard Reading Analytics (library-priority-addon.js v2)
   ========================================================================== */
(function () {
  'use strict';

  const BOOK_STATUSES = [
    'در انتظار مطالعه',
    'در حال مطالعه',
    'مطالعه‌شده',
    'متوقف‌شده',
    'نیازمند بازخوانی'
  ];

  const PRIORITY_MAP = {
    1: { label: 'اولویت یک', badge: 'badge-gold' },
    2: { label: 'اولویت دو', badge: 'badge-navy' },
    3: { label: 'اولویت سه', badge: 'badge-green' },
    0: { label: 'بدون اولویت', badge: 'badge-navy' }
  };

  const LIB_UI = {
    viewMode: 'card',        // 'card' | 'list'
    search: '',
    filterPriority: 'all',   // 'all' | '1' | '2' | '3' | '0'
    filterStatus: 'همه',
    showArchived: false,
    detailBookId: null,
    detailRoundId: null
  };

  function safeStr(v) {
    return v == null ? '' : String(v);
  }

  function mapOldStatus(st) {
    const s = safeStr(st).trim();
    if (BOOK_STATUSES.indexOf(s) !== -1) return s;
    if (s === 'خوانده‌شده') return 'مطالعه‌شده';
    if (s === 'شروع نشده' || s.indexOf('صف') !== -1) return 'در انتظار مطالعه';
    return 'در انتظار مطالعه';
  }

  function calcUniqueCoveredPages(logs, totalPages) {
    if (!Array.isArray(logs) || !logs.length) return 0;
    const intervals = [];
    logs.forEach(function (lg) {
      const f = Math.max(1, Number(lg.fromPage) || 1);
      const t = Math.min(totalPages, Math.max(f, Number(lg.toPage) || f));
      intervals.push([f, t]);
    });
    intervals.sort(function (a, b) { return a[0] - b[0]; });
    let merged = [intervals[0].slice()];
    for (let i = 1; i < intervals.length; i++) {
      const cur = intervals[i];
      const last = merged[merged.length - 1];
      if (cur[0] <= last[1] + 1) {
        last[1] = Math.max(last[1], cur[1]);
      } else {
        merged.push(cur.slice());
      }
    }
    return merged.reduce(function (sum, iv) { return sum + (iv[1] - iv[0] + 1); }, 0);
  }

  if (typeof STATE === 'undefined' || !STATE) return;
    if (!window.STATE) return;
    if (!Array.isArray(STATE.books)) STATE.books = [];
    if (!STATE.monthlyMainBooks || typeof STATE.monthlyMainBooks !== 'object') {
      STATE.monthlyMainBooks = {};
    }

    STATE.books.forEach(function (b) {
      b.translator = safeStr(b.translator);
      b.startDate = safeStr(b.startDate);
      b.summary = safeStr(b.summary);
      b.totalPages = Math.max(1, Number(b.totalPages) || 200);
      b.status = mapOldStatus(b.status);
      b.archived = !!b.archived;

      if (b.priorityLevel === undefined || b.priorityLevel === null) {
        const qo = Number(b.queueOrder) || 0;
        b.priorityLevel = (qo >= 1 && qo <= 3) ? qo : 0;
      } else {
        const pl = Number(b.priorityLevel);
        b.priorityLevel = (pl >= 1 && pl <= 3) ? pl : 0;
      }

      if (!Array.isArray(b.rounds) || !b.rounds.length) {
        const initialRead = Math.min(b.totalPages, Math.max(0, Number(b.readPages) || 0));
        const rdId = uid('rd');
        const initLogs = [];
        if (initialRead > 0) {
          initLogs.push({
            id: uid('lg'),
            date: b.startDate || todayISO(),
            fromPage: 1,
            toPage: initialRead,
            pages: initialRead,
            note: 'پیشرفت ثبت‌شده اولیه'
          });
        }
        b.rounds = [{
          id: rdId,
          roundNumber: Math.max(1, Number(b.readCount) || 1),
          status: b.status,
          startDate: b.startDate || (initialRead > 0 ? todayISO() : ''),
          endDate: b.status === 'مطالعه‌شده' ? todayISO() : '',
          logs: initLogs
        }];
        b.activeRoundId = rdId;
      }

      if (!b.activeRoundId || !b.rounds.some(function (r) { return r.id === b.activeRoundId; })) {
        b.activeRoundId = b.rounds[b.rounds.length - 1].id;
      }

      syncBookFromActiveRound(b, false);
    });
  }

  function getActiveRound(book) {
    if (!book || !Array.isArray(book.rounds) || !book.rounds.length) return null;
    return book.rounds.find(function (r) { return r.id === book.activeRoundId; }) || book.rounds[book.rounds.length - 1];
  }

  function getRoundStats(book, round) {
    const total = Math.max(1, Number(book.totalPages) || 1);
    const logs = (round && Array.isArray(round.logs)) ? round.logs.slice() : [];
    logs.sort(function (a, b) {
      if (a.date !== b.date) return safeStr(a.date).localeCompare(safeStr(b.date));
      return (Number(a.fromPage) || 0) - (Number(b.fromPage) || 0);
    });

    const uniqueRead = Math.min(total, calcUniqueCoveredPages(logs, total));
    const sumPages = logs.reduce(function (s, l) { return s + Math.max(0, Number(l.pages) || 0); }, 0);
    const remaining = Math.max(0, total - uniqueRead);
    const pct = Math.min(100, Math.round((uniqueRead / total) * 100));

    const dateSet = {};
    let lastDate = '';
    let lastToPage = 0;
    logs.forEach(function (l) {
      if (l.date) {
        dateSet[l.date] = true;
        if (!lastDate || l.date > lastDate) lastDate = l.date;
      }
      if ((Number(l.toPage) || 0) > lastToPage) lastToPage = Number(l.toPage) || 0;
    });

    const daysCount = Object.keys(dateSet).length;
    const avgPerDay = daysCount ? Math.round((sumPages / daysCount) * 10) / 10 : 0;

    return {
      totalPages: total,
      readPages: uniqueRead,
      totalLoggedPages: sumPages,
      remainingPages: remaining,
      pct: pct,
      daysCount: daysCount,
      avgPerDay: avgPerDay,
      lastDate: lastDate,
      startDate: (round && round.startDate) || (logs[0] ? logs[0].date : book.startDate) || '',
      endDate: (round && round.endDate) || '',
      lastToPage: lastToPage,
      sortedLogs: logs
    };
  }

  function syncBookFromActiveRound(book, persist) {
    const rd = getActiveRound(book);
    if (!rd) return;
    const st = getRoundStats(book, rd);
    book.readPages = st.readPages;
    if (!book.startDate && st.startDate) book.startDate = st.startDate;

    if (st.readPages >= st.totalPages) {
      rd.status = 'مطالعه‌شده';
      if (!rd.endDate) rd.endDate = st.lastDate || todayISO();
      book.status = 'مطالعه‌شده';
    } else if (st.readPages > 0 && rd.status === 'در انتظار مطالعه') {
      rd.status = 'در حال مطالعه';
      book.status = 'در حال مطالعه';
    } else if (rd.status === 'مطالعه‌شده' && st.readPages < st.totalPages) {
      rd.status = st.readPages > 0 ? 'در حال مطالعه' : 'در انتظار مطالعه';
      rd.endDate = '';
      book.status = rd.status;
    }

    const completedRounds = book.rounds.filter(function (r) { return r.status === 'مطالعه‌شده'; }).length;
    book.completedCount = completedRounds;
    book.readCount = book.rounds.length;

    if (book.id === 'b_maarefat' && STATE.pillars && Array.isArray(STATE.pillars.islamic)) {
      const ep = STATE.pillars.islamic.find(function (x) { return x.id === 'is3'; });
      if (ep) ep.progress = st.pct;
    }

    if (persist) saveState();
  }

  function checkOverlap(round, fromPage, toPage, excludeLogId) {
    if (!round || !Array.isArray(round.logs)) return null;
    for (let i = 0; i < round.logs.length; i++) {
      const lg = round.logs[i];
      if (excludeLogId && lg.id === excludeLogId) continue;
      const lf = Number(lg.fromPage) || 0;
      const lt = Number(lg.toPage) || 0;
      if (fromPage <= lt && toPage >= lf) {
        return lg;
      }
    }
    return null;
  }

  function addOrUpdateLog(bookId, roundId, logData, allowOverlap) {
    ensureData();
    const book = STATE.books.find(function (b) { return b.id === bookId; });
    if (!book) return { ok: false, error: 'کتاب یافت نشد.' };
    const round = roundId
      ? book.rounds.find(function (r) { return r.id === roundId; })
      : getActiveRound(book);
    if (!round) return { ok: false, error: 'دوره مطالعه یافت نشد.' };

    const fromPage = Number(logData.fromPage);
    const toPage = Number(logData.toPage);
    if (!fromPage || !toPage || fromPage < 1 || toPage < fromPage) {
      return { ok: false, error: 'بازه صفحات معتبر نیست (صفحه پایان باید بزرگ‌تر یا مساوی صفحه شروع باشد).' };
    }
    if (toPage > book.totalPages) {
      return { ok: false, error: 'شماره صفحه پایان (' + toPage + ') از تعداد کل صفحات کتاب (' + book.totalPages + ') بیشتر است.' };
    }

    if (!allowOverlap) {
      const overlap = checkOverlap(round, fromPage, toPage, logData.id || null);
      if (overlap) {
        return { ok: false, overlap: overlap };
      }
    }

    const pages = toPage - fromPage + 1;
    const dateVal = logData.date || todayISO();
    const noteVal = safeStr(logData.note).trim();

    if (logData.id) {
      const idx = round.logs.findIndex(function (l) { return l.id === logData.id; });
      if (idx !== -1) {
        round.logs[idx] = {
          id: logData.id,
          date: dateVal,
          fromPage: fromPage,
          toPage: toPage,
          pages: pages,
          note: noteVal
        };
      }
    } else {
      round.logs.push({
        id: uid('lg'),
        date: dateVal,
        fromPage: fromPage,
        toPage: toPage,
        pages: pages,
        note: noteVal
      });
    }

    if (!round.startDate || dateVal < round.startDate) {
      round.startDate = dateVal;
    }

    const wasDone = round.status === 'مطالعه‌شده';
    syncBookFromActiveRound(book, true);
    const nowDone = round.status === 'مطالعه‌شده';

    return { ok: true, pages: pages, completedNow: !wasDone && nowDone, book: book, round: round };
  }

  function deleteLog(bookId, roundId, logId) {
    ensureData();
    const book = STATE.books.find(function (b) { return b.id === bookId; });
    if (!book) return;
    const round = book.rounds.find(function (r) { return r.id === roundId; });
    if (!round) return;
    round.logs = round.logs.filter(function (l) { return l.id !== logId; });
    syncBookFromActiveRound(book, true);
  }

  function getMonthKey(year, month) {
    const y = year || (UI && UI.selectedYear) || (STATE.settings && STATE.settings.currentYear) || 1;
    const m = month || (UI && UI.selectedMonth) || (STATE.settings && STATE.settings.currentMonth) || 1;
    return y + '-' + m;
  }

  function getMonthlyMainBook(year, month) {
    ensureData();
    const key = getMonthKey(year, month);
    const savedId = STATE.monthlyMainBooks[key];
    if (savedId === '__NONE__') return null;
    if (savedId) {
      const found = STATE.books.find(function (b) { return b.id === savedId; });
      if (found) return found;
    }
    const activeBooks = STATE.books.filter(function (b) { return !b.archived; });
    const p1 = activeBooks.find(function (b) { return Number(b.priorityLevel) === 1; });
    if (p1) return p1;
    const reading = activeBooks.find(function (b) { return b.status === 'در حال مطالعه'; });
    return reading || activeBooks[0] || null;
  }

  function getCurrentMonthReadingStats() {
    ensureData();
    const today = todayISO();
    const ymPrefix = today.slice(0, 7); // YYYY-MM
    let todayPages = 0;
    let monthPages = 0;
    let totalCompletedRounds = 0;
    let waitingCount = 0;
    let completedBooks = 0;
    const byDate = {};

    STATE.books.forEach(function (b) {
      if (!b.archived) {
        if (b.status === 'در انتظار مطالعه') waitingCount += 1;
        if (b.status === 'مطالعه‌شده' || (b.completedCount || 0) > 0) completedBooks += 1;
      }
      (b.rounds || []).forEach(function (r) {
        if (r.status === 'مطالعه‌شده') totalCompletedRounds += 1;
        (r.logs || []).forEach(function (lg) {
          const p = Number(lg.pages) || 0;
          if (lg.date === today) todayPages += p;
          if (safeStr(lg.date).indexOf(ymPrefix) === 0) {
            monthPages += p;
            byDate[lg.date] = (byDate[lg.date] || 0) + p;
          }
        });
      });
    });

    const dailySeries = [];
    for (let i = 13; i >= 0; i--) {
      const d = addDays(today, -i);
      dailySeries.push({
        label: d.slice(8, 10),
        value: byDate[d] || 0,
        labelVal: (byDate[d] || 0) ? String(byDate[d]) : '',
        color: d === today ? '#c8a45d' : '#1b4d3e'
      });
    }

    return {
      todayPages: todayPages,
      monthPages: monthPages,
      waitingCount: waitingCount,
      completedBooks: completedBooks,
      totalCompletedRounds: totalCompletedRounds,
      dailySeries: dailySeries
    };
  }

  /* -------------------- Expose Shared Manager ----------------------------- */
  window.ReadingManager = {
    BOOK_STATUSES: BOOK_STATUSES,
    PRIORITY_MAP: PRIORITY_MAP,
    ensureData: ensureData,
    getActiveRound: getActiveRound,
    getRoundStats: getRoundStats,
    syncBookFromActiveRound: syncBookFromActiveRound,
    checkOverlap: checkOverlap,
    addOrUpdateLog: addOrUpdateLog,
    deleteLog: deleteLog,
    getMonthKey: getMonthKey,
    getMonthlyMainBook: getMonthlyMainBook,
    getCurrentMonthReadingStats: getCurrentMonthReadingStats
  };

  window.getPriorityOneBook = function () {
    return getMonthlyMainBook(STATE.settings.currentYear, STATE.settings.currentMonth);
  };

  /* -------------------- Book Actions -------------------------------------- */
  window.rmSetMonthlyBook = function (bookId, year, month) {
    ensureData();
    const key = getMonthKey(year, month);
    STATE.monthlyMainBooks[key] = bookId || '__NONE__';
    saveState();
    renderPage();
    if (!bookId || bookId === '__NONE__') {
      showToast('کتاب اصلی این ماه از برنامه ماهانه خارج شد (سوابق کتابخانه حفظ شدند).');
    } else {
      const b = STATE.books.find(function (x) { return x.id === bookId; });
      showToast('کتاب «' + (b ? b.title : '') + '» به عنوان کتاب اصلی ماه انتخاب شد.');
    }
  };

  window.rmToggleArchiveBook = function (bookId) {
    ensureData();
    const b = STATE.books.find(function (x) { return x.id === bookId; });
    if (!b) return;
    b.archived = !b.archived;
    saveState();
    renderPage();
    showToast(b.archived ? 'کتاب آرشیو شد (سوابق محفوظ است).' : 'کتاب از آرشیو خارج شد.');
  };

  window.rmStartNewRound = function (bookId) {
    ensureData();
    const b = STATE.books.find(function (x) { return x.id === bookId; });
    if (!b) return;
    const nextNum = b.rounds.length + 1;
    const newRd = {
      id: uid('rd'),
      roundNumber: nextNum,
      status: 'در حال مطالعه',
      startDate: todayISO(),
      endDate: '',
      logs: []
    };
    b.rounds.push(newRd);
    b.activeRoundId = newRd.id;
    b.status = 'در حال مطالعه';
    syncBookFromActiveRound(b, true);
    LIB_UI.detailRoundId = newRd.id;
    renderPage();
    showToast('نوبت ' + nextNum + ' مطالعه «' + b.title + '» آغاز شد. سوابق دوره‌های قبلی کاملاً حفظ شدند.');
  };

  window.rmSwitchActiveRound = function (bookId, roundId) {
    ensureData();
    const b = STATE.books.find(function (x) { return x.id === bookId; });
    if (!b) return;
    b.activeRoundId = roundId;
    LIB_UI.detailRoundId = roundId;
    syncBookFromActiveRound(b, true);
    renderPage();
  };

  window.rmOpenBookDetail = function (bookId) {
    ensureData();
    const b = STATE.books.find(function (x) { return x.id === bookId; });
    if (!b) return;
    LIB_UI.detailBookId = bookId;
    LIB_UI.detailRoundId = b.activeRoundId;
    if (UI.page !== 'library') {
      navigate('library');
    } else {
      renderPage();
    }
  };

  window.rmCloseBookDetail = function () {
    LIB_UI.detailBookId = null;
    LIB_UI.detailRoundId = null;
    renderPage();
  };

  window.rmSetLibFilter = function (field, val) {
    LIB_UI[field] = val;
    renderPage();
  };

  window.rmDeleteBook = function (bookId) {
    openConfirmModal('حذف کتاب', 'آیا از حذف کامل این کتاب و تاریخچه آن مطمئن هستید؟ (اگر می‌خواهید سوابق بماند، از «آرشیو» استفاده کنید.)', function () {
      STATE.books = STATE.books.filter(function (x) { return x.id !== bookId; });
      if (LIB_UI.detailBookId === bookId) LIB_UI.detailBookId = null;
      saveState();
      renderPage();
      showToast('کتاب حذف شد.');
    });
  };

  /* -------------------- Add / Edit Book Modal ----------------------------- */
  window.openBookModal = function (bookId) {
    ensureData();
    const b = bookId
      ? STATE.books.find(function (x) { return x.id === bookId; })
      : {
          id: '', title: '', author: '', translator: '', domain: 'علوم اسلامی',
          totalPages: 250, status: 'در انتظار مطالعه', priorityLevel: 1,
          startDate: todayISO(), summary: '', archived: false
        };

    openModal(bookId ? 'ویرایش اطلاعات کتاب' : 'افزودن کتاب جدید به کتابخانه',
      '<div class="form-grid">' +
        '<div class="form-group"><label>عنوان کتاب *</label><input id="bk_title" value="' + esc(b.title) + '" /></div>' +
        '<div class="form-group"><label>نام نویسنده</label><input id="bk_author" value="' + esc(b.author) + '" /></div>' +
        '<div class="form-group"><label>نام مترجم (اختیاری)</label><input id="bk_trans" value="' + esc(b.translator || '') + '" /></div>' +
        '<div class="form-group"><label>تعداد کل صفحات *</label><input id="bk_pages" type="number" min="1" value="' + (Number(b.totalPages) || 250) + '" /></div>' +
        '<div class="form-group"><label>موضوع یا دسته‌بندی</label><select id="bk_domain">' +
          CATEGORIES.map(function (c) { return '<option' + (c === b.domain ? ' selected' : '') + '>' + c + '</option>'; }).join('') +
        '</select></div>' +
        '<div class="form-group"><label>اولویت مطالعه</label><select id="bk_pri">' +
          '<option value="1"' + (Number(b.priorityLevel) === 1 ? ' selected' : '') + '>اولویت یک</option>' +
          '<option value="2"' + (Number(b.priorityLevel) === 2 ? ' selected' : '') + '>اولویت دو</option>' +
          '<option value="3"' + (Number(b.priorityLevel) === 3 ? ' selected' : '') + '>اولویت سه</option>' +
          '<option value="0"' + (Number(b.priorityLevel) === 0 ? ' selected' : '') + '>بدون اولویت</option>' +
        '</select></div>' +
        '<div class="form-group"><label>وضعیت مطالعه</label><select id="bk_status">' +
          BOOK_STATUSES.map(function (s) { return '<option' + (s === b.status ? ' selected' : '') + '>' + s + '</option>'; }).join('') +
        '</select></div>' +
        '<div class="form-group"><label>تاریخ شروع مطالعه</label><input id="bk_start" type="date" value="' + esc(b.startDate || '') + '" /></div>' +
        '<div class="form-group full"><label>توضیحات شخصی</label><textarea id="bk_summary">' + esc(b.summary || '') + '</textarea></div>' +
      '</div>' +
      '<div class="modal-actions">' +
        '<button class="btn btn-outline" onclick="closeModal()">انصراف</button>' +
        '<button class="btn btn-green" onclick="rmSaveBook(\'' + (bookId || '') + '\')">ذخیره کتاب</button>' +
      '</div>'
    );
  };

  window.rmSaveBook = function (bookId) {
    ensureData();
    const title = document.getElementById('bk_title').value.trim();
    if (!title) { showToast('لطفاً عنوان کتاب را وارد کنید.'); return; }
    const totalPages = Math.max(1, Number(document.getElementById('bk_pages').value || 200));
    const priorityLevel = Number(document.getElementById('bk_pri').value || 0);
    const status = document.getElementById('bk_status').value;
    const startDate = document.getElementById('bk_start').value || '';

    if (bookId) {
      const b = STATE.books.find(function (x) { return x.id === bookId; });
      if (b) {
        b.title = title;
        b.author = document.getElementById('bk_author').value.trim();
        b.translator = document.getElementById('bk_trans').value.trim();
        b.totalPages = totalPages;
        b.domain = document.getElementById('bk_domain').value;
        b.priorityLevel = priorityLevel;
        b.status = status;
        b.startDate = startDate;
        b.summary = document.getElementById('bk_summary').value.trim();
        const rd = getActiveRound(b);
        if (rd) {
          rd.status = status;
          if (startDate && !rd.startDate) rd.startDate = startDate;
        }
        syncBookFromActiveRound(b, false);
      }
    } else {
      const rdId = uid('rd');
      const newBook = {
        id: uid('b'),
        title: title,
        author: document.getElementById('bk_author').value.trim(),
        translator: document.getElementById('bk_trans').value.trim(),
        domain: document.getElementById('bk_domain').value,
        totalPages: totalPages,
        readPages: 0,
        status: status,
        priorityLevel: priorityLevel,
        startDate: startDate,
        summary: document.getElementById('bk_summary').value.trim(),
        archived: false,
        readCount: 1,
        completedCount: status === 'مطالعه‌شده' ? 1 : 0,
        activeRoundId: rdId,
        rounds: [{
          id: rdId,
          roundNumber: 1,
          status: status,
          startDate: startDate,
          endDate: status === 'مطالعه‌شده' ? todayISO() : '',
          logs: []
        }]
      };
      STATE.books.unshift(newBook);
    }

    saveState();
    closeModal();
    renderPage();
    showToast('اطلاعات کتاب با موفقیت ذخیره شد.');
  };

  /* -------------------- Add / Edit Reading Log Modal ---------------------- */
  window.rmOpenLogModal = function (bookId, roundId, logId) {
    ensureData();
    const book = STATE.books.find(function (b) { return b.id === bookId; });
    if (!book) return;
    const round = roundId
      ? book.rounds.find(function (r) { return r.id === roundId; })
      : getActiveRound(book);
    if (!round) return;

    const st = getRoundStats(book, round);
    const existing = logId ? round.logs.find(function (l) { return l.id === logId; }) : null;
    const defFrom = existing ? existing.fromPage : Math.min(book.totalPages, st.lastToPage + 1);
    const defTo = existing ? existing.toPage : Math.min(book.totalPages, defFrom + 9);
    const defDate = existing ? existing.date : (UI.selectedDate || todayISO());

    openModal(existing ? 'ویرایش رکورد مطالعه' : 'ثبت مطالعه برای «' + book.title + '» (نوبت ' + round.roundNumber + ')',
      '<div class="form-grid">' +
        '<div class="form-group"><label>تاریخ مطالعه</label><input id="rl_date" type="date" value="' + esc(defDate) + '" /></div>' +
        '<div class="form-group"><label>تعداد صفحات (محاسبه خودکار)</label><input id="rl_calc" type="text" readonly value="' + Math.max(0, defTo - defFrom + 1) + ' صفحه" style="background:var(--cream);font-weight:700;" /></div>' +
        '<div class="form-group"><label>از صفحه</label><input id="rl_from" type="number" min="1" max="' + book.totalPages + '" value="' + defFrom + '" oninput="rmUpdateCalcPages()" /></div>' +
        '<div class="form-group"><label>تا صفحه (حداکثر ' + book.totalPages + ')</label><input id="rl_to" type="number" min="1" max="' + book.totalPages + '" value="' + defTo + '" oninput="rmUpdateCalcPages()" /></div>' +
        '<div class="form-group full"><label>یادداشت و توضیحات روزانه</label><textarea id="rl_note" placeholder="نکات مهم یا خلاصه مطالعه...">' + esc(existing ? existing.note : '') + '</textarea></div>' +
      '</div>' +
      '<div class="modal-actions">' +
        '<button class="btn btn-outline" onclick="closeModal()">انصراف</button>' +
        '<button class="btn btn-green" onclick="rmSubmitLogModal(\'' + book.id + '\',\'' + round.id + '\',\'' + (logId || '') + '\',false)">ذخیره رکورد مطالعه</button>' +
      '</div>'
    );
  };

  window.rmUpdateCalcPages = function () {
    const f = Number(document.getElementById('rl_from')?.value || 0);
    const t = Number(document.getElementById('rl_to')?.value || 0);
    const out = document.getElementById('rl_calc');
    if (out) {
      out.value = (f >= 1 && t >= f) ? ((t - f + 1) + ' صفحه') : 'بازه نامعتبر';
    }
  };

  window.rmSubmitLogModal = function (bookId, roundId, logId, allowOverlap) {
    const payload = {
      id: logId || null,
      date: document.getElementById('rl_date')?.value || todayISO(),
      fromPage: Number(document.getElementById('rl_from')?.value || 0),
      toPage: Number(document.getElementById('rl_to')?.value || 0),
      note: document.getElementById('rl_note')?.value || ''
    };
    const res = addOrUpdateLog(bookId, roundId, payload, allowOverlap);
    if (!res.ok && res.overlap) {
      const ov = res.overlap;
      openConfirmModal(
        'هشدار همپوشانی بازه صفحات',
        'بازه صفحه <strong>' + payload.fromPage + ' تا ' + payload.toPage + '</strong> با رکورد قبلی (صفحه ' + ov.fromPage + ' تا ' + ov.toPage + ' در تاریخ ' + formatPersianDate(ov.date) + ') همپوشانی دارد. آیا مایلید به‌عنوان بازخوانی یا اصلاح ثبت شود؟',
        function () {
          const r2 = addOrUpdateLog(bookId, roundId, payload, true);
          if (r2.ok) {
            renderPage();
            showToast(r2.pages + ' صفحه مطالعه ثبت شد.');
          }
        },
        'بله، به‌عنوان بازخوانی/اصلاح ثبت کن'
      );
      return;
    }
    if (!res.ok) {
      showToast(res.error || 'خطا در ثبت مطالعه');
      return;
    }
    closeModal();
    renderPage();
    showToast(res.completedNow
      ? 'تبریک! دوره مطالعه کتاب «' + res.book.title + '» با موفقیت کامل شد.'
      : (res.pages + ' صفحه مطالعه با موفقیت ثبت شد.'));
  };

  window.rmConfirmDeleteLog = function (bookId, roundId, logId) {
    openConfirmModal('حذف رکورد مطالعه', 'آیا از حذف این رکورد مطالعه مطمئن هستید؟ آمار و نمودار پیشرفت به‌صورت خودکار به‌روزرسانی می‌شوند.', function () {
      deleteLog(bookId, roundId, logId);
      renderPage();
      showToast('رکورد مطالعه حذف و آمار به‌روزرسانی شد.');
    });
  };

  /* -------------------- Book Detail & History View ------------------------ */
  function renderBookDetailView(book) {
    const round = book.rounds.find(function (r) { return r.id === LIB_UI.detailRoundId; }) || getActiveRound(book);
    const st = getRoundStats(book, round);
    const pri = PRIORITY_MAP[book.priorityLevel] || PRIORITY_MAP[0];

    const totalAllRoundsPages = book.rounds.reduce(function (sum, r) {
      return sum + getRoundStats(book, r).totalLoggedPages;
    }, 0);

    const chartItems = st.sortedLogs.slice(-12).map(function (lg) {
      return {
        label: safeStr(lg.date).slice(5),
        value: Number(lg.pages) || 0,
        labelVal: (lg.pages || 0) + 'ص',
        color: '#1b4d3e'
      };
    });

    return (
      '<div class="page-header">' +
        '<div>' +
          '<button class="btn btn-sm btn-outline" onclick="rmCloseBookDetail()" style="margin-bottom:8px;">→ بازگشت به کتابخانه</button>' +
          '<h2 class="page-title">📖 ' + esc(book.title) + '</h2>' +
          '<p class="page-sub">' + esc(book.author || 'نویسنده نامشخص') + (book.translator ? ' • مترجم: ' + esc(book.translator) : '') + ' • ' + esc(book.domain) + '</p>' +
        '</div>' +
        '<div style="display:flex;gap:8px;flex-wrap:wrap;">' +
          '<span class="badge ' + pri.badge + '">' + pri.label + '</span>' +
          '<button class="btn btn-sm btn-green" onclick="rmOpenLogModal(\'' + book.id + '\',\'' + round.id + '\')">+ ثبت مطالعه جدید</button>' +
          '<button class="btn btn-sm btn-gold" onclick="rmStartNewRound(\'' + book.id + '\')">🔄 شروع نوبت بعدی (دور ' + (book.rounds.length + 1) + ')</button>' +
          '<button class="btn btn-sm btn-outline" onclick="openBookModal(\'' + book.id + '\')">✏️ ویرایش کتاب</button>' +
        '</div>' +
      '</div>' +

      /* Rounds Tabs */
      '<div class="card">' +
        '<div class="card-header">' +
          '<h3 class="card-title">🔁 دوره‌های مطالعه این کتاب (' + book.rounds.length + ' دوره • تکمیل‌شده: ' + (book.completedCount || 0) + ' بار • کل صفحات تمام دوره‌ها: ' + totalAllRoundsPages + ')</h3>' +
        '</div>' +
        '<div class="tabs" style="margin-bottom:0;border-bottom:none;padding-bottom:0;">' +
          book.rounds.map(function (r) {
            const rst = getRoundStats(book, r);
            const activeCls = r.id === round.id ? 'active' : '';
            return '<button class="tab-btn ' + activeCls + '" onclick="rmSwitchActiveRound(\'' + book.id + '\',\'' + r.id + '\')">نوبت ' + r.roundNumber + ' (' + esc(r.status) + ' — ' + rst.pct + '%)</button>';
          }).join('') +
        '</div>' +
      '</div>' +

      /* Round KPIs */
      '<div class="grid grid-4" style="margin-bottom:18px;">' +
        '<div class="kpi-card green">' +
          '<span class="kpi-label">پیشرفت نوبت ' + round.roundNumber + '</span>' +
          '<span class="kpi-val">' + st.pct + '%</span>' +
          '<div class="progress-track"><div class="progress-fill" style="width:' + st.pct + '%"></div></div>' +
          '<span class="kpi-sub">' + st.readPages + ' از ' + st.totalPages + ' صفحه (' + st.remainingPages + ' باقی‌مانده)</span>' +
        '</div>' +
        '<div class="kpi-card gold">' +
          '<span class="kpi-label">تعداد روزهای مطالعه و میانگین</span>' +
          '<span class="kpi-val">' + st.daysCount + ' روز</span>' +
          '<span class="kpi-sub">میانگین: ' + st.avgPerDay + ' صفحه در روز</span>' +
        '</div>' +
        '<div class="kpi-card">' +
          '<span class="kpi-label">تاریخ شروع / آخرین مطالعه</span>' +
          '<span class="kpi-val" style="font-size:0.95rem;">' + (st.startDate ? formatPersianDate(st.startDate) : 'ثبت نشده') + '</span>' +
          '<span class="kpi-sub">آخرین ثبت: ' + (st.lastDate ? formatPersianDate(st.lastDate) : '—') + '</span>' +
        '</div>' +
        '<div class="kpi-card">' +
          '<span class="kpi-label">وضعیت دوره / تاریخ اتمام</span>' +
          '<span class="kpi-val" style="font-size:1rem;">' + esc(round.status) + '</span>' +
          '<span class="kpi-sub">اتمام: ' + (st.endDate ? formatPersianDate(st.endDate) : 'در جریان') + '</span>' +
        '</div>' +
      '</div>' +

      /* Progress Chart */
      '<div class="card">' +
        '<div class="card-header"><h3 class="card-title">📊 نمودار روند مطالعه نوبت ' + round.roundNumber + '</h3></div>' +
        (chartItems.length
          ? renderBarChartSVG(chartItems)
          : '<p style="font-size:0.84rem;color:var(--slate);">هنوز رکورد مطالعه‌ای برای این نوبت ثبت نشده است.</p>') +
      '</div>' +

      /* Daily History Table */
      '<div class="card">' +
        '<div class="card-header">' +
          '<h3 class="card-title">📅 تاریخچه روزانه مطالعه (نوبت ' + round.roundNumber + ')</h3>' +
          '<button class="btn btn-sm btn-green" onclick="rmOpenLogModal(\'' + book.id + '\',\'' + round.id + '\')">+ ثبت رکورد</button>' +
        '</div>' +
        (st.sortedLogs.length ? (
          '<div style="overflow-x:auto;">' +
            '<table style="width:100%;border-collapse:collapse;font-size:0.84rem;">' +
              '<thead><tr style="background:var(--cream);text-align:right;border-bottom:2px solid var(--border);">' +
                '<th style="padding:8px;">تاریخ</th>' +
                '<th style="padding:8px;">از صفحه</th>' +
                '<th style="padding:8px;">تا صفحه</th>' +
                '<th style="padding:8px;">تعداد صفحات</th>' +
                '<th style="padding:8px;">یادداشت</th>' +
                '<th style="padding:8px;">عملیات</th>' +
              '</tr></thead><tbody>' +
              st.sortedLogs.slice().reverse().map(function (lg) {
                return '<tr style="border-bottom:1px solid var(--border);">' +
                  '<td style="padding:8px;">' + formatPersianDate(lg.date) + '</td>' +
                  '<td style="padding:8px;">' + lg.fromPage + '</td>' +
                  '<td style="padding:8px;">' + lg.toPage + '</td>' +
                  '<td style="padding:8px;"><strong>' + lg.pages + ' صفحه</strong></td>' +
                  '<td style="padding:8px;color:var(--slate);">' + esc(lg.note || '—') + '</td>' +
                  '<td style="padding:8px;white-space:nowrap;">' +
                    '<button class="btn btn-sm btn-outline" onclick="rmOpenLogModal(\'' + book.id + '\',\'' + round.id + '\',\'' + lg.id + '\')">✏️</button> ' +
                    '<button class="btn btn-sm btn-danger" onclick="rmConfirmDeleteLog(\'' + book.id + '\',\'' + round.id + '\',\'' + lg.id + '\')">🗑️</button>' +
                  '</td>' +
                '</tr>';
              }).join('') +
            '</tbody></table>' +
          '</div>'
        ) : '<p style="font-size:0.84rem;color:var(--slate);">هنوز هیچ سابقه مطالعه‌ای ثبت نشده است.</p>') +
      '</div>'
    );
  }

  /* -------------------- Override Library Page ----------------------------- */
  window.renderLibrary = function () {
    ensureData();
    if (LIB_UI.detailBookId) {
      const target = STATE.books.find(function (b) { return b.id === LIB_UI.detailBookId; });
      if (target) return renderBookDetailView(target);
      LIB_UI.detailBookId = null;
    }

    const q = LIB_UI.search.trim().toLowerCase();
    const curMain = getMonthlyMainBook(STATE.settings.currentYear, STATE.settings.currentMonth);

    const filtered = STATE.books.filter(function (b) {
      if (!LIB_UI.showArchived && b.archived) return false;
      if (LIB_UI.filterPriority !== 'all' && String(b.priorityLevel) !== LIB_UI.filterPriority) return false;
      if (LIB_UI.filterStatus !== 'همه' && b.status !== LIB_UI.filterStatus) return false;
      if (q) {
        const hay = (b.title + ' ' + b.author + ' ' + b.translator + ' ' + b.domain).toLowerCase();
        if (hay.indexOf(q) === -1) return false;
      }
      return true;
    }).sort(function (a, b) {
      const pa = a.priorityLevel === 0 ? 99 : a.priorityLevel;
      const pb = b.priorityLevel === 0 ? 99 : b.priorityLevel;
      return pa - pb;
    });

    return (
      '<div class="page-header">' +
        '<div>' +
          '<h2 class="page-title">۱۴. کتابخانه و مدیریت مطالعه (' + filtered.length + ' کتاب)</h2>' +
          '<p class="page-sub">کتاب اصلی ماه جاری: <strong>' + (curMain ? esc(curMain.title) : 'انتخاب نشده') + '</strong> — مدیریت اولویت‌ها، دوره‌های مطالعه و سوابق روزانه</p>' +
        '</div>' +
        '<div style="display:flex;gap:8px;flex-wrap:wrap;">' +
          '<button class="btn btn-sm ' + (LIB_UI.viewMode === 'card' ? 'btn-primary' : 'btn-outline') + '" onclick="rmSetLibFilter(\'viewMode\',\'card\')">کارت</button>' +
          '<button class="btn btn-sm ' + (LIB_UI.viewMode === 'list' ? 'btn-primary' : 'btn-outline') + '" onclick="rmSetLibFilter(\'viewMode\',\'list\')">فهرست</button>' +
          '<button class="btn btn-green" onclick="openBookModal()">+ افزودن کتاب جدید</button>' +
        '</div>' +
      '</div>' +

      /* Search & Filters Bar */
      '<div class="card" style="padding:12px 14px;">' +
        '<div class="grid grid-4" style="gap:10px;align-items:center;">' +
          '<input type="text" placeholder="جست‌وجو (عنوان، نویسنده، مترجم)..." value="' + esc(LIB_UI.search) + '" oninput="rmSetLibFilter(\'search\',this.value)" />' +
          '<select onchange="rmSetLibFilter(\'filterPriority\',this.value)">' +
            '<option value="all"' + (LIB_UI.filterPriority === 'all' ? ' selected' : '') + '>همه اولویت‌ها</option>' +
            '<option value="1"' + (LIB_UI.filterPriority === '1' ? ' selected' : '') + '>اولویت یک</option>' +
            '<option value="2"' + (LIB_UI.filterPriority === '2' ? ' selected' : '') + '>اولویت دو</option>' +
            '<option value="3"' + (LIB_UI.filterPriority === '3' ? ' selected' : '') + '>اولویت سه</option>' +
            '<option value="0"' + (LIB_UI.filterPriority === '0' ? ' selected' : '') + '>بدون اولویت</option>' +
          '</select>' +
          '<select onchange="rmSetLibFilter(\'filterStatus\',this.value)">' +
            '<option value="همه">همه وضعیت‌ها</option>' +
            BOOK_STATUSES.map(function (s) {
              return '<option' + (s === LIB_UI.filterStatus ? ' selected' : '') + '>' + s + '</option>';
            }).join('') +
          '</select>' +
          '<label class="switch-wrap" style="margin:0;font-size:0.8rem;">' +
            '<input type="checkbox"' + (LIB_UI.showArchived ? ' checked' : '') + ' onchange="rmSetLibFilter(\'showArchived\',this.checked)" />' +
            '<span>نمایش کتاب‌های آرشیوشده</span>' +
          '</label>' +
        '</div>' +
      '</div>' +

      (filtered.length === 0
        ? '<div class="card"><p style="color:var(--slate);font-size:0.88rem;">کتابی با این فیلتر یافت نشد.</p></div>'
        : (LIB_UI.viewMode === 'card'
          ? '<div class="grid grid-2">' + filtered.map(function (b) {
              const rd = getActiveRound(b);
              const st = getRoundStats(b, rd);
              const pri = PRIORITY_MAP[b.priorityLevel] || PRIORITY_MAP[0];
              const isMain = curMain && curMain.id === b.id;
              return (
                '<div class="card" style="margin-bottom:0;' + (isMain ? 'border-right:4px solid var(--gold);background:#fffdf8;' : '') + (b.archived ? 'opacity:0.72;' : '') + '">' +
                  '<div class="card-header">' +
                    '<div>' +
                      '<h3 class="card-title">' + esc(b.title) + (b.archived ? ' <span class="badge badge-danger">آرشیو</span>' : '') + '</h3>' +
                      '<div style="font-size:0.78rem;color:var(--slate);">' + esc(b.author || 'نامشخص') + (b.translator ? ' • مترجم: ' + esc(b.translator) : '') + ' • ' + esc(b.domain) + '</div>' +
                    '</div>' +
                    '<div style="display:flex;gap:5px;flex-wrap:wrap;">' +
                      (isMain ? '<span class="badge badge-gold">⭐ کتاب ماه</span>' : '') +
                      '<span class="badge ' + pri.badge + '">' + pri.label + '</span>' +
                      '<span class="badge badge-green">نوبت ' + (rd ? rd.roundNumber : 1) + '</span>' +
                    '</div>' +
                  '</div>' +
                  '<div style="display:flex;justify-content:space-between;font-size:0.78rem;margin-bottom:4px;">' +
                    '<span>' + st.readPages + ' از ' + st.totalPages + ' صفحه • وضعیت: <strong>' + esc(b.status) + '</strong></span>' +
                    '<strong>' + st.pct + '%</strong>' +
                  '</div>' +
                  '<div class="progress-track" style="margin-bottom:10px;"><div class="progress-fill" style="width:' + st.pct + '%"></div></div>' +
                  '<div style="display:flex;gap:6px;flex-wrap:wrap;">' +
                    '<button class="btn btn-sm btn-primary" onclick="rmOpenBookDetail(\'' + b.id + '\')">📊 سابقه و آمار</button>' +
                    '<button class="btn btn-sm btn-green" onclick="rmOpenLogModal(\'' + b.id + '\',\'' + (rd ? rd.id : '') + '\')">+ ثبت مطالعه</button>' +
                    (!isMain ? '<button class="btn btn-sm btn-gold" onclick="rmSetMonthlyBook(\'' + b.id + '\')">⭐ انتخاب برای ماه</button>' : '') +
                    '<button class="btn btn-sm btn-outline" onclick="openBookModal(\'' + b.id + '\')">✏️ ویرایش</button>' +
                    '<button class="btn btn-sm btn-outline" onclick="rmToggleArchiveBook(\'' + b.id + '\')">' + (b.archived ? '♻️ خروج از آرشیو' : '📦 آرشیو') + '</button>' +
                    '<button class="btn btn-sm btn-danger" onclick="rmDeleteBook(\'' + b.id + '\')">حذف</button>' +
                  '</div>' +
                '</div>'
              );
            }).join('') + '</div>'
          : '<div class="card" style="overflow-x:auto;"><table style="width:100%;border-collapse:collapse;font-size:0.83rem;">' +
              '<thead><tr style="background:var(--cream);text-align:right;border-bottom:2px solid var(--border);">' +
                '<th style="padding:8px;">عنوان و نویسنده</th><th style="padding:8px;">اولویت</th><th style="padding:8px;">وضعیت</th><th style="padding:8px;">نوبت</th><th style="padding:8px;">پیشرفت</th><th style="padding:8px;">عملیات</th>' +
              '</tr></thead><tbody>' +
              filtered.map(function (b) {
                const rd = getActiveRound(b);
                const st = getRoundStats(b, rd);
                const pri = PRIORITY_MAP[b.priorityLevel] || PRIORITY_MAP[0];
                return '<tr style="border-bottom:1px solid var(--border);">' +
                  '<td style="padding:8px;"><strong>' + esc(b.title) + '</strong><div style="font-size:0.75rem;color:var(--slate);">' + esc(b.author) + '</div></td>' +
                  '<td style="padding:8px;"><span class="badge ' + pri.badge + '">' + pri.label + '</span></td>' +
                  '<td style="padding:8px;">' + esc(b.status) + '</td>' +
                  '<td style="padding:8px;">بار ' + (rd ? rd.roundNumber : 1) + '</td>' +
                  '<td style="padding:8px;">' + st.readPages + '/' + st.totalPages + ' (' + st.pct + '%)</td>' +
                  '<td style="padding:8px;white-space:nowrap;">' +
                    '<button class="btn btn-sm btn-primary" onclick="rmOpenBookDetail(\'' + b.id + '\')">آمار</button> ' +
                    '<button class="btn btn-sm btn-outline" onclick="openBookModal(\'' + b.id + '\')">ویرایش</button>' +
                  '</td>' +
                '</tr>';
              }).join('') +
            '</tbody></table></div>'
        ))
    );
  };

  /* -------------------- Monthly Reading Plan Injection -------------------- */
  const origRenderMonthly = window.renderMonthly;
  window.renderMonthly = function () {
    ensureData();
    const baseHtml = origRenderMonthly ? origRenderMonthly() : '';
    const y = UI.selectedYear;
    const m = UI.selectedMonth;
    const mainBook = getMonthlyMainBook(y, m);
    const activeBooks = STATE.books.filter(function (b) { return !b.archived; });
    const p1Books = activeBooks.filter(function (b) { return Number(b.priorityLevel) === 1; });
    const otherBooks = activeBooks.filter(function (b) { return Number(b.priorityLevel) !== 1; });

    let mainBlock = '<p style="font-size:0.84rem;color:var(--slate);">کتابی برای این ماه انتخاب نشده است. از فهرست زیر یک کتاب انتخاب کنید.</p>';
    if (mainBook) {
      const rd = getActiveRound(mainBook);
      const st = getRoundStats(mainBook, rd);
      const pri = PRIORITY_MAP[mainBook.priorityLevel] || PRIORITY_MAP[0];
      mainBlock =
        '<div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:8px;">' +
          '<div>' +
            '<strong style="font-size:1rem;color:var(--navy);">' + esc(mainBook.title) + '</strong> ' +
            '<span style="font-size:0.82rem;color:var(--slate);">(' + esc(mainBook.author || '') + ')</span> ' +
            '<span class="badge ' + pri.badge + '">' + pri.label + '</span> ' +
            '<span class="badge badge-green">نوبت ' + (rd ? rd.roundNumber : 1) + '</span>' +
          '</div>' +
          '<div style="display:flex;gap:6px;flex-wrap:wrap;">' +
            '<button class="btn btn-sm btn-primary" onclick="rmOpenBookDetail(\'' + mainBook.id + '\')">📊 سابقه کتاب</button>' +
            '<button class="btn btn-sm btn-green" onclick="navigate(\'daily\')">📖 ثبت مطالعه روزانه</button>' +
            '<button class="btn btn-sm btn-danger" onclick="rmSetMonthlyBook(\'__NONE__\',' + y + ',' + m + ')">خروج از ماه</button>' +
          '</div>' +
        '</div>' +
        '<div style="display:flex;justify-content:space-between;font-size:0.8rem;margin-bottom:5px;">' +
          '<span>خوانده‌شده: <strong>' + st.readPages + '</strong> از <strong>' + st.totalPages + '</strong> صفحه (باقی‌مانده: ' + st.remainingPages + ')</span>' +
          '<strong>' + st.pct + '%</strong>' +
        '</div>' +
        '<div class="progress-track"><div class="progress-fill" style="width:' + st.pct + '%"></div></div>';
    }

    const monthlySection =
      '<div class="card" style="border-right:4px solid var(--gold);background:#fffdf8;">' +
        '<div class="card-header">' +
          '<h3 class="card-title">📚 برنامه مطالعاتی ماهانه (سال ' + y + ' — ماه ' + m + ')</h3>' +
          '<button class="btn btn-sm btn-outline" onclick="navigate(\'library\')">مدیریت کتابخانه</button>' +
        '</div>' +
        mainBlock +
        '<div style="margin-top:14px;padding-top:12px;border-top:1px solid var(--border);display:flex;gap:10px;align-items:center;flex-wrap:wrap;">' +
          '<label style="margin:0;font-size:0.82rem;">انتخاب یا تغییر کتاب اصلی این ماه:</label>' +
          '<select style="max-width:340px;" onchange="if(this.value) rmSetMonthlyBook(this.value,' + y + ',' + m + ')">' +
            '<option value="">— انتخاب کتاب از کتابخانه —</option>' +
            (p1Books.length ? '<optgroup label="⭐ پیشنهادهای اصلی (اولویت یک)">' +
              p1Books.map(function (b) {
                return '<option value="' + b.id + '"' + (mainBook && mainBook.id === b.id ? ' selected' : '') + '>' + esc(b.title) + ' (' + esc(b.author) + ')</option>';
              }).join('') + '</optgroup>' : '') +
            (otherBooks.length ? '<optgroup label="سایر کتاب‌های کتابخانه">' +
              otherBooks.map(function (b) {
                const pl = PRIORITY_MAP[b.priorityLevel] || PRIORITY_MAP[0];
                return '<option value="' + b.id + '"' + (mainBook && mainBook.id === b.id ? ' selected' : '') + '>' + esc(b.title) + ' — ' + pl.label + '</option>';
              }).join('') + '</optgroup>' : '') +
          '</select>' +
        '</div>' +
      '</div>';

    return baseHtml.replace('<div class="card"', monthlySection + '<div class="card"');
  };

  /* -------------------- Dashboard Reading Summary & Trend ----------------- */
  const origRenderDashboard = window.renderDashboard;
  window.renderDashboard = function () {
    ensureData();
    const baseHtml = origRenderDashboard ? origRenderDashboard() : '';
    const mainBook = getMonthlyMainBook(STATE.settings.currentYear, STATE.settings.currentMonth);
    const ms = getCurrentMonthReadingStats();

    let bookInfoHtml = '<p style="font-size:0.84rem;color:var(--slate);">هنوز کتاب اصلی ماه انتخاب نشده است. <button class="btn btn-sm btn-outline" onclick="navigate(\'monthly\')">انتخاب کتاب ماه</button></p>';
    if (mainBook) {
      const rd = getActiveRound(mainBook);
      const st = getRoundStats(mainBook, rd);
      const pri = PRIORITY_MAP[mainBook.priorityLevel] || PRIORITY_MAP[0];
      bookInfoHtml =
        '<div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:6px;">' +
          '<div><strong style="font-size:0.98rem;color:var(--navy);">' + esc(mainBook.title) + '</strong> <span class="badge ' + pri.badge + '">' + pri.label + '</span> <span class="badge badge-green">نوبت ' + (rd ? rd.roundNumber : 1) + '</span></div>' +
          '<div style="display:flex;gap:6px;">' +
            '<button class="btn btn-sm btn-green" onclick="navigate(\'daily\')">+ ثبت مطالعه امروز</button>' +
            '<button class="btn btn-sm btn-outline" onclick="rmOpenBookDetail(\'' + mainBook.id + '\')">سابقه کتاب</button>' +
          '</div>' +
        '</div>' +
        '<div style="display:flex;gap:14px;flex-wrap:wrap;font-size:0.8rem;color:var(--slate);margin-bottom:8px;">' +
          '<span>کل صفحات: <strong>' + st.totalPages + '</strong></span>' +
          '<span>خوانده‌شده: <strong>' + st.readPages + '</strong></span>' +
          '<span>باقی‌مانده: <strong>' + st.remainingPages + '</strong></span>' +
          '<span>پیشرفت: <strong>' + st.pct + '%</strong></span>' +
          '<span>شروع: <strong>' + (st.startDate ? formatPersianDate(st.startDate) : 'ثبت نشده') + '</strong></span>' +
        '</div>' +
        '<div class="progress-track"><div class="progress-fill" style="width:' + st.pct + '%"></div></div>';
    }

    const dashReadingCard =
      '<div class="card" style="border-right:4px solid var(--gold);background:#fffdf8;">' +
        '<div class="card-header">' +
          '<h3 class="card-title">📚 خلاصه وضعیت مطالعه کتاب‌ها و روند ماه جاری</h3>' +
          '<button class="btn btn-sm btn-outline" onclick="navigate(\'library\')">ورود به کتابخانه</button>' +
        '</div>' +
        bookInfoHtml +
        '<div class="grid grid-4" style="margin-top:14px;margin-bottom:14px;">' +
          '<div class="kpi-card green"><span class="kpi-label">مطالعه امروز / این ماه</span><span class="kpi-val">' + ms.todayPages + ' ص</span><span class="kpi-sub">مجموع ماه جاری: ' + ms.monthPages + ' صفحه</span></div>' +
          '<div class="kpi-card"><span class="kpi-label">در انتظار مطالعه</span><span class="kpi-val">' + ms.waitingCount + '</span><span class="kpi-sub">کتاب در صف کتابخانه</span></div>' +
          '<div class="kpi-card gold"><span class="kpi-label">کتاب‌های تکمیل‌شده</span><span class="kpi-val">' + ms.completedBooks + '</span><span class="kpi-sub">حداقل یک بار خوانده‌شده</span></div>' +
          '<div class="kpi-card"><span class="kpi-label">مجموع دفعات مطالعه</span><span class="kpi-val">' + ms.totalCompletedRounds + ' بار</span><span class="kpi-sub">دوره‌های تکمیل‌شده کل کتاب‌ها</span></div>' +
        '</div>' +
        '<div style="font-size:0.8rem;font-weight:700;color:var(--navy);margin-bottom:6px;">روند صفحات مطالعه‌شده (۱۴ روز اخیر):</div>' +
        renderBarChartSVG(ms.dailySeries) +
      '</div>';

    return baseHtml.replace('<!-- ACTIVE READING QUEUE & RESEARCH SPOTLIGHT -->', dashReadingCard + '<!-- ACTIVE READING QUEUE & RESEARCH SPOTLIGHT -->');
  };
})();
