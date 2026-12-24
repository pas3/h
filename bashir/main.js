const SHOW_LOG = /[?&]log=1(?:&|$)/.test(location.search);

const logger = {
  verbose: SHOW_LOG,
  console: null,

  init() {
    this.console = document.getElementById('console');
    if (!SHOW_LOG && this.console) {
      try {
        this.console.setAttribute(
          'style',
          'position:absolute;left:-9999px;top:-9999px;width:1px;height:1px;' +
            'overflow:hidden;opacity:0;pointer-events:none;'
        );
      } catch (e) {}
    }
  },
  info(msg) {
    this.log('[+]', String(msg));
  },
  error(msg) {
    this.log('[-]', String(msg));
  },
  debug(msg) {
    if (this.verbose) this.log('[*]', String(msg));
  },
  log(prefix, msg) {
    if (!SHOW_LOG || !this.console) return;
    this.console.append(prefix + ' ' + String(msg).replace(/\n/g, '\n' + prefix + ' ') + '\n');
    this.console.scrollTop = this.console.scrollHeight;
  }
};

function getMsgElement() {
  return document.getElementById('msgs') || document.getElementById('msg');
}

function hostOk() {
  var m = getMsgElement();
  if (m) {
    m.style.color = '';
    m.innerHTML = 'تم تحميل GoldHEN بنجاح — بشير للصيانة';
  }
}

function hostFail() {
  var m = getMsgElement();
  if (m) {
    m.innerHTML = 'فشل تحميل GoldHEN . أغلق المتصفح وأعد فتحه ثم حاول مجدداً؛ لا تُعد تشغيل الجهاز إلا إذا استمرت المشكلة';
    m.style.color = 'yellow';
  }
}

function hostAlready() {
  var m = getMsgElement();
  if (m) {
    m.style.color = '';
    m.innerHTML = 'النظام مفعل مسبقاً، تم التحقق من تشغيل GoldHEN بنجاح — بشير للصيانة.';
  }
}

window.onerror = function (message, source, line, column, error) {
  var msg = message;
  if (error && error.stack) msg += '\n' + error.stack;
  else msg += '\n@' + source + ':' + line + ':' + column;
  logger.error(msg);
  hostFail();
  return true;
};

window.onunhandledrejection = function (event) {
  var err = event.reason;
  var msg = err && err.message ? err.message : String(err);
  if (err && err.stack) msg += '\n' + err.stack;
  logger.error(msg);
  hostFail();
};

function load_script(src) {
  return new Promise(function (resolve, reject) {
    var script = document.createElement('script');
    script.src = src;
    script.async = false;
    script.onload = function () { resolve(); };
    script.onerror = function () {
      reject(new Error('Failed to load script: ' + src));
    };
    (document.head || document.documentElement).appendChild(script);
  });
}

async function load_file(src) {
  var res = await fetch(src, { cache: 'force-cache' });
  if (!res.ok) {
    throw new Error('HTTP ' + res.status + ': ' + src);
  }
  var buf = await res.arrayBuffer();
  return new Uint8Array(buf);
}

async function main() {
  try {
    await new Promise(function (r) { setTimeout(r, 100); });
    await load_script('bashir/misc.js');

    if (!window.version || typeof window.version.init !== 'function') {
      throw new Error('version module missing or invalid');
    }
    window.version.init();

    switch (window.version.console) {
      case 4:
        await load_script('bashir/ps4/impl.js');
        break;
      case 5:
        await load_script('bashir/ps5/impl.js');
        break;
      default:
        throw new Error('Unsupported console ' + window.version.console);
    }

    await load_script('bashir/userland.js');
    if (typeof window.userland_main !== 'function') {
      throw new Error('userland_main is not defined');
    }
    await window.userland_main();

    await load_script('bashir/kernel.js');
    if (typeof window.kernel_main !== 'function') {
      throw new Error('kernel_main is not defined');
    }
    await window.kernel_main();
  } catch (e) {
    logger.error((e && e.message) || String(e));
    hostFail();
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', function () {
    logger.init();
    main();
  }, { once: true });
} else {
  logger.init();
  main();
}