from pwdlib import PasswordHash
import jwt
from datetime import datetime, timedelta, timezone
from fastapi.security import OAuth2PasswordBearer
EXPIRE_TIME=30
SECRET_KEY="DD"
ALGORITHM="HS256"


Password_hasher=PasswordHash.recommended()

def hasher(password:str):
    return Password_hasher.hash(password)

def decoder(new_password:str,old_password:str):
    return Password_hasher.verify(new_password,old_password)


def create_access_token(data:dict):
    to_encode=data.copy()
    time=datetime.now(timezone.utc) + timedelta(minutes=EXPIRE_TIME)

    to_encode.update({"exp":time})
    token= jwt.encode(to_encode,
                      SECRET_KEY,
                      ALGORITHM)
    
    return token

OAUth2Bearer= OAuth2PasswordBearer(
        tokenUrl="/user/login"
)