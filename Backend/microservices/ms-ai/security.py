from settings import ISSUER as issuer, AUDIENCE, JWKS_URL

import jwt
from fastapi import Depends, HTTPException
from fastapi.security import OAuth2AuthorizationCodeBearer

keys = jwt.PyJWKClient(JWKS_URL, timeout=4)


login = OAuth2AuthorizationCodeBearer(
    authorizationUrl=issuer + "/protocol/openid-connect/auth",
    tokenUrl=issuer + "/protocol/openid-connect/token",
    scopes={"openid": "TravelGuard"}, auto_error=False)


def authenticate(auth: str = Depends(login)):
    if not auth:
        raise HTTPException(401, "Bearer token required")
    try:
        key = keys.get_signing_key_from_jwt(auth)
        claims = jwt.decode(auth, key.key, algorithms=["RS256"], issuer=issuer,
                            audience=AUDIENCE, options={"require": ["exp", "sub"]})
    except jwt.PyJWKClientConnectionError:
        raise HTTPException(503, "Keycloak unavailable")
    except jwt.PyJWTError:
        raise HTTPException(401, "Invalid token")
    roles = claims.get("realm_access", {}).get("roles", [])
    if not {"CLIENT", "AGENT", "GESTIONNAIRE", "ADMIN"}.intersection(roles):
        raise HTTPException(403, "TravelGuard role required")
    return roles


def staff(roles=Depends(authenticate)):
    if not {"AGENT", "GESTIONNAIRE", "ADMIN"}.intersection(roles):
        raise HTTPException(403, "Staff role required")
