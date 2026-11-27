#!/usr/bin/env python3
"""Create a new Android upload keystore locally using the JDK's keytool.

Run from a terminal on your own computer. No passwords are passed to this
script or saved by it: keytool prompts for them interactively.
"""
import argparse
import os
from pathlib import Path
import shutil
import subprocess
import sys


def find_keytool():
    java_home = os.environ.get("JAVA_HOME")
    if java_home:
        name = "keytool.exe" if os.name == "nt" else "keytool"
        candidate = Path(java_home) / "bin" / name
        if candidate.is_file():
            return str(candidate)
    return shutil.which("keytool")


def main(argv=None):
    parser = argparse.ArgumentParser(description="Create a new Android upload key locally.")
    commands = parser.add_subparsers(dest="command", required=True)
    create = commands.add_parser("create-key", help="Create a new upload keystore")
    create.add_argument("--directory", required=True, help="Private directory for the keystore")
    args = parser.parse_args(argv)
    print("Android upload key generator (new keys only)", flush=True)
    print("If this app already has a release signing key, use that key instead.", flush=True)
    print("Never upload the keystore or its password to a repository or share them in chat.", flush=True)
    destination = Path(args.directory).expanduser().absolute() / "chugc-upload-key.p12"
    print(f"Keystore location: {destination}", flush=True)
    print("Key alias: chugc-upload", flush=True)
    if destination.exists():
        print("ERROR: This keystore already exists. It will not be overwritten.", file=sys.stderr)
        return 1
    keytool = find_keytool()
    if not keytool:
        print("ERROR: keytool was not found. Install a Java JDK (17 or newer),", file=sys.stderr)
        print("then reopen the terminal and run this script again.", file=sys.stderr)
        return 1
    try:
        answer = input("Create a NEW key here? Type YES to continue: ").strip()
    except (EOFError, KeyboardInterrupt):
        print("\nCancelled.")
        return 1
    if answer != "YES":
        print("Cancelled. No key was created.")
        return 1
    try:
        destination.parent.mkdir(mode=0o700, parents=True, exist_ok=True)
        command = [
            keytool, "-genkeypair", "-v", "-keystore", str(destination),
            "-storetype", "PKCS12", "-alias", "chugc-upload", "-keyalg", "RSA",
            "-keysize", "4096", "-validity", "10000",
        ]
        print("\nAnswer the keytool prompts in this terminal. Choose a strong password.", flush=True)
        print("Password characters may not appear while you type.\n", flush=True)
        result = subprocess.run(command, check=False)
        if result.returncode != 0:
            print("Key creation did not complete. If a file was left behind, inspect it before retrying.", file=sys.stderr)
            return result.returncode if result.returncode > 0 else 1
        if not destination.is_file():
            print("ERROR: keytool did not create the expected keystore.", file=sys.stderr)
            return 1
        if os.name != "nt":
            destination.chmod(0o600)
        print(f"\nKeystore created: {destination}")
        print("Alias: chugc-upload")
        print("Back up this file securely and store its password separately in a password manager.")
        print("Do not share the keystore or password in chat or commit them to Git.")
        return 0
    except OSError as exc:
        print(f"ERROR: {exc}", file=sys.stderr)
        return 1
    except KeyboardInterrupt:
        print("\nCancelled. Check whether keytool left a partial file before retrying.", file=sys.stderr)
        return 1


if __name__ == "__main__":
    sys.exit(main())
