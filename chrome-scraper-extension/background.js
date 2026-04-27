const DEFAULT_SETTINGS = {
  targetUrl: "https://example.com",
  cssSelector: "h1",
  scheduleMode: "everyMinute", // everyMinute | dailyAt
  dailyHour: 9,
  dailyMinute: 0,
  uploadUrl: "",
  uploadToken: "",
  timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC"
};

const ALARM_NAME = "scrape_alarm";

async function getSettings() {
  const data = await chrome.storage.sync.get("settings");
  return { ...DEFAULT_SETTINGS, ...(data.settings || {}) };
}

async function saveSettings(settings) {
  await chrome.storage.sync.set({ settings: { ...DEFAULT_SETTINGS, ...settings } });
}

async function createOrUpdateAlarm() {
  const settings = await getSettings();
  await chrome.alarms.clear(ALARM_NAME);

  if (settings.scheduleMode === "everyMinute") {
    await chrome.alarms.create(ALARM_NAME, { periodInMinutes: 1 });
    return;
  }

  const now = new Date();
  const next = new Date(now);
  next.setHours(Number(settings.dailyHour), Number(settings.dailyMinute), 0, 0);
  if (next <= now) {
    next.setDate(next.getDate() + 1);
  }

  await chrome.alarms.create(ALARM_NAME, {
    when: next.getTime(),
    periodInMinutes: 24 * 60
  });
}

function buildExtractionFunction(selector) {
  return (sel) => {
    const node = document.querySelector(sel);
    if (!node) {
      return { found: false, selector: sel, text: null, html: null };
    }

    return {
      found: true,
      selector: sel,
      text: node.textContent?.trim() || "",
      html: node.outerHTML
    };
  };
}

async function scrapeAndUpload() {
  const settings = await getSettings();

  if (!settings.uploadUrl) {
    console.warn("未配置 uploadUrl，跳过上传。");
    return;
  }

  const tab = await chrome.tabs.create({
    url: settings.targetUrl,
    active: false
  });

  try {
    await new Promise((resolve) => setTimeout(resolve, 4000));

    const [result] = await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      func: buildExtractionFunction(settings.cssSelector),
      args: [settings.cssSelector]
    });

    const payload = {
      source: "chrome-extension",
      targetUrl: settings.targetUrl,
      selector: settings.cssSelector,
      scheduleMode: settings.scheduleMode,
      extractedAt: new Date().toISOString(),
      timezone: settings.timezone,
      data: result?.result || null
    };

    const headers = {
      "Content-Type": "application/json"
    };

    if (settings.uploadToken) {
      headers.Authorization = `Bearer ${settings.uploadToken}`;
    }

    const response = await fetch(settings.uploadUrl, {
      method: "POST",
      headers,
      body: JSON.stringify(payload)
    });

    if (!response.ok) {
      const txt = await response.text();
      throw new Error(`上传失败: ${response.status} ${txt}`);
    }

    await chrome.storage.local.set({
      lastRun: {
        success: true,
        at: payload.extractedAt,
        summary: payload.data
      }
    });
  } catch (error) {
    await chrome.storage.local.set({
      lastRun: {
        success: false,
        at: new Date().toISOString(),
        error: String(error)
      }
    });
    console.error("抓取上传失败", error);
  } finally {
    if (tab?.id) {
      await chrome.tabs.remove(tab.id);
    }
  }
}

chrome.runtime.onInstalled.addListener(async () => {
  const settings = await getSettings();
  await saveSettings(settings);
  await createOrUpdateAlarm();
});

chrome.runtime.onStartup.addListener(createOrUpdateAlarm);

chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name === ALARM_NAME) {
    scrapeAndUpload();
  }
});

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message?.type === "runNow") {
    scrapeAndUpload().then(() => sendResponse({ ok: true }));
    return true;
  }

  if (message?.type === "saveSettings") {
    saveSettings(message.payload)
      .then(createOrUpdateAlarm)
      .then(() => sendResponse({ ok: true }))
      .catch((e) => sendResponse({ ok: false, error: String(e) }));
    return true;
  }

  if (message?.type === "getSettings") {
    getSettings().then((settings) => sendResponse({ ok: true, settings }));
    return true;
  }

  return false;
});
