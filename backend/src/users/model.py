from sqlalchemy import Integer,Column,String,VARCHAR
from src.database.database import Base
from sqlalchemy.orm import relationship

class UserModel(Base):
    __tablename__="kartusers"

    id=Column(Integer,primary_key=True,index=True,unique=True)
    Username=Column(VARCHAR(30),unique=True)
    email=Column(String(100),unique=True)
    password=Column(VARCHAR(100))
    role=Column(String,default="user")

    orders = relationship("OrdersModel", back_populates="users")



