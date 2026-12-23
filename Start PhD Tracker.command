#!/bin/zsh
exec python3 -I -B "${0:A:h}/tools/serve.py" "$@"
