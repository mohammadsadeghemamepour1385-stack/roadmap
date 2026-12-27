/* ==========================================================================
   Research Studio Module (سامانه جامع مدیریت پژوهش‌های حوزوی و علمی)
   Clean, Verified, Standalone, Offline-First, Obsidian ZIP & Persian PDF Ready
   ========================================================================== */
(function () {
  'use strict';

  const STORAGE_KEY = 'roadmap_research_studio_v1';

  const PIPELINE_STEPS = [
    '۱. معرفی پژوهش و صورت مسئله',
    '۲. ترسیم مسیر کلی پژوهش',
    '۳. تقسیم به محورها و سؤال‌های اصلی',
    '۴. معرفی و انتخاب منابع',
    '۵. تقسیم هر محور به سؤال‌های جزئی',
    '۶. مطالعه منابع و ثبت فیش‌های پژوهشی',
    '۷. ارتباط دادن فیش‌ها با سؤال‌های جزئی',
    '۸. تدوین پاسخ و تحلیل نهایی هر سؤال',
    '۹. جمع‌بندی، نتیجه‌گیری و نگارش نهایی',
    '۱۰. خروجی گرفتن از پژوهش'
  ];

  const SLIP_TYPES = {
    quote: { label: 'نقل‌قولی', yaml: 'quote', badge: 'rs-badge' },
    summary: { label: 'تلخیصی', yaml: 'summary', badge: 'rs-badge-gray' },
    analytical: { label: 'تحلیلی', yaml: 'analytical', badge: 'rs-badge-gold' },
    critical: { label: 'انتقادی', yaml: 'critical', badge: 'rs-badge-red' },
    questioning: { label: 'پرسشی', yaml: 'questioning', badge: 'rs-badge-gold' },
    citation: { label: 'استنادی (آیه/روایت/سند)', yaml: 'citation', badge: 'rs-badge' }
  };

  const SOURCE_STATUS = {
    unread: 'مطالعه‌نشده',
    reading: 'در حال مطالعه',
    read: 'مطالعه‌شده',
    reread: 'نیازمند بازخوانی'
  };

  const STAGE_STATUS = {
    pending: 'در انتظار',
    active: 'در حال انجام',
    done: 'تکمیل‌شده'
  };

  function uid(prefix) {
    const p = prefix || 'id';
    return p + '_' + Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-4);
  }

  function todayFa() {
    try {
      return new Intl.DateTimeFormat('fa-IR').format(new Date());
    } catch (e) {
      return new Date().toISOString().slice(0, 10);
    }
  }

  function esc(str) {
    const d = document.createElement('div');
    d.textContent = str == null ? '' : String(str);
    return d.innerHTML
      .split(String.fromCharCode(34)).join('&' + 'quot;')
      .split(String.fromCharCode(39)).join('&' + '#39;');
  }

  /* ------------------------- Seed Default Research ------------------------ */
  function createDefaultState() {
    const rId = 'res_hokm_takwin';
    const sources = [
      { id: 'src_mozafar', title: 'اصول الفقه', author: 'محمدرضا مظفر', volume: '۱', publisher: 'اسماعیلیان', year: '', edition: '', topics: 'حکم شرعی، حسن و قبح عقلی، ملاکات', status: 'unread', notes: 'مباحث حکم شرعی و ملاکات احکام' },
      { id: 'src_sadr', title: 'دروس فی علم الاصول (حلقات)', author: 'سید محمدباقر صدر', volume: '۱ و ۲', publisher: 'مجمع الفکر الاسلامی', year: '', edition: '', topics: 'حکم شرعی، مبادی حکم، حکم واقعی و ظاهری', status: 'unread', notes: 'حلقه اول و دوم' },
      { id: 'src_kefaya', title: 'کفایة الاصول', author: 'آخوند خراسانی', volume: '۱', publisher: 'مؤسسة آل البیت', year: '', edition: '', topics: 'مباحث اوامر، اجتماع امر و نهی', status: 'unread', notes: '' },
      { id: 'src_realism', title: 'اصول فلسفه و روش رئالیسم', author: 'علامه طباطبایی', volume: '۲ (مقاله ششم)', publisher: 'صدرا', year: '', edition: '', topics: 'ادراکات اعتباری', status: 'unread', notes: 'مقاله ششم: ادراکات اعتباری' },
      { id: 'src_bedaya', title: 'بدایة الحکمة', author: 'علامه طباطبایی', volume: '۱', publisher: 'دفتر انتشارات اسلامی', year: '', edition: '', topics: 'وجود و اعتبارات، علیت، علم و اراده الهی', status: 'unread', notes: '' },
      { id: 'src_nehaya', title: 'نهایة الحکمة', author: 'علامه طباطبایی', volume: '۱', publisher: 'دفتر انتشارات اسلامی', year: '', edition: '', topics: 'اعتباریات، علیت، علم و اراده الهی', status: 'unread', notes: '' },
      { id: 'src_mesbah', title: 'مصباح الاصول', author: 'سید ابوالقاسم خویی', volume: '۲', publisher: 'مکتبة الداوری', year: '', edition: '', topics: 'حقیقت حکم شرعی، ملاکات احکام', status: 'unread', notes: '' },
      { id: 'src_maghalat', title: 'مقالات الاصول', author: 'ضیاءالدین عراقی', volume: '۱', publisher: 'مجمع الفکر الاسلامی', year: '', edition: '', topics: 'ملاکات احکام', status: 'unread', notes: '' },
      { id: 'src_mizan', title: 'المیزان فی تفسیر القرآن', author: 'علامه طباطبایی', volume: 'متعدد', publisher: 'دفتر انتشارات اسلامی', year: '', edition: '', topics: 'آیات تشریع و تکوین، نماز (طه ۱۴، عنکبوت ۴۵، بقره ۲۳۸)، روزه (بقره ۱۸۳-۱۸۷)', status: 'unread', notes: '' }
    ];

    function mkQ(id, text) {
      return {
        id: id,
        text: text,
        sourceIds: [],
        views: '',
        analysis: '',
        critique: '',
        initialAnswer: '',
        finalAnswer: '',
        references: '',
        status: 'pending'
      };
    }

    const axes = [
      {
        id: 'ax_1',
        title: 'محور اول: مفهوم‌شناسی حکم شرعی',
        goal: 'تبیین دقیق مفاهیم پایه و تقسیمات حکم شرعی در علم اصول',
        centralQuestion: 'حکم شرعی و تقسیمات اصلی آن کدام‌اند؟',
        sourceIds: ['src_mozafar', 'src_sadr', 'src_kefaya'],
        finalAnswer: '',
        status: 'pending',
        questions: [
          mkQ('q_1_1', 'حکم شرعی چیست؟'),
          mkQ('q_1_2', 'تفاوت حکم تکلیفی و وضعی چیست؟'),
          mkQ('q_1_3', 'تفاوت حکم واقعی و ظاهری چیست؟'),
          mkQ('q_1_4', 'تفاوت جعل و مجعول چیست؟'),
          mkQ('q_1_5', 'تفاوت حکم و موضوع حکم چیست؟')
        ]
      },
      {
        id: 'ax_2',
        title: 'محور دوم: شناخت نظریه اعتباریات',
        goal: 'فهم مبنای فلسفی ادراکات اعتباری و نسبت آن با واقعیت',
        centralQuestion: 'ادراکات اعتباری چگونه پدید می‌آیند و چه نسبتی با واقعیت دارند؟',
        sourceIds: ['src_realism', 'src_bedaya', 'src_nehaya'],
        finalAnswer: '',
        status: 'pending',
        questions: [
          mkQ('q_2_1', 'ادراکات اعتباری چیست؟'),
          mkQ('q_2_2', 'تفاوت ادراکات حقیقی و اعتباری چیست؟'),
          mkQ('q_2_3', 'منشأ پیدایش اعتبارات چیست؟'),
          mkQ('q_2_4', 'آیا امر اعتباری می‌تواند منشأ واقعی داشته باشد؟'),
          mkQ('q_2_5', 'آیا اعتباری بودن به معنای غیرواقعی بودن است؟'),
          mkQ('q_2_6', 'نسبت اعتبار با واقعیت چیست؟')
        ]
      },
      {
        id: 'ax_3',
        title: 'محور سوم: حقیقت حکم شرعی در علم اصول',
        goal: 'تحلیل ارکان حکم شرعی (ملاک، اراده و اعتبار) در مباحث اصولی',
        centralQuestion: 'ماهیت حکم شرعی از منظر علم اصول چیست؟',
        sourceIds: ['src_sadr', 'src_mesbah', 'src_kefaya'],
        finalAnswer: '',
        status: 'pending',
        questions: [
          mkQ('q_3_1', 'آیا حقیقت حکم همان اعتبار شارع است؟'),
          mkQ('q_3_2', 'نقش اراده و کراهت در حکم چیست؟'),
          mkQ('q_3_3', 'آیا ملاک حکم قبل از جعل وجود دارد؟'),
          mkQ('q_3_4', 'نسبت میان ملاک، اراده و اعتبار چیست؟'),
          mkQ('q_3_5', 'آیا اعتبار به‌تنهایی برای تحقق حکم کافی است؟')
        ]
      },
      {
        id: 'ax_4',
        title: 'محور چهارم: تبعیت احکام از مصالح و مفاسد',
        goal: 'بررسی قاعده تبعیت احکام از ملاکات واقعی و امکان کشف آن',
        centralQuestion: 'احکام شرعی چگونه و تا چه اندازه تابع مصالح و مفاسد واقعی هستند؟',
        sourceIds: ['src_mozafar', 'src_kefaya', 'src_mesbah', 'src_maghalat'],
        finalAnswer: '',
        status: 'pending',
        questions: [
          mkQ('q_4_1', 'آیا احکام تابع مصالح و مفاسد واقعی‌اند؟'),
          mkQ('q_4_2', 'تفاوت مصلحت در متعلق و مصلحت در جعل چیست؟'),
          mkQ('q_4_3', 'آیا همه احکام دارای ملاک واقعی هستند؟'),
          mkQ('q_4_4', 'آیا انسان می‌تواند ملاکات احکام را کشف کند؟'),
          mkQ('q_4_5', 'نسبت میان ملاک حکم و خود حکم چیست؟')
        ]
      },
      {
        id: 'ax_5',
        title: 'محور پنجم: بررسی و مقایسه اقوال اصولیان',
        goal: 'تحلیل تطبیقی آرای شهید صدر، آیت‌الله خویی و آخوند خراسانی',
        centralQuestion: 'مهم‌ترین اختلافات اصولیان درباره حقیقت حکم شرعی چیست؟',
        sourceIds: ['src_sadr', 'src_mesbah', 'src_kefaya', 'src_realism'],
        finalAnswer: '',
        status: 'pending',
        questions: [
          mkQ('q_5_1', 'دیدگاه شهید صدر درباره حقیقت حکم چیست؟'),
          mkQ('q_5_2', 'دیدگاه آیت‌الله خویی چیست؟'),
          mkQ('q_5_3', 'دیدگاه آخوند خراسانی چگونه قابل تحلیل است؟'),
          mkQ('q_5_4', 'نقاط اشتراک و اختلاف این دیدگاه‌ها چیست؟'),
          mkQ('q_5_5', 'کدام نظریه قدرت تبیین بهتری برای رابطه تشریع و تکوین دارد؟')
        ]
      },
      {
        id: 'ax_6',
        title: 'محور ششم: رابطه نظام تشریع و تکوین',
        goal: 'تبیین پیوند فلسفی و تفسیری میان اعتبار شرعی و نظام علی و معلولی جهان',
        centralQuestion: 'نظام تشریع چه پیوندی با حقایق نفس‌الامری و نظام تکوین دارد؟',
        sourceIds: ['src_bedaya', 'src_nehaya', 'src_mizan'],
        finalAnswer: '',
        status: 'pending',
        questions: [
          mkQ('q_6_1', 'نظام تشریع چه نسبتی با نظام تکوین دارد؟'),
          mkQ('q_6_2', 'آیا احکام شرعی مبتنی بر حقایق نفس‌الامری‌اند؟'),
          mkQ('q_6_3', 'نقش حکمت الهی در تشریع چیست؟'),
          mkQ('q_6_4', 'رابطه مصالح و مفاسد واقعی با افعال اختیاری انسان چیست؟'),
          mkQ('q_6_5', 'آیا اعتبار شرعی می‌تواند با نظام علی و معلولی جهان ارتباط داشته باشد؟')
        ]
      },
      {
        id: 'ax_7',
        title: 'محور هفتم: مطالعه تطبیقی نماز و روزه',
        goal: 'کاربست مبانی در دو مصداق نماز (طه ۱۴، عنکبوت ۴۵، بقره ۲۳۸) و روزه (بقره ۱۸۳ تا ۱۸۷)',
        centralQuestion: 'نسبت ملاکات و آثار تکوینی با تشریع نماز و روزه چگونه است؟',
        sourceIds: ['src_mizan', 'src_mozafar', 'src_sadr'],
        finalAnswer: '',
        status: 'pending',
        questions: [
          mkQ('q_7_1', '[نماز - طه ۱۴، عنکبوت ۴۵، بقره ۲۳۸] حقیقت وجوب نماز چیست؟'),
          mkQ('q_7_2', '[نماز] یاد خدا چه نسبتی با تشریع نماز دارد؟'),
          mkQ('q_7_3', '[نماز] آثار تربیتی نماز چه نسبتی با ملاک حکم دارند؟'),
          mkQ('q_7_4', '[روزه - بقره ۱۸۳ تا ۱۸۷] حقیقت وجوب روزه چیست؟'),
          mkQ('q_7_5', '[روزه] تقوا چه نسبتی با حکم روزه دارد؟'),
          mkQ('q_7_6', '[روزه] آیا تقوا علت تشریع است یا غایت و حکمت تشریع؟'),
          mkQ('q_7_7', '[روزه] آیا تمام مصالح روزه برای انسان قابل شناخت است؟')
        ]
      },
      {
        id: 'ax_8',
        title: 'محور هشتم: جمع‌بندی و نظریه مختار',
        goal: 'ارائه نظریه نهایی و جمع‌بندی نسبت اعتبار، اراده، ملاک و تکوین',
        centralQuestion: 'نظریه مختار درباره حقیقت حکم شرعی و رابطه آن با عالم تکوین چیست؟',
        sourceIds: ['src_sadr', 'src_realism', 'src_mizan'],
        finalAnswer: '',
        status: 'pending',
        questions: [
          mkQ('q_8_1', 'کدام بخش حکم شرعی اعتباری است؟'),
          mkQ('q_8_2', 'کدام بخش دارای واقعیت نفس‌الامری است؟'),
          mkQ('q_8_3', 'ارتباط میان ملاک، اراده، اعتبار و آثار حکم چگونه است؟'),
          mkQ('q_8_4', 'آیا اعتباری بودن حکم با تبعیت از مصالح واقعی سازگار است؟'),
          mkQ('q_8_5', 'نظریه مختار پژوهشگر چیست؟')
        ]
      }
    ];

    const stages = [
      { id: 'st_1', title: 'مرحله اول: مفهوم‌شناسی حکم شرعی', desc: 'تعریف حکم شرعی و تقسیمات اولیه آن', status: 'active', axisId: 'ax_1', sourceIds: ['src_mozafar', 'src_sadr', 'src_kefaya'], questionIds: ['q_1_1', 'q_1_2', 'q_1_3', 'q_1_4', 'q_1_5'] },
      { id: 'st_2', title: 'مرحله دوم: شناخت نظریه اعتباریات', desc: 'بررسی مقاله ششم اصول فلسفه و بدایة/نهایة الحکمة', status: 'pending', axisId: 'ax_2', sourceIds: ['src_realism', 'src_bedaya', 'src_nehaya'], questionIds: ['q_2_1', 'q_2_2', 'q_2_3', 'q_2_4', 'q_2_5', 'q_2_6'] },
      { id: 'st_3', title: 'مرحله سوم: بررسی حقیقت حکم شرعی در علم اصول', desc: 'تحلیل مبادی حکم، اراده و اعتبار', status: 'pending', axisId: 'ax_3', sourceIds: ['src_sadr', 'src_mesbah', 'src_kefaya'], questionIds: ['q_3_1', 'q_3_2', 'q_3_3', 'q_3_4', 'q_3_5'] },
      { id: 'st_4', title: 'مرحله چهارم: بررسی تبعیت احکام از مصالح و مفاسد', desc: 'بررسی باب ملاکات در متون اصولی', status: 'pending', axisId: 'ax_4', sourceIds: ['src_mozafar', 'src_kefaya', 'src_mesbah', 'src_maghalat'], questionIds: ['q_4_1', 'q_4_2', 'q_4_3', 'q_4_4', 'q_4_5'] },
      { id: 'st_5', title: 'مرحله پنجم: بررسی و مقایسه اقوال اصولیان', desc: 'مقایسه شهید صدر، آیت‌الله خویی و آخوند خراسانی', status: 'pending', axisId: 'ax_5', sourceIds: ['src_sadr', 'src_mesbah', 'src_kefaya', 'src_realism'], questionIds: ['q_5_1', 'q_5_2', 'q_5_3', 'q_5_4', 'q_5_5'] },
      { id: 'st_6', title: 'مرحله ششم: بررسی رابطه تشریع و تکوین', desc: 'تحلیل فلسفی و تفسیری پیوند تشریع با نظام علیت', status: 'pending', axisId: 'ax_6', sourceIds: ['src_bedaya', 'src_nehaya', 'src_mizan'], questionIds: ['q_6_1', 'q_6_2', 'q_6_3', 'q_6_4', 'q_6_5'] },
      { id: 'st_7', title: 'مرحله هفتم: مطالعه تطبیقی نماز و روزه', desc: 'بررسی آیات نماز و روزه در المیزان و تطبیق با باب ملاکات', status: 'pending', axisId: 'ax_7', sourceIds: ['src_mizan', 'src_mozafar', 'src_sadr'], questionIds: ['q_7_1', 'q_7_2', 'q_7_3', 'q_7_4', 'q_7_5', 'q_7_6', 'q_7_7'] },
      { id: 'st_8', title: 'مرحله هشتم: جمع‌بندی و نظریه مختار', desc: 'تدوین نظریه نهایی و نگارش گزارش پایانی', status: 'pending', axisId: 'ax_8', sourceIds: ['src_sadr', 'src_realism', 'src_mizan'], questionIds: ['q_8_1', 'q_8_2', 'q_8_3', 'q_8_4', 'q_8_5'] }
    ];

    return {
      activeResearchId: rId,
      researches: [
        {
          id: rId,
          title: 'حقیقت حکم شرعی و رابطه آن با عالم تکوین',
          problem: 'بررسی دیدگاه‌های متفاوت در حقیقت حکم شرعی و باب ملاکات، با نمونه نماز و روزه.',
          mainQuestion: 'حقیقت حکم شرعی چیست و چه نسبتی میان اعتبار تشریعی احکام و حقایق عالم تکوین (همچون نماز و روزه) برقرار است؟',
          hypothesis: 'حکم شرعی صرفاً یک اعتبار قراردادی منقطع از واقعیت نیست، بلکه مبتنی بر ملاکات واقعی و دارای نسبت مستقیم با نظام تکوین و کمال نفس انسان است.',
          methodology: 'توصیفی، تحلیلی و تطبیقی با تکیه بر متون اصولی و تفسیری.',
          startDate: todayFa(),
          dueDate: '',
          status: 'در حال انجام',
          pipelineDone: [true, true, true, true, true, false, false, false, false, false],
          conclusion: '',
          stages: stages,
          sources: sources,
          axes: axes,
          slips: []
        }
      ]
    };
  }

  /* ------------------------- State Management ----------------------------- */
   let state = null;
state = loadState();
  let ui = {
    tab: 'dashboard',
    pathView: 'flow',
    activeQuestion: null,
    slipFilter: { q: '', sourceId: '', axisId: '', questionId: '', type: '', tag: '' },
    modal: null
  };

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.researches) && parsed.researches.length) {
          return parsed;
        }
      }
    } catch (e) {
      console.error('ResearchStudio load error:', e);
    }
    const def = createDefaultState();
    saveState(def, false);
    return def;
  }

  function saveState(next, notifyHook) {
    if (next !== undefined) state = next;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {
      console.error('ResearchStudio save error:', e);
    }
    if (notifyHook !== false && window.ResearchStudio && typeof window.ResearchStudio.onChange === 'function') {
      try {
        window.ResearchStudio.onChange(state);
      } catch (e) {}
    }
  }

  function getActive() {
    return state.researches.find(function (r) { return r.id === state.activeResearchId; }) || state.researches[0];
  }

  function getAllQuestions(res) {
    const list = [];
    (res.axes || []).forEach(function (ax) {
      (ax.questions || []).forEach(function (q) {
        list.push(Object.assign({}, q, { axisId: ax.id, axisTitle: ax.title }));
      });
    });
    return list;
  }

  function getStats(res) {
    const qs = getAllQuestions(res);
    const answered = qs.filter(function (q) {
      return (q.finalAnswer || '').trim().length > 0 || q.status === 'done';
    }).length;
    const readSources = (res.sources || []).filter(function (s) { return s.status === 'read'; }).length;
    const doneSteps = (res.pipelineDone || []).filter(Boolean).length;
    const doneStages = (res.stages || []).filter(function (s) { return s.status === 'done'; }).length;
    const stagePct = res.stages.length ? (doneStages / res.stages.length) * 100 : 0;
    const qPct = qs.length ? (answered / qs.length) * 100 : 0;
    const stepPct = (doneSteps / PIPELINE_STEPS.length) * 100;
    const progress = Math.round((stepPct * 0.4) + (qPct * 0.4) + (stagePct * 0.2));
    return {
      totalQuestions: qs.length,
      answeredQuestions: answered,
      totalSlips: (res.slips || []).length,
      totalSources: (res.sources || []).length,
      readSources: readSources,
      progress: progress
    };
  }

  function toast(msg) {
    const el = document.createElement('div');
    el.className = 'rs-toast';
    el.textContent = msg;
    document.body.appendChild(el);
    setTimeout(function () { el.remove(); }, 2600);
  }

  /* ------------------------- Pure-JS UTF-8 ZIP Builder -------------------- */
  const crcTable = (function () {
    const t = new Uint32Array(256);
    for (let n = 0; n < 256; n++) {
      let c = n;
      for (let k = 0; k < 8; k++) {
        c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
      }
      t[n] = c >>> 0;
    }
    return t;
  })();

  function crc32(bytes) {
    let c = 0xffffffff;
    for (let i = 0; i < bytes.length; i++) {
      c = crcTable[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
    }
    return (c ^ 0xffffffff) >>> 0;
  }

  function createZipBlob(files) {
    const enc = new TextEncoder();
    const localParts = [];
    const centralParts = [];
    let offset = 0;

    files.forEach(function (file) {
      const nameBytes = enc.encode(file.path);
      const dataBytes = enc.encode(file.content);
      const crc = crc32(dataBytes);

      const lh = new ArrayBuffer(30);
      const lv = new DataView(lh);
      lv.setUint32(0, 0x04034b50, true);
      lv.setUint16(4, 20, true);
      lv.setUint16(6, 0x0800, true);
      lv.setUint16(8, 0, true);
      lv.setUint16(10, 0, true);
      lv.setUint16(12, 0, true);
      lv.setUint32(14, crc, true);
      lv.setUint32(18, dataBytes.length, true);
      lv.setUint32(22, dataBytes.length, true);
      lv.setUint16(26, nameBytes.length, true);
      lv.setUint16(28, 0, true);

      localParts.push(new Uint8Array(lh), nameBytes, dataBytes);

      const ch = new ArrayBuffer(46);
      const cv = new DataView(ch);
      cv.setUint32(0, 0x02014b50, true);
      cv.setUint16(4, 20, true);
      cv.setUint16(6, 20, true);
      cv.setUint16(8, 0x0800, true);
      cv.setUint16(10, 0, true);
      cv.setUint16(12, 0, true);
      cv.setUint16(14, 0, true);
      cv.setUint32(16, crc, true);
      cv.setUint32(20, dataBytes.length, true);
      cv.setUint32(24, dataBytes.length, true);
      cv.setUint16(28, nameBytes.length, true);
      cv.setUint16(30, 0, true);
      cv.setUint16(32, 0, true);
      cv.setUint16(34, 0, true);
      cv.setUint16(36, 0, true);
      cv.setUint32(38, 0, true);
      cv.setUint32(42, offset, true);

      centralParts.push(new Uint8Array(ch), nameBytes);
      offset += 30 + nameBytes.length + dataBytes.length;
    });

    const centralSize = centralParts.reduce(function (s, a) { return s + a.length; }, 0);
    const eocd = new ArrayBuffer(22);
    const ev = new DataView(eocd);
    ev.setUint32(0, 0x06054b50, true);
    ev.setUint16(4, 0, true);
    ev.setUint16(6, 0, true);
    ev.setUint16(8, files.length, true);
    ev.setUint16(10, files.length, true);
    ev.setUint32(12, centralSize, true);
    ev.setUint32(16, offset, true);
    ev.setUint16(20, 0, true);

    return new Blob(localParts.concat(centralParts, [new Uint8Array(eocd)]), { type: 'application/zip' });
  }

  /* ------------------------- Obsidian Markdown Export --------------------- */
  function safeFileName(name, usedSet) {
    const base = String(name || 'بدون-عنوان')
      .replace(/[\\/:*?"<>|#^\[\]]/g, '')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 70) || 'فایل';
    let finalName = base;
    let i = 2;
    while (usedSet.has(finalName)) {
      finalName = base + ' (' + (i++) + ')';
    }
    usedSet.add(finalName);
    return finalName;
  }

  function buildObsidianFiles(res, scope, axisFilterId) {
    scope = scope || 'all';
    axisFilterId = axisFilterId || '';
    const used = new Set();
    const rootDir = 'Research/' + safeFileName(res.title, new Set());
    const files = [];
    const srcNameMap = {};
    const qNameMap = {};
    const slipNameMap = {};

    (res.sources || []).forEach(function (s) { srcNameMap[s.id] = safeFileName(s.title, used); });
    getAllQuestions(res).forEach(function (q) { qNameMap[q.id] = safeFileName(q.text, used); });
    (res.slips || []).forEach(function (sl) { slipNameMap[sl.id] = safeFileName(sl.title || 'فیش', used); });

    const targetAxes = axisFilterId ? res.axes.filter(function (a) { return a.id === axisFilterId; }) : res.axes;

    const moc = [
      '---',
      'title: "فهرست پژوهش: ' + res.title + '"',
      'type: moc',
      'status: "' + res.status + '"',
      'date: "' + res.startDate + '"',
      'tags:',
      '  - پژوهش',
      '  - فهرست-پژوهش',
      '---',
      '',
      '# فهرست جامع پژوهش: ' + res.title,
      '',
      '## ساختار پژوهش',
      '- [[00-معرفی-پژوهش]]',
      '- [[01-مسیر-پژوهش]]',
      '- [[02-سوالات-اصلی]]',
      '- [[06-نتیجه‌گیری]]',
      '',
      '## محورهای پژوهشی',
      targetAxes.map(function (a, i) { return (i + 1) + '. [[' + a.title + ']]'; }).join('\n'),
      '',
      '## منابع اصلی (' + res.sources.length + ')',
      res.sources.map(function (s) { return '- [[' + srcNameMap[s.id] + ']] — ' + (s.author || 'نامشخص'); }).join('\n'),
      '',
      '## فیش‌های ثبت‌شده (' + res.slips.length + ')',
      res.slips.length ? res.slips.map(function (sl) { return '- [[' + slipNameMap[sl.id] + ']]'; }).join('\n') : '_هنوز فیشی ثبت نشده است._'
    ].join('\n');

    files.push({ path: rootDir + '/00-MOC-فهرست-پژوهش.md', content: moc });

    if (scope === 'all') {
      files.push({
        path: rootDir + '/00-معرفی-پژوهش.md',
        content: [
          '---',
          'title: "' + res.title + '"',
          'status: "' + res.status + '"',
          'start_date: "' + res.startDate + '"',
          'due_date: "' + res.dueDate + '"',
          'tags:',
          '  - معرفی-پژوهش',
          '---',
          '',
          '# ' + res.title,
          '',
          '## صورت مسئله',
          res.problem || '-',
          '',
          '## سؤال اصلی',
          res.mainQuestion || '-',
          '',
          '## فرضیه / پیش‌فرض',
          res.hypothesis || '-',
          '',
          '## روش تحقیق',
          res.methodology || '-',
          '',
          '## بازگشت به فهرست',
          '[[00-MOC-فهرست-پژوهش]]'
        ].join('\n')
      });

      const stagesMd = (res.stages || []).map(function (st, idx) {
        const sLinks = (st.sourceIds || []).map(function (id) { return srcNameMap[id] ? '[[' + srcNameMap[id] + ']]' : ''; }).filter(Boolean).join('، ') || '-';
        const qLinks = (st.questionIds || []).map(function (id) { return qNameMap[id] ? '[[' + qNameMap[id] + ']]' : ''; }).filter(Boolean).join('، ') || '-';
        return '## ' + (idx + 1) + '. ' + st.title + ' (' + (STAGE_STATUS[st.status] || st.status) + ')\n' +
          (st.desc || '') + '\n- **منابع مرتبط:** ' + sLinks + '\n- **سؤال‌های مرتبط:** ' + qLinks + '\n';
      }).join('\n');

      files.push({
        path: rootDir + '/01-مسیر-پژوهش.md',
        content: '---\ntitle: "مسیر کلی پژوهش: ' + res.title + '"\ntags:\n  - مسیر-پژوهش\n---\n\n# مسیر کلی پژوهش\n\n' + stagesMd
      });

      const qsMd = targetAxes.map(function (ax) {
        return '## ' + ax.title + '\n**سؤال محوری:** ' + (ax.centralQuestion || '-') + '\n\n' +
          (ax.questions || []).map(function (q) { return '- [[' + qNameMap[q.id] + ']]'; }).join('\n') + '\n';
      }).join('\n');

      files.push({
        path: rootDir + '/02-سوالات-اصلی.md',
        content: '---\ntitle: "سؤال‌های پژوهشی: ' + res.title + '"\ntags:\n  - سوالات-پژوهش\n---\n\n# سؤال اصلی\n> ' + (res.mainQuestion || '-') + '\n\n# محورها و سؤال‌های جزئی\n' + qsMd
      });

      (res.sources || []).forEach(function (s) {
        const relSlips = (res.slips || []).filter(function (sl) { return sl.sourceId === s.id; });
        const slipsList = relSlips.length
          ? relSlips.map(function (sl) { return '- [[' + slipNameMap[sl.id] + ']] (صفحه ' + (sl.page || '-') + ')'; }).join('\n')
          : '_فیشی ثبت نشده است._';
        files.push({
          path: rootDir + '/03-منابع/' + srcNameMap[s.id] + '.md',
          content: [
            '---',
            'title: "' + s.title + '"',
            'type: source',
            'author: "' + (s.author || '') + '"',
            'volume: "' + (s.volume || '') + '"',
            'publisher: "' + (s.publisher || '') + '"',
            'year: "' + (s.year || '') + '"',
            'status: "' + (SOURCE_STATUS[s.status] || s.status) + '"',
            'tags:',
            '  - منبع-پژوهشی',
            '---',
            '',
            '# ' + s.title,
            '- **نویسنده:** ' + (s.author || '-'),
            '- **جلد:** ' + (s.volume || '-'),
            '- **ناشر:** ' + (s.publisher || '-'),
            '- **سال چاپ:** ' + (s.year || '-'),
            '- **مشخصات نسخه:** ' + (s.edition || '-'),
            '- **موضوعات مرتبط:** ' + (s.topics || '-'),
            '- **وضعیت مطالعه:** ' + (SOURCE_STATUS[s.status] || s.status),
            '',
            '## توضیحات',
            s.notes || '-',
            '',
            '## فیش‌های استخراج‌شده از این منبع',
            slipsList
          ].join('\n')
        });
      });

      files.push({
        path: rootDir + '/06-نتیجه‌گیری.md',
        content: '---\ntitle: "نتیجه‌گیری نهایی: ' + res.title + '"\ntags:\n  - نتیجه‌گیری\n---\n\n# جمع‌بندی، نتیجه‌گیری و نظریه مختار\n\n' + (res.conclusion || '_هنوز جمع‌بندی نهایی نوشته نشده است._')
      });
    }

    if (scope === 'all' || scope === 'axis') {
      targetAxes.forEach(function (ax) {
        const axName = safeFileName(ax.title, used);
        const axSrcs = (ax.sourceIds || []).map(function (id) { return srcNameMap[id] ? '- [[' + srcNameMap[id] + ']]' : ''; }).filter(Boolean).join('\n') || '-';
        const axQs = (ax.questions || []).map(function (q) { return '- [[' + qNameMap[q.id] + ']]'; }).join('\n');
        files.push({
          path: rootDir + '/04-محورها/' + axName + '.md',
          content: [
            '---',
            'title: "' + ax.title + '"',
            'type: axis',
            'status: "' + (STAGE_STATUS[ax.status] || ax.status) + '"',
            'tags:',
            '  - محور-پژوهشی',
            '---',
            '',
            '# ' + ax.title,
            '**هدف محور:** ' + (ax.goal || '-'),
            '**سؤال محوری:** ' + (ax.centralQuestion || '-'),
            '',
            '## منابع مرتبط',
            axSrcs,
            '',
            '## سؤال‌های جزئی',
            axQs,
            '',
            '## پاسخ نهایی محور',
            ax.finalAnswer || '-'
          ].join('\n')
        });

        (ax.questions || []).forEach(function (q) {
          const relSlips = (res.slips || []).filter(function (sl) { return (sl.questionIds || []).includes(q.id); });
          const qSrcs = (q.sourceIds || []).map(function (id) { return srcNameMap[id] ? '- [[' + srcNameMap[id] + ']]' : ''; }).filter(Boolean).join('\n') || '-';
          const qSlips = relSlips.length ? relSlips.map(function (sl) { return '- [[' + slipNameMap[sl.id] + ']]'; }).join('\n') : '_فیشی متصل نشده است._';
          files.push({
            path: rootDir + '/04-محورها/' + qNameMap[q.id] + '.md',
            content: [
              '---',
              'title: "' + q.text + '"',
              'type: question',
              'axis: "[[' + axName + ']]"',
              'status: "' + (STAGE_STATUS[q.status] || q.status) + '"',
              'tags:',
              '  - سوال-پژوهشی',
              '---',
              '',
              '# ' + q.text,
              '',
              '## منابع انتخاب‌شده',
              qSrcs,
              '',
              '## فیش‌های مرتبط',
              qSlips,
              '',
              '## دیدگاه‌های استخراج‌شده',
              q.views || '-',
              '',
              '## تحلیل و مقایسه دیدگاه‌ها',
              q.analysis || '-',
              '',
              '## نقد و ارزیابی',
              q.critique || '-',
              '',
              '## پاسخ اولیه پژوهشگر',
              q.initialAnswer || '-',
              '',
              '## پاسخ نهایی و جمع‌بندی',
              q.finalAnswer || '-',
              '',
              '## ارجاعات دقیق',
              q.references || '-'
            ].join('\n')
          });
        });
      });
    }

    if (scope === 'all' || scope === 'slips' || scope === 'axis') {
      const slipsToExport = axisFilterId
        ? (res.slips || []).filter(function (sl) { return sl.axisId === axisFilterId; })
        : (res.slips || []);

      slipsToExport.forEach(function (sl) {
        const src = (res.sources || []).find(function (s) { return s.id === sl.sourceId; });
        const typeObj = SLIP_TYPES[sl.type] || SLIP_TYPES.analytical;
        const tagsList = (sl.tags || '').split(/[،,]/).map(function (t) { return t.trim().replace(/\s+/g, '-'); }).filter(Boolean);
        const qLinks = (sl.questionIds || []).map(function (id) { return qNameMap[id] ? '[[' + qNameMap[id] + ']]' : ''; }).filter(Boolean);
        const firstQ = qLinks[0] || '';
        const bookName = src ? src.title : (sl.book || '');
        const authorName = src ? src.author : (sl.author || '');
        const volStr = sl.volume || (src ? src.volume : '');
        const quoteBlock = sl.quote ? ('\n## نقل‌قول مستقیم\n> ' + sl.quote + '\n') : '';
        const refBook = bookName ? ('[[' + (src ? srcNameMap[src.id] : bookName) + ']]') : '-';
        const chapStr = sl.chapter ? ('، مبحث: ' + sl.chapter) : '';

        files.push({
          path: rootDir + '/05-فیش‌ها/' + slipNameMap[sl.id] + '.md',
          content: [
            '---',
            'title: "' + sl.title + '"',
            'type: ' + typeObj.yaml,
            'book: "' + bookName + '"',
            'author: "' + authorName + '"',
            'volume: "' + volStr + '"',
            'page: "' + (sl.page || '') + '"',
            'chapter: "' + (sl.chapter || '') + '"',
            'date: "' + (sl.date || '') + '"',
            'question: "' + firstQ + '"',
            'tags:',
            tagsList.length ? tagsList.map(function (t) { return '  - ' + t; }).join('\n') : '  - فیش-پژوهشی',
            '---',
            '',
            '# ' + sl.title,
            '',
            '## متن فیش',
            sl.content || '-',
            quoteBlock,
            '## برداشت شخصی',
            sl.understanding || '-',
            '',
            '## تحلیل و نقد',
            sl.critique || '-',
            '',
            '## ارتباط با سؤال‌ها',
            qLinks.length ? qLinks.join('\n') : '-',
            '',
            '## ارجاع',
            refBook + '، جلد ' + (volStr || '-') + '، صفحه ' + (sl.page || '-') + chapStr + '.'
          ].join('\n')
        });
      });
    }

    return files;
  }

  function downloadObsidianZip(res, scope, axisId) {
    const files = buildObsidianFiles(res, scope, axisId);
    const blob = createZipBlob(files);
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = (res.title.replace(/[\\/:*?"<>|]/g, '').slice(0, 40) || 'research') + '-obsidian.zip';
    a.click();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1500);
    toast('خروجی Obsidian با ' + files.length + ' فایل آماده و دانلود شد.');
  }

  /* ------------------------- Persian RTL PDF Export ----------------------- */
  function exportPersianPDF(res, template, axisId) {
    template = template || 'full';
    axisId = axisId || '';
    const stats = getStats(res);
    const axes = axisId ? res.axes.filter(function (a) { return a.id === axisId; }) : res.axes;
    const slips = axisId ? res.slips.filter(function (s) { return s.axisId === axisId; }) : res.slips;
    const srcById = {};
    (res.sources || []).forEach(function (s) { srcById[s.id] = s; });
    const qById = {};
    getAllQuestions(res).forEach(function (q) { qById[q.id] = q; });

    let bodyHtml = '';
    const tocItems = [];

    if (template === 'full' || template === 'progress') {
      tocItems.push('شناسنامه و معرفی پژوهش', 'وضعیت و پیشرفت پژوهش', 'مسیر کلی پژوهش');
      bodyHtml +=
        '<section class="pdf-sec">' +
          '<h2>۱. شناسنامه و معرفی پژوهش</h2>' +
          '<table class="pdf-table">' +
            '<tr><th>عنوان پژوهش</th><td>' + esc(res.title) + '</td></tr>' +
            '<tr><th>صورت مسئله</th><td>' + esc(res.problem) + '</td></tr>' +
            '<tr><th>سؤال اصلی</th><td>' + esc(res.mainQuestion) + '</td></tr>' +
            '<tr><th>فرضیه</th><td>' + esc(res.hypothesis) + '</td></tr>' +
            '<tr><th>روش تحقیق</th><td>' + esc(res.methodology) + '</td></tr>' +
            '<tr><th>تاریخ شروع / موعد</th><td>' + esc(res.startDate) + ' تا ' + esc(res.dueDate || 'نامشخص') + '</td></tr>' +
            '<tr><th>وضعیت / پیشرفت</th><td>' + esc(res.status) + ' (' + stats.progress + '%)</td></tr>' +
          '</table>' +
          '<div class="pdf-stats">' +
            '<div><strong>' + stats.answeredQuestions + ' / ' + stats.totalQuestions + '</strong><span>سؤال‌های پاسخ‌داده‌شده</span></div>' +
            '<div><strong>' + stats.totalSlips + '</strong><span>فیش‌های ثبت‌شده</span></div>' +
            '<div><strong>' + stats.readSources + ' / ' + stats.totalSources + '</strong><span>منابع مطالعه‌شده</span></div>' +
          '</div>' +
        '</section>' +
        '<section class="pdf-sec">' +
          '<h2>۲. مسیر کلی پژوهش</h2>' +
          '<ol>' + (res.stages || []).map(function (st) {
            return '<li><strong>' + esc(st.title) + '</strong> (' + (STAGE_STATUS[st.status] || st.status) + ') — ' + esc(st.desc) + '</li>';
          }).join('') + '</ol>' +
        '</section>';
    }

    if (template === 'full' || template === 'questions') {
      tocItems.push('محورها و پاسخ سؤال‌های پژوهشی');
      bodyHtml += '<section class="pdf-sec"><h2>محورها و پاسخ سؤال‌های پژوهشی</h2>' +
        axes.map(function (ax, i) {
          return '<div class="pdf-axis"><h3>' + (i + 1) + '. ' + esc(ax.title) + '</h3>' +
            '<p><strong>سؤال محوری:</strong> ' + esc(ax.centralQuestion) + '</p>' +
            (ax.questions || []).map(function (q, qi) {
              return '<div class="pdf-q"><h4>' + (i + 1) + '-' + (qi + 1) + '. ' + esc(q.text) + '</h4>' +
                (q.views ? '<p><strong>دیدگاه‌ها:</strong> ' + esc(q.views) + '</p>' : '') +
                (q.analysis ? '<p><strong>تحلیل و مقایسه:</strong> ' + esc(q.analysis) + '</p>' : '') +
                (q.critique ? '<p><strong>نقد و ارزیابی:</strong> ' + esc(q.critique) + '</p>' : '') +
                (q.finalAnswer ? '<p><strong>پاسخ نهایی:</strong> ' + esc(q.finalAnswer) + '</p>' : (q.initialAnswer ? '<p><strong>پاسخ اولیه:</strong> ' + esc(q.initialAnswer) + '</p>' : '<p class="muted">هنوز پاسخی ثبت نشده است.</p>')) +
                (q.references ? '<p class="pdf-ref"><strong>ارجاعات:</strong> ' + esc(q.references) + '</p>' : '') +
              '</div>';
            }).join('') + '</div>';
        }).join('') + '</section>';
    }

    if (template === 'full' || template === 'slips') {
      tocItems.push('مجموعه فیش‌های پژوهشی');
      bodyHtml += '<section class="pdf-sec"><h2>مجموعه فیش‌های پژوهشی (' + slips.length + ')</h2>' +
        (slips.length ? slips.map(function (sl, i) {
          const src = srcById[sl.sourceId];
          const t = SLIP_TYPES[sl.type] ? SLIP_TYPES[sl.type].label : sl.type;
          const qText = (sl.questionIds || []).map(function (id) { return qById[id] ? esc(qById[id].text) : ''; }).filter(Boolean).join(' | ') || '-';
          return '<div class="pdf-slip">' +
            '<div class="pdf-slip-head"><strong>' + (i + 1) + '. ' + esc(sl.title) + '</strong> <span>[' + t + ']</span></div>' +
            '<p>' + esc(sl.content) + '</p>' +
            (sl.quote ? '<blockquote>' + esc(sl.quote) + '</blockquote>' : '') +
            (sl.understanding ? '<p><strong>برداشت شخصی:</strong> ' + esc(sl.understanding) + '</p>' : '') +
            (sl.critique ? '<p><strong>تحلیل و نقد:</strong> ' + esc(sl.critique) + '</p>' : '') +
            '<p class="pdf-ref"><strong>ارجاع:</strong> ' + esc(src ? src.title : sl.book) + '، ' + esc(src ? src.author : sl.author) + '، ج ' + esc(sl.volume || (src ? src.volume : '-')) + '، ص ' + esc(sl.page || '-') + '</p>' +
            '<p class="pdf-ref"><strong>سؤال‌های مرتبط:</strong> ' + qText + '</p>' +
          '</div>';
        }).join('') : '<p class="muted">فیشی ثبت نشده است.</p>') + '</section>';
    }

    if (template === 'full' || template === 'sources') {
      tocItems.push('فهرست منابع');
      bodyHtml += '<section class="pdf-sec"><h2>فهرست منابع (' + res.sources.length + ')</h2>' +
        '<table class="pdf-table"><thead><tr><th>#</th><th>نام کتاب</th><th>نویسنده</th><th>جلد</th><th>ناشر / سال</th><th>وضعیت</th></tr></thead><tbody>' +
        (res.sources || []).map(function (s, i) {
          return '<tr><td>' + (i + 1) + '</td><td>' + esc(s.title) + '</td><td>' + esc(s.author) + '</td><td>' + esc(s.volume) + '</td><td>' + esc(s.publisher) + ' ' + esc(s.year) + '</td><td>' + (SOURCE_STATUS[s.status] || s.status) + '</td></tr>';
        }).join('') + '</tbody></table></section>';
    }

    if (template === 'full' && res.conclusion) {
      tocItems.push('جمع‌بندی و نتیجه‌گیری نهایی');
      bodyHtml += '<section class="pdf-sec"><h2>جمع‌بندی و نتیجه‌گیری نهایی</h2><p>' + esc(res.conclusion).replace(/\n/g, '<br>') + '</p></section>';
    }

    const win = window.open('', '_blank', 'width=960,height=780');
    if (!win) {
      toast('لطفاً اجازه باز شدن پنجره چاپ (Popup) را بدهید.');
      return;
    }
    win.document.write(
      '<!DOCTYPE html><html lang="fa" dir="rtl"><head><meta charset="UTF-8"><title>' + esc(res.title) + '</title>' +
      '<style>' +
        '@page { size: A4; margin: 18mm 16mm; }' +
        'body { font-family: Vazirmatn, Tahoma, sans-serif; direction: rtl; text-align: right; color: #1b1f1d; line-height: 1.85; font-size: 12.5px; }' +
        '.cover { border: 2px solid #14532d; border-radius: 12px; padding: 28px; text-align: center; margin-bottom: 24px; background: #f9f8f4; }' +
        '.cover h1 { color: #14532d; margin: 0 0 10px; font-size: 22px; }' +
        '.toc { border: 1px solid #d9d5cb; border-radius: 10px; padding: 14px 20px; margin-bottom: 20px; background: #fcfbf8; }' +
        '.pdf-sec { margin-bottom: 22px; }' +
        'h2 { color: #14532d; border-bottom: 2px solid #14532d; padding-bottom: 4px; font-size: 16px; }' +
        'h3 { color: #8c661c; font-size: 14px; margin-top: 14px; }' +
        'h4 { font-size: 13px; margin: 10px 0 4px; color: #1f2421; }' +
        '.pdf-table { width: 100%; border-collapse: collapse; margin: 10px 0; }' +
        '.pdf-table th, .pdf-table td { border: 1px solid #ccc; padding: 6px 9px; text-align: right; }' +
        '.pdf-table th { background: #eef4f0; color: #14532d; }' +
        '.pdf-stats { display: flex; gap: 12px; margin-top: 10px; }' +
        '.pdf-stats div { flex: 1; border: 1px solid #ccc; border-radius: 8px; padding: 8px; text-align: center; }' +
        '.pdf-stats strong { display: block; font-size: 16px; color: #14532d; }' +
        '.pdf-slip, .pdf-q { border: 1px solid #ddd; border-right: 3px solid #14532d; border-radius: 6px; padding: 10px 12px; margin: 8px 0; page-break-inside: avoid; }' +
        'blockquote { margin: 6px 0; padding: 6px 10px; background: #f6f4ee; border-right: 3px solid #9a7428; }' +
        '.pdf-ref { font-size: 11px; color: #4b5563; }' +
        '.muted { color: #777; font-style: italic; }' +
        '.no-print { text-align: center; margin-bottom: 16px; }' +
        '.no-print button { background: #14532d; color: #fff; border: none; padding: 9px 20px; border-radius: 8px; font-family: inherit; cursor: pointer; font-size: 13px; }' +
        '@media print { .no-print { display: none; } }' +
      '</style></head><body>' +
        '<div class="no-print"><button onclick="window.print()">چاپ / ذخیره به‌عنوان PDF فارسی</button></div>' +
        '<div class="cover"><h1>' + esc(res.title) + '</h1><p>تاریخ گزارش: ' + todayFa() + ' | وضعیت: ' + esc(res.status) + '</p></div>' +
        '<div class="toc"><strong>فهرست مطالب:</strong><ol>' + tocItems.map(function (t) { return '<li>' + t + '</li>'; }).join('') + '</ol></div>' +
        bodyHtml +
      '</body></html>'
    );
    win.document.close();
  }

  /* ------------------------- Rendering Views ------------------------------ */
  let rootEl = null;

  function render() {
    if (!rootEl) return;
    const res = getActive();
    if (!res) return;

    rootEl.innerHTML =
      '<div class="rs-app">' +
        renderTopbar(res) +
        renderTabs() +
        '<div class="rs-body">' +
          (ui.activeQuestion ? renderQuestionWorkspace(res) : renderCurrentTab(res)) +
        '</div>' +
        (ui.modal ? renderModal(res) : '') +
      '</div>';
    bindEvents(res);
  }

  function renderTopbar(res) {
    return (
      '<div class="rs-topbar">' +
        '<div class="rs-brand">' +
          '<span class="rs-brand-title">📚 سامانه مدیریت پژوهش</span>' +
          '<select class="rs-select" id="rs-research-select" style="width:auto;min-width:230px;">' +
            state.researches.map(function (r) {
              return '<option value="' + r.id + '"' + (r.id === res.id ? ' selected' : '') + '>' + esc(r.title) + '</option>';
            }).join('') +
          '</select>' +
        '</div>' +
        '<div class="rs-actions">' +
          '<button class="rs-btn rs-btn-primary" data-action="quick-slip">+ ثبت سریع فیش</button>' +
          '<button class="rs-btn" data-action="global-search">🔍 جست‌وجوی سراسری</button>' +
          '<button class="rs-btn" data-action="new-research">+ پژوهش جدید</button>' +
        '</div>' +
      '</div>'
    );
  }

  function renderTabs() {
    const tabs = [
      ['dashboard', 'داشبورد و معرفی'],
      ['path', 'مسیر پژوهش'],
      ['axes', 'محورها و سؤال‌ها'],
      ['sources', 'منابع پژوهش'],
      ['slips', 'فیش‌نویسی'],
      ['export', 'خروجی (Obsidian / PDF)']
    ];
    return '<div class="rs-tabs">' +
      tabs.map(function (pair) {
        const isActive = !ui.activeQuestion && ui.tab === pair[0];
        return '<button class="rs-tab ' + (isActive ? 'active' : '') + '" data-tab="' + pair[0] + '">' + pair[1] + '</button>';
      }).join('') +
    '</div>';
  }

  function renderCurrentTab(res) {
    switch (ui.tab) {
      case 'dashboard': return renderDashboard(res);
      case 'path': return renderPath(res);
      case 'axes': return renderAxes(res);
      case 'sources': return renderSources(res);
      case 'slips': return renderSlips(res);
      case 'export': return renderExport(res);
      default: return renderDashboard(res);
    }
  }

  function renderDashboard(res) {
    const st = getStats(res);
    const statuses = ['طرح مسئله', 'در حال مطالعه و فیش‌برداری', 'در حال نگارش', 'در حال انجام', 'تکمیل‌شده'];
    return (
      '<div class="rs-card">' +
        '<div class="rs-card-header">' +
          '<h3 class="rs-card-title">' + esc(res.title) + '</h3>' +
          '<span class="rs-badge">' + esc(res.status) + ' — پیشرفت ' + st.progress + '%</span>' +
        '</div>' +
        '<div class="rs-progress-wrap"><div class="rs-progress-bar" style="width:' + st.progress + '%"></div></div>' +
        '<div class="rs-grid-4" style="margin-top:12px;">' +
          '<div class="rs-stat"><div class="rs-stat-val">' + st.progress + '%</div><div class="rs-stat-lbl">درصد پیشرفت</div></div>' +
          '<div class="rs-stat"><div class="rs-stat-val">' + st.answeredQuestions + ' / ' + st.totalQuestions + '</div><div class="rs-stat-lbl">سؤال‌های پاسخ‌داده‌شده</div></div>' +
          '<div class="rs-stat"><div class="rs-stat-val">' + st.totalSlips + '</div><div class="rs-stat-lbl">فیش‌های ثبت‌شده</div></div>' +
          '<div class="rs-stat"><div class="rs-stat-val">' + st.readSources + ' / ' + st.totalSources + '</div><div class="rs-stat-lbl">منابع مطالعه‌شده</div></div>' +
        '</div>' +
      '</div>' +

      '<div class="rs-card">' +
        '<div class="rs-card-header"><h3 class="rs-card-title">چک‌لیست ۱۰ مرحله استاندارد پژوهش</h3></div>' +
        '<div class="rs-pipeline">' +
          PIPELINE_STEPS.map(function (step, i) {
            const checked = res.pipelineDone && res.pipelineDone[i];
            return '<label class="rs-pipe-item ' + (checked ? 'done' : '') + '">' +
              '<input type="checkbox" data-pipe-idx="' + i + '"' + (checked ? ' checked' : '') + '>' +
              '<span>' + step + '</span></label>';
          }).join('') +
        '</div>' +
      '</div>' +

      '<div class="rs-card">' +
        '<div class="rs-card-header">' +
          '<h3 class="rs-card-title">شناسنامه و طرح مسئله پژوهش</h3>' +
          '<button class="rs-btn rs-btn-primary rs-btn-sm" id="rs-save-meta">ذخیره مشخصات</button>' +
        '</div>' +
        '<div class="rs-grid-2">' +
          '<div><label class="rs-label">عنوان پژوهش</label><input class="rs-input" id="meta-title" value="' + esc(res.title) + '"></div>' +
          '<div><label class="rs-label">وضعیت کلی</label><select class="rs-select" id="meta-status">' +
            statuses.map(function (v) { return '<option' + (res.status === v ? ' selected' : '') + '>' + v + '</option>'; }).join('') +
          '</select></div>' +
          '<div><label class="rs-label">تاریخ شروع</label><input class="rs-input" id="meta-start" value="' + esc(res.startDate) + '"></div>' +
          '<div><label class="rs-label">موعد تحویل</label><input class="rs-input" id="meta-due" value="' + esc(res.dueDate) + '" placeholder="مثلاً ۱۴۰۵/۱۲/۲۰"></div>' +
        '</div>' +
        '<div style="margin-top:10px;"><label class="rs-label">صورت مسئله اصلی</label><textarea class="rs-textarea" id="meta-problem">' + esc(res.problem) + '</textarea></div>' +
        '<div style="margin-top:10px;"><label class="rs-label">سؤال اصلی پژوهش</label><textarea class="rs-textarea" id="meta-mainq">' + esc(res.mainQuestion) + '</textarea></div>' +
        '<div style="margin-top:10px;"><label class="rs-label">فرضیه یا پیش‌فرض پژوهش</label><textarea class="rs-textarea" id="meta-hyp">' + esc(res.hypothesis) + '</textarea></div>' +
        '<div style="margin-top:10px;"><label class="rs-label">روش تحقیق</label><input class="rs-input" id="meta-method" value="' + esc(res.methodology) + '"></div>' +
        '<div style="margin-top:10px;"><label class="rs-label">جمع‌بندی، نتیجه‌گیری و نظریه مختار (مرحله ۹)</label><textarea class="rs-textarea" id="meta-conclusion" style="min-height:110px;">' + esc(res.conclusion) + '</textarea></div>' +
      '</div>'
    );
  }

  function renderPath(res) {
    const srcById = {};
    (res.sources || []).forEach(function (s) { srcById[s.id] = s; });
    const qById = {};
    getAllQuestions(res).forEach(function (q) { qById[q.id] = q; });

    const body = ui.pathView === 'flow'
      ? '<div class="rs-flow">' + res.stages.map(function (st, idx) {
          const srcsText = (st.sourceIds || []).map(function (id) { return srcById[id] ? esc(srcById[id].title) : ''; }).filter(Boolean).join('، ') || '—';
          const badgeClass = st.status === 'done' ? '' : (st.status === 'active' ? 'rs-badge-gold' : 'rs-badge-gray');
          return '<div class="rs-flow-node status-' + st.status + '">' +
            '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">' +
              '<strong>' + (idx + 1) + '. ' + esc(st.title) + '</strong>' +
              '<div class="rs-actions">' +
                '<span class="rs-badge ' + badgeClass + '">' + (STAGE_STATUS[st.status] || st.status) + '</span>' +
                '<button class="rs-btn rs-btn-sm" data-move-stage="' + st.id + '" data-dir="-1"' + (idx === 0 ? ' disabled' : '') + '>↑</button>' +
                '<button class="rs-btn rs-btn-sm" data-move-stage="' + st.id + '" data-dir="1"' + (idx === res.stages.length - 1 ? ' disabled' : '') + '>↓</button>' +
                '<button class="rs-btn rs-btn-sm" data-edit-stage="' + st.id + '">ویرایش</button>' +
                '<button class="rs-btn rs-btn-danger rs-btn-sm" data-del-stage="' + st.id + '">حذف</button>' +
              '</div>' +
            '</div>' +
            (st.desc ? '<p style="margin:6px 0;font-size:0.86rem;color:var(--rs-muted);">' + esc(st.desc) + '</p>' : '') +
            '<div style="font-size:0.8rem;margin-top:6px;">' +
              '<span><strong>منابع:</strong> ' + srcsText + '</span><br>' +
              '<span><strong>سؤال‌های مرتبط:</strong> ' + (st.questionIds || []).length + ' سؤال</span>' +
            '</div></div>';
        }).join('') + '</div>'
      : '<div class="rs-tree-grid">' + res.stages.map(function (st, idx) {
          const qItems = (st.questionIds || []).slice(0, 4).map(function (id) {
            return '<li>' + (qById[id] ? esc(qById[id].text) : '') + '</li>';
          }).join('') || '<li>—</li>';
          return '<div class="rs-tree-box">' +
            '<div class="rs-badge" style="margin-bottom:6px;">مرحله ' + (idx + 1) + ' • ' + (STAGE_STATUS[st.status] || st.status) + '</div>' +
            '<h4 style="margin:4px 0;">' + esc(st.title) + '</h4>' +
            '<p style="font-size:0.82rem;color:var(--rs-muted);">' + esc(st.desc) + '</p>' +
            '<div style="font-size:0.78rem;border-top:1px solid var(--rs-border);padding-top:6px;margin-top:6px;"><strong>سؤال‌ها:</strong><ul style="margin:4px 0;padding-right:16px;">' + qItems + '</ul></div>' +
          '</div>';
        }).join('') + '</div>';

    return (
      '<div class="rs-card">' +
        '<div class="rs-card-header">' +
          '<h3 class="rs-card-title">مسیر کلی پژوهش (' + res.stages.length + ' مرحله)</h3>' +
          '<div class="rs-actions">' +
            '<button class="rs-btn rs-btn-sm ' + (ui.pathView === 'flow' ? 'rs-btn-primary' : '') + '" data-pathview="flow">نمای فلوچارت مرحله‌ای</button>' +
            '<button class="rs-btn rs-btn-sm ' + (ui.pathView === 'tree' ? 'rs-btn-primary' : '') + '" data-pathview="tree">نمای درختی</button>' +
            '<button class="rs-btn rs-btn-primary rs-btn-sm" data-action="add-stage">+ افزودن مرحله</button>' +
          '</div>' +
        '</div>' +
        body +
      '</div>'
    );
  }

  function renderAxes(res) {
    const srcById = {};
    (res.sources || []).forEach(function (s) { srcById[s.id] = s; });

    return (
      '<div class="rs-card">' +
        '<div class="rs-card-header">' +
          '<h3 class="rs-card-title">محورهای پژوهشی و سؤال‌های جزئی</h3>' +
          '<button class="rs-btn rs-btn-primary rs-btn-sm" data-action="add-axis">+ افزودن محور جدید</button>' +
        '</div>' +
        res.axes.map(function (ax, idx) {
          const axSlips = (res.slips || []).filter(function (sl) { return sl.axisId === ax.id; }).length;
          const axSrcs = (ax.sourceIds || []).map(function (id) { return srcById[id] ? esc(srcById[id].title) : ''; }).filter(Boolean).join('، ') || '—';
          return '<div class="rs-card" style="background:var(--rs-surface-2);">' +
            '<div class="rs-card-header">' +
              '<div><h4 style="margin:0;color:var(--rs-primary);">' + (idx + 1) + '. ' + esc(ax.title) + '</h4>' +
              '<small style="color:var(--rs-muted);">' + esc(ax.goal || '') + '</small></div>' +
              '<div class="rs-actions">' +
                '<span class="rs-badge-gray rs-badge">' + ax.questions.length + ' سؤال</span>' +
                '<span class="rs-badge-gold rs-badge">' + axSlips + ' فیش</span>' +
                '<button class="rs-btn rs-btn-sm" data-add-q="' + ax.id + '">+ سؤال جزئی</button>' +
                '<button class="rs-btn rs-btn-sm" data-edit-axis="' + ax.id + '">ویرایش محور</button>' +
                '<button class="rs-btn rs-btn-danger rs-btn-sm" data-del-axis="' + ax.id + '">حذف</button>' +
              '</div>' +
            '</div>' +
            '<p style="margin:4px 0 8px;font-size:0.86rem;"><strong>سؤال محوری:</strong> ' + esc(ax.centralQuestion || '—') + '</p>' +
            '<p style="margin:0 0 10px;font-size:0.82rem;color:var(--rs-muted);"><strong>منابع مرتبط:</strong> ' + axSrcs + '</p>' +
            '<div>' +
              ax.questions.map(function (q, qi) {
                const qSlips = (res.slips || []).filter(function (sl) { return (sl.questionIds || []).includes(q.id); }).length;
                const hasAns = (q.finalAnswer || '').trim().length > 0;
                return '<div class="rs-q-item">' +
                  '<div><strong style="font-size:0.9rem;">' + (qi + 1) + '. ' + esc(q.text) + '</strong>' +
                  '<div style="font-size:0.78rem;color:var(--rs-muted);margin-top:2px;">' +
                    '<span class="rs-badge ' + (hasAns ? '' : 'rs-badge-gray') + '">' + (hasAns ? 'پاسخ‌داده‌شده' : 'در انتظار پاسخ') + '</span> ' +
                    '<span class="rs-badge rs-badge-gold">' + qSlips + ' فیش متصل</span>' +
                  '</div></div>' +
                  '<div class="rs-actions">' +
                    '<button class="rs-btn rs-btn-primary rs-btn-sm" data-open-q="' + ax.id + '|' + q.id + '">فضای پاسخ‌گویی ←</button>' +
                    '<button class="rs-btn rs-btn-danger rs-btn-sm" data-del-q="' + ax.id + '|' + q.id + '">×</button>' +
                  '</div>' +
                '</div>';
              }).join('') +
            '</div></div>';
        }).join('') +
      '</div>'
    );
  }

  function renderQuestionWorkspace(res) {
    const ax = res.axes.find(function (a) { return a.id === ui.activeQuestion.axisId; });
    const q = ax ? ax.questions.find(function (item) { return item.id === ui.activeQuestion.questionId; }) : null;
    if (!ax || !q) {
      ui.activeQuestion = null;
      return renderAxes(res);
    }

    const relSlips = (res.slips || []).filter(function (sl) { return (sl.questionIds || []).includes(q.id); });
    const srcById = {};
    (res.sources || []).forEach(function (s) { srcById[s.id] = s; });

    const slipsHtml = relSlips.length ? relSlips.map(function (sl) {
      const src = srcById[sl.sourceId];
      const cit = '(' + (src ? src.title : sl.book) + '، ج ' + (sl.volume || (src ? src.volume : '-')) + '، ص ' + (sl.page || '-') + ')';
      const tLbl = SLIP_TYPES[sl.type] ? SLIP_TYPES[sl.type].label : '';
      return '<div style="border-bottom:1px solid var(--rs-border);padding:5px 0;font-size:0.82rem;">' +
        '<strong>' + esc(sl.title) + '</strong> <span class="rs-badge">' + tLbl + '</span>' +
        '<div style="color:var(--rs-muted);">' + esc(sl.content.slice(0, 90)) + '...</div>' +
        '<button class="rs-btn rs-btn-sm" style="margin-top:4px;" data-insert-slip="' + sl.id + '">+ درج در پاسخ با ارجاع ' + esc(cit) + '</button>' +
      '</div>';
    }).join('') : '<div class="rs-empty" style="padding:12px;">فیشی به این سؤال متصل نیست.</div>';

    return (
      '<div class="rs-card">' +
        '<div class="rs-card-header">' +
          '<div><button class="rs-btn rs-btn-sm" id="rs-back-axes">→ بازگشت به محورها</button>' +
          '<span class="rs-badge" style="margin-right:8px;">' + esc(ax.title) + '</span></div>' +
          '<div class="rs-actions">' +
            '<button class="rs-btn rs-btn-accent rs-btn-sm" data-action="quick-slip-for-q" data-qid="' + q.id + '" data-axid="' + ax.id + '">+ ثبت فیش برای این سؤال</button>' +
            '<button class="rs-btn rs-btn-primary rs-btn-sm" id="rs-save-q-ws">ذخیره تغییرات سؤال</button>' +
          '</div>' +
        '</div>' +
        '<div style="margin-bottom:14px;"><label class="rs-label">الف) صورت سؤال</label><input class="rs-input" id="qw-text" value="' + esc(q.text) + '"></div>' +
        '<div class="rs-grid-2" style="margin-bottom:14px;">' +
          '<div><label class="rs-label">ب) منابع انتخاب‌شده برای این سؤال</label><div class="rs-check-list">' +
            res.sources.map(function (s) {
              const chk = (q.sourceIds || []).includes(s.id) ? ' checked' : '';
              return '<label class="rs-check-item"><input type="checkbox" class="qw-src" value="' + s.id + '"' + chk + '><span>' + esc(s.title) + ' (' + esc(s.author) + ')</span></label>';
            }).join('') +
          '</div></div>' +
          '<div><label class="rs-label">ج) فیش‌های مرتبط با این سؤال (' + relSlips.length + ')</label><div class="rs-check-list" style="max-height:150px;">' + slipsHtml + '</div></div>' +
        '</div>' +
        '<div class="rs-grid-2">' +
          '<div><label class="rs-label">د) دیدگاه‌های مختلف استخراج‌شده از منابع</label><textarea class="rs-textarea" id="qw-views">' + esc(q.views) + '</textarea></div>' +
          '<div><label class="rs-label">هـ) تحلیل و مقایسه دیدگاه‌ها</label><textarea class="rs-textarea" id="qw-analysis">' + esc(q.analysis) + '</textarea></div>' +
          '<div><label class="rs-label">و) نقد و ارزیابی / ابهامات</label><textarea class="rs-textarea" id="qw-critique">' + esc(q.critique) + '</textarea></div>' +
          '<div><label class="rs-label">ز) پاسخ اولیه پژوهشگر</label><textarea class="rs-textarea" id="qw-initial">' + esc(q.initialAnswer) + '</textarea></div>' +
        '</div>' +
        '<div style="margin-top:10px;"><label class="rs-label">ح) پاسخ نهایی و جمع‌بندی</label><textarea class="rs-textarea" id="qw-final" style="min-height:120px;">' + esc(q.finalAnswer) + '</textarea></div>' +
        '<div style="margin-top:10px;"><label class="rs-label">ارجاعات دقیق و مستندات این پاسخ</label><textarea class="rs-textarea" id="qw-refs" style="min-height:65px;">' + esc(q.references) + '</textarea></div>' +
      '</div>'
    );
  }

  function renderSources(res) {
    return (
      '<div class="rs-card">' +
        '<div class="rs-card-header">' +
          '<h3 class="rs-card-title">مدیریت منابع پژوهش (' + res.sources.length + ')</h3>' +
          '<button class="rs-btn rs-btn-primary rs-btn-sm" data-action="add-source">+ افزودن منبع جدید</button>' +
        '</div>' +
        '<div class="rs-grid-2">' +
          res.sources.map(function (s) {
            const slipCount = (res.slips || []).filter(function (sl) { return sl.sourceId === s.id; }).length;
            const stClass = s.status === 'read' ? '' : (s.status === 'reading' ? 'rs-badge-gold' : 'rs-badge-gray');
            return '<div class="rs-card" style="margin-bottom:0;background:var(--rs-surface-2);">' +
              '<div style="display:flex;justify-content:space-between;align-items:start;gap:8px;">' +
                '<div><strong style="color:var(--rs-primary);">' + esc(s.title) + '</strong>' +
                '<div style="font-size:0.82rem;color:var(--rs-muted);">' + esc(s.author) + (s.volume ? ' • جلد ' + esc(s.volume) : '') + '</div></div>' +
                '<span class="rs-badge ' + stClass + '">' + (SOURCE_STATUS[s.status] || s.status) + '</span>' +
              '</div>' +
              '<div style="font-size:0.8rem;margin:8px 0;color:var(--rs-muted);">' +
                (s.publisher ? 'ناشر: ' + esc(s.publisher) + ' ' : '') + (s.year ? '(' + esc(s.year) + ')' : '') + '<br>' +
                'موضوعات: ' + esc(s.topics || '—') +
              '</div>' +
              '<div class="rs-actions">' +
                '<button class="rs-btn rs-btn-sm" data-filter-slips-src="' + s.id + '">فیش‌های این کتاب (' + slipCount + ')</button>' +
                '<button class="rs-btn rs-btn-sm" data-edit-source="' + s.id + '">ویرایش</button>' +
                '<button class="rs-btn rs-btn-danger rs-btn-sm" data-del-source="' + s.id + '">حذف</button>' +
              '</div></div>';
          }).join('') +
        '</div>' +
      '</div>'
    );
  }

  function renderSlips(res) {
    const f = ui.slipFilter;
    const srcById = {};
    (res.sources || []).forEach(function (s) { srcById[s.id] = s; });
    const allQs = getAllQuestions(res);
    const qById = {};
    allQs.forEach(function (q) { qById[q.id] = q; });

    const filtered = (res.slips || []).filter(function (sl) {
      if (f.sourceId && sl.sourceId !== f.sourceId) return false;
      if (f.axisId && sl.axisId !== f.axisId) return false;
      if (f.questionId && !(sl.questionIds || []).includes(f.questionId)) return false;
      if (f.type && sl.type !== f.type) return false;
      if (f.q) {
        const hay = (sl.title + ' ' + sl.content + ' ' + sl.quote + ' ' + sl.understanding + ' ' + sl.critique + ' ' + sl.tags).toLowerCase();
        if (hay.indexOf(f.q.toLowerCase()) === -1) return false;
      }
      return true;
    });

    const listHtml = filtered.length ? filtered.map(function (sl) {
      const src = srcById[sl.sourceId];
      const tObj = SLIP_TYPES[sl.type] || SLIP_TYPES.analytical;
      const qLinks = (sl.questionIds || []).map(function (id) {
        return qById[id] ? '<a href="#" data-jump-q="' + id + '" style="color:var(--rs-primary);">' + esc(qById[id].text) + '</a>' : '';
      }).filter(Boolean).join(' | ') || '—';

      return '<div class="rs-slip-card">' +
        '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">' +
          '<div><strong>' + esc(sl.title) + '</strong> ' +
          '<span class="rs-badge ' + tObj.badge + '" style="margin-right:6px;">' + tObj.label + '</span> ' +
          '<small style="color:var(--rs-muted);margin-right:6px;">' + esc(sl.date || '') + '</small></div>' +
          '<div class="rs-actions">' +
            '<button class="rs-btn rs-btn-sm" data-copy-slip="' + sl.id + '">کپی/انتقال</button>' +
            '<button class="rs-btn rs-btn-sm" data-edit-slip="' + sl.id + '">ویرایش</button>' +
            '<button class="rs-btn rs-btn-danger rs-btn-sm" data-del-slip="' + sl.id + '">حذف</button>' +
          '</div>' +
        '</div>' +
        '<p style="margin:8px 0;font-size:0.9rem;">' + esc(sl.content) + '</p>' +
        (sl.quote ? '<div class="rs-quote-box"><strong>نقل‌قول:</strong> ' + esc(sl.quote) + '</div>' : '') +
        (sl.understanding ? '<div style="font-size:0.84rem;"><strong>برداشت شخصی:</strong> ' + esc(sl.understanding) + '</div>' : '') +
        (sl.critique ? '<div style="font-size:0.84rem;"><strong>تحلیل و نقد:</strong> ' + esc(sl.critique) + '</div>' : '') +
        '<div style="font-size:0.79rem;color:var(--rs-muted);margin-top:8px;border-top:1px solid var(--rs-border);padding-top:6px;">' +
          '<strong>ارجاع:</strong> ' + esc(src ? src.title : sl.book) + ' (' + esc(src ? src.author : sl.author) + ')، ج ' + esc(sl.volume || (src ? src.volume : '-')) + '، ص ' + esc(sl.page || '-') + (sl.chapter ? ' • ' + esc(sl.chapter) : '') + '<br>' +
          '<strong>سؤال‌های متصل:</strong> ' + qLinks +
        '</div></div>';
    }).join('') : '<div class="rs-empty">هنوز فیشی مطابق این فیلتر ثبت نشده است. با دکمه «+ ثبت فیش جدید» شروع کنید.</div>';

    return (
      '<div class="rs-card">' +
        '<div class="rs-card-header">' +
          '<h3 class="rs-card-title">بانک فیش‌های پژوهشی (' + filtered.length + ' از ' + res.slips.length + ')</h3>' +
          '<button class="rs-btn rs-btn-primary rs-btn-sm" data-action="quick-slip">+ ثبت فیش جدید</button>' +
        '</div>' +
        '<div class="rs-grid-3" style="margin-bottom:12px;">' +
          '<input class="rs-input" id="sf-q" placeholder="جست‌وجو در متن، عنوان و برچسب..." value="' + esc(f.q) + '">' +
          '<select class="rs-select" id="sf-src"><option value="">همه منابع</option>' +
            res.sources.map(function (s) { return '<option value="' + s.id + '"' + (f.sourceId === s.id ? ' selected' : '') + '>' + esc(s.title) + '</option>'; }).join('') +
          '</select>' +
          '<select class="rs-select" id="sf-type"><option value="">همه انواع فیش</option>' +
            Object.keys(SLIP_TYPES).map(function (k) { return '<option value="' + k + '"' + (f.type === k ? ' selected' : '') + '>' + SLIP_TYPES[k].label + '</option>'; }).join('') +
          '</select>' +
          '<select class="rs-select" id="sf-axis"><option value="">همه محورها</option>' +
            res.axes.map(function (a) { return '<option value="' + a.id + '"' + (f.axisId === a.id ? ' selected' : '') + '>' + esc(a.title) + '</option>'; }).join('') +
          '</select>' +
          '<select class="rs-select" id="sf-question"><option value="">همه سؤال‌ها</option>' +
            allQs.map(function (q) { return '<option value="' + q.id + '"' + (f.questionId === q.id ? ' selected' : '') + '>' + esc(q.text.slice(0, 60)) + '</option>'; }).join('') +
          '</select>' +
          '<button class="rs-btn" id="sf-clear">پاک کردن فیلترها</button>' +
        '</div>' +
        listHtml +
      '</div>'
    );
  }

  function renderExport(res) {
    const axisOpts = res.axes.map(function (a) { return '<option value="' + a.id + '">' + esc(a.title) + '</option>'; }).join('');
    return (
      '<div class="rs-grid-2">' +
        '<div class="rs-card">' +
          '<div class="rs-card-header"><h3 class="rs-card-title">🗂 خروجی Markdown سازگار با Obsidian (ZIP)</h3></div>' +
          '<p style="font-size:0.86rem;color:var(--rs-muted);">شامل فایل MOC، پوشه‌های منظم (منابع، محورها، فیش‌ها)، لینک‌های دوطرفه <code>[[نام فایل]]</code>، تگ‌ها و YAML Frontmatter.</p>' +
          '<div style="margin-bottom:10px;"><label class="rs-label">محدوده خروجی</label>' +
            '<select class="rs-select" id="exp-md-scope">' +
              '<option value="all">کل پژوهش (ساختار پوشه‌ای کامل)</option>' +
              '<option value="slips">فقط فیش‌های پژوهشی</option>' +
              '<option value="axis">فقط یک محور خاص</option>' +
            '</select></div>' +
          '<div style="margin-bottom:12px;"><label class="rs-label">انتخاب محور (در صورت انتخاب محور خاص)</label>' +
            '<select class="rs-select" id="exp-md-axis"><option value="">همه محورها</option>' + axisOpts + '</select></div>' +
          '<button class="rs-btn rs-btn-primary" id="btn-export-zip">دانلود فایل ZIP برای Obsidian</button>' +
        '</div>' +

        '<div class="rs-card">' +
          '<div class="rs-card-header"><h3 class="rs-card-title">📄 خروجی PDF فارسی و راست‌چین</h3></div>' +
          '<p style="font-size:0.86rem;color:var(--rs-muted);">صفحه‌بندی استاندارد، فهرست مطالب، شماره صفحه و اتصال صحیح حروف فارسی.</p>' +
          '<div style="margin-bottom:10px;"><label class="rs-label">قالب خروجی</label>' +
            '<select class="rs-select" id="exp-pdf-tpl">' +
              '<option value="full">۱. گزارش کامل پژوهش</option>' +
              '<option value="slips">۲. مجموعه فیش‌ها</option>' +
              '<option value="questions">۳. پاسخ سؤال‌های پژوهشی</option>' +
              '<option value="sources">۴. فهرست منابع</option>' +
              '<option value="progress">۵. گزارش پیشرفت پژوهش</option>' +
            '</select></div>' +
          '<div style="margin-bottom:12px;"><label class="rs-label">فیلتر محور (اختیاری)</label>' +
            '<select class="rs-select" id="exp-pdf-axis"><option value="">کل پژوهش</option>' + axisOpts + '</select></div>' +
          '<button class="rs-btn rs-btn-accent" id="btn-export-pdf">تولید و چاپ PDF فارسی</button>' +
        '</div>' +
      '</div>' +

      '<div class="rs-card">' +
        '<div class="rs-card-header"><h3 class="rs-card-title">💾 پشتیبان‌گیری و بازیابی داده‌های پژوهش (JSON)</h3></div>' +
        '<div class="rs-actions">' +
          '<button class="rs-btn" id="btn-backup-json">دانلود فایل پشتیبان JSON</button>' +
          '<label class="rs-btn" style="margin:0;">بازیابی از JSON <input type="file" id="inp-restore-json" accept=".json" style="display:none;"></label>' +
        '</div>' +
      '</div>'
    );
  }

  /* ------------------------- Modals --------------------------------------- */
  function renderModal(res) {
    const type = ui.modal.type;
    const data = ui.modal.data;
    let title = '';
    let content = '';

    if (type === 'slip') {
      const sl = data || { id: '', title: '', type: 'quote', sourceId: '', book: '', author: '', volume: '', page: '', chapter: '', content: '', quote: '', understanding: '', critique: '', tags: '', axisId: '', questionIds: [] };
      const allQs = getAllQuestions(res);
      title = sl.id ? 'ویرایش فیش پژوهشی' : 'ثبت فیش پژوهشی جدید';
      content =
        '<div class="rs-grid-2">' +
          '<div><label class="rs-label">عنوان فیش *</label><input class="rs-input" id="m-sl-title" value="' + esc(sl.title) + '"></div>' +
          '<div><label class="rs-label">نوع فیش</label><select class="rs-select" id="m-sl-type">' +
            Object.keys(SLIP_TYPES).map(function (k) { return '<option value="' + k + '"' + (sl.type === k ? ' selected' : '') + '>' + SLIP_TYPES[k].label + '</option>'; }).join('') +
          '</select></div>' +
          '<div><label class="rs-label">انتخاب منبع از فهرست منابع</label><select class="rs-select" id="m-sl-src"><option value="">— انتخاب کتاب —</option>' +
            res.sources.map(function (s) { return '<option value="' + s.id + '"' + (sl.sourceId === s.id ? ' selected' : '') + '>' + esc(s.title) + ' (' + esc(s.author) + ')</option>'; }).join('') +
          '</select></div>' +
          '<div><label class="rs-label">محور پژوهشی مرتبط</label><select class="rs-select" id="m-sl-axis"><option value="">— انتخاب محور —</option>' +
            res.axes.map(function (a) { return '<option value="' + a.id + '"' + (sl.axisId === a.id ? ' selected' : '') + '>' + esc(a.title) + '</option>'; }).join('') +
          '</select></div>' +
          '<div><label class="rs-label">جلد</label><input class="rs-input" id="m-sl-vol" value="' + esc(sl.volume) + '"></div>' +
          '<div><label class="rs-label">شماره صفحه</label><input class="rs-input" id="m-sl-page" value="' + esc(sl.page) + '"></div>' +
          '<div><label class="rs-label">فصل یا عنوان مبحث</label><input class="rs-input" id="m-sl-chap" value="' + esc(sl.chapter) + '"></div>' +
          '<div><label class="rs-label">کلمات کلیدی / برچسب‌ها (با ویرگول جدا کنید)</label><input class="rs-input" id="m-sl-tags" value="' + esc(sl.tags) + '" placeholder="اصول-فقه، حقیقت-حکم"></div>' +
        '</div>' +
        '<div style="margin-top:8px;"><label class="rs-label">متن اصلی فیش *</label><textarea class="rs-textarea" id="m-sl-content">' + esc(sl.content) + '</textarea></div>' +
        '<div style="margin-top:8px;"><label class="rs-label">نقل‌قول مستقیم (اختیاری)</label><textarea class="rs-textarea" id="m-sl-quote" style="min-height:60px;">' + esc(sl.quote) + '</textarea></div>' +
        '<div class="rs-grid-2" style="margin-top:8px;">' +
          '<div><label class="rs-label">توضیح و برداشت شخصی</label><textarea class="rs-textarea" id="m-sl-und">' + esc(sl.understanding) + '</textarea></div>' +
          '<div><label class="rs-label">تحلیل و نقد</label><textarea class="rs-textarea" id="m-sl-crit">' + esc(sl.critique) + '</textarea></div>' +
        '</div>' +
        '<div style="margin-top:8px;"><label class="rs-label">اتصال به سؤال یا سؤال‌های مرتبط (ارتباط دوطرفه)</label><div class="rs-check-list">' +
          allQs.map(function (q) {
            const chk = (sl.questionIds || []).includes(q.id) ? ' checked' : '';
            return '<label class="rs-check-item"><input type="checkbox" class="m-sl-q" value="' + q.id + '"' + chk + '><span>' + esc(q.text) + '</span></label>';
          }).join('') +
        '</div></div>' +
        '<div class="rs-actions" style="margin-top:14px;justify-content:flex-end;">' +
          '<button class="rs-btn" data-close-modal>انصراف</button>' +
          '<button class="rs-btn rs-btn-primary" id="m-save-slip">ذخیره فیش</button>' +
        '</div>';
    } else if (type === 'source') {
      const s = data || { id: '', title: '', author: '', volume: '', publisher: '', year: '', edition: '', topics: '', status: 'unread', notes: '' };
      title = s.id ? 'ویرایش منبع' : 'افزودن منبع جدید';
      content =
        '<div class="rs-grid-2">' +
          '<div><label class="rs-label">نام کتاب *</label><input class="rs-input" id="m-src-title" value="' + esc(s.title) + '"></div>' +
          '<div><label class="rs-label">نام نویسنده</label><input class="rs-input" id="m-src-author" value="' + esc(s.author) + '"></div>' +
          '<div><label class="rs-label">جلد</label><input class="rs-input" id="m-src-vol" value="' + esc(s.volume) + '"></div>' +
          '<div><label class="rs-label">ناشر</label><input class="rs-input" id="m-src-pub" value="' + esc(s.publisher) + '"></div>' +
          '<div><label class="rs-label">سال چاپ</label><input class="rs-input" id="m-src-year" value="' + esc(s.year) + '"></div>' +
          '<div><label class="rs-label">مشخصات نسخه</label><input class="rs-input" id="m-src-ed" value="' + esc(s.edition) + '"></div>' +
          '<div><label class="rs-label">موضوعات مرتبط</label><input class="rs-input" id="m-src-topics" value="' + esc(s.topics) + '"></div>' +
          '<div><label class="rs-label">وضعیت مطالعه</label><select class="rs-select" id="m-src-status">' +
            Object.keys(SOURCE_STATUS).map(function (k) { return '<option value="' + k + '"' + (s.status === k ? ' selected' : '') + '>' + SOURCE_STATUS[k] + '</option>'; }).join('') +
          '</select></div>' +
        '</div>' +
        '<div style="margin-top:8px;"><label class="rs-label">توضیحات</label><textarea class="rs-textarea" id="m-src-notes">' + esc(s.notes) + '</textarea></div>' +
        '<div class="rs-actions" style="margin-top:14px;justify-content:flex-end;">' +
          '<button class="rs-btn" data-close-modal>انصراف</button>' +
          '<button class="rs-btn rs-btn-primary" id="m-save-source">ذخیره منبع</button>' +
        '</div>';
    } else if (type === 'stage') {
      const st = data || { id: '', title: '', desc: '', status: 'pending', sourceIds: [], questionIds: [] };
      const allQs = getAllQuestions(res);
      title = st.id ? 'ویرایش مرحله مسیر پژوهش' : 'افزودن مرحله جدید';
      content =
        '<div class="rs-grid-2">' +
          '<div><label class="rs-label">عنوان مرحله *</label><input class="rs-input" id="m-st-title" value="' + esc(st.title) + '"></div>' +
          '<div><label class="rs-label">وضعیت</label><select class="rs-select" id="m-st-status">' +
            Object.keys(STAGE_STATUS).map(function (k) { return '<option value="' + k + '"' + (st.status === k ? ' selected' : '') + '>' + STAGE_STATUS[k] + '</option>'; }).join('') +
          '</select></div>' +
        '</div>' +
        '<div style="margin-top:8px;"><label class="rs-label">توضیحات</label><textarea class="rs-textarea" id="m-st-desc">' + esc(st.desc) + '</textarea></div>' +
        '<div class="rs-grid-2" style="margin-top:8px;">' +
          '<div><label class="rs-label">اتصال به منابع</label><div class="rs-check-list">' +
            res.sources.map(function (s) {
              const chk = (st.sourceIds || []).includes(s.id) ? ' checked' : '';
              return '<label class="rs-check-item"><input type="checkbox" class="m-st-src" value="' + s.id + '"' + chk + '><span>' + esc(s.title) + '</span></label>';
            }).join('') +
          '</div></div>' +
          '<div><label class="rs-label">اتصال به سؤال‌ها</label><div class="rs-check-list">' +
            allQs.map(function (q) {
              const chk = (st.questionIds || []).includes(q.id) ? ' checked' : '';
              return '<label class="rs-check-item"><input type="checkbox" class="m-st-q" value="' + q.id + '"' + chk + '><span>' + esc(q.text) + '</span></label>';
            }).join('') +
          '</div></div>' +
        '</div>' +
        '<div class="rs-actions" style="margin-top:14px;justify-content:flex-end;">' +
          '<button class="rs-btn" data-close-modal>انصراف</button>' +
          '<button class="rs-btn rs-btn-primary" id="m-save-stage">ذخیره مرحله</button>' +
        '</div>';
    } else if (type === 'axis') {
      const ax = data || { id: '', title: '', goal: '', centralQuestion: '', sourceIds: [], finalAnswer: '', status: 'pending' };
      title = ax.id ? 'ویرایش محور پژوهشی' : 'افزودن محور پژوهشی جدید';
      content =
        '<div><label class="rs-label">عنوان محور *</label><input class="rs-input" id="m-ax-title" value="' + esc(ax.title) + '"></div>' +
        '<div style="margin-top:8px;"><label class="rs-label">هدف و توضیح محور</label><input class="rs-input" id="m-ax-goal" value="' + esc(ax.goal) + '"></div>' +
        '<div style="margin-top:8px;"><label class="rs-label">سؤال محوری</label><input class="rs-input" id="m-ax-cq" value="' + esc(ax.centralQuestion) + '"></div>' +
        '<div style="margin-top:8px;"><label class="rs-label">منابع مرتبط با این محور</label><div class="rs-check-list">' +
          res.sources.map(function (s) {
            const chk = (ax.sourceIds || []).includes(s.id) ? ' checked' : '';
            return '<label class="rs-check-item"><input type="checkbox" class="m-ax-src" value="' + s.id + '"' + chk + '><span>' + esc(s.title) + ' (' + esc(s.author) + ')</span></label>';
          }).join('') +
        '</div></div>' +
        '<div style="margin-top:8px;"><label class="rs-label">پاسخ نهایی محور</label><textarea class="rs-textarea" id="m-ax-ans">' + esc(ax.finalAnswer) + '</textarea></div>' +
        '<div class="rs-actions" style="margin-top:14px;justify-content:flex-end;">' +
          '<button class="rs-btn" data-close-modal>انصراف</button>' +
          '<button class="rs-btn rs-btn-primary" id="m-save-axis">ذخیره محور</button>' +
        '</div>';
    } else if (type === 'search') {
      title = '🔍 جست‌وجوی سراسری در تمام پژوهش‌ها';
      content =
        '<input class="rs-input" id="m-gsearch-inp" placeholder="عبارت مورد نظر را بنویسید (در عناوین، سؤال‌ها، منابع و فیش‌ها)..." autofocus>' +
        '<div id="m-gsearch-results" style="margin-top:12px;"></div>' +
        '<div class="rs-actions" style="margin-top:12px;justify-content:flex-end;"><button class="rs-btn" data-close-modal>بستن</button></div>';
    } else if (type === 'copy-slip') {
      title = 'کپی یا انتقال فیش به پژوهش دیگر';
      const others = state.researches.filter(function (r) { return r.id !== res.id; });
      content = others.length
        ? '<label class="rs-label">پژوهش مقصد</label><select class="rs-select" id="m-cp-target">' +
            others.map(function (r) { return '<option value="' + r.id + '">' + esc(r.title) + '</option>'; }).join('') +
          '</select><div class="rs-actions" style="margin-top:14px;justify-content:flex-end;">' +
            '<button class="rs-btn" data-close-modal>انصراف</button>' +
            '<button class="rs-btn" id="m-do-copy">کپی در مقصد</button>' +
            '<button class="rs-btn rs-btn-primary" id="m-do-move">انتقال به مقصد</button>' +
          '</div>'
        : '<p>ابتدا یک پژوهش جدید ایجاد کنید تا بتوانید فیش‌ها را بین پژوهش‌ها کپی یا منتقل کنید.</p><button class="rs-btn" data-close-modal>بستن</button>';
    }

    return (
      '<div class="rs-modal-backdrop" id="rs-modal-bg">' +
        '<div class="rs-modal">' +
          '<div class="rs-card-header">' +
            '<h3 class="rs-card-title">' + title + '</h3>' +
            '<button class="rs-btn rs-btn-sm" data-close-modal>✕</button>' +
          '</div>' +
          content +
        '</div>' +
      '</div>'
    );
  }

  /* ------------------------- Events Binding ------------------------------- */
  function bindEvents(res) {
    function $(sel) { return rootEl.querySelector(sel); }
    function $$(sel) { return Array.prototype.slice.call(rootEl.querySelectorAll(sel)); }

    const selRes = $('#rs-research-select');
    if (selRes) selRes.addEventListener('change', function (e) {
      state.activeResearchId = e.target.value;
      ui.activeQuestion = null;
      saveState();
      render();
    });

    $$('[data-tab]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        ui.tab = btn.dataset.tab;
        ui.activeQuestion = null;
        render();
      });
    });

    const btnNewRes = $('[data-action="new-research"]');
    if (btnNewRes) btnNewRes.addEventListener('click', function () {
      const title = prompt('عنوان پژوهش جدید را وارد کنید:');
      if (!title || !title.trim()) return;
      const newRes = {
        id: uid('res'), title: title.trim(), problem: '', mainQuestion: '', hypothesis: '', methodology: '',
        startDate: todayFa(), dueDate: '', status: 'طرح مسئله',
        pipelineDone: [false, false, false, false, false, false, false, false, false, false],
        conclusion: '', stages: [], sources: [], axes: [], slips: []
      };
      state.researches.push(newRes);
      state.activeResearchId = newRes.id;
      ui.tab = 'dashboard';
      ui.activeQuestion = null;
      saveState();
      render();
      toast('پژوهش جدید ایجاد شد.');
    });

    const btnQuickSlip = $('[data-action="quick-slip"]');
    if (btnQuickSlip) btnQuickSlip.addEventListener('click', function () {
      ui.modal = { type: 'slip', data: null };
      render();
    });

    const btnGSearch = $('[data-action="global-search"]');
    if (btnGSearch) btnGSearch.addEventListener('click', function () {
      ui.modal = { type: 'search', data: null };
      render();
    });

    $$('[data-pipe-idx]').forEach(function (chk) {
      chk.addEventListener('change', function () {
        const idx = Number(chk.dataset.pipeIdx);
        if (!Array.isArray(res.pipelineDone)) res.pipelineDone = [false, false, false, false, false, false, false, false, false, false];
        res.pipelineDone[idx] = chk.checked;
        saveState();
        render();
      });
    });

    const btnSaveMeta = $('#rs-save-meta');
    if (btnSaveMeta) btnSaveMeta.addEventListener('click', function () {
      res.title = $('#meta-title').value.trim() || res.title;
      res.status = $('#meta-status').value;
      res.startDate = $('#meta-start').value.trim();
      res.dueDate = $('#meta-due').value.trim();
      res.problem = $('#meta-problem').value.trim();
      res.mainQuestion = $('#meta-mainq').value.trim();
      res.hypothesis = $('#meta-hyp').value.trim();
      res.methodology = $('#meta-method').value.trim();
      res.conclusion = $('#meta-conclusion').value;
      saveState();
      render();
      toast('مشخصات پژوهش ذخیره شد.');
    });

    $$('[data-pathview]').forEach(function (b) {
      b.addEventListener('click', function () { ui.pathView = b.dataset.pathview; render(); });
    });
    const btnAddStage = $('[data-action="add-stage"]');
    if (btnAddStage) btnAddStage.addEventListener('click', function () { ui.modal = { type: 'stage', data: null }; render(); });

    $$('[data-edit-stage]').forEach(function (b) {
      b.addEventListener('click', function () {
        ui.modal = { type: 'stage', data: res.stages.find(function (s) { return s.id === b.dataset.editStage; }) };
        render();
      });
    });
    $$('[data-del-stage]').forEach(function (b) {
      b.addEventListener('click', function () {
        if (!confirm('این مرحله حذف شود؟')) return;
        res.stages = res.stages.filter(function (s) { return s.id !== b.dataset.delStage; });
        saveState(); render();
      });
    });
    $$('[data-move-stage]').forEach(function (b) {
      b.addEventListener('click', function () {
        const idx = res.stages.findIndex(function (s) { return s.id === b.dataset.moveStage; });
        const target = idx + Number(b.dataset.dir);
        if (idx < 0 || target < 0 || target >= res.stages.length) return;
        const tmp = res.stages[idx];
        res.stages[idx] = res.stages[target];
        res.stages[target] = tmp;
        saveState(); render();
      });
    });

    const btnAddAxis = $('[data-action="add-axis"]');
    if (btnAddAxis) btnAddAxis.addEventListener('click', function () { ui.modal = { type: 'axis', data: null }; render(); });

    $$('[data-edit-axis]').forEach(function (b) {
      b.addEventListener('click', function () {
        ui.modal = { type: 'axis', data: res.axes.find(function (a) { return a.id === b.dataset.editAxis; }) };
        render();
      });
    });
    $$('[data-del-axis]').forEach(function (b) {
      b.addEventListener('click', function () {
        if (!confirm('محور و سؤال‌های آن حذف شوند؟')) return;
        res.axes = res.axes.filter(function (a) { return a.id !== b.dataset.delAxis; });
        saveState(); render();
      });
    });
    $$('[data-add-q]').forEach(function (b) {
      b.addEventListener('click', function () {
        const text = prompt('صورت سؤال جزئی جدید را بنویسید:');
        if (!text || !text.trim()) return;
        const ax = res.axes.find(function (a) { return a.id === b.dataset.addQ; });
        if (!ax) return;
        ax.questions.push({ id: uid('q'), text: text.trim(), sourceIds: [], views: '', analysis: '', critique: '', initialAnswer: '', finalAnswer: '', references: '', status: 'pending' });
        saveState(); render();
      });
    });
    $$('[data-open-q]').forEach(function (b) {
      b.addEventListener('click', function () {
        const parts = b.dataset.openQ.split('|');
        ui.activeQuestion = { axisId: parts[0], questionId: parts[1] };
        render();
      });
    });
    $$('[data-del-q]').forEach(function (b) {
      b.addEventListener('click', function () {
        if (!confirm('این سؤال حذف شود؟')) return;
        const parts = b.dataset.delQ.split('|');
        const ax = res.axes.find(function (a) { return a.id === parts[0]; });
        if (ax) ax.questions = ax.questions.filter(function (q) { return q.id !== parts[1]; });
        saveState(); render();
      });
    });

    const btnBackAxes = $('#rs-back-axes');
    if (btnBackAxes) btnBackAxes.addEventListener('click', function () { ui.activeQuestion = null; ui.tab = 'axes'; render(); });

    const btnSlipForQ = $('[data-action="quick-slip-for-q"]');
    if (btnSlipForQ) btnSlipForQ.addEventListener('click', function (e) {
      const qid = e.currentTarget.dataset.qid;
      const axid = e.currentTarget.dataset.axid;
      ui.modal = { type: 'slip', data: { id: '', title: '', type: 'quote', sourceId: '', volume: '', page: '', chapter: '', content: '', quote: '', understanding: '', critique: '', tags: '', axisId: axid, questionIds: [qid] } };
      render();
    });

    $$('[data-insert-slip]').forEach(function (b) {
      b.addEventListener('click', function () {
        const sl = res.slips.find(function (s) { return s.id === b.dataset.insertSlip; });
        if (!sl) return;
        const src = res.sources.find(function (s) { return s.id === sl.sourceId; });
        const cit = (src ? src.title : sl.book) + '، ج ' + (sl.volume || (src ? src.volume : '-')) + '، ص ' + (sl.page || '-');
        const fin = $('#qw-final');
        const refs = $('#qw-refs');
        if (fin) fin.value += (fin.value ? '\n\n' : '') + sl.content + ' (' + cit + ')';
        if (refs && refs.value.indexOf(cit) === -1) refs.value += (refs.value ? '\n' : '') + '- ' + cit;
        toast('متن فیش با ارجاع کتاب‌شناختی به پاسخ اضافه شد.');
      });
    });

    const btnSaveQWs = $('#rs-save-q-ws');
    if (btnSaveQWs) btnSaveQWs.addEventListener('click', function () {
      const ax = res.axes.find(function (a) { return a.id === ui.activeQuestion.axisId; });
      const q = ax ? ax.questions.find(function (item) { return item.id === ui.activeQuestion.questionId; }) : null;
      if (!q) return;
      q.text = $('#qw-text').value.trim() || q.text;
      q.sourceIds = $$('.qw-src:checked').map(function (c) { return c.value; });
      q.views = $('#qw-views').value;
      q.analysis = $('#qw-analysis').value;
      q.critique = $('#qw-critique').value;
      q.initialAnswer = $('#qw-initial').value;
      q.finalAnswer = $('#qw-final').value;
      q.references = $('#qw-refs').value;
      q.status = q.finalAnswer.trim() ? 'done' : 'active';
      saveState();
      toast('پاسخ و تحلیل سؤال ذخیره شد.');
    });

    const btnAddSrc = $('[data-action="add-source"]');
    if (btnAddSrc) btnAddSrc.addEventListener('click', function () { ui.modal = { type: 'source', data: null }; render(); });

    $$('[data-edit-source]').forEach(function (b) {
      b.addEventListener('click', function () {
        ui.modal = { type: 'source', data: res.sources.find(function (s) { return s.id === b.dataset.editSource; }) };
        render();
      });
    });
    $$('[data-del-source]').forEach(function (b) {
      b.addEventListener('click', function () {
        if (!confirm('این منبع حذف شود؟')) return;
        res.sources = res.sources.filter(function (s) { return s.id !== b.dataset.delSource; });
        saveState(); render();
      });
    });
    $$('[data-filter-slips-src]').forEach(function (b) {
      b.addEventListener('click', function () {
        ui.slipFilter.sourceId = b.dataset.filterSlipsSrc;
        ui.tab = 'slips';
        render();
      });
    });

    const sfQ = $('#sf-q');
    if (sfQ) sfQ.addEventListener('input', function (e) {
      ui.slipFilter.q = e.target.value;
      render();
      const el = $('#sf-q');
      if (el) { el.focus(); el.setSelectionRange(el.value.length, el.value.length); }
    });
    const sfSrc = $('#sf-src');
    if (sfSrc) sfSrc.addEventListener('change', function (e) { ui.slipFilter.sourceId = e.target.value; render(); });
    const sfType = $('#sf-type');
    if (sfType) sfType.addEventListener('change', function (e) { ui.slipFilter.type = e.target.value; render(); });
    const sfAxis = $('#sf-axis');
    if (sfAxis) sfAxis.addEventListener('change', function (e) { ui.slipFilter.axisId = e.target.value; render(); });
    const sfQuestion = $('#sf-question');
    if (sfQuestion) sfQuestion.addEventListener('change', function (e) { ui.slipFilter.questionId = e.target.value; render(); });
    const sfClear = $('#sf-clear');
    if (sfClear) sfClear.addEventListener('click', function () {
      ui.slipFilter = { q: '', sourceId: '', axisId: '', questionId: '', type: '', tag: '' };
      render();
    });

    $$('[data-edit-slip]').forEach(function (b) {
      b.addEventListener('click', function () {
        ui.modal = { type: 'slip', data: res.slips.find(function (s) { return s.id === b.dataset.editSlip; }) };
        render();
      });
    });
    $$('[data-del-slip]').forEach(function (b) {
      b.addEventListener('click', function () {
        if (!confirm('آیا از حذف این فیش مطمئن هستید؟')) return;
        res.slips = res.slips.filter(function (s) { return s.id !== b.dataset.delSlip; });
        saveState(); render();
      });
    });
    $$('[data-copy-slip]').forEach(function (b) {
      b.addEventListener('click', function () { ui.modal = { type: 'copy-slip', data: b.dataset.copySlip }; render(); });
    });
    $$('[data-jump-q]').forEach(function (a) {
      a.addEventListener('click', function (e) {
        e.preventDefault();
        const qid = a.dataset.jumpQ;
        const found = getAllQuestions(res).find(function (q) { return q.id === qid; });
        if (found) { ui.activeQuestion = { axisId: found.axisId, questionId: found.id }; render(); }
      });
    });

    const btnExpZip = $('#btn-export-zip');
    if (btnExpZip) btnExpZip.addEventListener('click', function () {
      downloadObsidianZip(res, $('#exp-md-scope').value, $('#exp-md-axis').value);
    });
    const btnExpPdf = $('#btn-export-pdf');
    if (btnExpPdf) btnExpPdf.addEventListener('click', function () {
      exportPersianPDF(res, $('#exp-pdf-tpl').value, $('#exp-pdf-axis').value);
    });
    const btnBackup = $('#btn-backup-json');
    if (btnBackup) btnBackup.addEventListener('click', function () {
      const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url; a.download = 'research-studio-backup.json'; a.click();
      setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
    });
    const inpRestore = $('#inp-restore-json');
    if (inpRestore) inpRestore.addEventListener('change', function (e) {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = function () {
        try {
          const parsed = JSON.parse(reader.result);
          if (parsed && Array.isArray(parsed.researches)) {
            saveState(parsed);
            render();
            toast('پشتیبان با موفقیت بازیابی شد.');
          }
        } catch (err) { toast('فایل JSON معتبر نیست.'); }
      };
      reader.readAsText(file);
    });

    $$('[data-close-modal]').forEach(function (b) {
      b.addEventListener('click', function () { ui.modal = null; render(); });
    });
    const modalBg = $('#rs-modal-bg');
    if (modalBg) modalBg.addEventListener('click', function (e) {
      if (e.target.id === 'rs-modal-bg') { ui.modal = null; render(); }
    });

    const btnSaveSlip = $('#m-save-slip');
    if (btnSaveSlip) btnSaveSlip.addEventListener('click', function () {
      const title = $('#m-sl-title').value.trim();
      const content = $('#m-sl-content').value.trim();
      if (!title || !content) { toast('عنوان و متن اصلی فیش الزامی است.'); return; }
      const srcId = $('#m-sl-src').value;
      const src = res.sources.find(function (s) { return s.id === srcId; });
      const obj = {
        id: (ui.modal.data && ui.modal.data.id) ? ui.modal.data.id : uid('sl'),
        title: title,
        type: $('#m-sl-type').value,
        sourceId: srcId,
        book: src ? src.title : '',
        author: src ? src.author : '',
        volume: $('#m-sl-vol').value.trim() || (src ? src.volume : ''),
        page: $('#m-sl-page').value.trim(),
        chapter: $('#m-sl-chap').value.trim(),
        tags: $('#m-sl-tags').value.trim(),
        axisId: $('#m-sl-axis').value,
        content: content,
        quote: $('#m-sl-quote').value.trim(),
        understanding: $('#m-sl-und').value.trim(),
        critique: $('#m-sl-crit').value.trim(),
        questionIds: $$('.m-sl-q:checked').map(function (c) { return c.value; }),
        date: (ui.modal.data && ui.modal.data.date) ? ui.modal.data.date : todayFa()
      };
      const idx = res.slips.findIndex(function (s) { return s.id === obj.id; });
      if (idx >= 0) res.slips[idx] = obj; else res.slips.unshift(obj);
      ui.modal = null;
      saveState(); render();
      toast('فیش پژوهشی ذخیره شد.');
    });

    const btnSaveSource = $('#m-save-source');
    if (btnSaveSource) btnSaveSource.addEventListener('click', function () {
      const title = $('#m-src-title').value.trim();
      if (!title) { toast('نام کتاب الزامی است.'); return; }
      const obj = {
        id: (ui.modal.data && ui.modal.data.id) ? ui.modal.data.id : uid('src'),
        title: title,
        author: $('#m-src-author').value.trim(),
        volume: $('#m-src-vol').value.trim(),
        publisher: $('#m-src-pub').value.trim(),
        year: $('#m-src-year').value.trim(),
        edition: $('#m-src-ed').value.trim(),
        topics: $('#m-src-topics').value.trim(),
        status: $('#m-src-status').value,
        notes: $('#m-src-notes').value.trim()
      };
      const idx = res.sources.findIndex(function (s) { return s.id === obj.id; });
      if (idx >= 0) res.sources[idx] = obj; else res.sources.push(obj);
      ui.modal = null;
      saveState(); render();
      toast('منبع ذخیره شد.');
    });

    const btnSaveStage = $('#m-save-stage');
    if (btnSaveStage) btnSaveStage.addEventListener('click', function () {
      const title = $('#m-st-title').value.trim();
      if (!title) { toast('عنوان مرحله الزامی است.'); return; }
      const obj = {
        id: (ui.modal.data && ui.modal.data.id) ? ui.modal.data.id : uid('st'),
        title: title,
        desc: $('#m-st-desc').value.trim(),
        status: $('#m-st-status').value,
        sourceIds: $$('.m-st-src:checked').map(function (c) { return c.value; }),
        questionIds: $$('.m-st-q:checked').map(function (c) { return c.value; })
      };
      const idx = res.stages.findIndex(function (s) { return s.id === obj.id; });
      if (idx >= 0) res.stages[idx] = obj; else res.stages.push(obj);
      ui.modal = null;
      saveState(); render();
    });

    const btnSaveAxis = $('#m-save-axis');
    if (btnSaveAxis) btnSaveAxis.addEventListener('click', function () {
      const title = $('#m-ax-title').value.trim();
      if (!title) { toast('عنوان محور الزامی است.'); return; }
      const existing = ui.modal.data;
      const obj = {
        id: (existing && existing.id) ? existing.id : uid('ax'),
        title: title,
        goal: $('#m-ax-goal').value.trim(),
        centralQuestion: $('#m-ax-cq').value.trim(),
        sourceIds: $$('.m-ax-src:checked').map(function (c) { return c.value; }),
        finalAnswer: $('#m-ax-ans').value.trim(),
        status: (existing && existing.status) ? existing.status : 'pending',
        questions: (existing && existing.questions) ? existing.questions : []
      };
      const idx = res.axes.findIndex(function (a) { return a.id === obj.id; });
      if (idx >= 0) res.axes[idx] = obj; else res.axes.push(obj);
      ui.modal = null;
      saveState(); render();
    });

    const inpGSearch = $('#m-gsearch-inp');
    if (inpGSearch) inpGSearch.addEventListener('input', function (e) {
      const term = e.target.value.trim().toLowerCase();
      const box = $('#m-gsearch-results');
      if (!term) { box.innerHTML = ''; return; }
      const hits = [];
      state.researches.forEach(function (r) {
        if (r.title.toLowerCase().indexOf(term) !== -1) hits.push({ type: 'پژوهش', text: r.title });
        r.sources.forEach(function (s) {
          if ((s.title + ' ' + s.author).toLowerCase().indexOf(term) !== -1) hits.push({ type: 'منبع', text: s.title + ' (' + s.author + ')' });
        });
        getAllQuestions(r).forEach(function (q) {
          if ((q.text + ' ' + q.finalAnswer).toLowerCase().indexOf(term) !== -1) hits.push({ type: 'سؤال', text: q.text });
        });
        r.slips.forEach(function (sl) {
          if ((sl.title + ' ' + sl.content + ' ' + sl.tags).toLowerCase().indexOf(term) !== -1) hits.push({ type: 'فیش', text: sl.title });
        });
      });
      box.innerHTML = hits.length
        ? hits.slice(0, 25).map(function (h) { return '<div class="rs-q-item"><span><span class="rs-badge">' + h.type + '</span> ' + esc(h.text) + '</span></div>'; }).join('')
        : '<div class="rs-empty">نتیجه‌ای یافت نشد.</div>';
    });

    function handleCopyMove(move) {
      const targetEl = $('#m-cp-target');
      const targetId = targetEl ? targetEl.value : '';
      const targetRes = state.researches.find(function (r) { return r.id === targetId; });
      const sl = res.slips.find(function (s) { return s.id === ui.modal.data; });
      if (!targetRes || !sl) return;
      targetRes.slips.unshift(Object.assign({}, sl, { id: uid('sl'), axisId: '', questionIds: [] }));
      if (move) res.slips = res.slips.filter(function (s) { return s.id !== sl.id; });
      ui.modal = null;
      saveState(); render();
      toast(move ? 'فیش منتقل شد.' : 'فیش در پژوهش مقصد کپی شد.');
    }

    const btnDoCopy = $('#m-do-copy');
    if (btnDoCopy) btnDoCopy.addEventListener('click', function () { handleCopyMove(false); });
    const btnDoMove = $('#m-do-move');
    if (btnDoMove) btnDoMove.addEventListener('click', function () { handleCopyMove(true); });
  }

  /* ------------------------- Public API & AI Hooks ------------------------ */
  window.ResearchStudio = {
    mount: function (selector) {
      selector = selector || '#research-studio-root';
      rootEl = typeof selector === 'string' ? document.querySelector(selector) : selector;
      if (rootEl) render();
    },
    exportData: function () { return JSON.parse(JSON.stringify(state)); },
    importData: function (data) {
      if (data && Array.isArray(data.researches)) {
        saveState(data, false);
        render();
      }
    },
    onChange: null,
    aiHooks: {
      getResearchContext: function (researchId) {
        const id = researchId || state.activeResearchId;
        return state.researches.find(function (r) { return r.id === id; }) || null;
      },
      getQuestionContext: function (questionId, researchId) {
        const id = researchId || state.activeResearchId;
        const res = state.researches.find(function (r) { return r.id === id; });
        if (!res) return null;
        const q = getAllQuestions(res).find(function (item) { return item.id === questionId; });
        const slips = res.slips.filter(function (sl) { return (sl.questionIds || []).includes(questionId); });
        return { researchTitle: res.title, question: q, relatedSlips: slips };
      }
    }
  };

  document.addEventListener('DOMContentLoaded', function () {
    if (document.querySelector('#research-studio-root')) {
      window.ResearchStudio.mount('#research-studio-root');
    }
  });
})();
