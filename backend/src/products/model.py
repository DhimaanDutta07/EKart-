from sqlalchemy import Integer,Column,String,VARCHAR
from src.database.database import Base
from sqlalchemy.orm import relationship

class ProductModel(Base):
    __tablename__="kartproducts"

    id=Column(Integer,primary_key=True,index=True,unique=True)
    product_name=Column(VARCHAR(30),unique=True)
    product_quantity=Column(Integer)
    product_prize=Column(Integer)

    orders = relationship("OrdersModel", back_populates="products")
