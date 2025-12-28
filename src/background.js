// Helper to get preferences as a promise with fallback to Chrome
function getPrefs() {
    return new Promise(resolve => {
        if (chrome && chrome.storage && chrome.storage.local) {
            chrome.storage.local.get(
                { browserCmd: "google-chrome", iconName: "google-chrome" },
                resolve
            );
        } else {
            resolve({ browserCmd: "google-chrome", iconName: "google-chrome" });
        }
    });
}

chrome.action.onClicked.addListener(async () => {
    const win = await chrome.windows.getCurrent({ populate: true });
    if (!win || !win.tabs) return;

    const tabs = win.tabs.filter(t => t.url && t.url.startsWith("http"));
    if (!tabs.length) return;

    // Detect platform
    const platformInfo = await chrome.runtime.getPlatformInfo();
    let os = platformInfo.os;
    if (os === "cros") os = "linux";

    // Load user-configured browser command and icon
    const prefs = await getPrefs();
    const browserCmd = prefs.browserCmd || "google-chrome";
    const iconName = prefs.iconName || "google-chrome";

    // Filename
    const ts = new Date().toISOString().replace(/[:.]/g, "-");
    const title = (win.title || "").replace(/[\/\\?%*:|"<>]/g, "").trim();
    const baseName = title ? `tabs_${title}_${ts}` : `tabs_${ts}`;

    let filename = "";
    if (os === "linux") filename = `${baseName}.desktop`;
    else if (os === "win") filename = `${baseName}.bat`;
    else filename = `${baseName}.desktop`; // fallback

    // Prepare content
    const urls = tabs.map(t => t.url);
    let content = "";

    if (os === "linux") {
        content = `[Desktop Entry]
        Type=Application
        Name=Restore Tabs${title ? " — " + title : ""}
        Comment=Restore saved browser tabs
        Exec=/bin/bash -c '${urls
            .map((u, i) =>
            i === 0
            ? `${browserCmd} "${u}" --new-window`
            : `${browserCmd} --new-tab "${u}"`
            )
            .join(" && ")}'
            Terminal=false
            Icon=${iconName}
            Categories=Utility;`;
    } else if (os === "win") {
        content = ["@echo off", urls.map(u => `start "" "${u}"`).join("\r\n")].join(
            "\r\n"
        );
    } else {
        content = urls.join("\n"); // fallback
    }

    // Set MIME type to prevent Chrome forcing .txt
    let mimeType = "text/plain";
    if (os === "linux") mimeType = "application/x-desktop";
    else if (os === "win") mimeType = "application/x-msdownload";

    const url = `data:${mimeType};charset=utf-8,` + encodeURIComponent(content);

    chrome.downloads.download({
        url,
        filename,
        saveAs: true
    });
});
