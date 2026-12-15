const grid = document.getElementById("productsGrid");
const toast = document.getElementById("toast");
document.getElementById("year").textContent = new Date().getFullYear();

function message(text) {
  toast.textContent = text;
  toast.classList.add("show");
  setTimeout(() => toast.classList.remove("show"), 3800);
}
function money(paise) {
  return new Intl.NumberFormat("en-IN", {style:"currency", currency:"INR", maximumFractionDigits:0}).format(paise / 100);
}
async function loadProducts() {
  try {
    const response = await fetch("/api/products");
    const products = await response.json();
    if (!response.ok) throw new Error("Could not load products.");
    if (!products.length) { grid.innerHTML = '<div class="loading">No products are available right now.</div>'; return; }
    grid.innerHTML = products.map(p => `
      <article class="product-card">
        <div class="card-mark">✦</div>
        <h3>${escapeHtml(p.name)}</h3>
        <p>${escapeHtml(p.description)}</p>
        <div class="price-row"><span class="price">${money(p.price_paise)}</span><span class="stock">${p.stock} IN STOCK</span></div>
        <button class="buy-btn" ${p.stock < 1 ? "disabled" : ""} onclick="buy(${p.id})">${p.stock < 1 ? "Out of stock" : "Buy license →"}</button>
      </article>`).join("");
  } catch (e) { grid.innerHTML = '<div class="loading">Store is starting up. Refresh in a moment.</div>'; }
}
function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
}
async function buy(productId) {
  try {
    const response = await fetch("/api/create-order", {
      method:"POST", headers:{"Content-Type":"application/json"},
      body:JSON.stringify({productId})
    });
    const order = await response.json();
    if (!response.ok) throw new Error(order.error || "Could not start checkout.");
    if (!window.Razorpay) throw new Error("Payment checkout could not load. Please refresh.");
    const checkout = new Razorpay({
      key:order.keyId, amount:order.amount, currency:order.currency,
      name:"HAMZA KEY STORE", description:order.name,
      order_id:order.razorpayOrderId,
      theme:{color:"#e63750"},
      handler: async function (result) {
        const verifyResponse = await fetch("/api/verify-payment", {
          method:"POST", headers:{"Content-Type":"application/json"},
          body:JSON.stringify({...result, localOrderId:order.localOrderId})
        });
        const verified = await verifyResponse.json();
        if (!verifyResponse.ok) { message(verified.error || "Payment verification pending. Contact support."); return; }
        alert("Payment successful!\\nYour license key: " + verified.licenseKey + "\\nOrder ID: " + verified.orderId + "\\nSave this key safely.");
        loadProducts();
      }
    });
    checkout.on("payment.failed", () => message("Payment was not completed. You can try again."));
    checkout.open();
  } catch (e) { message(e.message); }
}
loadProducts();

\nconst copyUpiButton = document.getElementById("copyUpi");
if (copyUpiButton) {
  copyUpiButton.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText("rubelmomin95@ibl");
      message("UPI ID copied.");
    } catch {
      message("UPI ID: rubelmomin95@ibl");
    }
  });
}
