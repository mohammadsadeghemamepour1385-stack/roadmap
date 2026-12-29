/* ==========================================================================
   Auto-Today Date Sync (auto-today.js v1)
   Uses local timezone, jumps to real today on load & auto-updates at midnight
   ========================================================================== */
(function () {
  'use strict';

  function getLocalTodayISO() {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    return y + '-' + m + '-' + d;
  }

  // جایگزینی تابع todayISO با تاریخ دقیق محلی (رفع مشکل اختلاف ساعت UTC و تاریخ ثابت)
  try {
    window.todayISO = getLocalTodayISO;
  } catch (e) {}

  let lastSystemToday = getLocalTodayISO();

  function syncDateToToday(force) {
    const nowToday = getLocalTodayISO();
    const rolledOver = nowToday !== lastSystemToday;

    if (typeof UI === 'undefined' || !UI) {
      lastSystemToday = nowToday;
      return;
    }

    const shouldJump = force || rolledOver;
    lastSystemToday = nowToday;

    if (shouldJump && UI.selectedDate !== nowToday) {
      UI.selectedDate = nowToday;
      if (typeof renderPage === 'function') {
        renderPage();
      }
      if (rolledOver && typeof showToast === 'function') {
        showToast('روز جدید شروع شد؛ تاریخ به‌صورت خودکار روی امروز تنظیم شد.');
      }
    }
  }

  function startAutoToday() {
    syncDateToToday(true);
    setTimeout(function () {
      syncDateToToday(true);
    }, 150);

    // بررسی هر ۱ دقیقه برای تغییر خودکار تاریخ در نیمه‌شب
    setInterval(function () {
      syncDateToToday(false);
    }, 60000);

    // به‌روزرسانی فوری هنگام بازگشت به تب مرورگر در روز بعد
    document.addEventListener('visibilitychange', function () {
      if (!document.hidden) {
        syncDateToToday(false);
      }
    });

    window.addEventListener('focus', function () {
      syncDateToToday(false);
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', startAutoToday);
  } else {
    startAutoToday();
  }
})();
