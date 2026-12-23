"""Check release inputs locally. Never print the text that caused a match."""

import hashlib
import ipaddress
import re
from pathlib import PurePosixPath


# A short list of indicators catches common accidental inclusions. Human review
# is still needed for names, photographs, example records and commit metadata.
INDICATORS = {
    "email address": r"[\w.+%-]+@[\w.-]+\.[a-z]{2,}",
    "personal folder": r"(?:/(?:Users|home)/|[a-z]:[\\/]+Users[\\/]+)[^/\\\s]+",
    "private key": r"-----BEGIN (?:[\w -]+ )?PRIVATE KEY-----",
    "access token": r"\b(?:gh[pousr]_[\w]{20,}|github_pat_[\w]{20,}|"
                    r"(?:AKIA|ASIA)[A-Z0-9]{16}|AIza[\w-]{35}|xox[baprs]-[\w-]{10,})\b",
    "embedded credential": r"""(?:password|(?:api|private)[_-]?key|(?:access|auth)[_-]?token|"""
                           r"""client[_-]?secret)["']?\s*[:=]\s*["'][^"'\n]+["']""",
    "URL with credentials": r"://[^/\s@]+:[^/\s@]+@",
    "saved tracker data": r'"version"\s*:\s*1\s*,\s*"name"\s*:\s*"[^"]*"\s*,\s*"projects"\s*:',
}
ADDRESS = re.compile(r"(?<![\w.])(?:[0-9]{1,3}\.){3}[0-9]{1,3}(?![\w.])"
                     r"|(?<![\w:])(?:[0-9a-f]{0,4}:){2,}[0-9a-f]{0,4}(?![\w:])", re.I)
SIGNING = re.compile(r"^\s*(?:DEVELOPMENT_TEAM|DevelopmentTeam|PROVISIONING_PROFILE\w*|"
                     r"CODE_SIGN_IDENTITY|storePassword|keyPassword|storeFile)\b", re.M)


def check_text(name, data):
    try:
        text = data.decode("utf-8")
    except UnicodeDecodeError:
        raise ValueError(f"Unreviewed binary file in {name}") from None
    if "\0" in text:
        raise ValueError(f"Unexpected binary data in {name}")
    for reason, pattern in INDICATORS.items():
        if re.search(pattern, text, flags=re.IGNORECASE):
            raise ValueError(f"Possible {reason} in {name}")
    for match in ADDRESS.finditer(text):
        try:
            address = ipaddress.ip_address(match.group())
        except ValueError:
            continue
        if not address.is_loopback:
            raise ValueError(f"Non-loopback IP address in {name}")
    if name.endswith((".pbxproj", ".gradle", ".xcconfig")) and SIGNING.search(text):
        raise ValueError(f"Check local signing settings in {name}")


def check_privacy(files):
    # Treat reviewed binary assets as immutable, including metadata and pixels.
    reviewed = {}
    for line in files["tools/reviewed-assets.sha256"].decode().splitlines():
        digest, name = line.split("  ", 1)
        if name in reviewed or PurePosixPath(name).suffix not in {".png", ".webp", ".jar"}:
            raise ValueError("Invalid entry in reviewed assets")
        reviewed[name] = digest
    for name, data in files.items():
        check_text("release path", name.encode())
        if PurePosixPath(name).suffix.lower() in {".png", ".webp", ".jar"}:
            if hashlib.sha256(data).hexdigest() != reviewed.pop(name, None):
                raise ValueError(f"Review the contents and metadata of {name} before release")
        else:
            check_text(name, data)
    if reviewed:
        raise ValueError("Reviewed assets missing from release")
