(function initMobileBackNav() {
  if (window.LuteMobileBackNav) return;
  const mobMQ = window.matchMedia("(max-width: 980px)");
  const SESSION_ID = "lute_bn_" + Date.now() + "_" + Math.random().toString(36).slice(2, 8);
  const stack = [];
  let handlingPop = false;
  let rewindTimer = null;

  function getStateDepth(st) {
    return st && st.luteBackSession === SESSION_ID && typeof st.luteBackDepth === "number"
      ? st.luteBackDepth
      : 0;
  }

  function scheduleRewind() {
    if (rewindTimer) clearTimeout(rewindTimer);
    rewindTimer = setTimeout(function () {
      rewindTimer = null;
      const actualDepth = getStateDepth(window.history.state);
      const delta = actualDepth - stack.length;
      if (actualDepth > 0 && delta > 0) {
        try {
          window.history.go(-delta);
        } catch (e) {}
      }
    }, 80);
  }

  function push(id, onBack) {
    if (!mobMQ.matches || handlingPop || !id || typeof onBack !== "function") return;
    if (rewindTimer) {
      clearTimeout(rewindTimer);
      rewindTimer = null;
    }
    if (stack.length > 0 && stack[stack.length - 1].id === id) {
      stack[stack.length - 1].onBack = onBack;
    } else {
      stack.push({ id, onBack });
    }
    const actualDepth = getStateDepth(window.history.state);
    const desiredDepth = stack.length;
    if (desiredDepth > actualDepth) {
      try {
        for (let d = actualDepth + 1; d <= desiredDepth; d++) {
          window.history.pushState({ luteBackSession: SESSION_ID, luteBackDepth: d }, "");
        }
      } catch (e) {}
    } else if (desiredDepth < actualDepth) {
      scheduleRewind();
    }
  }

  function popManual(id) {
    if (handlingPop || !id) return;
    let idx = -1;
    for (let i = stack.length - 1; i >= 0; i--) {
      if (stack[i].id === id) {
        idx = i;
        break;
      }
    }
    if (idx === -1) return;
    stack.splice(idx);
    scheduleRewind();
  }

  function clearForNavigation() {
    if (rewindTimer) {
      clearTimeout(rewindTimer);
      rewindTimer = null;
    }
    stack.length = 0;
  }

  window.addEventListener("popstate", function (e) {
    if (rewindTimer) {
      clearTimeout(rewindTimer);
      rewindTimer = null;
    }
    const targetDepth = getStateDepth(e.state);
    if (stack.length > targetDepth) {
      handlingPop = true;
      try {
        while (stack.length > targetDepth) {
          const top = stack.pop();
          if (top && typeof top.onBack === "function") {
            try {
              top.onBack();
            } catch (err) {}
          }
        }
      } finally {
        handlingPop = false;
      }
    }
  });

  window.LuteMobileBackNav = { push, popManual, clearForNavigation };
})();
