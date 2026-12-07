const DRIVE_FILE_NAME = "diary-data.json";
const DRIVE_DISCOVERY = "https://www.googleapis.com/discovery/v1/apis/drive/v3/rest";
const DRIVE_SCOPES = "https://www.googleapis.com/auth/drive.file";

let driveTokenClient = null;
let driveGapiReady = false;
let driveGisReady = false;
let driveSyncInFlight = false;

function driveStatus(msg) {
  const el = document.getElementById("drive-sync-status");
  if (el) el.textContent = msg || "";
}

function getDriveCreds() {
  const settings = typeof loadSettings === "function" ? loadSettings() : {};
  return {
    clientId: (settings.googleClientId || "").trim(),
    apiKey: (settings.googleApiKey || "").trim(),
    fileId: (settings.driveFileId || "").trim(),
  };
}

function onGapiLoaded() {
  gapi.load("client", async () => {
    driveGapiReady = true;
    await maybeInitDriveClient();
  });
}

function onGisLoaded() {
  driveGisReady = true;
  maybeInitDriveClient();
}

async function maybeInitDriveClient() {
  const { clientId, apiKey } = getDriveCreds();
  if (!driveGapiReady || !driveGisReady || !clientId || !apiKey) return;

  try {
    await gapi.client.init({
      apiKey,
      discoveryDocs: [DRIVE_DISCOVERY],
    });
    driveTokenClient = google.accounts.oauth2.initTokenClient({
      client_id: clientId,
      scope: DRIVE_SCOPES,
      callback: () => {},
    });
  } catch (err) {
    console.error(err);
    driveStatus("Drive setup failed — check Client ID / API key");
  }
}

function ensureDriveToken() {
  return new Promise(async (resolve, reject) => {
    const { clientId, apiKey } = getDriveCreds();
    if (!clientId || !apiKey) {
      reject(new Error("Add Google Client ID and API key in Settings first"));
      return;
    }
    if (!driveGapiReady || !driveGisReady) {
      reject(new Error("Google libraries still loading — try again"));
      return;
    }

    await maybeInitDriveClient();
    if (!driveTokenClient) {
      reject(new Error("Could not start Google sign-in"));
      return;
    }

    const existing = gapi.client.getToken();
    if (existing?.access_token) {
      resolve(existing);
      return;
    }

    driveTokenClient.callback = (resp) => {
      if (resp.error) reject(new Error(resp.error));
      else resolve(resp);
    };
    driveTokenClient.requestAccessToken({ prompt: "consent" });
  });
}

async function findDriveFileId() {
  const res = await gapi.client.drive.files.list({
    q: `name='${DRIVE_FILE_NAME}' and trashed=false`,
    spaces: "drive",
    fields: "files(id, name, modifiedTime)",
    pageSize: 10,
  });
  const files = res.result.files || [];
  return files[0]?.id || null;
}

async function readDriveEntries(fileId) {
  const res = await gapi.client.drive.files.get({
    fileId,
    alt: "media",
  });
  const data = typeof res.body === "string" ? JSON.parse(res.body || "{}") : res.result;
  if (data && typeof data === "object" && data.entries) return data.entries;
  if (data && typeof data === "object") return data;
  return {};
}

function mergeEntries(localEntries, remoteEntries) {
  const merged = { ...remoteEntries };
  Object.keys(localEntries).forEach((key) => {
    const local = localEntries[key];
    const remote = remoteEntries[key];
    if (!remote) {
      merged[key] = local;
      return;
    }
    const localTime = Date.parse(local.updatedAt || 0) || 0;
    const remoteTime = Date.parse(remote.updatedAt || 0) || 0;
    merged[key] = localTime >= remoteTime ? local : remote;
  });
  return merged;
}

async function writeDriveEntries(fileId, entries) {
  const payload = JSON.stringify(
    {
      version: 1,
      updatedAt: new Date().toISOString(),
      entries,
    },
    null,
    2
  );

  if (fileId) {
    await gapi.client.request({
      path: `/upload/drive/v3/files/${fileId}`,
      method: "PATCH",
      params: { uploadType: "media" },
      body: payload,
    });
    return fileId;
  }

  const created = await gapi.client.request({
    path: "/upload/drive/v3/files",
    method: "POST",
    params: { uploadType: "multipart" },
    headers: { "Content-Type": "multipart/related; boundary=foo_bar_baz" },
    body:
      "--foo_bar_baz\r\n" +
      "Content-Type: application/json; charset=UTF-8\r\n\r\n" +
      JSON.stringify({ name: DRIVE_FILE_NAME, mimeType: "application/json" }) +
      "\r\n--foo_bar_baz\r\n" +
      "Content-Type: application/json\r\n\r\n" +
      payload +
      "\r\n--foo_bar_baz--",
  });
  return created.result.id;
}

async function syncToDrive() {
  if (driveSyncInFlight) return;
  driveSyncInFlight = true;
  const btn = document.getElementById("drive-sync-btn");
  if (btn) btn.disabled = true;

  try {
    driveStatus("Connecting to Google…");
    await ensureDriveToken();

    driveStatus("Syncing…");
    let fileId = getDriveCreds().fileId || (await findDriveFileId());
    let remoteEntries = {};
    if (fileId) {
      try {
        remoteEntries = await readDriveEntries(fileId);
      } catch (err) {
        console.warn("Could not read existing Drive file, creating fresh merge", err);
        fileId = null;
        remoteEntries = {};
      }
    }

    const localEntries = loadEntries();
    const merged = mergeEntries(localEntries, remoteEntries);
    saveEntries(merged);

    const newId = await writeDriveEntries(fileId, merged);
    updateSetting({ driveFileId: newId });

    renderGrid();
    if (selectedKey) openDay(selectedKey);
    if (typeof summaryView !== "undefined" && summaryView && !summaryView.hidden) {
      renderSummary();
    }

    const count = Object.keys(merged).length;
    driveStatus(`Synced ${count} day${count === 1 ? "" : "s"} with Google Drive`);
  } catch (err) {
    console.error(err);
    driveStatus(err.message || "Sync failed");
    if (String(err.message || "").includes("Settings")) {
      if (typeof openSettings === "function") openSettings();
    }
  } finally {
    driveSyncInFlight = false;
    if (btn) btn.disabled = false;
  }
}

window.onGapiLoaded = onGapiLoaded;
window.onGisLoaded = onGisLoaded;
window.syncToDrive = syncToDrive;
