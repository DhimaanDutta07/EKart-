
"""add user and product foreign keys to orderproducts

Revision ID: c5d95c16169f
Revises: cab91553ea0b
Create Date: 2026-12-09 05:32:56.912135
"""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'c5d95c16169f'
down_revision: Union[str, Sequence[str], None] = 'cab91553ea0b'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Add columns
    op.add_column(
        'orderproducts',
        sa.Column('user_id', sa.Integer(), nullable=True)
    )

    op.add_column(
        'orderproducts',
        sa.Column('product_id', sa.Integer(), nullable=True)
    )

    # Create foreign key constraints
    op.create_foreign_key(
        'fk_orderproducts_user_id',
        'orderproducts',
        'kartusers',
        ['user_id'],
        ['id'],
        ondelete='CASCADE'
    )

    op.create_foreign_key(
        'fk_orderproducts_product_id',
        'orderproducts',
        'kartproducts',
        ['product_id'],
        ['id']
    )


def downgrade() -> None:
    # Drop foreign key constraints
    op.drop_constraint(
        'fk_orderproducts_product_id',
        'orderproducts',
        type_='foreignkey'
    )

    op.drop_constraint(
        'fk_orderproducts_user_id',
        'orderproducts',
        type_='foreignkey'
    )

    # Drop columns
    op.drop_column('orderproducts', 'product_id')
    op.drop_column('orderproducts', 'user_id')
