"""Tests for the local-only Android signing utility (no real keys are made)."""
import importlib.util
import io
from pathlib import Path
import tempfile
import unittest
from unittest import mock

SCRIPT = Path(__file__).resolve().parents[1] / "scripts" / "android_signing.py"
spec = importlib.util.spec_from_file_location("android_signing", SCRIPT)
signing = importlib.util.module_from_spec(spec)
spec.loader.exec_module(signing)


class SigningTest(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.directory = Path(self.temp.name) / "chugc-android-signing"
        self.args = ["create-key", "--directory", str(self.directory)]

    @mock.patch.object(signing, "find_keytool", return_value="keytool")
    @mock.patch("builtins.input", return_value="YES")
    def test_create_key_passes_no_password_and_refuses_overwrite(self, _input, _tool):
        calls = []

        def fake_run(command, check):
            calls.append(command)
            target = Path(command[command.index("-keystore") + 1])
            target.write_bytes(b"fake keystore for test")
            return mock.Mock(returncode=0)

        with mock.patch.object(signing.subprocess, "run", side_effect=fake_run), mock.patch("sys.stdout", new_callable=io.StringIO):
            self.assertEqual(signing.main(self.args), 0)
            target = self.directory / "chugc-upload-key.p12"
            self.assertTrue(target.is_file())
            self.assertIn("-storetype", calls[0])
            self.assertIn("PKCS12", calls[0])
            self.assertIn("chugc-upload", calls[0])
            self.assertNotIn("-storepass", calls[0])
            self.assertNotIn("-keypass", calls[0])
            with mock.patch("sys.stderr", new_callable=io.StringIO):
                self.assertNotEqual(signing.main(self.args), 0)
            self.assertEqual(len(calls), 1)
            self.assertEqual(target.read_bytes(), b"fake keystore for test")

    @mock.patch.object(signing, "find_keytool", return_value="keytool")
    @mock.patch("builtins.input", return_value="no")
    def test_cancel_creates_nothing(self, _input, _tool):
        with mock.patch.object(signing.subprocess, "run") as run, mock.patch("sys.stdout", new_callable=io.StringIO):
            self.assertNotEqual(signing.main(self.args), 0)
            run.assert_not_called()
            self.assertFalse(self.directory.exists())

    @mock.patch.object(signing, "find_keytool", return_value=None)
    def test_missing_jdk_creates_nothing(self, _tool):
        with mock.patch("sys.stdout", new_callable=io.StringIO), mock.patch("sys.stderr", new_callable=io.StringIO):
            self.assertNotEqual(signing.main(self.args), 0)
            self.assertFalse(self.directory.exists())

    def test_directory_is_required(self):
        with mock.patch("sys.stderr", new_callable=io.StringIO):
            with self.assertRaises(SystemExit):
                signing.main(["create-key"])


if __name__ == "__main__":
    unittest.main()
