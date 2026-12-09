// Product pictures for EKart (js/product-images.js)
// Pictures live in the images/ folder as images/<product-name>.svg  (e.g. images/air-fryer.svg),
// so they always load and need no internet.
//  - To use your own photo for a product, add it to LOCAL_IMAGES (name must match product_name).
//  - Products with no picture show images/_default.svg.

const LOCAL_IMAGES = {
  // "Laptop": "images/laptop.jpg",
};

const slugify = (n) => String(n).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

function productImageUrl(p) {
  const name = String(p.product_name || "").trim();
  return LOCAL_IMAGES[name] || `images/${slugify(name)}.svg`;
}

document.head.insertAdjacentHTML("beforeend",
  `<style>.tile{position:relative;overflow:hidden}.tile img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}</style>`);
