const browserSelect = document.getElementById("browserSelect");
const saveBtn = document.getElementById("saveBtn");

// Load stored settings
chrome.storage.local.get({browserCmd: "google-chrome"}, prefs => {
    browserSelect.value = prefs.browserCmd;
});

// Save settings
saveBtn.addEventListener("click", () => {
    const selectedBrowser = browserSelect.value;
    chrome.storage.local.set({
        browserCmd: selectedBrowser,
        iconName: selectedBrowser
    }, () => {
        alert("Settings saved!");
    });
});
