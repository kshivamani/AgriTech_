import { useCallback, useEffect, useMemo, useState } from "react";
import { ArrowRight, Check, Minus, Plus, Search, ShoppingBag, ShoppingBasket, SlidersHorizontal, Sprout, Tag, Trash2, X } from "lucide-react";
import { api, money } from "../api";
import { useApp } from "../App";
import Modal from "../components/Modal";

const emptyProduct = { name: "", category: "Vegetables", description: "", price: "", quantity: "", unit: "kg", deal: "", image: "" };
const categories = ["All", "Vegetables", "Fruits", "Grains", "Dairy", "Herbs", "Other"];
const fallbackImages = {
  Vegetables: "photo-1540420773420-3366772f4999",
  Fruits: "photo-1610832958506-aa56368176cf",
  Grains: "photo-1574323347407-f5e1ad6d020b",
  Dairy: "photo-1550583724-b2692b85b150",
  Herbs: "photo-1466692476868-aef1dfb1e735",
  Other: "photo-1472396961693-142e6e269027"
};
const picture = (product) => product.image || `https://images.unsplash.com/${fallbackImages[product.category] || fallbackImages.Other}?auto=format&fit=crop&w=700&q=80`;

function ProductForm({ initial, onSave, onClose, busy }) {
  const [values, setValues] = useState(initial || emptyProduct);
  const update = (event) => setValues({ ...values, [event.target.name]: event.target.type === "number" ? event.target.value : event.target.value });
  return (
    <Modal title={initial?._id ? "Edit product" : "List a new product"} description="Tell your community what you're growing." onClose={onClose}>
      <form className="stack-form" onSubmit={(event) => { event.preventDefault(); onSave(values); }}>
        <label>Product name<input name="name" value={values.name} onChange={update} placeholder="e.g. Heirloom tomatoes" required maxLength={120} /></label>
        <div className="form-grid-two">
          <label>Category<select name="category" value={values.category} onChange={update}>{categories.slice(1).map((category) => <option key={category}>{category}</option>)}</select></label>
          <label>Unit<select name="unit" value={values.unit} onChange={update}>{["kg", "lb", "bunch", "dozen", "bag", "crate"].map((unit) => <option key={unit}>{unit}</option>)}</select></label>
        </div>
        <div className="form-grid-two">
          <label>Price per unit<input name="price" type="number" step="0.01" min="0" value={values.price} onChange={update} placeholder="0.00" required /></label>
          <label>Available quantity<input name="quantity" type="number" min="0" value={values.quantity} onChange={update} placeholder="0" required /></label>
        </div>
        <label>Special deal <span className="optional">OPTIONAL</span><input name="deal" value={values.deal} onChange={update} placeholder="e.g. 10% off when you buy 5+" maxLength={100} /></label>
        <label>Description<textarea name="description" rows="3" value={values.description} onChange={update} placeholder="How was it grown? What makes it special?" maxLength={1000} /></label>
        <label>Photo URL <span className="optional">OPTIONAL</span><input name="image" type="url" value={values.image} onChange={update} placeholder="https://..." /></label>
        <div className="modal-actions"><button type="button" className="button button-quiet" onClick={onClose}>Cancel</button><button type="submit" className="button button-primary" disabled={busy}>{busy ? "Saving..." : initial?._id ? "Save changes" : "Publish product"} <ArrowRight size={15} /></button></div>
      </form>
    </Modal>
  );
}

export default function Marketplace() {
  const { user, cart, setCart, notify } = useApp();
  const [products, setProducts] = useState([]);
  const [mine, setMine] = useState([]);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [showMine, setShowMine] = useState(false);
  const [editing, setEditing] = useState(null);
  const [cartOpen, setCartOpen] = useState(false);
  const [checkout, setCheckout] = useState(false);
  const [address, setAddress] = useState(user.location || "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setError("");
    try {
      const query = new URLSearchParams();
      if (search.trim()) query.set("search", search.trim());
      if (category !== "All") query.set("category", category);
      const queryString = query.toString();
      const [items, own] = await Promise.all([
        api(`/products${queryString ? `?${queryString}` : ""}`),
        user.role === "farmer" || user.role === "admin" ? api("/products/mine") : Promise.resolve([])
      ]);
      setProducts(items);
      setMine(own);
    } catch (requestError) {
      setError(requestError.message);
    }
  }, [category, search, user.role]);

  useEffect(() => { load(); }, [load]);
  const list = showMine ? mine : products;
  const cartTotal = useMemo(() => cart.reduce((sum, item) => sum + item.price * item.quantity, 0), [cart]);

  const saveProduct = async (values) => {
    setBusy(true);
    try {
      await api(`/products${values._id ? `/${values._id}` : ""}`, {
        method: values._id ? "PATCH" : "POST",
        body: JSON.stringify({ ...values, price: Number(values.price), quantity: Number(values.quantity) })
      });
      notify(values._id ? "Product updated." : "Your product is now listed.");
      setEditing(null);
      await load();
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  };
  const removeProduct = async (product) => {
    if (!window.confirm(`Remove ${product.name} from the marketplace?`)) return;
    try {
      await api(`/products/${product._id}`, { method: "DELETE" });
      notify("Product removed.");
      await load();
    } catch (requestError) { setError(requestError.message); }
  };
  const addToCart = (product) => {
    const found = cart.find((item) => item._id === product._id);
    if ((found?.quantity || 0) >= product.quantity) return notify("You've added all available stock to your cart.");
    setCart(found
      ? cart.map((item) => item._id === product._id ? { ...item, quantity: item.quantity + 1 } : item)
      : [...cart, { _id: product._id, name: product.name, price: product.price, unit: product.unit, image: picture(product), farmer: product.farmer?.farmName || product.farmer?.name || "Local farm", quantity: 1, available: product.quantity }]);
    notify(`${product.name} added to your basket.`);
  };
  const changeCart = (id, delta) => setCart(cart.map((item) => item._id === id ? { ...item, quantity: item.quantity + delta } : item).filter((item) => item.quantity > 0 && item.quantity <= item.available));
  const placeOrder = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      await api("/orders", { method: "POST", body: JSON.stringify({ items: cart.map((item) => ({ product: item._id, quantity: item.quantity })), deliveryAddress: address }) });
      setCart([]);
      setCheckout(false);
      setCartOpen(false);
      notify("Order placed. Your local farmers will take it from here.");
    } catch (requestError) { setError(requestError.message); }
    finally { setBusy(false); }
  };

  return (
    <div className="market-page">
      <section className="market-hero">
        <div className="market-hero-copy"><div className="eyebrow"><span /> FRESH FROM OUR COMMUNITY</div><h1>Good food.<br /><em>Good people.</em></h1><p>Meet the growers behind your food. Every basket is a little vote for a better food system.</p><div className="hero-people"><div className="people-stack"><span>JM</span><span>AK</span><span>RL</span><span>+</span></div><small>Growing together, one harvest at a time</small></div></div>
        <div className="market-hero-art"><div className="hero-sun" /><div className="hero-field field-back" /><div className="hero-field field-front" /><div className="hero-produce produce-one">🥬</div><div className="hero-produce produce-two">🍅</div><div className="hero-produce produce-three">🥕</div><div className="hero-art-caption"><Sprout size={16} /><span>Seasonal, local, and full of life</span></div></div>
      </section>
      <div className="market-title-row"><div><span className="panel-kicker">THE MARKET</span><h2>Explore the harvest <span className="title-spark">✳</span></h2><p>Good things, grown by good people near you.</p></div>
        <div className="market-actions">
          {(user.role === "farmer" || user.role === "admin") && <button className="button button-primary" onClick={() => setEditing({})}><Plus size={16} /> List a product</button>}
          {user.role === "customer" && <button className="button button-outline cart-button" onClick={() => setCartOpen(true)}><ShoppingBag size={16} /> Basket <span className="cart-count">{cart.reduce((sum, item) => sum + item.quantity, 0)}</span></button>}
        </div>
      </div>
      <div className="market-tools">
        <label className="market-search"><Search size={17} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search fresh produce, farms..." /><kbd>↵</kbd></label>
        <div className="category-row"><SlidersHorizontal size={16} /><span>Browse:</span>{categories.map((item) => <button key={item} className={`category-chip ${category === item ? "category-selected" : ""}`} onClick={() => setCategory(item)}>{item}</button>)}
          {(user.role === "farmer" || user.role === "admin") && <button className={`category-chip my-products-chip ${showMine ? "category-selected" : ""}`} onClick={() => setShowMine(!showMine)}>{showMine ? "All listings" : "My listings"}{mine.length > 0 && <span>{mine.length}</span>}</button>}
        </div>
      </div>
      {error && <div className="inline-notice error-notice"><span>{error}</span><button aria-label="Dismiss error" onClick={() => setError("")}><X size={15} /></button></div>}
      {list.length === 0 ? <div className="empty-state"><div className="empty-icon"><ShoppingBasket size={24} /></div><strong>{showMine ? "Your market stall is ready" : "No harvest found just yet"}</strong><p>{showMine ? "Add your first product and let your community find it." : "Try another search or check back when the next harvest comes in."}</p>{showMine && <button className="button button-primary" onClick={() => setEditing({})}><Plus size={16} /> List a product</button>}</div> :
        <div className="product-grid">{list.map((product, index) => <article className="product-card" key={product._id}>
          <div className="product-image-wrap"><img src={picture(product)} alt={product.name} onError={(event) => { event.currentTarget.src = `https://images.unsplash.com/${fallbackImages.Other}?auto=format&fit=crop&w=700&q=80`; }} />
            <span className="product-category">{product.category}</span>{product.deal && <span className="deal-flag"><Tag size={12} /> {product.deal}</span>}
            {(user.role === "farmer" || user.role === "admin") && <div className="product-manage"><button title="Edit product" aria-label={`Edit ${product.name}`} onClick={() => setEditing(product)}><span>✎</span></button><button title="Remove product" aria-label={`Remove ${product.name}`} onClick={() => removeProduct(product)}><X size={14} /></button></div>}
          </div>
          <div className="product-card-body"><div className="product-card-top"><div><h3>{product.name}</h3><span className="product-farm"><Sprout size={13} /> {product.farmer?.farmName || product.farmer?.name || "Community farm"}</span></div><span className="stock-status"><i /> {product.quantity} {product.unit} left</span></div>
            <p className="product-description">{product.description || `Freshly harvested ${product.category.toLowerCase()}, grown with care.`}</p>
            <div className="product-card-bottom"><div><strong>{money(product.price)}</strong><small> / {product.unit}</small></div>{user.role === "customer" ? <button className="add-basket-btn" aria-label={`Add ${product.name} to basket`} onClick={() => addToCart(product)}><Plus size={18} /></button> : <span className="local-badge"><Check size={12} /> Local</span>}</div>
          </div>
        </article>)}</div>}
      <div className="market-footnote"><Sprout size={15} /> Buying local puts more back into the hands that grow our food. <span>Thanks for being here.</span></div>
      {editing && <ProductForm initial={editing._id ? editing : null} onSave={saveProduct} onClose={() => setEditing(null)} busy={busy} />}
      {cartOpen && <Modal title={checkout ? "Delivery details" : "Your basket"} description={checkout ? "Where should your farm-fresh goods find you?" : `${cart.reduce((sum, item) => sum + item.quantity, 0)} good things in your basket.`} onClose={() => { setCartOpen(false); setCheckout(false); }} wide>
        {!checkout ? <div className="basket-content">{cart.length === 0 ? <div className="empty-basket"><ShoppingBag size={26} /><strong>Your basket is waiting to be filled.</strong><p>Head back to the market and find your favorites.</p><button className="button button-primary" onClick={() => setCartOpen(false)}>Explore the harvest</button></div> : <>
          <div className="basket-lines">{cart.map((item) => <div className="basket-line" key={item._id}><img src={item.image} alt="" /><div className="basket-item-info"><strong>{item.name}</strong><small>{item.farmer}</small><span>{money(item.price)} / {item.unit}</span></div><div className="quantity-control"><button aria-label={`Remove one ${item.name}`} onClick={() => changeCart(item._id, -1)}><Minus size={13} /></button><strong>{item.quantity}</strong><button aria-label={`Add one ${item.name}`} onClick={() => changeCart(item._id, 1)} disabled={item.quantity >= item.available}><Plus size={13} /></button></div><strong className="basket-line-total">{money(item.price * item.quantity)}</strong><button className="remove-cart-item" aria-label={`Remove ${item.name}`} onClick={() => setCart(cart.filter((row) => row._id !== item._id))}><Trash2 size={15} /></button></div>)}</div>
          <div className="basket-summary"><div><span>Subtotal</span><strong>{money(cartTotal)}</strong></div><small>Delivery arrangements are confirmed by your growers.</small><button className="button button-primary" onClick={() => setCheckout(true)}>Continue to delivery <ArrowRight size={16} /></button></div>
        </>}</div> : <form className="stack-form checkout-form" onSubmit={placeOrder}><label>Delivery address<textarea rows="3" value={address} onChange={(event) => setAddress(event.target.value)} placeholder="Street address, city, and any delivery notes" required maxLength={300} /></label><div className="checkout-total"><span>{cart.reduce((sum, item) => sum + item.quantity, 0)} items · Order total</span><strong>{money(cartTotal)}</strong></div>{error && <div className="form-error">{error}</div>}<div className="modal-actions"><button type="button" className="button button-quiet" onClick={() => setCheckout(false)}>Back to basket</button><button className="button button-primary" type="submit" disabled={busy}>{busy ? "Placing order..." : "Place order"} <ArrowRight size={15} /></button></div></form>}
      </Modal>}
    </div>
  );
}
