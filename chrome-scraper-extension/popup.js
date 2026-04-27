const lastRunEl = document.getElementById("lastRun");
const runNowBtn = document.getElementById("runNow");

async function refresh() {
  const data = await chrome.storage.local.get("lastRun");
  const lastRun = data.lastRun;

  if (!lastRun) {
    lastRunEl.textContent = "尚无执行记录。";
    return;
  }

  lastRunEl.textContent = JSON.stringify(lastRun, null, 2);
}

runNowBtn.addEventListener("click", async () => {
  runNowBtn.disabled = true;
  try {
    await chrome.runtime.sendMessage({ type: "runNow" });
  } finally {
    runNowBtn.disabled = false;
    refresh();
  }
});

refresh();
