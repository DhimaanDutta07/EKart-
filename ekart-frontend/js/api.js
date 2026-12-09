// Thin wrapper around every backend route.

// ==============================
// AUTHENTICATION STORAGE
// ==============================

const Auth = {
    get() {
        try {
            return JSON.parse(localStorage.getItem("ekart_auth")) || null;
        } catch {
            return null;
        }
    },

    set(value) {
        localStorage.setItem("ekart_auth", JSON.stringify(value));
    },

    clear() {
        localStorage.removeItem("ekart_auth");
    },

    isLoggedIn() {
        return !!this.get()?.token;
    }
};


// ==============================
// ERROR HANDLING
// ==============================

function errorText(data, status) {
    if (!data) return `Request failed (${status})`;

    const d = data.detail ?? data.message ?? data;

    if (typeof d === "string") return d;

    if (Array.isArray(d)) {
        return d.map(e =>
            `${(e.loc || []).slice(1).join(".")}: ${e.msg}`
        ).join("; ");
    }

    return JSON.stringify(d);
}


// ==============================
// CENTRALIZED API REQUEST
// ==============================

async function request(method, path, { body, form, query } = {}) {

    const url = new URL(CONFIG.API_BASE + path);

    if (query) {
        Object.entries(query).forEach(([k, v]) =>
            url.searchParams.set(k, v)
        );
    }

    const headers = {};

    // Automatically retrieve stored JWT
    const auth = Auth.get();

    if (auth?.token) {
        headers.Authorization = `Bearer ${auth.token}`;
    }

    let payload;

    if (form) {
        payload = new URLSearchParams(form);
        headers["Content-Type"] = "application/x-www-form-urlencoded";
    }
    else if (body !== undefined) {
        payload = JSON.stringify(body);
        headers["Content-Type"] = "application/json";
    }

    let res;

    try {
        res = await fetch(url, {
            method,
            headers,
            body: payload
        });
    }
    catch {
        throw new Error(
            `Can't reach the server at ${CONFIG.API_BASE}. Is the backend running and is CORS enabled?`
        );
    }

    const text = await res.text();

    let data = null;

    try {
        data = text ? JSON.parse(text) : null;
    }
    catch {
        data = text;
    }

    if (!res.ok) {

        if (res.status === 401 && auth) {
            Auth.clear();

            window.dispatchEvent(new Event("auth-changed"));

            throw new Error("Your session expired. Please log in again.");
        }

        throw new Error(errorText(data, res.status));
    }

    return data;
}


// ==============================
// API ENDPOINTS
// ==============================

const API = {

    // --------------------------
    // AUTH
    // --------------------------

    register: (f) =>
        request("POST", "/user/register", {
            body: CONFIG.registerPayload(f)
        }),

    login: async (f) => {

        const data = CONFIG.loginAsForm
            ? await request("POST", "/user/login", {
                form: {
                    username: f.email,
                    password: f.password
                }
            })
            : await request("POST", "/user/login", {
                body: CONFIG.loginPayload(f)
            });

        // Save JWT automatically
        if (!data?.access_token) {
            throw new Error("Login succeeded but no access token was returned.");
        }

        Auth.set({
            token: data.access_token,
            token_type: data.token_type || "bearer"
        });

        window.dispatchEvent(new Event("auth-changed"));

        return data;
    },

    logout: () => {
        Auth.clear();
        window.dispatchEvent(new Event("auth-changed"));
    },

    makeAdmin: (email) =>
        request("POST", `/user/make_admin/${encodeURIComponent(email)}`),

    users: () =>
        request("GET", "/user/"),


    // --------------------------
    // PRODUCTS
    // --------------------------

    products: () =>
        request("GET", "/products/all"),

    product: (id) =>
        request("GET", `/products/${id}`),

    createProduct: (f) =>
        request("POST", "/products/create", {
            body: CONFIG.productPayload(f)
        }),

    updateProduct: (id, f) =>
        request("PUT", `/products/${id}`, {
            body: CONFIG.productPayload(f)
        }),

    deleteProduct: (id) =>
        request("DELETE", `/products/${id}`),

    bulkCreate: (list) =>
        request("POST", "/products/bulk-create", {
            body: CONFIG.bulkWrapKey
                ? { [CONFIG.bulkWrapKey]: list }
                : list
        }),


    // --------------------------
    // ORDERS
    // --------------------------

    createOrder: (item) =>
        request("POST", "/order/create_order", {
            body: CONFIG.createOrderPayload(item)
        }),

    // CHANGED: cancel_order(id:int) is read from the query string (?id=5) by default
    cancelOrder: (id) =>
        CONFIG.cancelAsQuery
            ? request("POST", "/order/cancel_order", { query: { id } })
            : request("POST", "/order/cancel_order", { body: CONFIG.cancelOrderPayload(id) }),

    orders: () =>
        request("GET", "/order/get_orders"),

    revenue: () =>
        request("GET", "/order/check_revenue")
};


// ==============================
// EXPORTS
// ==============================

window.API = API;
window.Auth = Auth;
