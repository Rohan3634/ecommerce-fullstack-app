import React, { useState, useEffect } from 'react';
import axios from 'axios';
import './App.css';

const API_URL = 'http://localhost:5000/api';

function App() {
  // Navigation & UI View Controls
  const [view, setView] = useState('catalog'); // 'catalog', 'login', 'register', 'cart', 'orders', 'admin'
  
  // App States
  const [products, setProducts] = useState([]);
  const [cart, setCart] = useState([]);
  const [orders, setOrders] = useState([]);
  const [adminOrders, setAdminOrders] = useState([]);
  
  // Auth States
  const [token, setToken] = useState(localStorage.getItem('token') || '');
  const [role, setRole] = useState(localStorage.getItem('role') || '');
  const [userForm, setUserForm] = useState({ name: '', email: '', password: '', role: 'user' });

  // Admin New Product Form State
  const [productForm, setProductForm] = useState({ title: '', description: '', price: '', stock: '', imageUrl: '' });

  // Global Axios Token Config Helper
  const getAuthHeader = () => ({ headers: { Authorization: `Bearer ${token}` } });

  // Fetch initial catalog products
  const fetchProducts = async () => {
    try {
      const res = await axios.get(`${API_URL}/products`);
      setProducts(res.data);
    } catch (err) { alert("Failed to fetch products"); }
  };

  useEffect(() => {
    fetchProducts();
  }, []);

  // Fetch User Orders
  const fetchUserOrders = async () => {
    try {
      const res = await axios.get(`${API_URL}/orders/user`, getAuthHeader());
      setOrders(res.data);
    } catch (err) { alert("Failed to fetch orders"); }
  };

  // Fetch Admin Master Tracking View
  const fetchAdminOrders = async () => {
    try {
      const res = await axios.get(`${API_URL}/orders/admin`, getAuthHeader());
      setAdminOrders(res.data);
    } catch (err) { alert("Failed to fetch admin dashboard orders"); }
  };

  useEffect(() => {
    if (token && role === 'admin' && view === 'admin') fetchAdminOrders();
    if (token && view === 'orders') fetchUserOrders();
  }, [view, token]);

  // Handle Authentication
  const handleAuthSubmit = async (type) => {
    try {
      if (type === 'register') {
        await axios.post(`${API_URL}/auth/register`, userForm);
        alert("Registration complete! Please log in.");
        setView('login');
      } else {
        const res = await axios.post(`${API_URL}/auth/login`, { email: userForm.email, password: userForm.password });
        localStorage.setItem('token', res.data.token);
        localStorage.setItem('role', res.data.role);
        setToken(res.data.token);
        setRole(res.data.role);
        alert(`Welcome back, ${res.data.name}!`);
        setView('catalog');
      }
    } catch (err) { alert(err.response?.data?.message || "Auth Action Failed"); }
  };

  const handleLogout = () => {
    localStorage.clear();
    setToken('');
    setRole('');
    setCart([]);
    setView('catalog');
  };

  // Cart Functions
  const addToCart = (product) => {
    const exist = cart.find(item => item._id === product._id);
    if (exist) {
      setCart(cart.map(item => item._id === product._id ? { ...exist, qty: exist.qty + 1 } : item));
    } else {
      setCart([...cart, { ...product, qty: 1 }]);
    }
    alert(`${product.title} added to cart!`);
  };

  const checkout = async () => {
    if (!token) return setView('login');
    const orderItems = cart.map(item => ({ productId: item._id, quantity: item.qty }));
    const totalAmount = cart.reduce((acc, c) => acc + (c.price * c.qty), 0);

    try {
      await axios.post(`${API_URL}/orders`, { items: orderItems, totalAmount }, getAuthHeader());
      alert("Order placed successfully!");
      setCart([]);
      setView('orders');
    } catch (err) { alert("Checkout failed"); }
  };

  // Admin Actions
  const handleCreateProduct = async (e) => {
    e.preventDefault();
    try {
      await axios.post(`${API_URL}/products`, productForm, getAuthHeader());
      alert("Product created successfully!");
      setProductForm({ title: '', description: '', price: '', stock: '', imageUrl: '' });
      fetchProducts();
    } catch (err) { alert("Failed to add product"); }
  };

  const updateOrderStatus = async (orderId, status) => {
    try {
      await axios.put(`${API_URL}/orders/${orderId}`, { status }, getAuthHeader());
      alert("Order status updated!");
      fetchAdminOrders();
    } catch (err) { alert("Failed to update status"); }
  };

  return (
    <div>
      <nav>
        <strong style={{cursor: 'pointer'}} onClick={() => setView('catalog')}>⚡ DevStore</strong>
        <div>
          <button onClick={() => setView('catalog')}>Catalog</button>
          <button onClick={() => setView('cart')}>Cart ({cart.reduce((a,c)=>a+c.qty, 0)})</button>
          {token && <button onClick={() => setView('orders')}>My Orders</button>}
          {token && role === 'admin' && <button onClick={() => setView('admin')} style={{color:'#ffc107'}}>Admin Panel</button>}
          {token ? (
            <button onClick={handleLogout} style={{background:'#dc3545', padding:'5px 10px', borderRadius:'4px'}}>Logout</button>
          ) : (
            <button onClick={() => setView('login')}>Login</button>
          )}
        </div>
      </nav>

      <div className="container">
        {/* --- VIEW: CATALOG --- */}
        {view === 'catalog' && (
          <div>
            <h2>Product Catalog</h2>
            <div className="grid">
              {products.map(p => (
                <div key={p._id} className="card">
                  <img src={p.imageUrl} alt={p.title} />
                  <h3>{p.title}</h3>
                  <p>{p.description}</p>
                  <h4>${p.price} (Stock: {p.stock})</h4>
                  <button className="btn" onClick={() => addToCart(p)}>Add to Cart</button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* --- VIEW: LOGIN / REGISTER --- */}
        {(view === 'login' || view === 'register') && (
          <div className="form-container">
            <h2>{view === 'login' ? 'User Login' : 'Register Account'}</h2>
            {view === 'register' && (
              <input type="text" placeholder="Full Name" onChange={e => setUserForm({...userForm, name: e.target.value})} />
            )}
            <input type="email" placeholder="Email Address" onChange={e => setUserForm({...userForm, email: e.target.value})} />
            <input type="password" placeholder="Password" onChange={e => setUserForm({...userForm, password: e.target.value})} />
            {view === 'register' && (
              <select onChange={e => setUserForm({...userForm, role: e.target.value})}>
                <option value="user">Standard User</option>
                <option value="admin">Administrator</option>
              </select>
            )}
            <button className="btn" onClick={() => handleAuthSubmit(view)}>
              {view === 'login' ? 'Login' : 'Sign Up'}
            </button>
            <p style={{textAlign:'center', fontSize:'14px', cursor:'pointer'}} onClick={() => setView(view === 'login' ? 'register' : 'login')}>
              {view === 'login' ? "Don't have an account? Sign up" : "Already have an account? Login"}
            </p>
          </div>
        )}

        {/* --- VIEW: CART --- */}
        {view === 'cart' && (
          <div>
            <h2>Shopping Cart</h2>
            {cart.length === 0 ? <p>Your cart is empty.</p> : (
              <div>
                {cart.map(item => (
                  <div key={item._id} className="flex-row">
                    <span><strong>{item.title}</strong> (x{item.qty})</span>
                    <span>${item.price * item.qty}</span>
                  </div>
                ))}
                <h3>Total: ${cart.reduce((acc,c) => acc + (c.price * c.qty), 0)}</h3>
                <button className="btn" onClick={checkout}>Proceed to Checkout</button>
              </div>
            )}
          </div>
        )}

        {/* --- VIEW: CUSTOMER ORDERS --- */}
        {view === 'orders' && (
          <div>
            <h2>Your Order Tracking History</h2>
            {orders.length === 0 ? <p>No orders found.</p> : orders.map(o => (
              <div key={o._id} style={{background:'white', padding:'15px', marginBottom:'15px', borderRadius:'8px'}}>
                <p><strong>Order ID:</strong> {o._id}</p>
                <p><strong>Status:</strong> <span style={{color: o.status === 'Delivered' ? 'green' : 'orange'}}>{o.status}</span></p>
                <p><strong>Total Paid:</strong> ${o.totalAmount}</p>
              </div>
            ))}
          </div>
        )}

        {/* --- VIEW: ADMIN PANEL --- */}
        {view === 'admin' && (
          <div>
            <h2>Admin Control Panel</h2>
            <div style={{display:'flex', gap:'4px', flexDirection:'column', maxWidth:'400px', marginBottom:'40px'}} className="form-container">
              <h3>Add New Product</h3>
              <form onSubmit={handleCreateProduct}>
                <input type="text" placeholder="Title" value={productForm.title} required onChange={e => setProductForm({...productForm, title: e.target.value})} />
                <input type="text" placeholder="Description" value={productForm.description} required onChange={e => setProductForm({...productForm, description: e.target.value})} />
                <input type="number" placeholder="Price" value={productForm.price} required onChange={e => setProductForm({...productForm, price: e.target.value})} />
                <input type="number" placeholder="Stock Quantity" value={productForm.stock} required onChange={e => setProductForm({...productForm, stock: e.target.value})} />
                <input type="text" placeholder="Image URL (Optional)" value={productForm.imageUrl} onChange={e => setProductForm({...productForm, imageUrl: e.target.value})} />
                <button type="submit" className="btn btn-admin">Save Product to Catalog</button>
              </form>
            </div>

            <h3>Manage Customer Tracking Orders</h3>
            {adminOrders.map(o => (
              <div key={o._id} style={{background:'white', padding:'15px', marginBottom:'15px', borderRadius:'8px'}} className="flex-row">
                <div>
                  <p><strong>Order ID:</strong> {o._id}</p>
                  <p><strong>Customer:</strong> {o.userId?.name} ({o.userId?.email})</p>
                  <p><strong>Amount:</strong> ${o.totalAmount}</p>
                </div>
                <div>
                  <label>Update Delivery Tracking Status: </label>
                  <select value={o.status} onChange={(e) => updateOrderStatus(o._id, e.target.value)}>
                    <option value="Pending">Pending</option>
                    <option value="Shipped">Shipped</option>
                    <option value="Delivered">Delivered</option>
                  </select>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default App;