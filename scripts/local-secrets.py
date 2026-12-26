"""Initialise secrets only on a fresh installation, without echoing them."""
import json, os, pathlib, secrets, sys
path = pathlib.Path(sys.argv[1])
if not path.exists():
    values = {k: secrets.token_urlsafe(32) for k in (
        "citizen","officer","test-citizen","test-officer","client","database","pgadmin","kcadmin")}
    fd = os.open(path, os.O_CREAT|os.O_EXCL|os.O_WRONLY, 0o600)
    with os.fdopen(fd, "w") as f:
        json.dump(values, f, indent=2)
