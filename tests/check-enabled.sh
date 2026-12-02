#!/usr/bin/env bash
# Render the fixtures and check that `enabled: false` removes all remember code.
set -euo pipefail

cd "$(dirname "$0")"
quarto render . >/dev/null

fail=0
if ! grep -q 'quarto-remember-config' _enabled-fixture.html; then
  echo "FAIL: the enabled page has no remember configuration." >&2
  fail=1
fi
for marker in 'quarto-remember-config' 'remember.js' 'remember.css'; do
  if grep -q "${marker}" _disabled-fixture.html; then
    echo "FAIL: the disabled page still has '${marker}'." >&2
    fail=1
  fi
done
if [ "${fail}" -eq 0 ]; then
  echo "OK: the enabled switch works."
fi
exit "${fail}"
