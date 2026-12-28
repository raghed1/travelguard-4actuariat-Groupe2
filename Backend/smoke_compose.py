"""Read-only checks for the local TravelGuard stack after compose up --wait."""
import json
from urllib.request import urlopen


def check(url, key, expected):
    try:
        with urlopen(url, timeout=8) as response:
            body = response.read()
        if key is None:
            valid = expected in body
        else:
            value = json.loads(body)[key]
            valid = bool(value) if expected is None else value == expected
        if not valid:
            raise ValueError(f"unexpected response for {key or 'Angular'}")
    except (OSError, ValueError, KeyError, TypeError) as error:
        print("FAIL", url, error)
        return False
    print("OK", url)
    return True


if __name__ == "__main__":
    app = "http://localhost:4200"
    realm = "http://localhost:8180/realms/travelguard"
    checks = [
        (app + "/", None, b"<app-root"),
        (app + "/tableau-de-bord", None, b"<app-root"),
        (realm + "/.well-known/openid-configuration", "issuer", realm),
        (app + "/actuator/health", "status", "UP"),
        (app + "/api/indemnisation/config-check", "service", "ms-indemnisation"),
        (app + "/api/ai/openapi.json", "paths", None),
    ]
    for service in ("voyage", "assurance", "indemnisation", "reclamation"):
        checks.append((f"{app}/api/{service}/v3/api-docs", "paths", None))
    passed = sum(check(*item) for item in checks)
    print(f"{passed}/{len(checks)} passed")
    raise SystemExit(int(passed != len(checks)))
