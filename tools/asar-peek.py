"""Minimal Electron ASAR reader: list / extract / cat, stdlib only.

Usage:
  python asar-peek.py list  <archive> [prefix]
  python asar-peek.py cat   <archive> <path-in-archive>
  python asar-peek.py extract <archive> <outdir> [prefix]
"""
import json
import os
import struct
import sys


def read_header(path):
    with open(path, "rb") as fh:
        first = fh.read(8)
        if len(first) < 8:
            raise SystemExit("not an asar archive")
        # 8-byte size pickle: payload size (4) then the header-pickle byte size.
        # The header pickle itself is "payload size" + "string length" + JSON.
        block_size = struct.unpack("<I", first[4:8])[0]
        block = fh.read(block_size)
        json_len = struct.unpack("<I", block[4:8])[0]
        header = block[8 : 8 + json_len]
        base = 8 + block_size
        return json.loads(header.decode("utf-8")), base


def walk(node, prefix=""):
    for name, entry in (node.get("files") or {}).items():
        path = f"{prefix}{name}"
        if "files" in entry:
            yield from walk(entry, path + "/")
        else:
            yield path, entry


def main(argv):
    if len(argv) < 3:
        raise SystemExit(__doc__)
    cmd, archive = argv[1], argv[2]
    header, base = read_header(archive)
    if cmd == "list":
        needle = argv[3] if len(argv) > 3 else ""
        for path, entry in walk(header):
            if needle in path:
                print(f"{entry.get('size', 0):>10}  {path}")
        return
    if cmd == "cat":
        target = argv[3].lstrip("/")
        for path, entry in walk(header):
            if path == target:
                with open(archive, "rb") as fh:
                    fh.seek(base + int(entry.get("offset", 0)))
                    data = fh.read(int(entry.get("size", 0)))
                sys.stdout.buffer.write(data)
                return
        raise SystemExit(f"not found in archive: {target}")
    if cmd == "extract":
        outdir = argv[3]
        needle = argv[4] if len(argv) > 4 else ""
        with open(archive, "rb") as fh:
            for path, entry in walk(header):
                if needle not in path:
                    continue
                if entry.get("unpacked"):
                    continue
                dest = os.path.join(outdir, *path.split("/"))
                os.makedirs(os.path.dirname(dest), exist_ok=True)
                fh.seek(base + int(entry.get("offset", 0)))
                with open(dest, "wb") as out:
                    out.write(fh.read(int(entry.get("size", 0))))
                print(dest)
        return
    raise SystemExit(f"unknown command: {cmd}")


if __name__ == "__main__":
    main(sys.argv)
