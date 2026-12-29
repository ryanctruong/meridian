from functools import lru_cache

import jwt
from fastapi import Depends, HTTPException
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

import config

bearer = HTTPBearer(auto_error=False)

@lru_cache
def signing_keys():
    if not config.CLERK_ISSUER_URL.startswith('https://'):
        raise HTTPException(503, 'Account verification is not configured.')
    # The trusted issuer comes from server configuration, never from the token.
    return jwt.PyJWKClient(f'{config.CLERK_ISSUER_URL}/.well-known/jwks.json', timeout=10)

def current_clerk_user(credentials: HTTPAuthorizationCredentials | None = Depends(bearer)) -> str:
    unauthorized = HTTPException(401, 'Please sign in again.', headers={'WWW-Authenticate': 'Bearer'})
    if credentials is None:
        raise unauthorized
    try:
        key = signing_keys().get_signing_key_from_jwt(credentials.credentials)
        claims = jwt.decode(
            credentials.credentials, key.key, algorithms=['RS256'],
            issuer=config.CLERK_ISSUER_URL,
            options={'require': ['exp', 'iat', 'nbf', 'iss', 'sub', 'sid'], 'verify_aud': False},
        )
    except jwt.PyJWKClientConnectionError:
        raise HTTPException(503, 'Account verification is temporarily unavailable.') from None
    except jwt.PyJWTError:
        raise unauthorized from None

    if (
        not isinstance(claims['sub'], str) or not claims['sub'].startswith('user_')
        or not isinstance(claims['sid'], str) or not claims['sid']
        or claims.get('azp') not in config.FRONTEND_ORIGINS
        or claims.get('sts') == 'pending'
    ):
        raise unauthorized
    return claims['sub']
