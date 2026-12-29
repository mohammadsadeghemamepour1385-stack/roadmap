/* ==========================================================================
   AI Research Plan Importer & Delete Research Button (research-ai-importer.js v2)
   ========================================================================== */
(function () {
  'use strict';

  const FENCE = String.fromCharCode(96, 96, 96);

  function uid(prefix) {
    return (prefix || 'id') + '_' + Math.random().toString(36).slice(2, 8) + Date.now().toString(36).slice(-4);
  }

  function todayFa() {
    try {
      return new Intl.DateTimeFormat('fa-IR').format(new Date());
    } catch (e) {
      return new Date().toISOString().slice(0, 10);
    }
  }

  function safeStr(v) {
    return v == null ? '' : String(v).trim();
  }

  function notify(msg) {
    if (typeof showToast === 'function') {
      showToast(msg);
    } else {
      alert(msg);
    }
  }

  function getPromptTemplate() {
    return [
      'به‌عنوان یک استاد روش تحقیق و پژوهشگر ارشد علوم اسلامی و انسانی، برای عنوان زیر یک نقشه راه و طرح پژوهشی کامل، دقیق و ساختاریافته طراحی کن.',
      '',
      'عنوان پژوهش / مقاله: [عنوان مقاله یا پژوهش خود را اینجا بنویسید]',
      'توضیحات، زاویه دید یا منابع مدنظر (اختیاری): [نکات تکمیلی]',
      '',
      'قواعد طراحی:',
      '1. مسیر پژوهش را به ۵ تا ۸ محور منطقی تقسیم کن.',
      '2. برای هر محور، بین ۳ تا ۶ سؤال جزئی دقیق و پژوهش‌پذیر بنویس.',
      '3. منابع معتبر و دست‌اول مرتبط را معرفی کن.',
      '4. خروجی را فقط در قالب یک کد JSON معتبر و دقیقاً مطابق ساختار زیر ارائه بده:',
      '',
      '{',
      '  "title": "عنوان کامل پژوهش",',
      '  "problem": "صورت مسئله پژوهش",',
      '  "mainQuestion": "سؤال اصلی پژوهش",',
      '  "hypothesis": "فرضیه یا پیش‌فرض اولیه",',
      '  "methodology": "روش تحقیق",',
      '  "sources": [',
      '    { "id": "src_1", "title": "نام کتاب", "author": "نویسنده", "volume": "", "publisher": "", "year": "", "topics": "مباحث مرتبط", "notes": "" }',
      '  ],',
      '  "axes": [',
      '    {',
      '      "id": "ax_1",',
      '      "title": "محور اول: ...",',
      '      "goal": "هدف محور",',
      '      "centralQuestion": "سؤال محوری",',
      '      "sourceIds": ["src_1"],',
      '      "questions": [',
      '        { "id": "q_1_1", "text": "سؤال جزئی اول", "sourceIds": ["src_1"] }',
      '      ]',
      '    }',
      '  ],',
      '  "stages": [',
      '    { "id": "st_1", "title": "مرحله اول: ...", "desc": "توضیح مرحله", "status": "active", "axisId": "ax_1", "sourceIds": ["src_1"], "questionIds": ["q_1_1"] }',
      '  ]',
      '}'
    ].join('\n');
  }

  function extractJsonText(raw) {
    const text = safeStr(raw);
    if (!text) return '';

    const fenceStart = text.indexOf(FENCE);
    if (fenceStart !== -1) {
      const firstNewline = text.indexOf('\n', fenceStart);
      const fenceEnd = text.lastIndexOf(FENCE);
      if (firstNewline !== -1 && fenceEnd > firstNewline) {
        return text.slice(firstNewline + 1, fenceEnd).trim();
      }
    }

    const firstBrace = text.indexOf('{');
    const lastBrace = text.lastIndexOf('}');
    if (firstBrace !== -1 && lastBrace > firstBrace) {
      return text.slice(firstBrace, lastBrace + 1);
    }
    return text;
  }

  function normalizeResearchPlan(rawObj) {
    const srcObj = (rawObj && Array.isArray(rawObj.researches) && rawObj.researches[0])
      ? rawObj.researches[0]
      : rawObj;

    if (!srcObj || typeof srcObj !== 'object' || !safeStr(srcObj.title)) {
      throw new Error('فیلد title (عنوان پژوهش) در فایل JSON یافت نشد.');
    }

    const srcIdMap = {};
    const srcTitleMap = {};
    const sources = (Array.isArray(srcObj.sources) ? srcObj.sources : []).map(function (s, idx) {
      const newId = uid('src');
      const oldId = safeStr(s.id) || ('src_' + (idx + 1));
      const title = safeStr(s.title) || ('منبع ' + (idx + 1));
      srcIdMap[oldId] = newId;
      srcTitleMap[title.toLowerCase()] = newId;
      return {
        id: newId,
        title: title,
        author: safeStr(s.author),
        volume: safeStr(s.volume),
        publisher: safeStr(s.publisher),
        year: safeStr(s.year),
        edition: safeStr(s.edition),
        topics: safeStr(s.topics),
        status: ['unread', 'reading', 'read', 'reread'].indexOf(s.status) !== -1 ? s.status : 'unread',
        notes: safeStr(s.notes)
      };
    });

    function resolveSourceIds(arr) {
      if (!Array.isArray(arr)) return [];
      const out = [];
      arr.forEach(function (ref) {
        const key = safeStr(ref);
        const mapped = srcIdMap[key] || srcTitleMap[key.toLowerCase()];
        if (mapped && out.indexOf(mapped) === -1) out.push(mapped);
      });
      return out;
    }

    const axisIdMap = {};
    const qIdMap = {};
    const axes = (Array.isArray(srcObj.axes) ? srcObj.axes : []).map(function (ax, aIdx) {
      const newAxId = uid('ax');
      const oldAxId = safeStr(ax.id) || ('ax_' + (aIdx + 1));
      axisIdMap[oldAxId] = newAxId;

      const axSourceIds = resolveSourceIds(ax.sourceIds);
      const rawQs = Array.isArray(ax.questions) ? ax.questions : [];
      const questions = rawQs.map(function (q, qIdx) {
        const isStr = typeof q === 'string';
        const newQId = uid('q');
        const oldQId = (!isStr && safeStr(q.id)) ? safeStr(q.id) : ('q_' + (aIdx + 1) + '_' + (qIdx + 1));
        qIdMap[oldQId] = newQId;
        const qSrcIds = (!isStr && Array.isArray(q.sourceIds) && q.sourceIds.length)
          ? resolveSourceIds(q.sourceIds)
          : axSourceIds.slice();
        return {
          id: newQId,
          text: isStr ? safeStr(q) : (safeStr(q.text) || ('سؤال ' + (qIdx + 1))),
          sourceIds: qSrcIds,
          views: isStr ? '' : safeStr(q.views),
          analysis: isStr ? '' : safeStr(q.analysis),
          critique: isStr ? '' : safeStr(q.critique),
          initialAnswer: isStr ? '' : safeStr(q.initialAnswer),
          finalAnswer: isStr ? '' : safeStr(q.finalAnswer),
          references: isStr ? '' : safeStr(q.references),
          status: 'pending'
        };
      });

      return {
        id: newAxId,
        title: safeStr(ax.title) || ('محور ' + (aIdx + 1)),
        goal: safeStr(ax.goal),
        centralQuestion: safeStr(ax.centralQuestion),
        sourceIds: axSourceIds,
        finalAnswer: safeStr(ax.finalAnswer),
        status: 'pending',
        questions: questions
      };
    });

    let stages = [];
    if (Array.isArray(srcObj.stages) && srcObj.stages.length) {
      stages = srcObj.stages.map(function (st, idx) {
        const mappedAxId = axisIdMap[safeStr(st.axisId)] || (axes[idx] ? axes[idx].id : '');
        const linkedAxis = axes.find(function (a) { return a.id === mappedAxId; });
        const mappedQIds = Array.isArray(st.questionIds) && st.questionIds.length
          ? st.questionIds.map(function (id) { return qIdMap[safeStr(id)]; }).filter(Boolean)
          : (linkedAxis ? linkedAxis.questions.map(function (q) { return q.id; }) : []);
        const mappedSrcIds = Array.isArray(st.sourceIds) && st.sourceIds.length
          ? resolveSourceIds(st.sourceIds)
          : (linkedAxis ? linkedAxis.sourceIds.slice() : []);

        return {
          id: uid('st'),
          title: safeStr(st.title) || ('مرحله ' + (idx + 1)),
          desc: safeStr(st.desc),
          status: ['pending', 'active', 'done'].indexOf(st.status) !== -1 ? st.status : (idx === 0 ? 'active' : 'pending'),
          axisId: mappedAxId,
          sourceIds: mappedSrcIds,
          questionIds: mappedQIds
        };
      });
    } else {
      stages = axes.map(function (ax, idx) {
        return {
          id: uid('st'),
          title: 'مرحله ' + (idx + 1) + ': ' + ax.title,
          desc: ax.goal || ax.centralQuestion || '',
          status: idx === 0 ? 'active' : 'pending',
          axisId: ax.id,
          sourceIds: ax.sourceIds.slice(),
          questionIds: ax.questions.map(function (q) { return q.id; })
        };
      });
    }

    return {
      id: uid('res'),
      title: safeStr(srcObj.title),
      problem: safeStr(srcObj.problem),
      mainQuestion: safeStr(srcObj.mainQuestion),
      hypothesis: safeStr(srcObj.hypothesis),
      methodology: safeStr(srcObj.methodology) || 'توصیفی - تحلیلی',
      startDate: safeStr(srcObj.startDate) || todayFa(),
      dueDate: safeStr(srcObj.dueDate),
      status: 'در حال انجام',
      pipelineDone: [
        true,
        stages.length > 0,
        axes.length > 0,
        sources.length > 0,
        axes.some(function (a) { return a.questions.length > 0; }),
        false, false, false, false, false
      ],
      conclusion: safeStr(srcObj.conclusion),
      stages: stages,
      sources: sources,
      axes: axes,
      slips: []
    };
  }

  /* -------------------- Delete Active Research ---------------------------- */
  window.rsDeleteActiveResearch = function () {
    if (!window.ResearchStudio || typeof window.ResearchStudio.exportData !== 'function') {
      notify('ماژول دفتر پژوهش در دسترس نیست.');
      return;
    }

    const studioData = window.ResearchStudio.exportData();
    if (!studioData || !Array.isArray(studioData.researches) || !studioData.researches.length) return;

    const active = studioData.researches.find(function (r) {
      return r.id === studioData.activeResearchId;
    }) || studioData.researches[0];

    function performDelete() {
      if (studioData.researches.length > 1) {
        studioData.researches = studioData.researches.filter(function (r) { return r.id !== active.id; });
        studioData.activeResearchId = studioData.researches[0].id;
      } else {
        const fresh = {
          id: uid('res'),
          title: 'پژوهش جدید',
          problem: '',
          mainQuestion: '',
          hypothesis: '',
          methodology: '',
          startDate: todayFa(),
          dueDate: '',
          status: 'طرح مسئله',
          pipelineDone: [false, false, false, false, false, false, false, false, false, false],
          conclusion: '',
          stages: [],
          sources: [],
          axes: [],
          slips: []
        };
        studioData.researches = [fresh];
        studioData.activeResearchId = fresh.id;
      }
      window.ResearchStudio.importData(studioData);
      notify('پژوهش «' + active.title + '» حذف شد.');
    }

    const msg = studioData.researches.length > 1
      ? 'آیا از حذف کامل پژوهش «' + active.title + '» (به‌همراه محورها، منابع و فیش‌های آن) مطمئن هستید؟'
      : 'این تنها پژوهش موجود است. با حذف آن، یک پژوهش خالی جایگزین می‌شود. ادامه می‌دهید؟';

    if (typeof openConfirmModal === 'function') {
      openConfirmModal('حذف پژوهش', msg, performDelete, 'بله، حذف شود');
    } else if (window.confirm(msg)) {
      performDelete();
    }
  };

  /* -------------------- AI Prompt & Import Actions ------------------------ */
  window.rsCopyAiPrompt = function () {
    const promptText = getPromptTemplate();
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(promptText).then(function () {
        notify('پرامپت استاندارد کپی شد؛ عنوان مقاله را جایگزین کنید و به هوش مصنوعی بدهید.');
      }).catch(function () {
        window.prompt('متن زیر را کپی کنید:', promptText);
      });
    } else {
      window.prompt('متن زیر را کپی کنید:', promptText);
    }
  };

  window.rsHandleAiFileSelect = function (input) {
    const file = input.files && input.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = function (e) {
      const area = document.getElementById('rs_ai_json_input');
      if (area) area.value = String(e.target.result || '');
      const status = document.getElementById('rs_ai_file_name');
      if (status) status.textContent = 'فایل انتخاب‌شده: ' + file.name;
    };
    reader.readAsText(file, 'UTF-8');
  };

  window.rsRunAiImport = function () {
    if (!window.ResearchStudio || typeof window.ResearchStudio.exportData !== 'function') {
      notify('ماژول دفتر پژوهش در دسترس نیست.');
      return;
    }

    const area = document.getElementById('rs_ai_json_input');
    const modeEl = document.getElementById('rs_ai_mode');
    const raw = area ? area.value : '';
    const mode = modeEl ? modeEl.value : 'new';
    const jsonText = extractJsonText(raw);

    if (!jsonText) {
      notify('ابتدا فایل JSON را انتخاب کنید یا خروجی هوش مصنوعی را در کادر بچسبانید.');
      return;
    }

    let parsed;
    try {
      parsed = JSON.parse(jsonText);
    } catch (err) {
      alert('متن واردشده JSON معتبر نیست.\nجزئیات خطا: ' + err.message);
      return;
    }

    let normalized;
    try {
      normalized = normalizeResearchPlan(parsed);
    } catch (err) {
      alert('خطا در ساختار طرح پژوهشی:\n' + err.message);
      return;
    }

    const studioData = window.ResearchStudio.exportData();
    if (!studioData || !Array.isArray(studioData.researches)) {
      alert('خطا در خواندن اطلاعات فعلی دفتر پژوهش.');
      return;
    }

    if (mode === 'replace') {
      const idx = studioData.researches.findIndex(function (r) { return r.id === studioData.activeResearchId; });
      if (idx !== -1) {
        normalized.id = studioData.researches[idx].id;
        normalized.slips = studioData.researches[idx].slips || [];
        studioData.researches[idx] = normalized;
      } else {
        studioData.researches.push(normalized);
        studioData.activeResearchId = normalized.id;
      }
    } else {
      studioData.researches.push(normalized);
      studioData.activeResearchId = normalized.id;
    }

    window.ResearchStudio.importData(studioData);
    if (typeof closeModal === 'function') closeModal();

    const totalQs = normalized.axes.reduce(function (s, a) { return s + a.questions.length; }, 0);
    notify('پژوهش «' + normalized.title + '» با ' + normalized.axes.length + ' محور، ' + totalQs + ' سؤال و ' + normalized.sources.length + ' منبع ساخته شد.');
  };

  window.rsOpenAiImportModal = function () {
    if (typeof openModal !== 'function') return;
    openModal('🤖 ورود خودکار مسیر پژوهش از هوش مصنوعی',
      '<div style="background:var(--cream);border:1px solid var(--border);border-right:4px solid var(--gold);border-radius:10px;padding:10px 12px;margin-bottom:14px;font-size:0.82rem;">' +
        'خروجی JSON هوش مصنوعی را به‌صورت <strong>فایل</strong> بارگذاری کنید یا مستقیم در کادر زیر <strong>پیست (Paste)</strong> کنید تا تمام مراحل، محورها، سؤال‌های جزئی و منابع به‌صورت خودکار ساخته شوند.' +
        '<div style="margin-top:8px;">' +
          '<button type="button" class="btn btn-sm btn-gold" onclick="rsCopyAiPrompt()">📋 کپی پرامپت آماده برای هوش مصنوعی</button>' +
        '</div>' +
      '</div>' +

      '<div class="form-grid" style="margin-bottom:12px;">' +
        '<div class="form-group">' +
          '<label>انتخاب فایل خروجی هوش مصنوعی (.json یا .txt)</label>' +
          '<input type="file" accept=".json,.txt,.md" onchange="rsHandleAiFileSelect(this)" />' +
          '<div id="rs_ai_file_name" style="font-size:0.75rem;color:var(--green);margin-top:4px;"></div>' +
        '</div>' +
        '<div class="form-group">' +
          '<label>نحوه افزودن به دفتر پژوهش</label>' +
          '<select id="rs_ai_mode">' +
            '<option value="new">ایجاد به‌عنوان پژوهش جدید (پیشنهادی)</option>' +
            '<option value="replace">جایگزینی در پژوهش فعال فعلی (با حفظ فیش‌ها)</option>' +
          '</select>' +
        '</div>' +
        '<div class="form-group full">' +
          '<label>یا متن JSON خروجی هوش مصنوعی را مستقیم اینجا بچسبانید:</label>' +
          '<textarea id="rs_ai_json_input" dir="ltr" style="min-height:170px;font-family:monospace;font-size:0.78rem;" placeholder="{ "title": "...", "axes": [ ... ] }"></textarea>' +
        '</div>' +
      '</div>' +

      '<div class="modal-actions">' +
        '<button type="button" class="btn btn-outline" onclick="closeModal()">انصراف</button>' +
        '<button type="button" class="btn btn-green" onclick="rsRunAiImport()">⚡ ساخت خودکار مسیر پژوهش و سؤال‌ها</button>' +
      '</div>'
    );
  };

  /* -------------------- Inject Buttons into Research Topbar --------------- */
  function injectButtons() {
    const actionsBar = document.querySelector('#research-studio-root .rs-topbar .rs-actions');
    if (!actionsBar) return;

    if (!document.getElementById('rs-btn-ai-import')) {
      const btnAi = document.createElement('button');
      btnAi.type = 'button';
      btnAi.id = 'rs-btn-ai-import';
      btnAi.className = 'rs-btn rs-btn-accent';
      btnAi.textContent = '🤖 ورود از هوش مصنوعی';
      btnAi.addEventListener('click', window.rsOpenAiImportModal);
      actionsBar.insertBefore(btnAi, actionsBar.firstChild);
    }

    if (!document.getElementById('rs-btn-del-research')) {
      const btnDel = document.createElement('button');
      btnDel.type = 'button';
      btnDel.id = 'rs-btn-del-research';
      btnDel.className = 'rs-btn rs-btn-danger';
      btnDel.textContent = '🗑️ حذف پژوهش';
      btnDel.addEventListener('click', window.rsDeleteActiveResearch);
      actionsBar.appendChild(btnDel);
    }
  }

  function startObserver() {
    injectButtons();
    if (document.body && typeof MutationObserver !== 'undefined') {
      const obs = new MutationObserver(injectButtons);
      obs.observe(document.body, { childList: true, subtree: true });
    }
    setInterval(injectButtons, 800);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', startObserver);
  } else {
    startObserver();
  }
})();
