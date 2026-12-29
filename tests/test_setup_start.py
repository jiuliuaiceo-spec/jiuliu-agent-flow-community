"""Installer and archive checks. Test wheels contain fixtures only."""
import os
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest
from zipfile import ZipFile


DEPLOY = Path(__file__).resolve().parents[1] / "deploy"


class StarterTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        if not (DEPLOY / "assemble.py").is_file():
            raise unittest.SkipTest("run this test from the source checkout with deploy/")

    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.home = Path(tmp.name)
        self.out = self.home / "测试 工作台"
        for pkg in ("jiuliu_agent_flow", "jiuliu_knowledge"):
            with ZipFile(self.home / f"{pkg}-0.4.1-py3-none-any.whl", "w") as wheel:
                wheel.writestr(f"{pkg}/__init__.py", "")
                if pkg == "jiuliu_agent_flow":
                    wheel.writestr(f"{pkg}/studio/index.html", "test")
                    wheel.writestr(f"{pkg}/studio/__init__.py", "def main(): print('stub')")
        subprocess.run([sys.executable, "-I", "-B", DEPLOY / "assemble.py", self.home, self.out],
                       check=True, timeout=20)

    def launch(self, *args):
        return subprocess.run([sys.executable, "-I", "-B", "-X", "utf8", "launch.py", *args],
                              cwd=self.out, capture_output=True, encoding="utf8", timeout=20)

    def test_preflight_does_not_start_studio(self):
        (self.out / "先读我.txt").write_text("test", encoding="utf8")
        result = self.launch("--check")
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertIn("FTS5", result.stdout)
        self.assertFalse((self.out / "data").exists())
        self.assertEqual(self.launch("--no-browser").stdout.strip(), "stub")

    def test_detect_changed_app(self):
        (self.out / "app/jiuliu_agent_flow/studio/index.html").write_bytes(b"changed")
        self.assertIn("校验失败", self.launch().stderr)

    def test_detect_changed_wheel(self):
        next((self.out / "packages").glob("*.whl")).write_bytes(b"changed")
        self.assertIn("校验失败", self.launch("--check").stderr)

    def test_missing_manifest(self):
        (self.out / "app/studio-sha256.json").rename(self.out / "moved")
        self.assertIn("完整解压", self.launch("--check").stderr)

    def test_reject_data_file(self):
        (self.out / "data").write_bytes(b"unchanged")
        self.assertIn("数据目录不可写", self.launch().stderr)
        self.assertEqual((self.out / "data").read_bytes(), b"unchanged")

    @unittest.skipUnless(os.name == "nt", "Windows")
    def test_windows_launcher_preparation_and_cancellation(self):
        env = {**os.environ, "PATH": str(Path(sys.executable).parent)}
        cmd = [os.environ["COMSPEC"], "/d", "/c", "Start.cmd"]
        result = subprocess.run([*cmd, "--check"], cwd=self.out, env=env,
                                capture_output=True, timeout=20)
        self.assertIn(b"FTS5", result.stdout)
        self.assertEqual(result.returncode, 0, result.stderr)
        env["PATH"] = os.environ["SystemRoot"] + r"\System32"
        result = subprocess.run(cmd, cwd=self.out, env=env, input=b"1\r\nNO\r\n\r\n",
                                capture_output=True, timeout=20)
        self.assertNotEqual(result.returncode, 0)
        self.assertIn(b"SHA-256", result.stdout, result.stderr)
        self.assertFalse((self.out / "runtime").exists())
        self.assertFalse((self.out / "office").exists())
        self.assertFalse(list(self.out.glob(".jl-*")))

    @unittest.skipUnless(os.name == "nt", "Windows")
    def test_windows_hash_and_invalid_archive(self):
        # No PowerShell module import is required for the digest operation.
        script = r"""
$ErrorActionPreference='Stop'
. .\Prepare-Windows.ps1
function Get-FileHash { throw 'external module unavailable' }
$check=Get-LivingSha256 ([IO.Path]::Combine($pwd.Path, 'app\jiuliu_knowledge\__init__.py'))
if ($check -ne 'E3B0C44298FC1C149AFBF4C8996FB92427AE41E4649B934CA495991B7852B855') { exit 2 }
Assert-LivingDestination $pwd.Path Runtime
try {
    Install-LivingArchives $pwd.Path Runtime @{}
    exit 3
} catch {
    if ($_.Exception.Message -notlike '*SHA-256*') { throw }
}
exit 0
"""
        shell = Path(os.environ["SystemRoot"]) / "System32/WindowsPowerShell/v1.0/powershell.exe"
        result = subprocess.run([shell, "-NoProfile", "-Command", script],
                                cwd=self.out, capture_output=True, timeout=20)
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertFalse(list(self.out.glob(".jl-*")))
        self.assertFalse((self.out / "runtime").exists())
