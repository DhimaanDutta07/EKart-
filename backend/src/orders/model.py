
from sqlalchemy import Integer, Column, ForeignKey
from sqlalchemy.orm import relationship
from src.database.database import Base


class OrdersModel(Base):
    __tablename__ = "orderproducts"

    id = Column(Integer, primary_key=True, index=True, unique=True)

    user_id = Column(Integer, ForeignKey("kartusers.id"), nullable=False)
    product_id = Column(Integer, ForeignKey("kartproducts.id"), nullable=False)

    quantity = Column(Integer, nullable=False)
    total_price = Column(Integer, nullable=False)

    users = relationship("UserModel", back_populates="orders")
    products = relationship("ProductModel", back_populates="orders")
