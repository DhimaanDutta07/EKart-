from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from src.database.database import get_db
from src.products.controllers import ProductFunctions
from src.products.schema import ProductSchema
from src.users.model import UserModel
from src.users.controllers import Dependencies

ProductRouter = APIRouter(prefix="/products", tags=["Products"])


@ProductRouter.post("/create")
def create_product(product: ProductSchema, db: Session = Depends(get_db), user:UserModel=Depends(Dependencies.is_authorized)):
    return ProductFunctions.create_product(product, db)


@ProductRouter.get("/all")
def get_products(db: Session = Depends(get_db)):
    return ProductFunctions.get_products(db)


@ProductRouter.get("/{id}")
def get_product(id: int, db: Session = Depends(get_db)):
    return ProductFunctions.get_product(id, db)


@ProductRouter.put("/{id}")
def update_product(id: int, product: ProductSchema, db: Session = Depends(get_db),user:UserModel=Depends(Dependencies.is_authorized)):
    return ProductFunctions.update_product(id, product, db)


@ProductRouter.delete("/{id}")
def delete_product(id: int, db: Session = Depends(get_db),user:UserModel=Depends(Dependencies.is_authorized)):
    return ProductFunctions.delete_product(id, db)

@ProductRouter.post("/bulk-create")
def bulk_create(
    products: list[ProductSchema],
    db: Session = Depends(get_db),
    user: UserModel = Depends(Dependencies.is_authorized)
):
    return ProductFunctions.create_bulk_products(products, db)