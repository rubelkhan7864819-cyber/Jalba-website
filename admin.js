const $ = (id) => document.getElementById(id);
let adminToken = sessionStorage.getItem("hamza_admin_token") || "";
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
async function api(url, options={}) {
  const headers = {"Content-Type":"application/json", ...(options.headers||{}), "x-admin-token":adminToken};
  const res = await fetch(url,{...options,headers});
  const data = await res.json().catch(()=>({}));
  if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
  return data;
}
function status(id,msg){$(id).textContent=msg;}
async function loadProducts(){
  const res=await fetch("/api/products"); const products=await res.json();
  $("productSelect").innerHTML=products.map(p=>`<option value="${p.id}">${esc(p.name)} — ${p.stock} unused keys</option>`).join("") || '<option value="">No products yet</option>';
}
async function loadOrders(){
  const orders=await api("/api/admin/orders");
  $("ordersBody").innerHTML=orders.map(o=>`<tr><td>${esc(o.id)}</td><td>${esc(o.product)}</td><td>₹${(o.amount_paise/100).toFixed(2)}</td><td>${esc(o.status)}</td><td>${esc(o.created_at)}</td></tr>`).join("") || '<tr><td colspan="5">No orders yet.</td></tr>';
}
async function connect(){
  try { await api("/api/admin/orders"); sessionStorage.setItem("hamza_admin_token",adminToken); status("loginStatus","Connected. Admin access verified."); await loadProducts(); await loadOrders(); }
  catch(e){adminToken="";sessionStorage.removeItem("hamza_admin_token");status("loginStatus",e.message);}
}
$("loginForm").addEventListener("submit",async e=>{e.preventDefault();adminToken=$("token").value.trim();await connect();});
$("productForm").addEventListener("submit",async e=>{
  e.preventDefault(); try{
    await api("/api/admin/products",{method:"POST",body:JSON.stringify({name:$("productName").value.trim(),priceRupees:Number($("productPrice").value),description:$("productDescription").value.trim()})});
    status("productStatus","Product added."); $("productForm").reset(); await loadProducts();
  }catch(err){status("productStatus",err.message);}
});
$("keysForm").addEventListener("submit",async e=>{
  e.preventDefault(); try{
    const keys=$("keysInput").value.split(/\r?\n/).map(x=>x.trim()).filter(Boolean);
    if(!keys.length) throw new Error("Paste at least one key.");
    await api("/api/admin/licenses",{method:"POST",body:JSON.stringify({productId:Number($("productSelect").value),keys})});
    status("keysStatus",`${keys.length} key(s) saved.`); $("keysInput").value=""; await loadProducts();
  }catch(err){status("keysStatus",err.message);}
});
$("refreshOrders").addEventListener("click",()=>loadOrders().catch(e=>status("loginStatus",e.message)));
$("logout").addEventListener("click",()=>{adminToken="";sessionStorage.removeItem("hamza_admin_token");$("token").value="";status("loginStatus","Logged out. Re-enter your admin token to continue.");});
if(adminToken){$("token").value=adminToken;connect();}
