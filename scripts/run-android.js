const { existsSync } = require("fs");
const os = require("os");
const path = require("path");
const { spawn, spawnSync } = require("child_process");

const isWindows = process.platform === "win32";
const localAppData = process.env.LOCALAPPDATA || path.join(os.homedir(), "AppData", "Local");
const sdkCandidates = [
  process.env.ANDROID_HOME,
  process.env.ANDROID_SDK_ROOT,
  path.join(localAppData, "Android", "Sdk")
].filter(Boolean);

function unique(values) {
  return [...new Set(values)];
}

function resolveSdk() {
  for (const sdk of unique(sdkCandidates)) {
    if (existsSync(path.join(sdk, "platform-tools", isWindows ? "adb.exe" : "adb"))) {
      return sdk;
    }
  }

  throw new Error(
    "Android SDK not found. Install Android Studio or set ANDROID_HOME / ANDROID_SDK_ROOT."
  );
}

function withAndroidEnv(sdk) {
  const env = { ...process.env };
  const extraPaths = [
    path.join(sdk, "platform-tools"),
    path.join(sdk, "emulator"),
    path.join(sdk, "cmdline-tools", "latest", "bin")
  ];

  env.ANDROID_HOME = sdk;
  env.ANDROID_SDK_ROOT = sdk;
  env.PATH = [...extraPaths, env.PATH].filter(Boolean).join(path.delimiter);

  return env;
}

function tool(name) {
  return isWindows ? `${name}.exe` : name;
}

function commandForNpx() {
  return isWindows ? "npx.cmd" : "npx";
}

function run(adbOrCmd, args, env, options = {}) {
  return spawnSync(adbOrCmd, args, {
    env,
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
    ...options
  });
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function parseDeviceLines(output) {
  return output
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line && !line.startsWith("List of devices attached"))
    .map((line) => {
      const [serial, state] = line.split(/\s+/);
      return { serial, state };
    });
}

function getDevices(adbPath, env) {
  const result = run(adbPath, ["devices"], env);
  return parseDeviceLines(result.stdout || "");
}

function getReadyDevice(adbPath, env) {
  return getDevices(adbPath, env).find((device) => device.state === "device");
}

function listAvds(emulatorPath, env) {
  const result = run(emulatorPath, ["-list-avds"], env);
  return (result.stdout || "")
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
}

async function waitForBoot(adbPath, serial, env) {
  const deadline = Date.now() + 4 * 60 * 1000;

  while (Date.now() < deadline) {
    const devices = getDevices(adbPath, env);
    const current = devices.find((device) => device.serial === serial);

    if (current && current.state === "device") {
      const boot = run(adbPath, ["-s", serial, "shell", "getprop", "sys.boot_completed"], env);
      if ((boot.stdout || "").trim() === "1") {
        return;
      }
    }

    await sleep(5000);
  }

  throw new Error(`Android emulator ${serial} did not finish booting in time.`);
}

async function ensureDevice(adbPath, emulatorPath, env) {
  const ready = getReadyDevice(adbPath, env);
  if (ready) {
    return ready.serial;
  }

  const avds = listAvds(emulatorPath, env);
  if (avds.length === 0) {
    throw new Error("No Android emulator found. Create an AVD in Android Studio Device Manager.");
  }

  const chosenAvd = avds.find((name) => name.includes("API_35")) || avds[0];
  console.log(`Starting Android emulator: ${chosenAvd}`);

  const child = spawn(
    emulatorPath,
    ["-avd", chosenAvd, "-skip-adb-auth", "-no-boot-anim", "-no-snapshot-load"],
    {
      detached: true,
      env,
      stdio: "ignore"
    }
  );
  child.unref();

  const deadline = Date.now() + 90 * 1000;
  let serial = null;

  while (Date.now() < deadline) {
    const devices = getDevices(adbPath, env);
    const emulator = devices.find((device) => device.serial.startsWith("emulator-"));
    if (emulator) {
      serial = emulator.serial;
      break;
    }
    await sleep(3000);
  }

  if (!serial) {
    throw new Error("Emulator started but was not detected by adb.");
  }

  await waitForBoot(adbPath, serial, env);
  return serial;
}

async function main() {
  const sdk = resolveSdk();
  const env = withAndroidEnv(sdk);
  const adbPath = path.join(sdk, "platform-tools", tool("adb"));
  const emulatorPath = path.join(sdk, "emulator", tool("emulator"));

  const adbStart = run(adbPath, ["start-server"], env);
  if (adbStart.status !== 0) {
    throw new Error((adbStart.stderr || adbStart.stdout || "Failed to start adb.").trim());
  }

  await ensureDevice(adbPath, emulatorPath, env);

  const expoArgs = ["expo", "start", "--android", "--go", "--localhost"];
  const child = spawn(commandForNpx(), expoArgs, {
    env,
    stdio: "inherit"
  });

  child.on("exit", (code) => {
    process.exit(code ?? 0);
  });
}

main().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
