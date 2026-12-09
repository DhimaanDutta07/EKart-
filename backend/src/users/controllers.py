from sqlalchemy.orm import Session
from src.users.model import UserModel
from src.misc.security import OAUth2Bearer,hasher,decoder,create_access_token
from fastapi import HTTPException,Request,Depends
from src.database.database import get_db
SECRET_KEY="DD"
ALGORITHM="HS256"
import jwt


class UserFunctions():
    def Register(user,db:Session):

        hashed_pw=hasher(user.password)
        new_user=UserModel(Username=user.Username,
                           email=user.email,
                           password=hashed_pw)
        
        db.add(new_user)
        db.commit()
        db.refresh(new_user)
        return "user registered:",user
    

    def Login(user,db:Session):
        existing_user=db.query(UserModel).filter(UserModel.email==user.email).first()

        if not existing_user:
            raise HTTPException(401,detail="user does not exist")
        
        if not decoder(user.password,existing_user.password):
            raise HTTPException(401,detail="incorrect password")
        
        token= create_access_token({"email":existing_user.email})


        return {
        "access_token": token,
        "token_type": "bearer",
        "message": "Login successful"
    }


class Dependencies():
    def is_authenticated(token:str=Depends(OAUth2Bearer),db:Session=Depends(get_db)):
        if not token:
            raise HTTPException(401,detail="Unauthorized")
        
        try:
            payload=jwt.decode(token,SECRET_KEY,algorithms=[ALGORITHM])
            
        except jwt.ExpiredSignatureError:
            raise HTTPException(401,detail="Session Timed Out")
        
        except jwt.InvalidTokenError as e:
            print("ACTUAL JWT ERROR:", repr(e))
            raise HTTPException(401, detail="Invalid Token")
        
        email=payload.get("email")

        user=db.query(UserModel).filter(UserModel.email==email).first()

        if not user:
            raise HTTPException(401,detail="User does not exist")
        
        return user
    
    
    def is_authorized(user: UserModel = Depends(is_authenticated)):
        if user.role != "admin":
            raise HTTPException(403, detail="Admin Access Required")
        
        return user
        

class AdminFunctions():

    def get_users(db:Session):
        users=db.query(UserModel).all()
        return users
    
    def make_admin(email:str,db:Session):
        user=db.query(UserModel).filter(UserModel.email==email).first()
        if not user:
             raise HTTPException(401,detail="User Does Not Exist")
        
        user.role="admin"
        db.commit()
        return user,"set to admin"
    


    



            
            

        
