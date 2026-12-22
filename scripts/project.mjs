import { createHash } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { spawn, spawnSync } from "node:child_process";

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const backendDir = path.join(projectRoot, "backend");
const venvDir = path.join(backendDir, ".venv");
const requirementsFile = path.join(backendDir, "requirements.txt");
const dependencyMarker = path.join(venvDir, ".requirements.sha256");
const python =
  process.platform === "win32"
    ? path.join(venvDir, "Scripts", "python.exe")
    : path.join(venvDir, "bin", "python");

const dbPort = process.env.ELEARNING_DB_PORT?.trim() || "55432";
if (!/^\d+$/.test(dbPort)) {
  console.error(`ELEARNING_DB_PORT phải là số cổng hợp lệ (đang là "${dbPort}").`);
  process.exit(1);
}

const localDatabaseEnvironment = {
  DJANGO_SECRET_KEY: process.env.DJANGO_SECRET_KEY || "elearning-local-only-not-for-production",
  DJANGO_DEBUG: "true",
  DJANGO_ALLOWED_HOSTS: "127.0.0.1,localhost",
  DB_ENGINE: "postgresql",
  DB_NAME: "elearning_dev",
  DB_USER: "elearning_dev",
  DB_PASSWORD: "elearning_local_only",
  DB_HOST: "127.0.0.1",
  DB_PORT: dbPort,
  PYTHONUTF8: "1",
};

function run(command, args, options = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, {
      cwd: options.cwd ?? projectRoot,
      env: options.env ?? process.env,
      stdio: "inherit",
      shell: false,
    });
    child.once("error", reject);
    child.once("exit", (code) => resolve(code ?? 1));
  });
}

async function runChecked(command, args, options = {}) {
  const code = await run(command, args, options);
  if (code !== 0) {
    throw new Error(`Lệnh thất bại với mã ${code}: ${command} ${args.join(" ")}`);
  }
}

function requireDockerEngine() {
  const probe = spawnSync("docker", ["ps"], { encoding: "utf8" });
  if (probe.status !== 0) {
    throw new Error(
      "Docker Engine chưa chạy. Hãy mở Docker Desktop và đợi khởi động xong rồi chạy lại lệnh."
    );
  }
}

async function dockerCompose(args) {
  requireDockerEngine();
  await runChecked("docker", ["compose", ...args], {
    env: { ...process.env, ELEARNING_DB_PORT: dbPort },
  });
}

async function waitForPostgres(timeoutMs = 60000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    const probe = spawnSync(
      "docker",
      ["compose", "exec", "-T", "db", "pg_isready", "-U", "elearning_dev", "-d", "elearning_dev"],
      { cwd: projectRoot, encoding: "utf8" }
    );
    if (probe.status === 0) return;
    await new Promise((r) => setTimeout(r, 1500));
  }
  throw new Error("Quá thời gian chờ PostgreSQL khởi động.");
}

async function ensurePythonEnvironment() {
  if (!existsSync(python)) {
    const launcher = process.platform === "win32" ? "py" : "python3";
    const launcherArgs =
      process.platform === "win32" ? ["-3", "-m", "venv", venvDir] : ["-m", "venv", venvDir];
    console.log("Đang tạo môi trường ảo Python trong backend/.venv...");
    try {
      await runChecked(launcher, launcherArgs);
    } catch {
      throw new Error(
        "Không thể tạo backend/.venv. Hãy cài Python 3.12+ (Windows: lệnh `py`; Linux/macOS: `python3`)."
      );
    }
  }

  const version = spawnSync(
    python,
    ["-c", "import sys; print(f'{sys.version_info.major}.{sys.version_info.minor}')"],
    { encoding: "utf8" }
  );
  if (version.status !== 0) {
    throw new Error("Không đọc được phiên bản Python trong backend/.venv.");
  }
  const [major, minor] = version.stdout.trim().split(".").map(Number);
  if (major < 3 || (major === 3 && minor < 12)) {
    throw new Error(`backend/.venv đang dùng Python ${version.stdout.trim()}, yêu cầu >= 3.12.`);
  }

  const requirementsHash = createHash("sha256").update(readFileSync(requirementsFile)).digest("hex");
  const installedHash = existsSync(dependencyMarker)
    ? readFileSync(dependencyMarker, "utf8").trim()
    : "";
  if (requirementsHash !== installedHash) {
    console.log("Đang cài đặt thư viện Python từ backend/requirements.txt...");
    await runChecked(python, ["-m", "pip", "install", "-r", requirementsFile], {
      cwd: backendDir,
      env: { ...process.env, PYTHONUTF8: "1" },
    });
    writeFileSync(dependencyMarker, `${requirementsHash}\n`, "utf8");
  }
}

function djangoEnvironment() {
  return {
    ...process.env,
    ...localDatabaseEnvironment,
    ELEARNING_DB_PORT: dbPort,
  };
}

async function django(...args) {
  await runChecked(python, ["manage.py", ...args], {
    cwd: backendDir,
    env: djangoEnvironment(),
  });
}

async function main() {
  const [, , command, ...rest] = process.argv;

  switch (command) {
    case "db-start":
      await dockerCompose(["up", "-d", "db"]);
      await waitForPostgres();
      break;
    case "db-stop":
      await dockerCompose(["stop", "db"]);
      break;
    case "db-status":
      await dockerCompose(["ps"]);
      break;
    case "db-setup":
      await dockerCompose(["up", "-d", "db"]);
      await waitForPostgres();
      await ensurePythonEnvironment();
      await django("migrate");
      await django("seed_db", "--demo-data");
      break;
    case "db-migrate":
      await dockerCompose(["up", "-d", "db"]);
      await waitForPostgres();
      await ensurePythonEnvironment();
      await django("migrate");
      break;
    case "db-reset":
      await dockerCompose(["down", "-v"]);
      await dockerCompose(["up", "-d", "db"]);
      await waitForPostgres();
      await ensurePythonEnvironment();
      await django("migrate");
      await django("seed_db", "--demo-data");
      break;
    case "manage":
      await ensurePythonEnvironment();
      await django(...rest);
      break;
    case "runserver":
      await ensurePythonEnvironment();
      await django("runserver", ...(rest.length ? rest : ["127.0.0.1:8000"]));
      break;
    case "test-backend":
      await ensurePythonEnvironment();
      await django("test", ...rest);
      break;
    default:
      console.error(`Lệnh không hợp lệ: ${command || "(trống)"}`);
      process.exit(1);
  }
}

main().catch((err) => {
  console.error(err.message || err);
  process.exit(1);
});
