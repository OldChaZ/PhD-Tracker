"""Build source and browser ZIPs without collecting other files from the workspace."""
import argparse
import hashlib
import io
import os
import posixpath
import re
import subprocess
import sys
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo

sys.dont_write_bytecode = True
from check_privacy import check_privacy
from serve import FILES, ROOT

LAUNCHER = "Start PhD Tracker.command"
COMMON = set(FILES) | {LAUNCHER, "tools/serve.py", "PRIVACY.md", "LICENSE"}
EXECUTABLES = {LAUNCHER, "android/gradlew"}
OUTPUT = ROOT / "dist"


def require(condition, message):
    if not condition:
        raise ValueError(message)


def contents(name):
    path = ROOT / name
    require(path.resolve() == path and path.is_file(), f"Missing or linked file: {name}")
    return path.read_bytes()


def source_files():
    paths = contents("tools/source-files.txt").decode().splitlines()
    require(len(paths) == len(set(paths)), "Duplicate source paths")
    require(COMMON.issubset(paths), "Missing browser assets in the source list")
    result = {}
    for name in paths:
        path = Path(name)
        require(name and not path.is_absolute() and ".." not in path.parts
                and "\\" not in name and ":" not in name and name == path.as_posix(),
                "Invalid source path")
        require(not re.search(
            r"(^|/)(\.git/|\.env|\.DS_Store|\.Rhistory|\.idea/|\.vscode/|Mobile Builds/|dist/|"
            r"xcuserdata/|DerivedData/|\.gradle/|build/|Backups/|GoogleService-Info\.plist|"
            r"(local|signing|keystore|gradle)\.properties|secrets?\.)|"
            r"\.(apk|aab|ipa|jks|p12|pfx|p8|keystore|pem|key|cer|mobileprovision|"
            r"provisionprofile|ics|zip|bak|log|db|sqlite.*|xcuserstate)$",
            name, flags=re.IGNORECASE), "Private or generated file in source list")
        if name.lower().endswith(".json"):
            require(name.startswith("ios/PhDTracker/Assets.xcassets/") and name.endswith("/Contents.json"),
                    "Unexpected JSON file in source list")
        result[name] = contents(name)
    check_privacy(result)
    return result


def check_links(files):
    for name, data in files.items():
        if not name.endswith(".md"):
            continue
        links = re.findall(r'\]\(([^)]+)\)|<img src="([^"]+)"', data.decode())
        for markdown, image in links:
            target = (markdown or image).split("#")[0]
            if not target or target.startswith(("https://", "http://")):
                continue
            relative = posixpath.normpath(posixpath.join(posixpath.dirname(name), target))
            require(relative in files or any(p.startswith(relative + "/") for p in files),
                    f"Broken link in {name}: {target}")


def archive(label, files):
    # Fixed timestamps and permissions avoid copying user names or filesystem metadata.
    out = io.BytesIO()
    with ZipFile(out, "w") as package:
        for name, data in sorted(files.items()):
            info = ZipInfo(f"{label}/{name}")
            info.create_system = 3
            info.external_attr = (0o100755 if name in EXECUTABLES else 0o100644) << 16
            package.writestr(info, data, compress_type=ZIP_DEFLATED)
    with ZipFile(out) as package:
        require(package.testzip() is None, f"Failed archive verification: {label}")
        require(not package.comment and len(package.namelist()) == len(files), "Unexpected archive data")
        for entry, (name, data) in zip(package.infolist(), sorted(files.items())):
            require(entry.filename == f"{label}/{name}" and not entry.extra and not entry.comment
                    and entry.date_time == (1980, 1, 1, 0, 0, 0) and package.read(entry) == data,
                    "Archive contains unexpected files or metadata")
    return out.getvalue()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true", help="Validate without writing to dist/")
    parser.add_argument("--check-tracked", action="store_true",
                        help="Require a clean Git checkout containing only the release sources")
    args = parser.parse_args()
    source = source_files()
    if args.check_tracked:
        tracked = subprocess.check_output(["git", "ls-files", "-z"], cwd=ROOT)
        require(sorted(tracked.decode().split("\0")[:-1]) == sorted(source),
                "Git and the source list contain different files")
        require(not subprocess.check_output(["git", "status", "--porcelain"], cwd=ROOT),
                "Review pending Git changes before release")
    version = re.search(r"versionName '(\d+\.\d+\.\d+)'", source["android/app/build.gradle"].decode())[1]
    require(source["LICENSE"].strip() in source["index.html"], "In-app license differs from LICENSE")
    require(version.encode() in source["WEB.md"], "Update the web guide version")
    require(version.encode() in source["CHANGELOG.md"], "Update the changelog")
    web = {name: source[name] for name in COMMON}
    web["README.md"] = source["WEB.md"]
    packages = {}
    for kind, files in (("source", source), ("web", web)):
        check_links(files)
        label = f"PhD-Tracker-{version}-{kind}"
        packages[label + ".zip"] = archive(label, files)
        print(f"Checked {label} ({len(files)} files)")
    if args.check:
        return
    require(not OUTPUT.is_symlink(), "Output folder must not be a symbolic link")
    OUTPUT.mkdir(exist_ok=True)
    checksums = ""
    for name, data in packages.items():
        checksums += f"{hashlib.sha256(data).hexdigest()}  {name}\n"
    packages["SHA256SUMS"] = checksums.encode()
    for name, data in packages.items():
        # Replace the finished artifact only after all package checks pass.
        temporary = OUTPUT / (name + ".tmp")
        with temporary.open("xb") as handle:
            handle.write(data)
        os.replace(temporary, OUTPUT / name)
    print(checksums, end="")


if __name__ == "__main__":
    main()
