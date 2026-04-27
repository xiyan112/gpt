const fields = {
  targetUrl: document.getElementById("targetUrl"),
  cssSelector: document.getElementById("cssSelector"),
  scheduleMode: document.getElementById("scheduleMode"),
  dailyHour: document.getElementById("dailyHour"),
  dailyMinute: document.getElementById("dailyMinute"),
  uploadUrl: document.getElementById("uploadUrl"),
  uploadToken: document.getElementById("uploadToken"),
  timezone: document.getElementById("timezone")
};

const statusEl = document.getElementById("status");
const saveBtn = document.getElementById("save");

function setStatus(text, ok = true) {
  statusEl.textContent = text;
  statusEl.style.color = ok ? "green" : "red";
}

async function loadSettings() {
  const res = await chrome.runtime.sendMessage({ type: "getSettings" });
  const settings = res.settings;
  Object.entries(fields).forEach(([key, el]) => {
    if (!el) return;
    el.value = settings[key] ?? "";
  });
}

saveBtn.addEventListener("click", async () => {
  const payload = {
    targetUrl: fields.targetUrl.value.trim(),
    cssSelector: fields.cssSelector.value.trim(),
    scheduleMode: fields.scheduleMode.value,
    dailyHour: Number(fields.dailyHour.value || 0),
    dailyMinute: Number(fields.dailyMinute.value || 0),
    uploadUrl: fields.uploadUrl.value.trim(),
    uploadToken: fields.uploadToken.value.trim(),
    timezone: fields.timezone.value.trim() || "UTC"
  };

  if (!payload.targetUrl || !payload.cssSelector || !payload.uploadUrl) {
    setStatus("targetUrl / cssSelector / uploadUrl 不能为空", false);
    return;
  }

  const res = await chrome.runtime.sendMessage({
    type: "saveSettings",
    payload
  });

  if (res.ok) {
    setStatus("保存成功，调度已更新。", true);
  } else {
    setStatus(`保存失败: ${res.error || "unknown"}`, false);
  }
});

loadSettings();
