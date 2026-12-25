(function () {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;

  const DEFAULT_API_BASE = 'https://hiccup-y4yg.onrender.com/api/v1';
  const H2C_URL = 'https://cdn.jsdelivr.net/npm/html2canvas-pro@2.6.6/dist/html2canvas-pro.min.js';
  const RRWEB_URL = 'https://cdn.jsdelivr.net/npm/rrweb@1.1.3/dist/record/rrweb-record.min.js';
  const MAX_RECORDING_BYTES = 2_900_000;
  const MAX_UPLOAD_BYTES = 4_800_000;

  function configFromScript(el) {
    return {
      projectKey: el.getAttribute('data-project-key') || '',
      apiUrl: el.getAttribute('data-api') || DEFAULT_API_BASE,
      label: el.getAttribute('data-label') || '',
      position: el.getAttribute('data-position') || 'bottom-right',
      offsetX: parseInt(el.getAttribute('data-offset-x') || '20', 10),
      offsetY: parseInt(el.getAttribute('data-offset-y') || '20', 10),
      branding: el.getAttribute('data-branding') || 'modal',
      theme: el.getAttribute('data-theme') || 'dark',
      accent: el.getAttribute('data-accent') || '#ccf24d',
      accentText: el.getAttribute('data-accent-text') || '',
      homeUrl: el.getAttribute('data-home-url') || 'https://hiccup-widget.netlify.app',
      hideTrigger: el.getAttribute('data-hide-trigger') === 'true',
      lang: el.getAttribute('data-lang') || 'en',
      record: el.getAttribute('data-record') === 'true',
      captureErrors: el.getAttribute('data-capture-errors') !== 'false',
      capturePerf: el.getAttribute('data-capture-perf') !== 'false',
    };
  }

  function mountWidget(rawCfg) {
    if (!rawCfg || !rawCfg.projectKey) return null;
    if (typeof window.__HiccupActiveDestroy === 'function') {
      try { window.__HiccupActiveDestroy(); } catch (_) { }
    }

    const cleanups = [];
    const onCleanup = (fn) => cleanups.push(fn);
    let destroyed = false;

    const projectKey = String(rawCfg.projectKey).trim();
    const API_BASE = String(rawCfg.apiUrl || DEFAULT_API_BASE).replace(/\/+$/, '');

  // ---- Built-in language packs ----
  const LANGS = {
    en: {
      trigger: 'Report a Hiccup',
      capturing: 'Capturing',
      modalTitle: 'Report an Issue',
      titlePlaceholder: 'What went wrong?',
      titleError: 'Please describe the issue (at least 3 characters).',
      descPlaceholder: 'Steps to reproduce (optional)...',
      emailPlaceholder: 'Your email for fix updates (optional)',
      emailError: 'Please enter a valid email address.',
      low: 'Low',
      medium: 'Medium',
      high: 'High',
      noShot: 'No screenshot',
      shotAttached: 'Screenshot attached',
      shotUnavailable: 'Screenshot unavailable',
      shotAnnotated: 'Annotated ({n})',
      shotHidden: 'Attached · {n} hidden',
      annotate: 'Annotate',
      noElement: 'No element selected',
      pickElement: 'Pick element',
      repick: 'Re-pick',
      submit: 'Send Report',
      sending: 'Sending report',
      retry: 'Try again',
      sendFailed: 'Could not send report. Please try again.',
      successTitle: 'Report received',
      successDesc: 'Thanks! Your screenshot and details have been sent to the team.',
      pickerHint: 'Click an element to select',
      pickerCancel: 'Cancel (Esc)',
      annoTitle: 'Annotate Screenshot',
      annoHint: '· Drag to highlight or pixelate sensitive info',
      arrow: 'Arrow',
      box: 'Box',
      blur: 'Blur',
      undo: 'Undo',
      clear: 'Clear',
      cancel: 'Cancel',
      done: 'Done',
      poweredBy: 'Powered by',
      recReady: 'Replay ({s}s)',
    },
    hi: {
      trigger: 'समस्या रिपोर्ट करें',
      capturing: 'कैप्चर हो रहा है',
      modalTitle: 'समस्या की रिपोर्ट करें',
      titlePlaceholder: 'क्या गड़बड़ हुई?',
      titleError: 'कृपया कम से कम 3 अक्षर लिखें।',
      descPlaceholder: 'दोहराने के स्टेप्स (वैकल्पिक)...',
      emailPlaceholder: 'फिक्स अपडेट के लिए आपका ईमेल (वैकल्पिक)',
      emailError: 'कृपया सही ईमेल पता दर्ज करें।',
      low: 'कम',
      medium: 'मध्यम',
      high: 'उच्च',
      noShot: 'कोई स्क्रीनशॉट नहीं',
      shotAttached: 'स्क्रीनशॉट संलग्न है',
      shotUnavailable: 'स्क्रीनशॉट उपलब्ध नहीं',
      shotAnnotated: 'एनोटेटेड ({n})',
      shotHidden: 'संलग्न · {n} छिपाए गए',
      annotate: 'एनोटेट करें',
      noElement: 'कोई एलिमेंट नहीं चुना गया',
      pickElement: 'एलिमेंट चुनें',
      repick: 'फिर चुनें',
      submit: 'रिपोर्ट भेजें',
      sending: 'भेजा जा रहा है',
      retry: 'फिर प्रयास करें',
      sendFailed: 'रिपोर्ट नहीं भेजी जा सकी। कृपया फिर कोशिश करें।',
      successTitle: 'रिपोर्ट मिल गई',
      successDesc: 'धन्यवाद! आपका स्क्रीनशॉट और विवरण टीम को भेज दिया गया है।',
      pickerHint: 'चुनने के लिए किसी एलिमेंट पर क्लिक करें',
      pickerCancel: 'रद्द करें (Esc)',
      annoTitle: 'स्क्रीनशॉट एनोटेट करें',
      annoHint: '· हाइलाइट या ब्लर करने के लिए ड्रैग करें',
      arrow: 'तीर',
      box: 'बॉक्स',
      blur: 'ब्लर',
      undo: 'पूर्ववत',
      clear: 'साफ़ करें',
      cancel: 'रद्द करें',
      done: 'हो गया',
      poweredBy: 'द्वारा संचालित',
      recReady: 'रीप्ले ({s}s)',
    },
    es: {
      trigger: 'Reportar un problema',
      capturing: 'Capturando',
      modalTitle: 'Reportar un problema',
      titlePlaceholder: '¿Qué salió mal?',
      titleError: 'Describe el problema (al menos 3 caracteres).',
      descPlaceholder: 'Pasos para reproducir (opcional)...',
      emailPlaceholder: 'Tu correo para recibir avisos (opcional)',
      emailError: 'Introduce un correo electrónico válido.',
      low: 'Baja',
      medium: 'Media',
      high: 'Alta',
      noShot: 'Sin captura',
      shotAttached: 'Captura adjunta',
      shotUnavailable: 'Captura no disponible',
      shotAnnotated: 'Anotada ({n})',
      shotHidden: 'Adjunta · {n} ocultos',
      annotate: 'Anotar',
      noElement: 'Ningún elemento seleccionado',
      pickElement: 'Elegir elemento',
      repick: 'Cambiar',
      submit: 'Enviar reporte',
      sending: 'Enviando reporte',
      retry: 'Reintentar',
      sendFailed: 'No se pudo enviar el reporte. Inténtalo de nuevo.',
      successTitle: 'Reporte recibido',
      successDesc: '¡Gracias! Tu captura y los detalles se han enviado al equipo.',
      pickerHint: 'Haz clic en un elemento para seleccionarlo',
      pickerCancel: 'Cancelar (Esc)',
      annoTitle: 'Anotar captura',
      annoHint: '· Arrastra para resaltar o pixelar datos sensibles',
      arrow: 'Flecha',
      box: 'Caja',
      blur: 'Pixelar',
      undo: 'Deshacer',
      clear: 'Limpiar',
      cancel: 'Cancelar',
      done: 'Listo',
      poweredBy: 'Con tecnología de',
      recReady: 'Grabación ({s}s)',
    },
    fr: {
      trigger: 'Signaler un bug',
      capturing: 'Capture',
      modalTitle: 'Signaler un problème',
      titlePlaceholder: 'Que s’est-il passé ?',
      titleError: 'Décrivez le problème (au moins 3 caractères).',
      descPlaceholder: 'Étapes pour reproduire (optionnel)...',
      emailPlaceholder: 'Votre e-mail pour le suivi (optionnel)',
      emailError: 'Veuillez saisir une adresse e-mail valide.',
      low: 'Faible',
      medium: 'Moyenne',
      high: 'Élevée',
      noShot: 'Aucune capture',
      shotAttached: 'Capture jointe',
      shotUnavailable: 'Capture indisponible',
      shotAnnotated: 'Annotée ({n})',
      shotHidden: 'Jointe · {n} masqués',
      annotate: 'Annoter',
      noElement: 'Aucun élément sélectionné',
      pickElement: 'Choisir',
      repick: 'Changer',
      submit: 'Envoyer',
      sending: 'Envoi en cours',
      retry: 'Réessayer',
      sendFailed: 'Impossible d’envoyer le rapport. Veuillez réessayer.',
      successTitle: 'Rapport reçu',
      successDesc: 'Merci ! Votre capture et les détails ont été transmis à l’équipe.',
      pickerHint: 'Cliquez sur un élément pour le sélectionner',
      pickerCancel: 'Annuler (Esc)',
      annoTitle: 'Annoter la capture',
      annoHint: '· Glissez pour surligner ou flouter les infos sensibles',
      arrow: 'Flèche',
      box: 'Cadre',
      blur: 'Flouter',
      undo: 'Annuler',
      clear: 'Effacer',
      cancel: 'Annuler',
      done: 'Terminer',
      poweredBy: 'Propulsé par',
      recReady: 'Replay ({s}s)',
    },
    de: {
      trigger: 'Problem melden',
      capturing: 'Erfasse',
      modalTitle: 'Problem melden',
      titlePlaceholder: 'Was ist schiefgelaufen?',
      titleError: 'Bitte beschreibe das Problem (mind. 3 Zeichen).',
      descPlaceholder: 'Schritte zum Reproduzieren (optional)...',
      emailPlaceholder: 'Deine E-Mail für Updates (optional)',
      emailError: 'Bitte gib eine gültige E-Mail-Adresse ein.',
      low: 'Niedrig',
      medium: 'Mittel',
      high: 'Hoch',
      noShot: 'Kein Screenshot',
      shotAttached: 'Screenshot angehängt',
      shotUnavailable: 'Screenshot nicht verfügbar',
      shotAnnotated: 'Markiert ({n})',
      shotHidden: 'Angehängt · {n} verdeckt',
      annotate: 'Markieren',
      noElement: 'Kein Element gewählt',
      pickElement: 'Element wählen',
      repick: 'Neu wählen',
      submit: 'Bericht senden',
      sending: 'Wird gesendet',
      retry: 'Erneut versuchen',
      sendFailed: 'Bericht konnte nicht gesendet werden. Bitte erneut versuchen.',
      successTitle: 'Bericht erhalten',
      successDesc: 'Danke! Screenshot und Details wurden an das Team gesendet.',
      pickerHint: 'Klicke auf ein Element zur Auswahl',
      pickerCancel: 'Abbrechen (Esc)',
      annoTitle: 'Screenshot bearbeiten',
      annoHint: '· Ziehen zum Markieren oder Verpixeln',
      arrow: 'Pfeil',
      box: 'Rahmen',
      blur: 'Verpixeln',
      undo: 'Zurück',
      clear: 'Leeren',
      cancel: 'Abbrechen',
      done: 'Fertig',
      poweredBy: 'Bereitgestellt von',
      recReady: 'Replay ({s}s)',
    },
    pt: {
      trigger: 'Reportar erro',
      capturing: 'Capturando',
      modalTitle: 'Reportar um problema',
      titlePlaceholder: 'O que deu errado?',
      titleError: 'Descreva o problema (pelo menos 3 caracteres).',
      descPlaceholder: 'Passos para reproduzir (opcional)...',
      emailPlaceholder: 'Seu e-mail para atualizações (opcional)',
      emailError: 'Digite um endereço de e-mail válido.',
      low: 'Baixa',
      medium: 'Média',
      high: 'Alta',
      noShot: 'Sem captura',
      shotAttached: 'Captura anexada',
      shotUnavailable: 'Captura indisponível',
      shotAnnotated: 'Anotada ({n})',
      shotHidden: 'Anexada · {n} ocultos',
      annotate: 'Anotar',
      noElement: 'Nenhum elemento selecionado',
      pickElement: 'Selecionar',
      repick: 'Trocar',
      submit: 'Enviar relatório',
      sending: 'Enviando relatório',
      retry: 'Tentar novamente',
      sendFailed: 'Não foi possível enviar o relatório. Tente novamente.',
      successTitle: 'Relatório recebido',
      successDesc: 'Obrigado! Sua captura e os detalhes foram enviados para a equipe.',
      pickerHint: 'Clique em um elemento para selecionar',
      pickerCancel: 'Cancelar (Esc)',
      annoTitle: 'Anotar captura',
      annoHint: '· Arraste para destacar ou pixelar dados sensíveis',
      arrow: 'Seta',
      box: 'Caixa',
      blur: 'Pixelar',
      undo: 'Desfazer',
      clear: 'Limpar',
      cancel: 'Cancelar',
      done: 'Concluir',
      poweredBy: 'Desenvolvido por',
      recReady: 'Replay ({s}s)',
    },
  };

  function resolveLangCode(raw) {
    const val = String(raw || 'en').trim().toLowerCase();
    if (val === 'auto') {
      const candidate = (navigator.language || document.documentElement.lang || 'en').toLowerCase().split('-')[0];
      return LANGS[candidate] ? candidate : 'en';
    }
    const base = val.split('-')[0];
    return LANGS[base] ? base : 'en';
  }

  // ---- User-configurable options ----
  const explicitLabel = rawCfg.label ? String(rawCfg.label) : '';
  const cfg = {
    position: rawCfg.position || 'bottom-right',
    offsetX: Number.isFinite(Number(rawCfg.offsetX)) ? Number(rawCfg.offsetX) : 20,
    offsetY: Number.isFinite(Number(rawCfg.offsetY)) ? Number(rawCfg.offsetY) : 20,
    branding: rawCfg.branding || 'modal',
    theme: rawCfg.theme || 'dark',
    accent: rawCfg.accent || '#ccf24d',
    accentText: rawCfg.accentText || '',
    homeUrl: rawCfg.homeUrl || 'https://hiccup-widget.netlify.app',
    hideTrigger: Boolean(rawCfg.hideTrigger),
    lang: resolveLangCode(rawCfg.lang || 'en'),
    record: Boolean(rawCfg.record),
    captureErrors: rawCfg.captureErrors !== false,
    capturePerf: rawCfg.capturePerf !== false,
  };

  let activeLang = cfg.lang;
  const customLabels = {};
  if (explicitLabel) customLabels.trigger = explicitLabel;

  function t(key, vars) {
    const pack = LANGS[activeLang] || LANGS.en;
    let str =
      (typeof customLabels[key] === 'string' && customLabels[key]) ||
      pack[key] ||
      LANGS.en[key] ||
      '';
    if (vars) {
      for (const k in vars) str = str.replace(`{${k}}`, String(vars[k]));
    }
    return str;
  }

  // ---- Public JS API: open / close / identify / pickElement / setLang / setLabels ----
  const identity = { email: '', name: '' };
  const hooks = { open: null, close: null, applyIdentity: null, pickElement: null, applyLabels: null };
  let wantOpen = false;
  let wantPick = false;
  window.Hiccup = {
    identify(user) {
      if (!user || typeof user !== 'object') return;
      if (typeof user.email === 'string') identity.email = user.email.trim().slice(0, 255);
      if (typeof user.name === 'string') identity.name = user.name.trim().slice(0, 255);
      if (hooks.applyIdentity) hooks.applyIdentity();
    },
    open() {
      wantPick = false;
      if (hooks.open) return hooks.open();
      wantOpen = true;
    },
    close() {
      wantOpen = false;
      wantPick = false;
      if (hooks.close) hooks.close();
    },
    pickElement() {
      wantOpen = false;
      if (hooks.pickElement) return hooks.pickElement();
      wantPick = true;
    },
    setLang(lang) {
      activeLang = resolveLangCode(lang);
      if (hooks.applyLabels) hooks.applyLabels();
    },
    setLabels(overrides) {
      if (!overrides || typeof overrides !== 'object') return;
      for (const k of Object.keys(overrides)) {
        if (overrides[k] === null || overrides[k] === undefined || overrides[k] === '') {
          delete customLabels[k];
        } else if (typeof overrides[k] === 'string') {
          customLabels[k] = overrides[k].slice(0, 200);
        }
      }
      if (hooks.applyLabels) hooks.applyLabels();
    },
    destroy() {
      if (destroyed) return;
      destroyed = true;
      for (let i = cleanups.length - 1; i >= 0; i--) {
        try { cleanups[i](); } catch (_) { }
      }
      cleanups.length = 0;
      if (window.__HiccupActiveDestroy === api.destroy) {
        delete window.__HiccupActiveDestroy;
      }
      if (window.Hiccup === api) {
        delete window.Hiccup;
      }
    },
  };
  const api = window.Hiccup;
  window.__HiccupActiveDestroy = api.destroy;

  function getContrastText(hex) {
    const clean = (hex || '').replace('#', '');
    if (clean.length !== 6) return '#141110';
    const r = parseInt(clean.slice(0, 2), 16);
    const g = parseInt(clean.slice(2, 4), 16);
    const b = parseInt(clean.slice(4, 6), 16);
    return (0.299 * r + 0.587 * g + 0.114 * b) / 255 > 0.58 ? '#141110' : '#ffffff';
  }

  // ---- 1. Error capture + Auto-monitoring (max 5/page load, 1x per fingerprint/session) ----
  const nativeFetch = window.fetch;
  const errors = [];
  let autoSentCount = 0;
  const MAX_AUTO_ERRORS_PER_LOAD = 5;
  const ERR_DISABLED_KEY = `hc_err_off_${projectKey}`;
  const replayMarkerQueue = [];
  const replayErrorFingerprints = new Set();
  let replayMarkerCount = 0;
  const replayMarkerCountsByTag = Object.create(null);
  const MAX_REPLAY_MARKERS = 50;
  const MAX_REPLAY_MARKERS_BY_TAG = {
    'hiccup-js-error': 10,
    'hiccup-network-error': 15,
    'hiccup-click': 20,
    'hiccup-form-submit': 10,
  };

  // Redact before anything diagnostic leaves the page. Kept dependency-free
  // because widget.js is distributed as a single file.
  function sanitizeSensitiveText(value, maxLength = 1000, skipUrlCleanup = false) {
    let text = String(value == null ? '' : value);

    // Remove complete query strings from URLs embedded in diagnostics. Query
    // keys are application-defined, so redacting only known token/email keys
    // would leave custom parameters (for example state, returnTo, or code).
    if (!skipUrlCleanup) {
      text = text.replace(/\bhttps?:\/\/[^\s\"'<>]+/gi, (rawUrl) => {
        let candidate = rawUrl;
        let punctuation = '';
        while (/[),.;!?]$/.test(candidate)) {
          punctuation = candidate.slice(-1) + punctuation;
          candidate = candidate.slice(0, -1);
        }
        return `${safeUrl(candidate) || '[REDACTED_URL]'}${punctuation}`;
      });

      // Cover relative request paths such as /api/callback?code=... too.
      text = text.replace(/(^|[\s(\"'=])((?:\.\.?\/|\/)[^\s\"'<>?#]*)\?[^\s\"'<>#]*/g, '$1$2');
    }

    text = text
      .replace(/-----BEGIN [A-Z0-9 ]*PRIVATE KEY-----[\s\S]*?-----END [A-Z0-9 ]*PRIVATE KEY-----/gi, '[REDACTED_PRIVATE_KEY]')
      .replace(/\b(Bearer|Basic)\s+[A-Za-z0-9._~+/=-]+/gi, '$1 [REDACTED]')
      .replace(/\beyJ[A-Za-z0-9_-]{5,}\.[A-Za-z0-9_-]{5,}\.[A-Za-z0-9_-]{5,}\b/g, '[REDACTED_TOKEN]')
      .replace(/([?&](?:access[_-]?token|refresh[_-]?token|id[_-]?token|auth[_-]?token|token|api[_-]?key|apikey|client[_-]?secret|secret|password|passwd|session[_-]?id|session[_-]?token|signature|sig|code|key)=)[^&#\s]+/gi, '$1[REDACTED]')
      .replace(/(["']?email["']?\s*[:=]\s*)(["'])([^"']*)(["'])/gi, '$1$2[REDACTED_EMAIL]$4')
      .replace(/(\bemail\s*[:=]\s*)[^,\s;&}\]]+/gi, '$1[REDACTED_EMAIL]')
      .replace(/((?:["']?(?:authorization|proxy[-_]?authorization|cookie|set[-_]?cookie|x[-_]?api[-_]?key|api[-_]?key|apikey|access[-_]?token|refresh[-_]?token|id[-_]?token|auth[-_]?token|token|client[-_]?secret|secret[-_]?key|secret|password|passwd|private[-_]?key|session[-_]?(?:id|token)|aws[-_]?secret[-_]?access[-_]?key|stripe[-_]?(?:secret|key))["']?)\s*[:=]\s*)(?:"[^"]*"|'[^']*'|[^,\s;&}\]]+)/gi, '$1[REDACTED]')
      .replace(/\b(?:gh[pousr]_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{20,}|(?:sk|rk)_(?:live|test)_[A-Za-z0-9]{12,}|AKIA[0-9A-Z]{16}|AIza[0-9A-Za-z_-]{30,}|xox[baprs]-[A-Za-z0-9-]{10,})\b/g, '[REDACTED_TOKEN]')
      .replace(/[A-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[A-Z0-9](?:[A-Z0-9-]{0,61}[A-Z0-9])?(?:\.[A-Z0-9](?:[A-Z0-9-]{0,61}[A-Z0-9])?)+/gi, '[REDACTED_EMAIL]');
    return text.slice(0, maxLength);
  }

  function safeMarkerText(value, maxLength = 180) {
    return sanitizeSensitiveText(value, maxLength);
  }

  function recordReplayMarker(tag, payload) {
    const markerTag = String(tag).slice(0, 60);
    const tagLimit = MAX_REPLAY_MARKERS_BY_TAG[markerTag] || 10;
    if (!cfg.record || replayMarkerCount >= MAX_REPLAY_MARKERS) return;
    if ((replayMarkerCountsByTag[markerTag] || 0) >= tagLimit) return;
    replayMarkerCount++;
    replayMarkerCountsByTag[markerTag] = (replayMarkerCountsByTag[markerTag] || 0) + 1;
    const marker = {
      tag: markerTag,
      payload: {
        ...(payload && typeof payload === 'object' ? payload : {}),
        observedAt: Date.now(),
      },
      queuedAt: Date.now(),
    };

    const recorder = window.rrwebRecord;
    try {
      if (recorder && typeof recorder.addCustomEvent === 'function') {
        recorder.addCustomEvent(marker.tag, marker.payload);
      } else {
        replayMarkerQueue.push(marker);
      }
    } catch (_) {
      replayMarkerQueue.push(marker);
    }
  }

  function flushReplayMarkerQueue() {
    const recorder = window.rrwebRecord;
    const pending = replayMarkerQueue.splice(0);
    for (const marker of pending) {
      try {
        if (recorder && typeof recorder.addCustomEvent === 'function') {
          recorder.addCustomEvent(marker.tag, marker.payload);
        } else {
          // rrweb custom events are type 5 events. This fallback keeps markers
          // even if the pinned UMD build does not expose addCustomEvent.
          recChunks[recChunks.length - 1].push({
            type: 5,
            data: { tag: marker.tag, payload: marker.payload },
            timestamp: Date.now(),
          });
        }
      } catch (_) { }
    }
  }

  function getErrSessionId() {
    try {
      let sid = sessionStorage.getItem('hc_err_sid');
      if (!sid) {
        sid = Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
        sessionStorage.setItem('hc_err_sid', sid);
      }
      return sid;
    } catch (_) {
      return 'anon';
    }
  }

  function cleanPageUrl() {
    try {
      return (safeUrl(window.location.href) || window.location.origin).slice(0, 500);
    } catch (_) {
      return sanitizeSensitiveText(window.location.origin, 500);
    }
  }

  function sanitizeStack(rawStack) {
    if (!rawStack) return '';
    return String(rawStack)
      .split('\n')
      .filter(line => !line.includes('widget.js') && !line.includes('hiccup-widget'))
      .map(line => sanitizeSensitiveText(line.replace(/\?[^\s):]+/g, ''), 250))
      .slice(0, 12)
      .join('\n')
      .slice(0, 2000);
  }

  function extractTopFrame(cleanStack, fallbackLoc) {
    const lines = (cleanStack || '').split('\n').map(l => l.trim()).filter(Boolean);
    const frame = lines.find(l => l.startsWith('at ') || l.includes('@')) || lines[1] || fallbackLoc || '';
    return sanitizeSensitiveText(frame, 250);
  }

  function hashFingerprint(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return 'fp_' + (h >>> 0).toString(16).padStart(8, '0');
  }

  function sendAutoError(errorType, rawMsg, rawStack, fallbackLoc) {
    const msg = sanitizeSensitiveText(rawMsg || 'Unknown error', 500);
    if (msg.includes('[Hiccup]') || msg.includes(API_BASE)) return;

    const stack = sanitizeStack(rawStack);
    const topFrame = extractTopFrame(stack, fallbackLoc);
    const safeErrorType = sanitizeSensitiveText(errorType || 'Error', 80);
    // Normalize numbers/UUIDs in message for stable grouping
    const normMsg = msg
      .replace(/[0-9a-f]{8}-[0-9a-f-]{16,}/gi, ':id')
      .replace(/\b\d{3,}\b/g, ':n');
    const fp = hashFingerprint(`${safeErrorType}|${normMsg}|${topFrame}`);

    if (!replayErrorFingerprints.has(fp)) {
      replayErrorFingerprints.add(fp);
      recordReplayMarker('hiccup-js-error', {
        errorType: safeMarkerText(errorType || 'Error', 60),
        message: safeMarkerText(msg, 180),
        fingerprint: fp,
        frame: safeMarkerText(topFrame, 180),
      });
    }

    if (!cfg.captureErrors || !projectKey || !nativeFetch || autoSentCount >= MAX_AUTO_ERRORS_PER_LOAD) {
      return fp;
    }
    try {
      if (sessionStorage.getItem(ERR_DISABLED_KEY) === '1') return fp;
    } catch (_) {}

    const seenKey = `hc_err_seen_${fp}`;
    try {
      if (sessionStorage.getItem(seenKey) === '1') return fp;
      sessionStorage.setItem(seenKey, '1');
    } catch (_) {}

    autoSentCount++;
    const body = JSON.stringify({
      project_key: projectKey,
      fingerprint: fp,
      error_type: safeErrorType,
      message: msg,
      stack: stack || null,
      stack_top: topFrame || null,
      page_url: cleanPageUrl(),
      session_id: getErrSessionId(),
      user_agent: sanitizeSensitiveText(navigator.userAgent, 500),
      viewport: `${window.innerWidth}x${window.innerHeight}`,
      ...(identity.name
        ? { user: { name: sanitizeSensitiveText(identity.name, 100) } }
        : {}),
    });

    nativeFetch(`${API_BASE}/errors`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body,
      keepalive: true,
    })
      .then(res => {
        if (res.status === 403) {
          try { sessionStorage.setItem(ERR_DISABLED_KEY, '1'); } catch (_) {}
        }
      })
      .catch(() => {});

    return fp;
  }

  function pushError(message, fp) {
    if (errors.length >= 10) errors.shift();
    errors.push({
      time: new Date().toISOString(),
      message: sanitizeSensitiveText(message, 500),
      ...(fp ? { fingerprint: fp } : {}),
    });
  }

  const origConsoleError = console.error;
  const wrappedConsoleError = function (...args) {
    const firstErr = args.find(a => a instanceof Error);
    const text = args.map(a => {
      if (a instanceof Error) return `${a.name}: ${a.message}`;
      try { return typeof a === 'object' ? JSON.stringify(a) : String(a); }
      catch (_) { return String(a); }
    }).join(' ');
    const fp = sendAutoError(
      firstErr ? firstErr.name : 'ConsoleError',
      text,
      firstErr ? firstErr.stack : ''
    );
    pushError(text, fp);
    origConsoleError.apply(console, args);
  };
  console.error = wrappedConsoleError;
  onCleanup(() => { if (console.error === wrappedConsoleError) console.error = origConsoleError; });

  const onWinError = e => {
    const loc = `${e.filename || ''}:${e.lineno || 0}:${e.colno || 0}`;
    const errObj = e.error;
    const fp = sendAutoError(
      errObj && errObj.name ? errObj.name : 'RuntimeError',
      e.message || (errObj && errObj.message) || 'Script error',
      errObj && errObj.stack ? errObj.stack : '',
      loc
    );
    pushError(`${e.message} at ${loc}`, fp);
  };
  window.addEventListener('error', onWinError);
  onCleanup(() => window.removeEventListener('error', onWinError));

  const onUnhandledRejection = e => {
    const reason = e.reason;
    const msg = reason && reason.message ? reason.message : String(reason);
    const fp = sendAutoError(
      reason && reason.name ? reason.name : 'UnhandledRejection',
      msg,
      reason && reason.stack ? reason.stack : ''
    );
    pushError(`Unhandled rejection: ${msg}`, fp);
  };
  window.addEventListener('unhandledrejection', onUnhandledRejection);
  onCleanup(() => window.removeEventListener('unhandledrejection', onUnhandledRejection));

  // ---- 2b. Optional Session Recording (opt-in via data-record="true") ----
  const recChunks = [[]];
  let recStarted = false;

  function startSessionRecorder() {
    if (!cfg.record || recStarted) return;
    recStarted = true;

    const boot = () => {
      if (destroyed || typeof window.rrwebRecord !== 'function') return;
      try {
        const stopRec = window.rrwebRecord({
          emit(event, isCheckout) {
            if (isCheckout) {
              recChunks.push([]);
              if (recChunks.length > 2) recChunks.shift(); // rolling 15-30s window
            }
            recChunks[recChunks.length - 1].push(event);
          },
          checkoutEveryNms: 15000,
          maskAllInputs: true,
          blockSelector: '[data-hiccup-hide], #hiccup-widget-host',
          ignoreSelector: '#hiccup-widget-host',
          maskTextSelector: '[data-hiccup-mask]',
          recordCanvas: false,
          collectFonts: false,
          slimDOMOptions: {
            script: true,
            comment: true,
            headFavicon: true,
            headWhitespace: true,
          },
        });
        flushReplayMarkerQueue();
        if (typeof stopRec === 'function') onCleanup(stopRec);
      } catch (_) { }
    };

    if (typeof window.rrwebRecord === 'function') {
      boot();
      return;
    }
    const s = document.createElement('script');
    s.src = RRWEB_URL;
    s.async = true;
    s.onload = boot;
    document.head.appendChild(s);
  }

  function snapshotRecordingEvents() {
    if (!cfg.record) return [];
    const all = recChunks.length > 1 ? recChunks[0].concat(recChunks[1]) : recChunks[0].slice();
    all.sort((a, b) => (Number(a && a.timestamp) || 0) - (Number(b && b.timestamp) || 0));
    return all.length >= 2 ? all : [];
  }

  if (cfg.record) {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', startSessionRecorder);
    else startSessionRecorder();

    // Capture meaningful actions only. Never record input values or arbitrary
    // page text; the Hiccup widget and explicitly masked regions are excluded.
    const onDocClick = event => {
      const target = event.target instanceof Element ? event.target : null;
      const actionable = target && target.closest(
        'button, a[href], [role="button"], input[type="button"], input[type="submit"], [data-hiccup-track]'
      );
      if (!actionable) return;
      if (actionable.closest('#hiccup-widget-host, [data-hiccup-hide], [data-hiccup-mask]')) return;

      const label = actionable.getAttribute('aria-label') ||
        actionable.getAttribute('title') ||
        actionable.getAttribute('data-testid') ||
        actionable.tagName.toLowerCase();
      const href = actionable instanceof HTMLAnchorElement ? safeUrl(actionable.href) : null;
      recordReplayMarker('hiccup-click', {
        element: actionable.tagName.toLowerCase(),
        label: safeMarkerText(label, 80),
        ...(href ? { href } : {}),
      });
    };
    const onDocSubmit = event => {
      const form = event.target instanceof HTMLFormElement ? event.target : null;
      if (!form || form.closest('#hiccup-widget-host, [data-hiccup-hide], [data-hiccup-mask]')) return;
      recordReplayMarker('hiccup-form-submit', {
        action: safeUrl(form.action || window.location.href),
        method: String(form.method || 'get').toUpperCase().slice(0, 8),
      });
    };
    document.addEventListener('click', onDocClick, true);
    document.addEventListener('submit', onDocSubmit, true);
    onCleanup(() => {
      document.removeEventListener('click', onDocClick, true);
      document.removeEventListener('submit', onDocSubmit, true);
    });
  }

  // ---- 2c. Performance Insights (Core Web Vitals + Page Load + API Latency) ----
  const PERF_DISABLED_KEY = `hc_perf_off_${projectKey}`;
  const perfState = {
    lcp: null,
    cls: 0,
    inp: null,
    apiTotalMs: 0,
    apiCount: 0,
    slowReqs: [],
    flushed: false,
  };

  function recordApiTiming(method, rawUrl, status, startedAt) {
    if (!cfg.capturePerf) return;
    try {
      const url = safeUrl(rawUrl);
      if (!url || url.startsWith(API_BASE)) return;
      const durationMs = Math.max(0, Math.round(performance.now() - startedAt));
      perfState.apiTotalMs += durationMs;
      perfState.apiCount += 1;
      if (durationMs >= 250) {
        perfState.slowReqs.push({
          method: String(method || 'GET').toUpperCase().slice(0, 10),
          url,
          status: Number(status) || 0,
          durationMs,
        });
        if (perfState.slowReqs.length > 20) {
          perfState.slowReqs.sort((a, b) => b.durationMs - a.durationMs);
          perfState.slowReqs.length = 10;
        }
      }
    } catch (_) { }
  }

  if (cfg.capturePerf && typeof PerformanceObserver === 'function') {
    try {
      new PerformanceObserver(list => {
        const entries = list.getEntries();
        const last = entries[entries.length - 1];
        if (last) perfState.lcp = Math.round(last.startTime);
      }).observe({ type: 'largest-contentful-paint', buffered: true });
    } catch (_) { }

    try {
      new PerformanceObserver(list => {
        for (const e of list.getEntries()) {
          if (!e.hadRecentInput) perfState.cls += e.value || 0;
        }
      }).observe({ type: 'layout-shift', buffered: true });
    } catch (_) { }

    try {
      new PerformanceObserver(list => {
        for (const e of list.getEntries()) {
          if (e.interactionId && e.duration > (perfState.inp || 0)) {
            perfState.inp = Math.round(e.duration);
          }
        }
      }).observe({ type: 'event', durationThreshold: 40, buffered: true });
    } catch (_) { }
  }

  function flushPerfSample() {
    if (!cfg.capturePerf || perfState.flushed || !projectKey || !nativeFetch) return;
    try {
      if (sessionStorage.getItem(PERF_DISABLED_KEY) === '1') return;
    } catch (_) { }

    const nav = performance.getEntriesByType && performance.getEntriesByType('navigation')[0];
    const loadMs = nav && nav.loadEventEnd > 0 ? Math.round(nav.loadEventEnd - nav.startTime) : null;
    const domReadyMs = nav && nav.domContentLoadedEventEnd > 0 ? Math.round(nav.domContentLoadedEventEnd - nav.startTime) : null;
    const ttfbMs = nav && nav.responseStart > 0 ? Math.round(nav.responseStart - nav.startTime) : null;

    if (loadMs === null && perfState.lcp === null && perfState.apiCount === 0) return;
    perfState.flushed = true;

    const topSlow = perfState.slowReqs
      .slice()
      .sort((a, b) => b.durationMs - a.durationMs)
      .slice(0, 10);

    const body = JSON.stringify({
      project_key: projectKey,
      page_url: cleanPageUrl(),
      load_ms: loadMs,
      dom_ready_ms: domReadyMs,
      ttfb_ms: ttfbMs,
      lcp_ms: perfState.lcp,
      inp_ms: perfState.inp,
      cls: Number(perfState.cls.toFixed(4)),
      api_avg_ms: perfState.apiCount > 0 ? Math.round(perfState.apiTotalMs / perfState.apiCount) : null,
      api_count: perfState.apiCount,
      slow_requests: topSlow,
      user_agent: sanitizeSensitiveText(navigator.userAgent, 500),
      viewport: `${window.innerWidth}x${window.innerHeight}`,
    });

    nativeFetch(`${API_BASE}/performance`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body,
      keepalive: true,
    })
      .then(res => {
        if (res.status === 403) {
          try { sessionStorage.setItem(PERF_DISABLED_KEY, '1'); } catch (_) { }
        }
      })
      .catch(() => { });
  }

  if (cfg.capturePerf) {
    const onVisChange = () => {
      if (document.visibilityState === 'hidden') flushPerfSample();
    };
    document.addEventListener('visibilitychange', onVisChange);
    window.addEventListener('pagehide', flushPerfSample);
    onCleanup(() => {
      document.removeEventListener('visibilitychange', onVisChange);
      window.removeEventListener('pagehide', flushPerfSample);
    });
  }

  const networkErrors = [];

  function safeUrl(raw) {
    const u = new URL(raw, document.baseURI);
    if (u.protocol !== 'http:' && u.protocol !== 'https:') return null;
    const rawSegments = u.pathname.split('/');
    const path = rawSegments.map((seg, index) => {
      let decoded = seg;
      try { decoded = decodeURIComponent(seg); } catch (_) { }
      const previous = (rawSegments[index - 1] || '').toLowerCase();
      if (/^(?:token|access[_-]?token|refresh[_-]?token|auth|authorization|api[_-]?key|key|secret|password|passwd|session|signature|sig|code|email)$/.test(previous)) return ':redacted';
      if (/@|%40/i.test(seg) || (decoded.length >= 24 && /\d/.test(decoded) && /[a-z]/i.test(decoded))) return ':redacted';
      return sanitizeSensitiveText(decoded, 120, true).replace(/[\/?#]/g, '');
    }).join('/');
    // Query strings, fragments and URL userinfo are never captured.
    return (u.origin + path).slice(0, 300);
  }

  function pushNetworkError(method, rawUrl, status, startedAt, kind) {
    try {
      const url = safeUrl(rawUrl);
      if (!url || url.startsWith(API_BASE)) return;
      if (networkErrors.length >= 10) networkErrors.shift();
      networkErrors.push({
        time: new Date().toISOString(),
        method: String(method || 'GET').toUpperCase().slice(0, 10),
        url,
        status,
        durationMs: Math.round(performance.now() - startedAt),
        ...(kind ? { error: kind } : {}),
      });
      recordReplayMarker('hiccup-network-error', {
        method: String(method || 'GET').toUpperCase().slice(0, 10),
        url,
        status: Number(status) || 0,
        durationMs: Math.max(0, Math.round(performance.now() - startedAt)),
        ...(kind ? { error: String(kind).slice(0, 24) } : {}),
      });
    } catch (_) { }
  }

  if (nativeFetch) {
    const wrappedFetch = function (input, init) {
      const startedAt = performance.now();
      const getMeta = () => {
        const isRequest = typeof Request !== 'undefined' && input instanceof Request;
        return {
          method: (init && init.method) || (isRequest && input.method),
          url: isRequest ? input.url : String(input),
        };
      };
      const record = (status, kind) => {
        try {
          const { method, url } = getMeta();
          pushNetworkError(method, url, status, startedAt, kind);
        } catch (_) { }
      };
      return nativeFetch.apply(this || window, arguments).then(
        res => {
          try {
            const { method, url } = getMeta();
            recordApiTiming(method, url, res.status, startedAt);
          } catch (_) { }
          if (res.status >= 400) record(res.status);
          return res;
        },
        err => {
          if (!err || err.name !== 'AbortError') record(0, err && err.name === 'TimeoutError' ? 'timeout' : 'network');
          throw err;
        }
      );
    }; window.fetch = wrappedFetch; onCleanup(() => { if (window.fetch === wrappedFetch) window.fetch = nativeFetch; });
  }

  if (window.XMLHttpRequest) {
    const proto = window.XMLHttpRequest.prototype;
    const origOpen = proto.open;
    const origSend = proto.send;
    const tracked = new WeakMap();

    const finish = (xhr, meta) => {
      if (!meta.pending || xhr.readyState !== 4) return;
      meta.pending = false;
      if (meta.kind === 'abort') return;
      if (xhr.status > 0) recordApiTiming(meta.method, meta.url, xhr.status, meta.startedAt);
      if (xhr.status >= 400) pushNetworkError(meta.method, meta.url, xhr.status, meta.startedAt);
      else if (xhr.status === 0) pushNetworkError(meta.method, meta.url, 0, meta.startedAt, meta.kind || 'network');
    };

    proto.open = function (method, url) {
      const meta = tracked.get(this);
      if (meta) finish(this, meta);
      const result = origOpen.apply(this, arguments);
      if (meta) { meta.method = method; meta.url = String(url); meta.pending = false; }
      else tracked.set(this, { method, url: String(url), pending: false, listening: false });
      return result;
    };

    proto.send = function () {
      const meta = tracked.get(this);
      if (meta) {
        meta.startedAt = performance.now();
        meta.kind = '';
        meta.pending = true;
        if (!meta.listening) {
          meta.listening = true;
          this.addEventListener('abort', () => { meta.kind = 'abort'; });
          this.addEventListener('timeout', () => { meta.kind = 'timeout'; });
          this.addEventListener('loadend', () => finish(this, meta));
        }
      }
      return origSend.apply(this, arguments);
    };
    const wrappedOpen = proto.open;
    const wrappedSend = proto.send;
    onCleanup(() => {
      if (proto.open === wrappedOpen) proto.open = origOpen;
      if (proto.send === wrappedSend) proto.send = origSend;
    });
  }

  function getPositionStyles() {
    const x = `${cfg.offsetX}px`;
    const y = `${cfg.offsetY}px`;
    const modalGap = `${cfg.offsetY + 56}px`;

    switch (cfg.position) {
      case 'bottom-left':
        return {
          dock: `bottom:${y}; left:${x}; align-items:flex-start;`,
          modal: `bottom:${modalGap}; left:${x}; transform-origin:bottom left;`,
        };
      case 'top-right':
        return {
          dock: `top:${y}; right:${x}; align-items:flex-end;`,
          modal: `top:${modalGap}; right:${x}; transform-origin:top right;`,
        };
      case 'top-left':
        return {
          dock: `top:${y}; left:${x}; align-items:flex-start;`,
          modal: `top:${modalGap}; left:${x}; transform-origin:top left;`,
        };
      case 'right-middle':
        return {
          dock: `top:50%; right:0; transform:translateY(-50%); align-items:flex-end;`,
          modal: `top:50%; right:54px; transform:translateY(-50%); transform-origin:right center;`,
          sideTab: true,
        };
      case 'bottom-right':
      default:
        return {
          dock: `bottom:${y}; right:${x}; align-items:flex-end;`,
          modal: `bottom:${modalGap}; right:${x}; transform-origin:bottom right;`,
        };
    }
  }

  function resolveTheme() {
    if (cfg.theme === 'auto') {
      return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    }
    return cfg.theme === 'light' ? 'light' : 'dark';
  }

  // ---- CSS Selector generator ----
  function cssEscape(str) {
    if (window.CSS && typeof window.CSS.escape === 'function') return window.CSS.escape(str);
    return String(str).replace(/([^\w-])/g, '\\$1');
  }

  function isDynamicId(id) {
    if (!id || id.length > 64) return true;
    if (/^:r[0-9a-z]+:$/i.test(id)) return true;
    if (/^[0-9a-f]{8}-[0-9a-f-]{16,}$/i.test(id)) return true;
    if (/^[0-9a-f]{16,}$/i.test(id)) return true;
    return false;
  }

  function isHashedClass(cls) {
    if (!cls || cls.length > 48) return true;
    if (cls.startsWith('hc-')) return true;
    if (/[:\[\]\/!@]/.test(cls)) return true;
    if (/^(css|sc|jsx|styled|emotion|chakra|MuiBox|tw)-[a-z0-9_-]{4,}$/i.test(cls)) return true;
    if (/^_[a-z0-9]{5,}$/i.test(cls)) return true;
    if (/[_-][a-z0-9]{6,}$/i.test(cls) && /\d/.test(cls.split(/[_-]/).pop())) return true;
    if (cls.length >= 8 && !/[-_]/.test(cls) && /\d/.test(cls) && /[a-z]/i.test(cls)) return true;
    return false;
  }

  function isUnique(selector) {
    try { return document.querySelectorAll(selector).length === 1; }
    catch (_) { return false; }
  }

  function getStableTestAttr(el) {
    for (const attr of ['data-testid', 'data-test-id', 'data-cy']) {
      const val = el.getAttribute && el.getAttribute(attr);
      if (val && val.length <= 80) {
        const sel = `[${attr}="${cssEscape(val)}"]`;
        if (isUnique(sel)) return sel;
      }
    }
    return null;
  }

  function buildSelector(el) {
    if (!el || el.nodeType !== 1) return '';
    if (el.id && !isDynamicId(el.id)) {
      const byId = `#${cssEscape(el.id)}`;
      if (isUnique(byId)) return byId;
    }
    const testAttr = getStableTestAttr(el);
    if (testAttr) return testAttr;

    const parts = [];
    let cur = el;
    let depth = 0;

    while (cur && cur.nodeType === 1 && cur !== document.documentElement && depth < 5) {
      if (cur === document.body) {
        parts.unshift('body');
        break;
      }
      if (cur.id && !isDynamicId(cur.id)) {
        const byId = `#${cssEscape(cur.id)}`;
        if (isUnique(byId)) { parts.unshift(byId); break; }
      }
      const curTest = getStableTestAttr(cur);
      if (curTest) { parts.unshift(curTest); break; }

      const tag = cur.tagName.toLowerCase();
      let seg = tag;
      const stableClasses = Array.from(cur.classList || []).filter(c => !isHashedClass(c)).slice(0, 2);
      if (stableClasses.length) seg += '.' + stableClasses.map(cssEscape).join('.');

      if (cur.parentElement) {
        const sameTagSiblings = Array.from(cur.parentElement.children).filter(c => c.tagName === cur.tagName);
        if (sameTagSiblings.length > 1) seg += `:nth-of-type(${sameTagSiblings.indexOf(cur) + 1})`;
      }

      parts.unshift(seg);
      const candidate = parts.join(' > ');
      if (isUnique(candidate)) return candidate.slice(0, 300);

      cur = cur.parentElement;
      depth++;
    }

    return parts.join(' > ').slice(0, 300);
  }

  // ---- Anti-spam PoW solver (chunked pure-JS SHA-256: works on HTTP & HTTPS without UI jank) ----
  const POW_K = [
    0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,
    0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,
    0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,
    0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,
    0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,
    0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,
    0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,
    0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2,
  ];
  const POW_ENC = new TextEncoder();

  function sha256Bytes(str) {
    const bytes = POW_ENC.encode(str);
    const bitLen = bytes.length * 8;
    const totalLen = Math.ceil((bytes.length + 9) / 64) * 64;
    const padded = new Uint8Array(totalLen);
    padded.set(bytes);
    padded[bytes.length] = 0x80;
    const view = new DataView(padded.buffer);
    view.setUint32(totalLen - 8, Math.floor(bitLen / 0x100000000), false);
    view.setUint32(totalLen - 4, bitLen >>> 0, false);

    let h0 = 0x6a09e667, h1 = 0xbb67ae85, h2 = 0x3c6ef372, h3 = 0xa54ff53a;
    let h4 = 0x510e527f, h5 = 0x9b05688c, h6 = 0x1f83d9ab, h7 = 0x5be0cd19;
    const w = new Uint32Array(64);

    for (let off = 0; off < totalLen; off += 64) {
      for (let i = 0; i < 16; i++) w[i] = view.getUint32(off + i * 4, false);
      for (let i = 16; i < 64; i++) {
        const s0 = ((w[i - 15] >>> 7) | (w[i - 15] << 25)) ^ ((w[i - 15] >>> 18) | (w[i - 15] << 14)) ^ (w[i - 15] >>> 3);
        const s1 = ((w[i - 2] >>> 17) | (w[i - 2] << 15)) ^ ((w[i - 2] >>> 19) | (w[i - 2] << 13)) ^ (w[i - 2] >>> 10);
        w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
      }
      let a = h0, b = h1, c = h2, d = h3, e = h4, f = h5, g = h6, h = h7;
      for (let i = 0; i < 64; i++) {
        const S1 = ((e >>> 6) | (e << 26)) ^ ((e >>> 11) | (e << 21)) ^ ((e >>> 25) | (e << 7));
        const ch = (e & f) ^ ((~e) & g);
        const t1 = (h + S1 + ch + POW_K[i] + w[i]) >>> 0;
        const S0 = ((a >>> 2) | (a << 30)) ^ ((a >>> 13) | (a << 19)) ^ ((a >>> 22) | (a << 10));
        const maj = (a & b) ^ (a & c) ^ (b & c);
        const t2 = (S0 + maj) >>> 0;
        h = g; g = f; f = e; e = (d + t1) >>> 0;
        d = c; c = b; b = a; a = (t1 + t2) >>> 0;
      }
      h0 = (h0 + a) >>> 0; h1 = (h1 + b) >>> 0; h2 = (h2 + c) >>> 0; h3 = (h3 + d) >>> 0;
      h4 = (h4 + e) >>> 0; h5 = (h5 + f) >>> 0; h6 = (h6 + g) >>> 0; h7 = (h7 + h) >>> 0;
    }

    const out = new Uint8Array(32);
    const outView = new DataView(out.buffer);
    outView.setUint32(0, h0, false); outView.setUint32(4, h1, false);
    outView.setUint32(8, h2, false); outView.setUint32(12, h3, false);
    outView.setUint32(16, h4, false); outView.setUint32(20, h5, false);
    outView.setUint32(24, h6, false); outView.setUint32(28, h7, false);
    return out;
  }

  function hasLeadingZeroBits(bytes, difficulty) {
    let bits = 0;
    for (let i = 0; i < bytes.length; i++) {
      const b = bytes[i];
      if (b === 0) {
        bits += 8;
        if (bits >= difficulty) return true;
      } else {
        return bits + (Math.clz32(b) - 24) >= difficulty;
      }
    }
    return bits >= difficulty;
  }

  function solvePowChallenge(challenge, difficulty) {
    return new Promise(resolve => {
      let counter = 0;
      const prefix = `${challenge}:`;
      function step() {
        const end = counter + 2000;
        for (; counter < end; counter++) {
          const sol = String(counter);
          if (hasLeadingZeroBits(sha256Bytes(prefix + sol), difficulty)) {
            resolve(sol);
            return;
          }
        }
        setTimeout(step, 0);
      }
      step();
    });
  }

  async function fetchAndSolvePow(scope) {
    try {
      const res = await nativeFetch(`${API_BASE}/public/challenge`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ scope }),
      });
      if (!res.ok) return null;
      const data = await res.json();
      if (!data || !data.challenge || !data.difficulty) return null;
      const solution = await solvePowChallenge(data.challenge, data.difficulty);
      return {
        pow_challenge: data.challenge,
        pow_solution: solution,
        expiresAt: Number(data.expires_at) || 0,
      };
    } catch (_) {
      return null;
    }
  }

  function init() {
    if (destroyed) return;
    const pos = getPositionStyles();
    const theme = resolveTheme();
    const host = document.createElement('div');
    host.id = 'hiccup-widget-host';
    document.body.appendChild(host);
    onCleanup(() => {
      closeModal();
      if (host.parentNode) host.parentNode.removeChild(host);
    });
    const shadow = host.attachShadow({ mode: 'open' });

    const mark = (s) => `<svg width="${s}" height="${s}" viewBox="0 0 64 64" aria-hidden="true" style="flex-shrink:0"><rect width="64" height="64" rx="16" fill="${cfg.accent}"/><rect x="16" y="20" width="10" height="30" rx="3" fill="#141210"/><rect x="38" y="12" width="10" height="30" rx="3" fill="#141210"/><path d="M25 33 L39 26 L39 33 L25 40 Z" fill="#141210"/><circle cx="47" cy="49" r="4" fill="#141210"/></svg>`;
    const bugIcon = mark(18);
    const brandingHtml = `<a class="hc-brand" href="${cfg.homeUrl}" target="_blank" rel="noopener noreferrer">${mark(12)} <span data-i18n="poweredBy"></span> <strong>Hiccup</strong></a>`;
    const checkSvg = `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>`;

    const ico = {
      pen: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>`,
      pick: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="7"/><line x1="12" y1="2" x2="12" y2="6"/><line x1="12" y1="18" x2="12" y2="22"/><line x1="2" y1="12" x2="6" y2="12"/><line x1="18" y1="12" x2="22" y2="12"/></svg>`,
      arrow: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 17 17 7"/><path d="M8 7h9v9"/></svg>`,
      box: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="4" width="16" height="16" rx="2"/></svg>`,
      blur: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="6" height="6"/><rect x="9" y="9" width="6" height="6"/><rect x="15" y="3" width="6" height="6"/><rect x="3" y="15" width="6" height="6"/><rect x="15" y="15" width="6" height="6"/></svg>`,
      undo: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/></svg>`,
      clear: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="M19 6l-1 14H6L5 6"/></svg>`,
    };

    shadow.innerHTML = `
      <style>
        :host {
          --hc-accent: ${cfg.accent};
          --hc-accent-text: ${cfg.accentText || getContrastText(cfg.accent)};
          --hc-bg: ${theme === 'dark' ? '#141110' : '#ffffff'};
          --hc-surface: ${theme === 'dark' ? '#1d1917' : '#f8fafc'};
          --hc-border: ${theme === 'dark' ? 'rgba(213,222,224,0.12)' : '#e2e8f0'};
          --hc-text: ${theme === 'dark' ? '#e8eeef' : '#0f172a'};
          --hc-muted: ${theme === 'dark' ? '#99a8ac' : '#64748b'};
          --hc-btn-bg: ${theme === 'dark' ? '#141110' : '#0f172a'};
          --hc-shadow: ${theme === 'dark' ? '0 20px 45px rgba(0,0,0,0.55)' : '0 18px 40px rgba(15,23,42,0.16)'};
          --hc-error: #f87171;
          font-family: -apple-system, BlinkMacSystemFont, "Inter", "Segoe UI", Roboto, sans-serif;
        }
        * { box-sizing: border-box; }

        @keyframes hc-spin { to { transform: rotate(360deg); } }
        @keyframes hc-shake {
          0%, 100% { transform: translateX(0); }
          25% { transform: translateX(-4px); }
          75% { transform: translateX(4px); }
        }
        @keyframes hc-pop {
          0% { opacity: 0; transform: scale(0.75); }
          100% { opacity: 1; transform: scale(1); }
        }

        .hc-spin {
          display: inline-block; width: 14px; height: 14px;
          border: 2px solid currentColor; border-right-color: transparent;
          border-radius: 50%; animation: hc-spin 0.65s linear infinite; flex-shrink: 0;
        }

        .hc-dock {
          position: fixed; z-index: 2147483647;
          display: flex; flex-direction: column; gap: 6px;
          ${pos.dock}
        }
        .hc-dock.hc-hidden { display: none; }
        .hc-trigger {
          display: inline-flex; align-items: center; gap: 8px;
          background: var(--hc-btn-bg); color: #fff;
          border: 1px solid rgba(255,255,255,0.12);
          padding: ${pos.sideTab ? '12px 10px' : '10px 16px'};
          border-radius: ${pos.sideTab ? '10px 0 0 10px' : '999px'};
          writing-mode: ${pos.sideTab ? 'vertical-rl' : 'horizontal-tb'};
          font-size: 13px; font-weight: 500; letter-spacing: 0.01em;
          cursor: pointer; box-shadow: 0 8px 24px rgba(0,0,0,0.22);
          transition: transform 0.16s ease, box-shadow 0.16s ease, background 0.16s ease;
        }
        .hc-trigger:hover { transform: translateY(-1px); box-shadow: 0 10px 28px rgba(0,0,0,0.28); }
        .hc-trigger:disabled { opacity: 0.78; cursor: wait; }

        .hc-brand { display: inline-flex; align-items: center; gap: 5px; }

        .hc-dock .hc-brand {
          font-size: 11px; color: var(--hc-muted); text-decoration: none;
          background: var(--hc-bg); border: 1px solid var(--hc-border);
          padding: 3px 9px; border-radius: 999px; box-shadow: 0 2px 8px rgba(0,0,0,0.12);
          transition: color 0.15s ease;
        }
        .hc-dock .hc-brand:hover { color: var(--hc-text); }

        .hc-modal {
          position: fixed; z-index: 2147483647; width: 340px; max-width: calc(100vw - 32px);
          background: var(--hc-bg); color: var(--hc-text);
          border: 1px solid var(--hc-border); border-radius: 14px;
          padding: 16px; box-shadow: var(--hc-shadow);
          opacity: 0; pointer-events: none; transform: scale(0.96) translateY(6px);
          transition: opacity 0.16s ease, transform 0.16s ease;
          ${pos.modal}
        }
        .hc-modal.open {
          opacity: 1; pointer-events: auto;
          transform: ${pos.sideTab ? 'translateY(-50%) scale(1)' : 'scale(1) translateY(0)'};
        }

        .hc-head { display: flex; align-items: center; justify-content: space-between; margin-bottom: 12px; }
        .hc-title { margin: 0; font-size: 15px; font-weight: 600; display: flex; align-items: center; gap: 7px; }
        .hc-close {
          background: transparent; border: none; color: var(--hc-muted);
          font-size: 18px; line-height: 1; cursor: pointer; padding: 4px 6px; border-radius: 6px;
        }
        .hc-close:hover { background: var(--hc-surface); color: var(--hc-text); }

        .hc-field-wrap { margin-bottom: 10px; }
        .hc-field {
          width: 100%; background: var(--hc-surface); color: var(--hc-text);
          border: 1px solid var(--hc-border); border-radius: 8px;
          padding: 9px 11px; font: inherit; font-size: 13px;
          outline: none; transition: border-color 0.15s ease, box-shadow 0.15s ease;
        }
        .hc-field::placeholder { color: var(--hc-muted); }
        .hc-field:focus { border-color: var(--hc-accent); box-shadow: 0 0 0 3px color-mix(in srgb, var(--hc-accent) 22%, transparent); }
        .hc-field.invalid {
          border-color: var(--hc-error);
          box-shadow: 0 0 0 3px rgba(248, 113, 113, 0.18);
          animation: hc-shake 0.25s ease;
        }
        .hc-field:disabled { opacity: 0.6; }
        textarea.hc-field { resize: vertical; min-height: 70px; margin-bottom: 10px; }

        .hc-err-msg { display: none; margin: 5px 0 0 2px; font-size: 11px; color: var(--hc-error); }
        .hc-err-msg.show { display: block; }
        .hc-hp {
          position: absolute; left: -9999px; top: auto;
          width: 1px; height: 1px; opacity: 0; pointer-events: none;
        }

        .hc-api-err {
          display: none; margin-bottom: 10px; padding: 8px 10px; border-radius: 8px;
          background: rgba(248, 113, 113, 0.1); border: 1px solid rgba(248, 113, 113, 0.28);
          color: #fca5a5; font-size: 12px;
        }
        .hc-api-err.show { display: block; }

        .hc-prio-row { display: grid; grid-template-columns: repeat(3, 1fr); gap: 6px; margin-bottom: 10px; }
        .hc-prio {
          background: var(--hc-surface); color: var(--hc-muted);
          border: 1px solid var(--hc-border); border-radius: 8px;
          padding: 7px 0; font-size: 12px; font-weight: 500; cursor: pointer;
          transition: all 0.15s ease;
        }
        .hc-prio.active {
          background: color-mix(in srgb, var(--hc-accent) 16%, transparent);
          color: var(--hc-text); border-color: var(--hc-accent);
        }
        .hc-prio:disabled { opacity: 0.6; cursor: not-allowed; }

        .hc-shot-box {
          display: flex; align-items: center; gap: 9px;
          background: var(--hc-surface); border: 1px solid var(--hc-border);
          border-radius: 8px; padding: 7px 9px; margin-bottom: 8px; font-size: 12px; color: var(--hc-muted);
        }
        .hc-shot-thumb {
          width: 46px; height: 30px; object-fit: cover; border-radius: 5px;
          border: 1px solid var(--hc-border); display: none; cursor: pointer; flex-shrink: 0;
        }
        .hc-shot-meta { display: flex; align-items: center; gap: 7px; min-width: 0; flex: 1; }
        .hc-shot-label { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
        .hc-dot { width: 7px; height: 7px; border-radius: 50%; background: #22c55e; flex-shrink: 0; }
        .hc-dot.off { background: #9ca3af; }

        .hc-pill-btn {
          display: inline-flex; align-items: center; gap: 5px; flex-shrink: 0;
          background: color-mix(in srgb, var(--hc-accent) 14%, transparent);
          color: var(--hc-text); border: 1px solid color-mix(in srgb, var(--hc-accent) 42%, transparent);
          padding: 5px 9px; border-radius: 7px; font: inherit; font-size: 11px; font-weight: 600;
          cursor: pointer; transition: background 0.15s ease;
        }
        .hc-pill-btn:hover { background: color-mix(in srgb, var(--hc-accent) 24%, transparent); }
        .hc-pill-btn:disabled { opacity: 0.5; cursor: not-allowed; }
        .hc-anno-btn { display: none; }
        .hc-anno-btn.show { display: inline-flex; }

        .hc-el-box {
          display: flex; align-items: center; gap: 8px;
          background: var(--hc-surface); border: 1px solid var(--hc-border);
          border-radius: 8px; padding: 7px 9px; margin-bottom: 12px; font-size: 12px; color: var(--hc-muted);
        }
        .hc-el-icon { display: inline-flex; color: var(--hc-muted); flex-shrink: 0; }
        .hc-el-icon.picked { color: var(--hc-accent); }
        .hc-el-text { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
        .hc-el-text.mono { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 11px; color: var(--hc-text); }
        .hc-el-clear {
          display: none; background: transparent; border: none; color: var(--hc-muted);
          font-size: 15px; line-height: 1; padding: 2px 5px; border-radius: 5px; cursor: pointer;
        }
        .hc-el-clear.show { display: inline-flex; align-items: center; justify-content: center; }
        .hc-el-clear:hover { color: var(--hc-error); background: rgba(248,113,113,0.12); }

        .hc-submit {
          width: 100%; display: inline-flex; align-items: center; justify-content: center; gap: 8px;
          background: var(--hc-accent); color: var(--hc-accent-text); border: none;
          padding: 10px 14px; border-radius: 9px; font-size: 13px; font-weight: 600;
          cursor: pointer; transition: filter 0.15s ease, opacity 0.15s ease;
        }
        .hc-submit:hover { filter: brightness(1.06); }
        .hc-submit:disabled { opacity: 0.85; cursor: wait; }

        .hc-success {
          display: none; text-align: center; padding: 22px 8px 14px;
          animation: hc-pop 0.22s ease;
        }
        .hc-success.show { display: block; }
        .hc-form.hide { display: none; }

        .hc-check-ring {
          width: 48px; height: 48px; margin: 0 auto 12px; border-radius: 50%;
          display: flex; align-items: center; justify-content: center;
          background: color-mix(in srgb, var(--hc-accent) 16%, transparent);
          border: 1px solid color-mix(in srgb, var(--hc-accent) 45%, transparent);
          color: var(--hc-accent);
        }
        .hc-success h5 { margin: 0 0 4px; font-size: 15px; font-weight: 600; color: var(--hc-text); }
        .hc-success p { margin: 0; font-size: 12px; color: var(--hc-muted); line-height: 1.45; }

        .hc-footer {
          margin-top: 12px; padding-top: 10px; border-top: 1px solid var(--hc-border);
          text-align: center; font-size: 11px; color: var(--hc-muted);
        }
        .hc-footer .hc-brand { color: var(--hc-muted); text-decoration: none; }
        .hc-footer .hc-brand:hover { color: var(--hc-text); }

        .hc-picker-box {
          position: fixed; z-index: 2147483646; pointer-events: none;
          display: none; border: 2px solid #ef4444; border-radius: 4px;
          background: rgba(239, 68, 68, 0.12);
          box-shadow: 0 0 0 1px rgba(0,0,0,0.35);
          transition: top 0.05s linear, left 0.05s linear, width 0.05s linear, height 0.05s linear;
        }
        .hc-picker-box.show { display: block; }
        .hc-picker-tag {
          position: absolute; left: 0; bottom: calc(100% + 4px);
          max-width: 280px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
          background: #141110; color: #e8eeef; border: 1px solid rgba(239,68,68,0.65);
          padding: 2px 7px; border-radius: 5px;
          font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 11px;
          box-shadow: 0 6px 16px rgba(0,0,0,0.45);
        }
        .hc-picker-banner {
          position: fixed; top: 16px; left: 50%; transform: translateX(-50%);
          z-index: 2147483647; display: none; align-items: center; gap: 10px;
          background: #141110; color: #e8eeef; border: 1px solid color-mix(in srgb, var(--hc-accent) 45%, transparent);
          padding: 8px 10px 8px 14px; border-radius: 999px;
          font-size: 12px; font-weight: 500; box-shadow: 0 12px 32px rgba(0,0,0,0.5);
          max-width: calc(100vw - 24px);
        }
        .hc-picker-banner.show { display: inline-flex; }
        .hc-picker-cancel {
          background: #27211e; color: #e8eeef; border: 1px solid rgba(213,222,224,0.16);
          padding: 4px 10px; border-radius: 999px; font: inherit; font-size: 11px; cursor: pointer;
        }
        .hc-picker-cancel:hover { background: #362e2a; }

        .hc-anno-overlay {
          position: fixed; inset: 0; z-index: 2147483647;
          background: rgba(12, 10, 9, 0.92); backdrop-filter: blur(4px);
          display: flex; flex-direction: column;
          opacity: 0; pointer-events: none; transition: opacity 0.16s ease;
          color: #e8eeef;
        }
        .hc-anno-overlay.open { opacity: 1; pointer-events: auto; }

        .hc-anno-top {
          display: flex; align-items: center; justify-content: space-between; gap: 12px;
          padding: 12px 16px; border-bottom: 1px solid rgba(213,222,224,0.12);
          background: rgba(20, 17, 16, 0.9);
        }
        .hc-anno-title { font-size: 13px; font-weight: 600; display: flex; align-items: center; gap: 8px; }
        .hc-anno-hint { font-size: 11px; color: #99a8ac; font-weight: 400; }

        .hc-anno-stage {
          flex: 1; min-height: 0; display: flex; align-items: center; justify-content: center;
          padding: 14px; overflow: hidden;
        }
        .hc-anno-canvas {
          max-width: 100%; max-height: 100%; width: auto; height: auto;
          border-radius: 8px; border: 1px solid rgba(213,222,224,0.18);
          box-shadow: 0 22px 60px rgba(0, 0, 0, 0.65);
          cursor: crosshair; touch-action: none; user-select: none; -webkit-user-select: none;
        }

        .hc-anno-bar-wrap {
          padding: 10px 12px calc(12px + env(safe-area-inset-bottom, 0px));
          display: flex; justify-content: center;
          background: rgba(20, 17, 16, 0.92); border-top: 1px solid rgba(213,222,224,0.12);
        }
        .hc-anno-bar {
          display: flex; flex-wrap: wrap; align-items: center; justify-content: center; gap: 6px; max-width: 100%;
        }
        .hc-tool-group {
          display: inline-flex; align-items: center; gap: 4px;
          background: #1d1917; border: 1px solid rgba(213,222,224,0.12);
          padding: 3px; border-radius: 10px;
        }
        .hc-tool {
          display: inline-flex; align-items: center; justify-content: center; gap: 5px;
          background: transparent; color: #99a8ac; border: 1px solid transparent;
          padding: 7px 10px; border-radius: 7px; font: inherit; font-size: 12px; font-weight: 500;
          cursor: pointer; transition: all 0.14s ease; min-height: 34px;
        }
        .hc-tool:hover { color: #e8eeef; background: rgba(255,255,255,0.05); }
        .hc-tool.active {
          background: color-mix(in srgb, var(--hc-accent) 18%, transparent);
          color: #e8eeef; border-color: color-mix(in srgb, var(--hc-accent) 55%, transparent);
        }
        .hc-tool:disabled { opacity: 0.35; cursor: not-allowed; }

        .hc-anno-actions { display: inline-flex; align-items: center; gap: 6px; }
        .hc-anno-cancel {
          background: #1d1917; color: #99a8ac; border: 1px solid rgba(213,222,224,0.14);
          padding: 8px 12px; border-radius: 9px; font: inherit; font-size: 12px; font-weight: 500;
          cursor: pointer; min-height: 36px;
        }
        .hc-anno-cancel:hover { color: #e8eeef; background: #27211e; }
        .hc-anno-done {
          background: var(--hc-accent); color: var(--hc-accent-text); border: none;
          padding: 8px 16px; border-radius: 9px; font: inherit; font-size: 12px; font-weight: 600;
          cursor: pointer; min-height: 36px; transition: filter 0.15s ease;
        }
        .hc-anno-done:hover { filter: brightness(1.06); }

        @media (max-width: 560px) {
          .hc-anno-hint { display: none; }
          .hc-anno-stage { padding: 8px; }
          .hc-tool { padding: 7px 8px; font-size: 11px; }
          .hc-anno-done, .hc-anno-cancel { padding: 7px 12px; font-size: 11px; }
        }
      </style>

      <div class="hc-dock${cfg.hideTrigger ? ' hc-hidden' : ''}">
        <button class="hc-trigger" id="triggerBtn">${bugIcon}<span data-i18n="trigger"></span></button>
        ${cfg.branding === 'dock' && !pos.sideTab ? brandingHtml : ''}
      </div>

      <div class="hc-picker-box" id="pickerBox"><span class="hc-picker-tag" id="pickerTag"></span></div>
      <div class="hc-picker-banner" id="pickerBanner" role="status">
        ${bugIcon}
        <span data-i18n="pickerHint"></span>
        <button type="button" class="hc-picker-cancel" id="pickerCancelBtn" data-i18n="pickerCancel"></button>
      </div>

      <div class="hc-modal" id="bugModal" role="dialog" aria-label="Report an issue">
        <div class="hc-head">
          <h4 class="hc-title">${bugIcon}<span data-i18n="modalTitle"></span></h4>
          <button class="hc-close" id="closeBtn" aria-label="Close">&times;</button>
        </div>

        <div class="hc-form" id="formView">
          <input class="hc-hp" type="text" id="bugWebsite" name="website" tabindex="-1" autocomplete="off" aria-hidden="true" />
          <div class="hc-field-wrap">
            <input class="hc-field" type="text" id="bugTitle" maxlength="255" data-i18n-ph="titlePlaceholder" />
            <div class="hc-err-msg" id="titleErr" data-i18n="titleError"></div>
          </div>

          <textarea class="hc-field" id="bugDesc" maxlength="5000" data-i18n-ph="descPlaceholder"></textarea>

          <div class="hc-field-wrap">
            <input class="hc-field" type="email" id="bugEmail" maxlength="255" data-i18n-ph="emailPlaceholder" />
            <div class="hc-err-msg" id="emailErr" data-i18n="emailError"></div>
          </div>

          <div class="hc-prio-row" id="prioRow">
            <button type="button" class="hc-prio" data-val="low" data-i18n="low"></button>
            <button type="button" class="hc-prio active" data-val="medium" data-i18n="medium"></button>
            <button type="button" class="hc-prio" data-val="high" data-i18n="high"></button>
          </div>

          <div class="hc-shot-box">
            <img class="hc-shot-thumb" id="shotThumb" alt="Screenshot preview" />
            <div class="hc-shot-meta">
              <span class="hc-dot off" id="shotDot"></span>
              <span class="hc-shot-label" id="shotStatus" data-i18n="noShot"></span>
            </div>
            <button type="button" class="hc-pill-btn hc-anno-btn" id="annotateBtn">${ico.pen}<span data-i18n="annotate"></span></button>
          </div>

          <div class="hc-el-box">
            <span class="hc-el-icon" id="elIcon">${ico.pick}</span>
            <span class="hc-el-text" id="elText" data-i18n="noElement"></span>
            <button type="button" class="hc-el-clear" id="elClearBtn" aria-label="Clear">&times;</button>
            <button type="button" class="hc-pill-btn" id="pickElBtn"><span></span></button>
          </div>

          <div class="hc-api-err" id="apiErr"></div>

          <button class="hc-submit" id="submitBtn" data-i18n="submit"></button>
        </div>

        <div class="hc-success" id="successView" role="status" aria-live="polite">
          <div class="hc-check-ring">${checkSvg}</div>
          <h5 data-i18n="successTitle"></h5>
          <p data-i18n="successDesc"></p>
        </div>

        ${cfg.branding === 'modal' ? `<div class="hc-footer">${brandingHtml}</div>` : ''}
      </div>

      <div class="hc-anno-overlay" id="annoOverlay" role="dialog" aria-modal="true" aria-label="Annotate screenshot">
        <div class="hc-anno-top">
          <div class="hc-anno-title">
            ${bugIcon}
            <span data-i18n="annoTitle"></span>
            <span class="hc-anno-hint" data-i18n="annoHint"></span>
          </div>
          <button type="button" class="hc-close" id="annoCloseBtn" aria-label="Close">&times;</button>
        </div>

        <div class="hc-anno-stage">
          <canvas class="hc-anno-canvas" id="annoCanvas"></canvas>
        </div>

        <div class="hc-anno-bar-wrap">
          <div class="hc-anno-bar">
            <div class="hc-tool-group" role="radiogroup">
              <button type="button" class="hc-tool active" data-tool="arrow">${ico.arrow}<span data-i18n="arrow"></span></button>
              <button type="button" class="hc-tool" data-tool="box">${ico.box}<span data-i18n="box"></span></button>
              <button type="button" class="hc-tool" data-tool="blur">${ico.blur}<span data-i18n="blur"></span></button>
            </div>

            <div class="hc-tool-group">
              <button type="button" class="hc-tool" id="undoBtn" disabled>${ico.undo}<span data-i18n="undo"></span></button>
              <button type="button" class="hc-tool" id="clearBtn" disabled>${ico.clear}<span data-i18n="clear"></span></button>
            </div>

            <div class="hc-anno-actions">
              <button type="button" class="hc-anno-cancel" id="annoCancelBtn" data-i18n="cancel"></button>
              <button type="button" class="hc-anno-done" id="annoDoneBtn" data-i18n="done"></button>
            </div>
          </div>
        </div>
      </div>`;

    const $ = id => shadow.getElementById(id);
    const triggerBtn = $('triggerBtn'), closeBtn = $('closeBtn'), bugModal = $('bugModal'),
      submitBtn = $('submitBtn'), shotStatus = $('shotStatus'),
      shotThumb = $('shotThumb'), shotDot = $('shotDot'), annotateBtn = $('annotateBtn'),
      elIcon = $('elIcon'), elText = $('elText'), elClearBtn = $('elClearBtn'), pickElBtn = $('pickElBtn'),
      pickerBox = $('pickerBox'), pickerTag = $('pickerTag'),
      pickerBanner = $('pickerBanner'), pickerCancelBtn = $('pickerCancelBtn'),
      bugTitle = $('bugTitle'), bugDesc = $('bugDesc'), bugEmail = $('bugEmail'), bugWebsite = $('bugWebsite'),
      titleErr = $('titleErr'), emailErr = $('emailErr'), apiErr = $('apiErr'),
      formView = $('formView'), successView = $('successView'),
      annoOverlay = $('annoOverlay'), annoCanvas = $('annoCanvas'),
      undoBtn = $('undoBtn'), clearBtn = $('clearBtn'),
      annoDoneBtn = $('annoDoneBtn'), annoCancelBtn = $('annoCancelBtn'), annoCloseBtn = $('annoCloseBtn');

    const annoCtx = annoCanvas.getContext('2d');
    const pixelCanvas = document.createElement('canvas');
    const pixelCtx = pixelCanvas.getContext('2d');

    let baseCanvas = null;
    let screenshotBlob = null;
    let previewUrl = null;
    let priority = 'medium';
    let closeTimer = null;
    let autoHiddenCount = 0;
    let frozenRecording = [];
    let isSubmitting = false;
    let powPromise = null;

    function primePow() {
      powPromise = fetchAndSolvePow('report');
    }

    async function getFreshPow() {
      let proof = powPromise ? await powPromise : null;
      const nowSec = Math.floor(Date.now() / 1000);
      if (!proof || (proof.expiresAt && proof.expiresAt - 15 <= nowSec)) {
        proof = await fetchAndSolvePow('report');
      }
      powPromise = null;
      return proof;
    }

    // Element picker state
    let pickedElement = null;
    let pickerActive = false;
    let pickerReturnToModal = false;
    let hoveredEl = null;

    // Annotation state
    let activeTool = 'arrow';
    let shapes = [];
    let savedShapes = [];
    let draftShape = null;
    let activePointerId = null;

    const STROKE_COLOR = '#ef4444';
    const EMAIL_KEY = 'hiccup_reporter_email';
    const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    function applyLabels() {
      shadow.querySelectorAll('[data-i18n]').forEach(el => {
        el.textContent = t(el.getAttribute('data-i18n'));
      });
      shadow.querySelectorAll('[data-i18n-ph]').forEach(el => {
        el.setAttribute('placeholder', t(el.getAttribute('data-i18n-ph')));
      });
      bugModal.setAttribute('aria-label', t('modalTitle'));
      annoOverlay.setAttribute('aria-label', t('annoTitle'));
      if (!isSubmitting) submitBtn.textContent = t('submit');
      updatePickedElementUI();
      updateShotStatusText();
    }

    try {
      const savedEmail = localStorage.getItem(EMAIL_KEY);
      if (savedEmail) bugEmail.value = savedEmail;
    } catch (_) { }

    function applyIdentity() {
      if (identity.email && EMAIL_RE.test(identity.email)) {
        bugEmail.value = identity.email;
        clearEmailError();
      }
    }
    hooks.applyIdentity = applyIdentity;
    hooks.applyLabels = applyLabels;
    applyIdentity();

    function setFormDisabled(disabled) {
      bugTitle.disabled = disabled;
      bugDesc.disabled = disabled;
      bugEmail.disabled = disabled;
      submitBtn.disabled = disabled;
      annotateBtn.disabled = disabled;
      pickElBtn.disabled = disabled;
      elClearBtn.disabled = disabled;
      shadow.querySelectorAll('.hc-prio').forEach(b => { b.disabled = disabled; });
    }

    function clearTitleError() {
      bugTitle.classList.remove('invalid');
      titleErr.classList.remove('show');
    }

    function clearEmailError() {
      bugEmail.classList.remove('invalid');
      emailErr.classList.remove('show');
    }

    function clearApiError() {
      apiErr.textContent = '';
      apiErr.classList.remove('show');
    }

    bugTitle.addEventListener('input', () => {
      if (bugTitle.value.trim().length >= 3) clearTitleError();
    });

    bugEmail.addEventListener('input', () => {
      if (!bugEmail.value.trim() || EMAIL_RE.test(bugEmail.value.trim())) clearEmailError();
    });

    shadow.querySelectorAll('.hc-prio').forEach(btn => {
      btn.addEventListener('click', () => {
        shadow.querySelectorAll('.hc-prio').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        priority = btn.dataset.val;
      });
    });

    function updatePickedElementUI() {
      if (pickedElement) {
        elIcon.classList.add('picked');
        elText.textContent = pickedElement.selector;
        elText.title = pickedElement.selector;
        elText.classList.add('mono');
        elClearBtn.classList.add('show');
        pickElBtn.querySelector('span').textContent = t('repick');
      } else {
        elIcon.classList.remove('picked');
        elText.textContent = t('noElement');
        elText.removeAttribute('title');
        elText.classList.remove('mono');
        elClearBtn.classList.remove('show');
        pickElBtn.querySelector('span').textContent = t('pickElement');
      }
    }

    function clearPreview() {
      if (previewUrl) { URL.revokeObjectURL(previewUrl); previewUrl = null; }
      shotThumb.style.display = 'none';
      shotThumb.removeAttribute('src');
      annotateBtn.classList.remove('show');
    }

    function updateShotStatusText() {
      if (!screenshotBlob) {
        shotDot.classList.add('off');
        shotStatus.textContent = baseCanvas === null ? t('noShot') : t('shotUnavailable');
        return;
      }
      shotDot.classList.remove('off');

      const recSecs = frozenRecording.length >= 2
        ? Math.max(1, Math.round((frozenRecording[frozenRecording.length - 1].timestamp - frozenRecording[0].timestamp) / 1000))
        : 0;
      const recSuffix = recSecs ? ` · ${t('recReady', { s: recSecs })}` : '';
      if (shapes.length > 0) {
        shotStatus.textContent = `${t('shotAnnotated', { n: shapes.length })}${recSuffix}`;
      } else if (autoHiddenCount > 0) {
        shotStatus.textContent = `${t('shotHidden', { n: autoHiddenCount })}${recSuffix}`;
      } else {
        shotStatus.textContent = `${t('shotAttached')}${recSuffix}`;
      }
    }

    function setPreviewFromBlob(blob) {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
      previewUrl = URL.createObjectURL(blob);
      shotThumb.src = previewUrl;
      shotThumb.style.display = 'block';
      annotateBtn.classList.add('show');
      updateShotStatusText();
    }

    function resetViews() {
      isSubmitting = false;
      formView.classList.remove('hide');
      successView.classList.remove('show');
      clearTitleError();
      clearEmailError();
      clearApiError();
      setFormDisabled(false);
      submitBtn.textContent = t('submit');
    }

    function closeModal() {
      if (closeTimer) { clearTimeout(closeTimer); closeTimer = null; }
      if (pickerActive) stopPicker(false);
      annoOverlay.classList.remove('open');
      bugModal.classList.remove('open');
      screenshotBlob = null;
      baseCanvas = null;
      pickedElement = null;
      shapes = [];
      savedShapes = [];
      draftShape = null;
      autoHiddenCount = 0;
      frozenRecording = [];
      powPromise = null;
      if (bugWebsite) bugWebsite.value = '';
      clearPreview();
      updatePickedElementUI();
      setTimeout(resetViews, 180);
    }

    closeBtn.addEventListener('click', closeModal);

    // Apply initial language strings
    applyLabels();

    // ---- 3. Canvas export helper ----
    function canvasToJpegBlob(canvas) {
      return new Promise(resolve => {
        canvas.toBlob(blob => {
          if (!blob || blob.size <= MAX_UPLOAD_BYTES) { resolve(blob); return; }
          canvas.toBlob(smaller => resolve(smaller || blob), 'image/jpeg', 0.62);
        }, 'image/jpeg', 0.82);
      });
    }

    // ---- 4. Auto-hide + Lazy-load html2canvas + Capture ----
    const SENSITIVE_INPUT_SEL = [
      'input[type="password"]',
      'input[autocomplete="current-password"]',
      'input[autocomplete="new-password"]',
      'input[autocomplete="cc-number"]',
      'input[autocomplete="cc-csc"]',
    ].join(',');

    function isSensitiveElement(el) {
      if (!el || el.nodeType !== 1) return true;
      if (el.matches(SENSITIVE_INPUT_SEL)) return true;
      if (el.closest('[data-hiccup-hide]')) return true;
      if (el.querySelector && (el.querySelector(SENSITIVE_INPUT_SEL) || el.querySelector('[data-hiccup-hide]'))) {
        return true;
      }
      if (/^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName) || el.isContentEditable) return true;
      return false;
    }

    function redactClonedDom(clonedDoc) {
      let count = 0;
      clonedDoc.querySelectorAll(SENSITIVE_INPUT_SEL).forEach(el => {
        count++;
        el.value = '';
        el.setAttribute('value', '');
        el.setAttribute('placeholder', '');
        el.style.setProperty('color', 'transparent', 'important');
        el.style.setProperty('text-shadow', 'none', 'important');
        el.style.setProperty('background-color', '#27211e', 'important');
        el.style.setProperty('background-image', 'none', 'important');
      });

      clonedDoc.querySelectorAll('[data-hiccup-hide]').forEach(el => {
        count++;
        el.style.setProperty('color', 'transparent', 'important');
        el.style.setProperty('text-shadow', 'none', 'important');
        el.style.setProperty('background-color', '#27211e', 'important');
        el.style.setProperty('background-image', 'none', 'important');
        el.style.setProperty('border-radius', '4px', 'important');
        el.querySelectorAll('*').forEach(child => {
          child.style.setProperty('color', 'transparent', 'important');
          child.style.setProperty('text-shadow', 'none', 'important');
          if (/^(IMG|SVG|CANVAS|VIDEO|INPUT|TEXTAREA)$/.test(child.tagName)) {
            child.style.setProperty('visibility', 'hidden', 'important');
          }
        });
      });

      return count;
    }

    function loadHtml2Canvas() {
      if (window.html2canvas) return Promise.resolve(window.html2canvas);
      return new Promise((resolve, reject) => {
        const s = document.createElement('script');
        s.src = H2C_URL;
        s.onload = () => resolve(window.html2canvas);
        s.onerror = () => reject(new Error('html2canvas failed to load'));
        document.head.appendChild(s);
      });
    }

    async function captureScreenshot() {
      autoHiddenCount = 0;
      const html2canvas = await loadHtml2Canvas();
      const canvas = await html2canvas(document.documentElement, {
        ignoreElements: el => el === host,
        onclone: clonedDoc => { autoHiddenCount = redactClonedDom(clonedDoc); },
        useCORS: true,
        logging: false,
        scale: 1,
        x: window.scrollX, y: window.scrollY,
        width: window.innerWidth, height: window.innerHeight,
      });
      baseCanvas = canvas;
      return canvasToJpegBlob(canvas);
    }

    // ---- 5. Annotation Rendering Engine ----
    function applyPixelate(ctx, shape, isDraft) {
      const cw = annoCanvas.width, ch = annoCanvas.height;
      const rx = Math.max(0, Math.floor(Math.min(shape.x1, shape.x2)));
      const ry = Math.max(0, Math.floor(Math.min(shape.y1, shape.y2)));
      const rw = Math.min(cw - rx, Math.ceil(Math.abs(shape.x2 - shape.x1)));
      const rh = Math.min(ch - ry, Math.ceil(Math.abs(shape.y2 - shape.y1)));
      if (rw < 4 || rh < 4) return;

      const blockSize = Math.max(10, Math.round(Math.max(cw, ch) / 110));
      const sw = Math.max(1, Math.round(rw / blockSize));
      const sh = Math.max(1, Math.round(rh / blockSize));

      pixelCanvas.width = sw;
      pixelCanvas.height = sh;
      pixelCtx.imageSmoothingEnabled = true;
      pixelCtx.drawImage(annoCanvas, rx, ry, rw, rh, 0, 0, sw, sh);

      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(pixelCanvas, 0, 0, sw, sh, rx, ry, rw, rh);
      ctx.imageSmoothingEnabled = true;
      if (isDraft) {
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.75)';
        ctx.lineWidth = 1.5;
        ctx.setLineDash([5, 4]);
        ctx.strokeRect(rx + 0.5, ry + 0.5, rw - 1, rh - 1);
      }
      ctx.restore();
    }

    function drawBox(ctx, shape) {
      const lw = Math.max(3, Math.round(Math.max(annoCanvas.width, annoCanvas.height) / 360));
      const x = Math.min(shape.x1, shape.x2), y = Math.min(shape.y1, shape.y2);
      const w = Math.abs(shape.x2 - shape.x1), h = Math.abs(shape.y2 - shape.y1);
      if (w < 3 && h < 3) return;
      ctx.save();
      ctx.strokeStyle = STROKE_COLOR;
      ctx.lineWidth = lw;
      ctx.lineJoin = 'round';
      ctx.shadowColor = 'rgba(0,0,0,0.45)';
      ctx.shadowBlur = 4;
      ctx.strokeRect(x, y, w, h);
      ctx.restore();
    }

    function drawArrow(ctx, shape) {
      const dx = shape.x2 - shape.x1, dy = shape.y2 - shape.y1;
      if (Math.hypot(dx, dy) < 6) return;
      const lw = Math.max(3, Math.round(Math.max(annoCanvas.width, annoCanvas.height) / 360));
      const headLen = Math.max(14, lw * 4.2);
      const angle = Math.atan2(dy, dx);
      const shaftEndX = shape.x2 - headLen * 0.7 * Math.cos(angle);
      const shaftEndY = shape.y2 - headLen * 0.7 * Math.sin(angle);

      ctx.save();
      ctx.strokeStyle = STROKE_COLOR;
      ctx.fillStyle = STROKE_COLOR;
      ctx.lineWidth = lw;
      ctx.lineCap = 'round';
      ctx.shadowColor = 'rgba(0,0,0,0.45)';
      ctx.shadowBlur = 4;
      ctx.beginPath();
      ctx.moveTo(shape.x1, shape.y1);
      ctx.lineTo(shaftEndX, shaftEndY);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(shape.x2, shape.y2);
      ctx.lineTo(shape.x2 - headLen * Math.cos(angle - Math.PI / 6.5), shape.y2 - headLen * Math.sin(angle - Math.PI / 6.5));
      ctx.lineTo(shape.x2 - headLen * Math.cos(angle + Math.PI / 6.5), shape.y2 - headLen * Math.sin(angle + Math.PI / 6.5));
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    function renderAnnotations(includeDraft) {
      if (!baseCanvas) return;
      annoCtx.clearRect(0, 0, annoCanvas.width, annoCanvas.height);
      annoCtx.drawImage(baseCanvas, 0, 0);
      const drawOne = (s, isDraft) => {
        if (s.type === 'blur') applyPixelate(annoCtx, s, isDraft);
        else if (s.type === 'box') drawBox(annoCtx, s);
        else if (s.type === 'arrow') drawArrow(annoCtx, s);
      };
      for (const s of shapes) drawOne(s, false);
      if (includeDraft && draftShape) drawOne(draftShape, true);
    }

    async function flattenCurrentCanvas() {
      if (!baseCanvas) return;
      annoCanvas.width = baseCanvas.width;
      annoCanvas.height = baseCanvas.height;
      renderAnnotations(false);
      const flattened = await canvasToJpegBlob(annoCanvas);
      if (flattened) {
        screenshotBlob = flattened;
        setPreviewFromBlob(flattened);
      }
    }

    function syncToolbarButtons() {
      const hasShapes = shapes.length > 0;
      undoBtn.disabled = !hasShapes;
      clearBtn.disabled = !hasShapes;
    }

    function openAnnotator() {
      if (!baseCanvas) return;
      savedShapes = shapes.map(s => ({ ...s }));
      annoCanvas.width = baseCanvas.width;
      annoCanvas.height = baseCanvas.height;
      renderAnnotations(false);
      syncToolbarButtons();
      annoOverlay.classList.add('open');
    }

    function cancelAnnotator() {
      shapes = savedShapes.map(s => ({ ...s }));
      draftShape = null;
      activePointerId = null;
      annoOverlay.classList.remove('open');
    }

    async function commitAnnotator() {
      draftShape = null;
      activePointerId = null;
      annoDoneBtn.disabled = true;
      try { await flattenCurrentCanvas(); }
      finally { annoDoneBtn.disabled = false; annoOverlay.classList.remove('open'); }
    }

    function getCanvasPoint(e) {
      const rect = annoCanvas.getBoundingClientRect();
      return {
        x: Math.max(0, Math.min(annoCanvas.width, (e.clientX - rect.left) * (annoCanvas.width / rect.width))),
        y: Math.max(0, Math.min(annoCanvas.height, (e.clientY - rect.top) * (annoCanvas.height / rect.height))),
      };
    }

    annoCanvas.addEventListener('pointerdown', e => {
      if (activePointerId !== null) return;
      activePointerId = e.pointerId;
      annoCanvas.setPointerCapture(e.pointerId);
      const pt = getCanvasPoint(e);
      draftShape = { type: activeTool, x1: pt.x, y1: pt.y, x2: pt.x, y2: pt.y };
    });

    annoCanvas.addEventListener('pointermove', e => {
      if (activePointerId !== e.pointerId || !draftShape) return;
      const pt = getCanvasPoint(e);
      draftShape.x2 = pt.x;
      draftShape.y2 = pt.y;
      renderAnnotations(true);
    });

    function finishStroke(e) {
      if (activePointerId !== e.pointerId || !draftShape) return;
      const pt = getCanvasPoint(e);
      draftShape.x2 = pt.x;
      draftShape.y2 = pt.y;
      if (Math.hypot(draftShape.x2 - draftShape.x1, draftShape.y2 - draftShape.y1) >= 6) shapes.push(draftShape);
      draftShape = null;
      activePointerId = null;
      renderAnnotations(false);
      syncToolbarButtons();
    }

    annoCanvas.addEventListener('pointerup', finishStroke);
    annoCanvas.addEventListener('pointercancel', finishStroke);

    shadow.querySelectorAll('.hc-tool[data-tool]').forEach(btn => {
      btn.addEventListener('click', () => {
        shadow.querySelectorAll('.hc-tool[data-tool]').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        activeTool = btn.dataset.tool;
      });
    });

    undoBtn.addEventListener('click', () => { if (!shapes.length) return; shapes.pop(); renderAnnotations(false); syncToolbarButtons(); });
    clearBtn.addEventListener('click', () => { if (!shapes.length) return; shapes = []; renderAnnotations(false); syncToolbarButtons(); });

    annotateBtn.addEventListener('click', openAnnotator);
    shotThumb.addEventListener('click', openAnnotator);
    annoCancelBtn.addEventListener('click', cancelAnnotator);
    annoCloseBtn.addEventListener('click', cancelAnnotator);
    annoDoneBtn.addEventListener('click', commitAnnotator);

    // ---- 6. Element Picker Mode ----
    function getPageElementAt(x, y) {
      const el = document.elementFromPoint(x, y);
      if (!el || el === host || host.contains(el)) return null;
      if (el === document.documentElement || el === document.body) return null;
      return el;
    }

    function positionHighlight(el) {
      if (!el) { pickerBox.classList.remove('show'); return; }
      const r = el.getBoundingClientRect();
      if (r.width < 1 && r.height < 1) { pickerBox.classList.remove('show'); return; }
      pickerBox.style.top = `${r.top}px`;
      pickerBox.style.left = `${r.left}px`;
      pickerBox.style.width = `${r.width}px`;
      pickerBox.style.height = `${r.height}px`;
      pickerTag.textContent = buildSelector(el) || el.tagName.toLowerCase();
      pickerBox.classList.add('show');
    }

    function onPickerMove(e) {
      if (!pickerActive) return;
      const path = e.composedPath ? e.composedPath() : [];
      if (path.includes(pickerBanner)) { hoveredEl = null; pickerBox.classList.remove('show'); return; }
      const el = getPageElementAt(e.clientX, e.clientY);
      if (el !== hoveredEl) { hoveredEl = el; positionHighlight(el); }
    }

    function onPickerScroll() { if (pickerActive && hoveredEl) positionHighlight(hoveredEl); }

    async function selectPickedElement(el) {
      const r = el.getBoundingClientRect();
      const rect = {
        x: Math.max(0, Math.round(r.left)),
        y: Math.max(0, Math.round(r.top)),
        w: Math.max(0, Math.round(r.width)),
        h: Math.max(0, Math.round(r.height)),
      };
      const selector = buildSelector(el) || el.tagName.toLowerCase();
      const tag = el.tagName.toLowerCase();
      const rawText = isSensitiveElement(el)
        ? ''
        : (el.innerText || el.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 80);

      pickedElement = { selector, tag, ...(rawText ? { text: rawText } : {}), rect };
      updatePickedElementUI();

      stopPicker(false);
      await new Promise(res => requestAnimationFrame(() => requestAnimationFrame(res)));

      if (!pickerReturnToModal) {
        resetViews();
        applyIdentity();
        shapes = [];
        savedShapes = [];
        draftShape = null;
        frozenRecording = snapshotRecordingEvents();
      }

      try {
        await captureScreenshot();
        if (baseCanvas) {
          shapes = shapes.filter(s => !s._fromPicker);
          if (rect.w >= 4 && rect.h >= 4) {
            shapes.push({ type: 'box', x1: rect.x, y1: rect.y, x2: rect.x + rect.w, y2: rect.y + rect.h, _fromPicker: true });
          }
          await flattenCurrentCanvas();
        }
      } catch (_) {
        updateShotStatusText();
      }

      if (!powPromise) primePow();
      bugModal.classList.add('open');
      bugTitle.focus();
    }

    function onPickerClick(e) {
      if (!pickerActive) return;
      const path = e.composedPath ? e.composedPath() : [];
      if (path.includes(pickerBanner)) return;
      e.preventDefault();
      e.stopPropagation();
      e.stopImmediatePropagation();
      const target = hoveredEl || getPageElementAt(e.clientX, e.clientY);
      if (target) selectPickedElement(target);
    }

    function startPicker(fromModal) {
      if (pickerActive) return;
      pickerActive = true;
      pickerReturnToModal = Boolean(fromModal);
      hoveredEl = null;
      bugModal.classList.remove('open');
      pickerBanner.classList.add('show');
      document.documentElement.style.cursor = 'crosshair';
      window.addEventListener('pointermove', onPickerMove, true);
      window.addEventListener('scroll', onPickerScroll, true);
      document.addEventListener('click', onPickerClick, true);
    }

    function stopPicker(reopenModal) {
      if (!pickerActive) return;
      pickerActive = false;
      hoveredEl = null;
      pickerBox.classList.remove('show');
      pickerBanner.classList.remove('show');
      document.documentElement.style.cursor = '';
      window.removeEventListener('pointermove', onPickerMove, true);
      window.removeEventListener('scroll', onPickerScroll, true);
      document.removeEventListener('click', onPickerClick, true);
      if (reopenModal && pickerReturnToModal) bugModal.classList.add('open');
    }

    pickElBtn.addEventListener('click', () => startPicker(true));
    pickerCancelBtn.addEventListener('click', () => stopPicker(true));

    elClearBtn.addEventListener('click', async () => {
      pickedElement = null;
      updatePickedElementUI();
      if (shapes.some(s => s._fromPicker) && baseCanvas) {
        shapes = shapes.filter(s => !s._fromPicker);
        await flattenCurrentCanvas();
      }
    });

    const onKeyDown = e => {
      if (pickerActive && e.key === 'Escape') { e.preventDefault(); stopPicker(true); return; }
      if (!annoOverlay.classList.contains('open')) return;
      if (e.key === 'Escape') { e.preventDefault(); cancelAnnotator(); }
      else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (shapes.length) { shapes.pop(); renderAnnotations(false); syncToolbarButtons(); }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    onCleanup(() => window.removeEventListener('keydown', onKeyDown));

    // ---- 7. Open modal ----
    let opening = false;
    async function openReport() {
      if (opening || bugModal.classList.contains('open')) return;
      opening = true;
      resetViews();
      primePow();
      frozenRecording = snapshotRecordingEvents();
      applyIdentity();
      pickedElement = null;
      updatePickedElementUI();
      shapes = [];
      savedShapes = [];
      draftShape = null;
      triggerBtn.disabled = true;
      triggerBtn.innerHTML = `<span class="hc-spin"></span><span>${t('capturing')}</span>`;

      try {
        screenshotBlob = await captureScreenshot();
        clearPreview();
        if (screenshotBlob) setPreviewFromBlob(screenshotBlob);
        else updateShotStatusText();
      } catch (err) {
        console.warn('[Hiccup] screenshot capture failed', err);
        screenshotBlob = null;
        baseCanvas = null;
        updateShotStatusText();
      }

      triggerBtn.disabled = false;
      triggerBtn.innerHTML = `${bugIcon}<span data-i18n="trigger">${t('trigger')}</span>`;
      bugModal.classList.add('open');
      bugTitle.focus();
      opening = false;
    }

    triggerBtn.addEventListener('click', () => {
      if (bugModal.classList.contains('open')) closeModal();
      else openReport();
    });

    hooks.open = openReport;
    hooks.close = closeModal;
    hooks.pickElement = () => startPicker(false);
    if (wantOpen) { wantOpen = false; openReport(); }
    else if (wantPick) { wantPick = false; startPicker(false); }

    // ---- 8. Upload + submit ----
    async function uploadScreenshot(blob, spamFields) {
      const pres = await nativeFetch(`${API_BASE}/uploads/presign`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          project_key: projectKey,
          content_type: blob.type,
          size: blob.size,
          ...spamFields,
        }),
      });
      if (!pres.ok) throw new Error('presign failed');
      const { upload_url, screenshot_url } = await pres.json();
      const put = await nativeFetch(upload_url, {
        method: 'PUT',
        headers: { 'Content-Type': blob.type },
        body: blob,
      });
      if (!put.ok) throw new Error('upload failed');
      return screenshot_url;
    }

    async function uploadRecording(eventsList, spamFields) {
      if (!eventsList || eventsList.length < 2) return null;
      const blob = new Blob([JSON.stringify(eventsList)], { type: 'application/json' });
      if (blob.size > MAX_RECORDING_BYTES) return null;
      const pres = await nativeFetch(`${API_BASE}/uploads/presign`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          project_key: projectKey,
          content_type: 'application/json',
          size: blob.size,
          ...spamFields,
        }),
      });
      if (!pres.ok) return null; // Free plan pe 403 -> silently skip, report phir bhi jayega
      const { upload_url, file_url, screenshot_url } = await pres.json();
      const put = await nativeFetch(upload_url, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: blob,
      });
      if (!put.ok) return null;
      return file_url || screenshot_url;
    }

    submitBtn.addEventListener('click', async () => {
      clearApiError();
      const title = bugTitle.value.trim();
      if (title.length < 3) {
        bugTitle.classList.remove('invalid');
        void bugTitle.offsetWidth;
        bugTitle.classList.add('invalid');
        titleErr.classList.add('show');
        bugTitle.focus();
        return;
      }

      const email = bugEmail.value.trim();
      if (email && !EMAIL_RE.test(email)) {
        bugEmail.classList.remove('invalid');
        void bugEmail.offsetWidth;
        bugEmail.classList.add('invalid');
        emailErr.classList.add('show');
        bugEmail.focus();
        return;
      }

      clearTitleError();
      clearEmailError();
      try { if (email) localStorage.setItem(EMAIL_KEY, email); } catch (_) { }

      isSubmitting = true;
      setFormDisabled(true);
      submitBtn.innerHTML = `<span class="hc-spin"></span><span>${t('sending')}</span>`;

      const pow = await getFreshPow();
      const spamFields = {
        website: bugWebsite ? bugWebsite.value : '',
        ...(pow ? { pow_challenge: pow.pow_challenge, pow_solution: pow.pow_solution } : {}),
      };

      let screenshotUrl = null;
      let recordingUrl = null;
      if (frozenRecording.length >= 2) {
        try { recordingUrl = await uploadRecording(frozenRecording, spamFields); }
        catch (_) {}
      }
      if (screenshotBlob) {
        try { screenshotUrl = await uploadScreenshot(screenshotBlob, spamFields); }
        catch (err) { console.warn('[Hiccup] screenshot skipped:', err.message); }
      }

      try {
        const res = await nativeFetch(`${API_BASE}/reports`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            project_key: projectKey,
            title,
            description: bugDesc.value,
            priority,
            page_url: cleanPageUrl(),
            reporter_email: email || null,
            screenshot_url: screenshotUrl,
            recording_url: recordingUrl,
            ...spamFields,
            metadata_info: {
              userAgent: sanitizeSensitiveText(navigator.userAgent, 500),
              language: navigator.language,
              viewport: `${window.innerWidth}x${window.innerHeight}`,
              screen: `${window.screen.width}x${window.screen.height}`,
              consoleErrors: errors,
              networkErrors,
              ...(pickedElement ? { element: pickedElement } : {}),
              ...(identity.name
                ? { user: { name: sanitizeSensitiveText(identity.name, 100) } }
                : {}),
            },
          }),
        });
        if (!res.ok) throw new Error('report failed ' + res.status);

        bugTitle.value = '';
        bugDesc.value = '';
        priority = 'medium';
        pickedElement = null;
        updatePickedElementUI();
        shadow.querySelectorAll('.hc-prio').forEach(b =>
          b.classList.toggle('active', b.dataset.val === 'medium')
        );

        formView.classList.add('hide');
        successView.classList.add('show');
      } catch (err) {
        console.warn('[Hiccup]', err.message);
        isSubmitting = false;
        setFormDisabled(false);
        submitBtn.textContent = t('retry');
        apiErr.textContent = t('sendFailed');
        apiErr.classList.add('show');
        return;
      }

      closeTimer = setTimeout(() => { closeModal(); }, 1600);
    });
  }

  if (document.body) {
      init();
    } else {
      const onReady = () => init();
      document.addEventListener('DOMContentLoaded', onReady, { once: true });
      onCleanup(() => document.removeEventListener('DOMContentLoaded', onReady));
    }

    return api;
  }

  window.__HiccupMount = mountWidget;
  const currentScript = document.currentScript;
  if (currentScript && currentScript.getAttribute('data-project-key')) {
    mountWidget(configFromScript(currentScript));
  }
})();