# EKart frontend

Plain HTML/CSS/JS single-page app (no build step) covering every EKart backend route.

Logged out: only Log in / Create account are reachable (default page = login). Logged in: login/register redirect to the shop, and every API call sends `Authorization: Bearer <token>`. A 401 clears the session and returns to login.

## Run
1. Start your backend: `uvicorn main:app --reload` (http://localhost:8000)
2. Serve this folder (don't open index.html via file://):
   `python3 -m http.server 5500`  →  open http://localhost:5500
3. Allow the frontend origin in FastAPI (CORS):

```python
from fastapi.middleware.cors import CORSMiddleware
app.add_middleware(CORSMiddleware,
    allow_origins=["http://localhost:5500", "http://127.0.0.1:5500"],
    allow_credentials=True, allow_methods=["*"], allow_headers=["*"])
```

## Route coverage
| Screen | Routes |
|---|---|
| Create account / Log in | POST /user/register, POST /user/login |
| Shop, product page | GET /products/all, GET /products/{id} |
| Cart → Place order | POST /order/create_order (one call per cart line) |
| My orders, cancel | GET /order/get_orders, POST /order/cancel_order |
| Admin → Products | POST /products/create, PUT & DELETE /products/{id}, POST /products/bulk-create |
| Admin → Users | GET /user/, POST /user/make_admin/{email} |
| Admin → Revenue | GET /order/check_revenue |

## Sample products
Admin → Products → Bulk import → "Load sample catalogue" → Import. (Data lives in js/seed-products.js.)

## If your request bodies differ
Everything the frontend sends is built in `js/config.js` (register, login, product, create/cancel order,
bulk wrapper, form-vs-JSON login). Edit field names there; no other file needs to change.
The first admin must be created from your backend or DB, since only admins can use /user/make_admin.

## Backend contract this frontend follows
| Call | Sent |
|---|---|
| POST /user/register | JSON `{Username, email, password}` |
| POST /user/login | JSON `{email, password}` → `{access_token}`; saved and sent as `Authorization: Bearer` |
| POST /order/create_order | JSON `{product_name, quantity}` (backend finds the product by name) |
| POST /order/cancel_order | `?id=<order id>` (bare `id:int` = query param). Set `cancelAsQuery:false` in config.js for a JSON body |
| Admin detection | right after login the app calls GET /user/ — 200 means admin, 403 means normal user |
| Orders page | admin: GET /order/get_orders (all orders). Normal user: orders placed from this browser, because the backend has no per-user orders route |

## Product pictures
Images are bundled in images/<product-name>.svg (no internet needed). Add your own photo per product via LOCAL_IMAGES in js/product-images.js. Unknown products use images/_default.svg.
