from sqlalchemy.orm import Session
from src.products.model import ProductModel
from fastapi import HTTPException


class ProductFunctions:

    def create_product(product, db: Session):
        new_product = ProductModel(
            product_name=product.product_name,
            product_quantity=product.product_quantity,
            product_prize=product.product_prize
        )

        db.add(new_product)
        db.commit()
        db.refresh(new_product)

        return new_product

    def get_products(db: Session):
        return db.query(ProductModel).all()

  
    def get_product(id: int, db: Session):
        product = db.query(ProductModel).filter(
            ProductModel.id == id
        ).first()

        if not product:
            raise HTTPException(404, detail="Product not found")

        return product


    def update_product(id: int, product, db: Session):
        existing_product = db.query(ProductModel).filter(
            ProductModel.id == id
        ).first()

        if not existing_product:
            raise HTTPException(404, detail="Product not found")

        existing_product.product_name = product.product_name
        existing_product.product_quantity = product.product_quantity
        existing_product.product_prize = product.product_prize

        db.commit()
        db.refresh(existing_product)

        return existing_product


    def delete_product(id: int, db: Session):
        product = db.query(ProductModel).filter(
            ProductModel.id == id
        ).first()

        if not product:
            raise HTTPException(404, detail="Product not found")

        db.delete(product)
        db.commit()

        return {"message": "Product deleted successfully"}
    

    def create_bulk_products(products: list, db: Session):
        new_products = [
        ProductModel(
            product_name=product.product_name,
            product_quantity=product.product_quantity,
            product_prize=product.product_prize
        )
        
        for product in products]
        
        
        db.add_all(new_products)
        db.commit()
        return new_products