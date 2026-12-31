import { useEffect, useState } from 'react'
import { onAuthStateChanged, signInWithPopup, signOut } from 'firebase/auth'
import {
  addDoc,
  collection,
  serverTimestamp,
  getDocs,
  onSnapshot,
  runTransaction,
  query,
  where,
  doc,
} from 'firebase/firestore'
import { auth, googleProvider, db } from './firebase'
import products from './products'
import Admin from './Admin'

function App() {
  const [gender, setGender] = useState('Women')
  const [bag, setBag] = useState([])
  const [showBag, setShowBag] = useState(false)
  const [user, setUser] = useState(null)
  const [status, setStatus] = useState('')
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('All')
  const [sort, setSort] = useState('default')
  const [selectedSizes, setSelectedSizes] = useState({})
  const [wishlist, setWishlist] = useState([])
  const [showWishlist, setShowWishlist] = useState(false)
  const [showOrders, setShowOrders] = useState(false)
const [myOrders, setMyOrders] = useState([])
const [ordersLoading, setOrdersLoading] = useState(false)
const [liveProducts, setLiveProducts] = useState(products)

  useEffect(() => {
    return onAuthStateChanged(auth, setUser)
  }, [])
useEffect(() => {
  const unsubscribe = onSnapshot(
    collection(db, 'products'),
    (snapshot) => {
      const firestoreProducts = snapshot.docs.map((productDoc) => {
        const data = productDoc.data()
        const localProduct = products.find(
          (item) => String(item.id) === String(data.id ?? productDoc.id)
        )

        return {
          ...localProduct,
          ...data,
          id: data.id ?? productDoc.id,
          documentId: productDoc.id,
          image: data.image || localProduct?.image || '',
          sizes:
            Array.isArray(data.sizes) && data.sizes.length > 0
              ? data.sizes
              : localProduct?.sizes || ['Free Size'],
          stock: Number(data.stock) || 0,
          price: Number(data.price) || 0,
        }
      })

      setLiveProducts(
        firestoreProducts.length > 0
          ? firestoreProducts
          : products
      )
    },
    (error) => {
      setStatus(`Products could not load: ${error.code}`)
      setLiveProducts(products)
    }
  )

  return unsubscribe
}, [])

  const login = () => {
    setStatus('')

    signInWithPopup(auth, googleProvider).catch((e) =>
      setStatus(`Login failed: ${e.code}`)
    )
  }

  const genderProducts = liveProducts.filter((p) => p.gender === gender)

const categories = [
  'All',
  ...new Set(genderProducts.map((p) => p.category)),
]

const list = genderProducts.filter(
  (p) =>
    (category === 'All' || p.category === category) &&
    (p.name.toLowerCase().includes(search.toLowerCase()) ||
      p.category.toLowerCase().includes(search.toLowerCase()))
)
const sortedList = [...list].sort((a, b) => {
  if (sort === 'low-high') return a.price - b.price
  if (sort === 'high-low') return b.price - a.price
  return 0
})
  const total = bag.reduce((sum, p) => sum + p.price, 0)

  const message = [
    'New order - Rohilla Garments',
    `Customer: ${user?.displayName}`,
    ...bag.map(
  (p) => `${p.name} - Size: ${p.size} - Rs ${p.price}`
),
    `Total: Rs ${total}`,
  ].join('\n')
const loadMyOrders = async () => {
  if (!user) {
    login()
    return
  }

  setOrdersLoading(true)

  try {
   const ordersQuery = query(
  collection(db, 'orders'),
  where('uid', '==', user.uid)
)

    const result = await getDocs(ordersQuery)

    setMyOrders(
      result.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      }))
    )

    setShowOrders(true)
  } catch (error) {
    setStatus(`Orders could not load: ${error.code}`)
  } finally {
    setOrdersLoading(false)
  }
}
const reduceStockAfterOrder = async () => {
  await runTransaction(db, async (transaction) => {
    const quantities = {}

    bag.forEach((item) => {
      quantities[item.id] = (quantities[item.id] || 0) + 1
    })

    for (const [productId, quantity] of Object.entries(quantities)) {
      const bagItem = bag.find(
        (item) => String(item.id) === String(productId)
      )
      const documentId = bagItem?.documentId || String(productId)
      const productRef = doc(db, 'products', documentId)
      const productSnap = await transaction.get(productRef)

      if (!productSnap.exists()) {
        throw new Error('Product not found')
      }

      const currentStock = productSnap.data().stock || 0

      if (currentStock < quantity) {
        throw new Error('Not enough stock')
      }

      transaction.update(productRef, {
        stock: currentStock - quantity,
      })
    }
  })
}
  const saveOrder = async () => {
  if (!user || bag.length === 0) return

  setStatus('Saving order...')

  try {
    await reduceStockAfterOrder()

    await addDoc(collection(db, 'orders'), {
      uid: user.uid,
      name: user.displayName,
      email: user.email,
      items: bag,
      total,
      status: 'Pending',
      createdAt: serverTimestamp(),
    })

    setStatus('Order saved')
    setBag([])
    setShowBag(false)
  } catch (error) {
    setStatus(`Order not saved: ${error.message}`)
  }
}

  return (
    <div className="app">

      {/* NAVBAR */}

      <nav className="navbar">
        <div className="brand">
          <span className="brand-mark">RG</span>

          <div>
            <h2>Rohilla Garments</h2>
            <span>Est. 2026</span>
          </div>
        </div>

        <div className="nav-actions">
          {user && (
            <span className="welcome">
              Hi, {user.displayName?.split(' ')[0]}
            </span>
          )}

          <button
            className="nav-btn"
            onClick={user ? () => signOut(auth) : login}
          >
            {user ? 'Logout' : 'Login'}
          </button>
<button
  className="wishlist-nav-btn"
  onClick={() => setShowWishlist(!showWishlist)}
>
  ♡ Wishlist
  <span className="wishlist-count">{wishlist.length}</span>
</button>
<button
  className="orders-nav-btn"
  onClick={loadMyOrders}
>
  {ordersLoading ? 'Loading...' : 'My Orders'}
</button>
          <button
            className="bag-btn"
            onClick={() => setShowBag(!showBag)}
          >
            Bag
            <span className="bag-count">{bag.length}</span>
          </button>
        </div>
      </nav>

      {status && <div className="status">{status}</div>}

      {/* ADMIN */}

      <Admin user={user} />

      {/* HERO */}

      <section className="hero">
        <div className="hero-content">
          <span className="eyebrow">New Collection</span>

          <h1>
            Style for the
            <br />
            <em>whole family.</em>
          </h1>

          <p>
            Discover comfortable, modern and carefully selected
            clothing for women and men.
          </p>

          <button
            className="hero-button"
            onClick={() =>
              document
                .getElementById('collection')
                ?.scrollIntoView({ behavior: 'smooth' })
            }
          >
            Explore Collection ↓
          </button>
        </div>

        <div className="hero-art">
          <div className="hero-circle">
            <span>RG</span>
            <small>ROHILLA GARMENTS</small>
          </div>
        </div>
      </section>
      {/* MY ORDERS PANEL */}

{showOrders && (
  <div className="orders-panel">

    <div className="bag-heading">
      <div>
        <span className="eyebrow">Order history</span>
        <h2>My Orders</h2>
      </div>

      <button
        className="close-btn"
        onClick={() => setShowOrders(false)}
      >
        ×
      </button>
    </div>

    {myOrders.length === 0 ? (
      <p className="empty-bag">
        You haven't placed any orders yet.
      </p>
    ) : (
      <div className="my-orders-list">

        {myOrders.map((order) => (
          <div className="my-order-card" key={order.id}>

            <div className="my-order-top">
              <span>Order</span>

              <strong
                className={`order-status ${
                  (order.status || 'Pending').toLowerCase()
                }`}
              >
                {order.status || 'Pending'}
              </strong>
            </div>

            <div className="my-order-items">
              {order.items?.map((item, index) => (
                <div
                  className="my-order-item"
                  key={index}
                >
                  <div>
                    <strong>{item.name}</strong>
                    <span>
                      Size: {item.size || 'N/A'}
                    </span>
                  </div>

                  <strong>₹{item.price}</strong>
                </div>
              ))}
            </div>

            <div className="my-order-total">
              <span>Total</span>
              <strong>₹{order.total}</strong>
            </div>

          </div>
        ))}

      </div>
    )}

  </div>
)}
{/* WISHLIST PANEL */}

{showWishlist && (
  <div className="wishlist-panel">

    <div className="bag-heading">
      <div>
        <span className="eyebrow">Your favourites</span>
        <h2>My Wishlist</h2>
      </div>

      <button
        className="close-btn"
        onClick={() => setShowWishlist(false)}
      >
        ×
      </button>
    </div>

    {wishlist.length === 0 ? (
      <p className="empty-bag">
        Your wishlist is empty.
      </p>
    ) : (
      <div className="wishlist-items">

        {liveProducts
          .filter((p) => wishlist.includes(p.id))
          .map((p) => (
            <div className="wishlist-item" key={p.id}>

              {p.image ? (
                <img src={p.image} alt={p.name} />
              ) : (
                <div className="product-placeholder">
                  <span>RG</span>
                </div>
              )}

              <div className="wishlist-item-info">
                <span>{p.category}</span>
                <strong>{p.name}</strong>
                <p>₹{p.price}</p>
              </div>

              <button
                className="wishlist-remove"
                onClick={() =>
                  setWishlist(
                    wishlist.filter((id) => id !== p.id)
                  )
                }
              >
                ×
              </button>

            </div>
          ))}

      </div>
    )}

  </div>
)}
      {/* SHOPPING BAG */}

      {showBag && (
        <div className="bag-panel">

          <div className="bag-heading">
            <div>
              <span className="eyebrow">Your selection</span>
              <h2>Shopping Bag</h2>
            </div>

            <button
              className="close-btn"
              onClick={() => setShowBag(false)}
            >
              ×
            </button>
          </div>

          {bag.length === 0 ? (
            <p className="empty-bag">Your bag is empty.</p>
          ) : (
            <>
              <div className="bag-items">

                {bag.map((p, i) => (
                  <div className="bag-item" key={`${p.id}-${i}`}>

                    <div>
                     <strong>{p.name}</strong>
<span>
  {p.category} • Size: {p.size}
</span>
                    </div>

                    <div className="bag-item-right">
                      <strong>₹{p.price}</strong>

                      <button
                        onClick={() =>
                          setBag(
                            bag.filter((_, index) => index !== i)
                          )
                        }
                      >
                        Remove
                      </button>
                    </div>

                  </div>
                ))}

              </div>

              <div className="bag-total">
                <span>Total</span>
                <strong>₹{total}</strong>
              </div>

              {!user && (
                <button
                  className="checkout-btn"
                  onClick={login}
                >
                  Login to Order
                </button>
              )}

              {user && (
                <a
                  className="whatsapp-btn"
                  href={`https://wa.me/916398300854?text=${encodeURIComponent(
                    message
                  )}`}
                  target="_blank"
                  rel="noreferrer"
                  onClick={saveOrder}
                >
                  Order on WhatsApp
                </a>
              )}

            </>
          )}

        </div>
      )}

      {/* COLLECTION */}

      <main id="collection" className="collection">

        <div className="section-heading">
          <span className="eyebrow">Shop our collection</span>

          <h2>Find Your Style</h2>

          <p>
            Everyday essentials and statement pieces selected for you.
          </p>
        </div>

        {/* WOMEN / MEN */}

        <div className="gender-tabs">

          <button
            className={gender === 'Women' ? 'active' : ''}
            onClick={() => {
              setGender('Women')
              setSearch('')
              setCategory('All')
            }}
          >
            Women
          </button>

          <button
            className={gender === 'Men' ? 'active' : ''}
            onClick={() => {
              setGender('Men')
              setSearch('')
              setCategory('All')
            }}
          >
            Men
          </button>

        </div>

        {/* SEARCH */}
<div className="category-filters">
  {categories.map((item) => (
    <button
      key={item}
      className={category === item ? 'active' : ''}
      onClick={() => setCategory(item)}
    >
      {item}
    </button>
  ))}
</div>

        <div className="search-wrap">

          <span className="search-icon">⌕</span>

          <input
            type="text"
            placeholder={`Search ${gender}'s collection...`}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />

          {search && (
            <button
              className="clear-search"
              onClick={() => setSearch('')}
            >
              ×
            </button>
          )}

        </div>

        {/* PRODUCT COUNT */}
<div className="sort-wrap">
  <span>Sort by</span>

  <select
    value={sort}
    onChange={(e) => setSort(e.target.value)}
    
  >
    <option value="default">Recommended</option>
    <option value="low-high">Price: Low to High</option>
    <option value="high-low">Price: High to Low</option>
  </select>
</div>
        <div className="product-count">
          {list.length} {list.length === 1 ? 'product' : 'products'}
        </div>

        {/* PRODUCTS */}

        {list.length === 0 ? (
          <div className="no-products">
            <h3>No products found</h3>
            <p>Try searching for something else.</p>
          </div>
        ) : (
          <div className="grid">

            {sortedList.map((p, index) => (

              <article className="card" key={p.id}>

                <div
                  className={`product-image product-${index + 1}`}
                >

                  <span className="product-category">
                    {p.category}
                  </span>
<button
  className={`wishlist-btn ${
    wishlist.includes(p.id) ? 'active' : ''
  }`}
  onClick={() =>
    setWishlist(
      wishlist.includes(p.id)
        ? wishlist.filter((id) => id !== p.id)
        : [...wishlist, p.id]
    )
  }
>
  {wishlist.includes(p.id) ? '♥' : '♡'}
</button>
                  {p.image ? (
                    <img
                      className="product-photo"
                      src={p.image}
                      alt={p.name}
                    />
                  ) : (
                    <div className="product-placeholder">
                      <span>RG</span>
                    </div>
                  )}

                </div>

                <div className="product-info">
<span
  className={`stock-label ${
    p.stock > 0 ? 'in-stock' : 'out-stock'
  }`}
>
  {p.stock > 0
    ? `${p.stock} in stock`
    : 'Out of stock'}
</span>
                  <span className="category-label">
                    {p.category}
                  </span>

                  <h3>{p.name}</h3>
<div className="size-selector">
  <span>Size</span>

  <div className="size-options">
    {(p.sizes || ['Free Size']).map((size) => (
      <button
        key={size}
        className={selectedSizes[p.id] === size ? 'active' : ''}
        onClick={() =>
          setSelectedSizes({
            ...selectedSizes,
            [p.id]: size,
          })
        }
      >
        {size}
      </button>
    ))}
  </div>
</div>
                  <div className="product-bottom">

                    <strong>₹{p.price}</strong>

<button
  disabled={p.stock === 0}
  onClick={() =>
    setBag([
      ...bag,
      {
        ...p,
        size:
          selectedSizes[p.id] ||
          p.sizes?.[0] ||
          'Free Size',
      },
    ])
  }
>
  {p.stock === 0 ? 'Out of Stock' : 'Add to Bag'}
</button>
                  </div>

                </div>

              </article>

            ))}

          </div>
        )}

      </main>

      {/* FEATURES */}

      <section className="features">

        <div>
          <span>01</span>
          <h3>Quality Clothing</h3>
          <p>
            Carefully selected styles for everyday comfort.
          </p>
        </div>

        <div>
          <span>02</span>
          <h3>Easy Ordering</h3>
          <p>
            Add your favourites and order directly on WhatsApp.
          </p>
        </div>

        <div>
          <span>03</span>
          <h3>Personal Service</h3>
          <p>
            Direct support from Rohilla Garments for every order.
          </p>
        </div>

      </section>
{/* STORE INFORMATION */}

<section className="store-info">

  <div className="store-info-heading">
    <span className="eyebrow">Visit & Shop</span>
    <h2>ROHILLA GARMENTS</h2>
    <p>
      Visit our store or order your favourite styles
      from anywhere in India.
    </p>
  </div>

  <div className="store-info-grid">

    <div className="store-info-card">
      <span>01</span>
      <h3>Visit Our Store</h3>
      <p>
        Rohilla Garments<br />
        Near Punjab National Bank,<br />
        Sahaspur – 248197
      </p>
    </div>

    <div className="store-info-card">
      <span>02</span>
      <h3>Call & WhatsApp</h3>

      <a href="tel:+916398300854">
        +91 63983 00854
      </a>

      <a
        href="https://wa.me/916398300854"
        target="_blank"
        rel="noreferrer"
      >
        Chat on WhatsApp
      </a>
    </div>

    <div className="store-info-card">
      <span>03</span>
      <h3>Store Hours</h3>
      <p>
        Monday – Sunday<br />
        9:00 AM – 10:00 PM
      </p>
    </div>

    <div className="store-info-card">
      <span>04</span>
      <h3>Delivery</h3>
      <p>
        All India delivery available.
      </p>
    </div>

    <div className="store-info-card">
      <span>05</span>
      <h3>Exchange Policy</h3>
      <p>
        No returns.<br />
        Exchange only.
      </p>
    </div>

    <div className="store-info-card">
      <span>06</span>
      <h3>Instagram</h3>

      <a
        href="https://instagram.com/rahulrohilla01"
        target="_blank"
        rel="noreferrer"
      >
        @rahulrohilla01
      </a>
    </div>

  </div>

</section>
      {/* FOOTER */}

      <footer>

        <div className="footer-brand">
          <span className="brand-mark">RG</span>
          <h2>Rohilla Garments</h2>
        </div>

        <p>Style for the whole family.</p>

        <small>
          © {new Date().getFullYear()} Rohilla Garments.
          All rights reserved.
        </small>

      </footer>

    </div>
  )
}

export default App