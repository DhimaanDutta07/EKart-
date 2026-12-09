// ---- EKart frontend configuration -------------------------------------
// Change these if your backend runs elsewhere or expects different payloads.
window.CONFIG = {
  API_BASE: "https://e-kart-back-three.vercel.app",

  // Login: send JSON {email,password}. Set true if your route expects form data
  // (OAuth2PasswordRequestForm: username + password).
  loginAsForm: false,

  // Bulk create: send a raw array (null) or wrap it, e.g. "products" => {products:[...]}
  bulkWrapKey: null,

  // Payload builders — adjust field names here if your schemas differ.
  registerPayload: (f) => ({ Username: f.Username, email: f.email, password: f.password }),
  loginPayload:    (f) => ({ email: f.email, password: f.password }),
  productPayload:  (f) => ({
    product_name: f.product_name,
    product_quantity: Number(f.product_quantity),
    product_prize: Number(f.product_prize),
  }),
  createOrderPayload: (item) => ({ product_name: item.name, quantity: item.qty }),  // backend looks products up by NAME
  // cancel_order(id: int) is a bare int param => FastAPI reads it from the query string: POST /order/cancel_order?id=5
  // Set to false (and edit cancelOrderPayload) if your route actually takes a JSON body.
  cancelAsQuery: true,
  cancelOrderPayload: (orderId) => ({ id: orderId }),
};
