import { useState } from 'react'
import {
  collection,
  getDocs,
  orderBy,
  query,
  doc,
  updateDoc,
  setDoc,
} from 'firebase/firestore'
import { db } from './firebase'
import products from './products'

function Admin({ user }) {
  const [orders, setOrders] = useState([])
  const [info, setInfo] = useState('')
  const [showDashboard, setShowDashboard] = useState(false)
  const [productStocks, setProductStocks] = useState(
  Object.fromEntries(products.map((p) => [p.id, p.stock]))
)

  const ADMIN_EMAIL = 'rohillarahul462@gmail.com'

  if (user?.email !== ADMIN_EMAIL) return null

  const loadOrders = () => {
    setInfo('Loading orders...')

    getDocs(
      query(
        collection(db, 'orders'),
        orderBy('createdAt', 'desc')
      )
    )
      .then((result) => {
        const orderList = result.docs.map((doc) => ({
          id: doc.id,
          ...doc.data(),
        }))

        setOrders(orderList)
        setInfo('')
        setShowDashboard(true)
      })
      .catch((e) => {
        setInfo(`Error: ${e.code}`)
      })
  }
const syncProductsToFirestore = async () => {
  try {
    setInfo('Saving products...')

    for (const product of products) {
      await setDoc(
        doc(db, 'products', String(product.id)),
        {
          id: product.id,
          name: product.name,
          gender: product.gender,
          category: product.category,
          price: product.price,
          stock: product.stock,
          sizes: product.sizes,
        },
        { merge: true }
      )
    }

    setInfo('Products saved successfully')
  } catch (error) {
    setInfo(`Product save failed: ${error.code}`)
  }
}
const changeStock = async (productId, amount) => {
  const currentStock = productStocks[productId] || 0
  const newStock = Math.max(0, currentStock + amount)

  try {
    await updateDoc(
      doc(db, 'products', String(productId)),
      {
        stock: newStock,
      }
    )

    setProductStocks((current) => ({
      ...current,
      [productId]: newStock,
    }))
  } catch (error) {
    setInfo(`Stock update failed: ${error.code}`)
  }
}
  const totalRevenue = orders.reduce(
    (sum, order) => sum + (order.total || 0),
    0
  )

  const totalItems = orders.reduce(
    (sum, order) => sum + (order.items?.length || 0),
    0
  )

  return (
    <section className="admin-section">

      <button
        className="admin-open-btn"
        onClick={
          showDashboard
            ? () => setShowDashboard(false)
            : loadOrders
        }
      >
        {showDashboard ? 'Close Dashboard' : 'Admin Dashboard'}
      </button>

      {info && (
        <p className="admin-info">
          {info}
        </p>
      )}

      {showDashboard && (
        <div className="admin-dashboard">

          <div className="admin-header">
            <div>
              <span className="admin-eyebrow">
                Rohilla Garments
              </span>

              <h2>Store Dashboard</h2>

              <p>
                Orders and sales overview
              </p>
            </div>

            <button
              className="admin-refresh"
              onClick={loadOrders}
            >
              Refresh
            </button>
            <button
  className="admin-refresh"
  onClick={syncProductsToFirestore}
>
  Save Products
</button>
          </div>

          <div className="admin-stats">

            <div className="admin-stat-card">
              <span>Total Orders</span>
              <strong>{orders.length}</strong>
              <small>Orders received</small>
            </div>

            <div className="admin-stat-card">
              <span>Total Revenue</span>
              <strong>₹{totalRevenue}</strong>
              <small>Order value</small>
            </div>

            <div className="admin-stat-card">
              <span>Items Ordered</span>
              <strong>{totalItems}</strong>
              <small>Products sold</small>
            </div>

          </div>
          <div className="admin-inventory">

  <div className="admin-orders-title">
    <div>
      <span>Inventory</span>
      <h3>Stock Management</h3>
    </div>

    <span>{products.length} products</span>
  </div>

  <div className="inventory-list">

    {products.map((product) => (
      <div
        className="inventory-item"
        key={product.id}
      >

        <div className="inventory-product">
          <strong>{product.name}</strong>
          <span>
            {product.category} • {product.gender}
          </span>
        </div>

        <div className="inventory-controls">

          <button
            onClick={() =>
              changeStock(product.id, -1)
            }
          >
            −
          </button>

          <strong>
            {productStocks[product.id]}
          </strong>

          <button
            onClick={() =>
              changeStock(product.id, 1)
            }
          >
            +
          </button>

        </div>

      </div>
    ))}

  </div>

</div>
<div className="admin-orders"></div>
          <div className="admin-orders">

            <div className="admin-orders-title">
              <div>
                <span>Recent activity</span>
                <h3>Customer Orders</h3>
              </div>

              <span>
                {orders.length} orders
              </span>
            </div>

            {orders.length === 0 ? (
              <div className="admin-empty">
                No orders yet.
              </div>
            ) : (
              orders.map((order, index) => (

                <article
                  className="admin-order-card"
                  key={order.id}
                >

                  <div className="admin-order-number">
                    #{String(
                      orders.length - index
                    ).padStart(3, '0')}
                  </div>

                  <div className="admin-customer">

                    <strong>
                      {order.name || 'Customer'}
                    </strong>

                    <span>
                      {order.email || 'No email'}
                    </span>

                  </div>

                  <div className="admin-products">

                    {order.items?.map(
                      (item, itemIndex) => (

                        <div
                          className="admin-product"
                          key={itemIndex}
                        >
                          <span>
                            {item.name}
                          </span>

                          <small>
                            Size: {item.size || 'N/A'}
                          </small>
                        </div>

                      )
                    )}

                  </div>
<div className="admin-status">
  <span>Status</span>

  <select
    value={order.status || 'Pending'}
    onChange={(e) =>
      updateOrderStatus(order.id, e.target.value)
    }
  >
    <option value="Pending">Pending</option>
    <option value="Confirmed">Confirmed</option>
    <option value="Completed">Completed</option>
  </select>
</div>
                  <div className="admin-order-total">

                    <span>Total</span>

                    <strong>
                      ₹{order.total || 0}
                    </strong>

                  </div>

                </article>

              ))
            )}

          </div>

        </div>
      )}

    </section>
  )
}

export default Admin