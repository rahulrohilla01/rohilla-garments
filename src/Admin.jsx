import { useEffect, useState } from 'react'
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
} from 'firebase/firestore'
import { db } from './firebase'

const ADMIN_EMAIL = 'rohillarahul462@gmail.com'

const CLOUD_NAME = 'glnj26ct'
const UPLOAD_PRESET = 'rohilla_products'

const emptyProduct = {
  name: '',
  gender: 'Women',
  category: '',
  price: '',
  stock: '',
  sizes: '',
  image: '',
}

function Admin({ user }) {
  const [orders, setOrders] = useState([])
  const [adminProducts, setAdminProducts] = useState([])
  const [info, setInfo] = useState('')
  const [showDashboard, setShowDashboard] = useState(false)

  const [showProductForm, setShowProductForm] = useState(false)
  const [editingProductId, setEditingProductId] = useState(null)
  const [productForm, setProductForm] = useState(emptyProduct)

  const [productImage, setProductImage] = useState(null)
  const [imagePreview, setImagePreview] = useState('')
  const [uploading, setUploading] = useState(false)

  const isAdmin =
    user?.email === ADMIN_EMAIL &&
    user?.emailVerified !== false

  useEffect(() => {
    if (!isAdmin) return undefined

    const unsubscribe = onSnapshot(
      collection(db, 'products'),
      (snapshot) => {
        const list = snapshot.docs.map((productDoc) => ({
          documentId: productDoc.id,
          ...productDoc.data(),
        }))

        list.sort((a, b) =>
          String(a.name || '').localeCompare(
            String(b.name || '')
          )
        )

        setAdminProducts(list)
      },
      (error) => {
        setInfo(`Products could not load: ${error.code}`)
      }
    )

    return unsubscribe
  }, [isAdmin])

  if (!isAdmin) return null

  const loadOrders = async () => {
    setInfo('Loading orders...')

    try {
      const result = await getDocs(
        query(
          collection(db, 'orders'),
          orderBy('createdAt', 'desc')
        )
      )

      const orderList = result.docs.map((orderDoc) => ({
        id: orderDoc.id,
        ...orderDoc.data(),
      }))

      setOrders(orderList)
      setInfo('')
      setShowDashboard(true)
    } catch (error) {
      setInfo(`Orders could not load: ${error.code}`)
    }
  }

  const toggleDashboard = () => {
    if (showDashboard) {
      setShowDashboard(false)
      return
    }

    loadOrders()
  }

  const updateOrderStatus = async (
    orderId,
    newStatus
  ) => {
    try {
      await updateDoc(
        doc(db, 'orders', orderId),
        {
          status: newStatus,
        }
      )

      setOrders((currentOrders) =>
        currentOrders.map((order) =>
          order.id === orderId
            ? {
                ...order,
                status: newStatus,
              }
            : order
        )
      )

      setInfo(`Order marked ${newStatus}`)
    } catch (error) {
      setInfo(`Status update failed: ${error.code}`)
    }
  }

  const changeStock = async (product, amount) => {
    const currentStock =
      Number(product.stock) || 0

    const newStock = Math.max(
      0,
      currentStock + amount
    )

    try {
      await updateDoc(
        doc(
          db,
          'products',
          product.documentId
        ),
        {
          stock: newStock,
        }
      )

      setInfo(
        `${product.name} stock updated to ${newStock}`
      )
    } catch (error) {
      setInfo(`Stock update failed: ${error.code}`)
    }
  }

  const openAddProduct = () => {
    setEditingProductId(null)
    setProductForm(emptyProduct)
    setProductImage(null)
    setImagePreview('')
    setShowProductForm(true)
    setInfo('')
  }

  const openEditProduct = (product) => {
    setEditingProductId(product.documentId)

    setProductForm({
      name: product.name || '',
      gender: product.gender || 'Women',
      category: product.category || '',
      price: String(product.price ?? ''),
      stock: String(product.stock ?? ''),
      sizes: Array.isArray(product.sizes)
        ? product.sizes.join(', ')
        : '',
      image: product.image || '',
    })

    setProductImage(null)
    setImagePreview(product.image || '')
    setShowProductForm(true)
    setInfo('')
  }

  const closeProductForm = () => {
    setShowProductForm(false)
    setEditingProductId(null)
    setProductForm(emptyProduct)
    setProductImage(null)
    setImagePreview('')
    setUploading(false)
  }

  const handleImageSelect = (event) => {
    const file = event.target.files?.[0]

    if (!file) return

    if (!file.type.startsWith('image/')) {
      setInfo('Please select an image file')
      return
    }

    const maxSize = 8 * 1024 * 1024

    if (file.size > maxSize) {
      setInfo('Image must be smaller than 8 MB')
      return
    }

    setProductImage(file)

    const previewURL =
      URL.createObjectURL(file)

    setImagePreview(previewURL)
    setInfo('')
  }

  const uploadImageToCloudinary = async (
    imageFile
  ) => {
    if (!imageFile) {
      return productForm.image || ''
    }

    const formData = new FormData()

    formData.append('file', imageFile)
    formData.append(
      'upload_preset',
      UPLOAD_PRESET
    )

    const response = await fetch(
      `https://api.cloudinary.com/v1_1/${CLOUD_NAME}/image/upload`,
      {
        method: 'POST',
        body: formData,
      }
    )

    const data = await response.json()

    if (!response.ok) {
      throw new Error(
        data?.error?.message ||
          'Image upload failed'
      )
    }

    return data.secure_url
  }

  const saveProduct = async (event) => {
    event.preventDefault()

    const name =
      productForm.name.trim()

    const category =
      productForm.category.trim()

    const price =
      Number(productForm.price)

    const stock =
      Number(productForm.stock)

    const sizes =
      productForm.sizes
        .split(',')
        .map((size) => size.trim())
        .filter(Boolean)

    if (
      !name ||
      !category ||
      productForm.price === '' ||
      productForm.stock === '' ||
      sizes.length === 0
    ) {
      setInfo(
        'Please fill all product details'
      )
      return
    }

    if (
      Number.isNaN(price) ||
      price < 0 ||
      !Number.isInteger(stock) ||
      stock < 0
    ) {
      setInfo(
        'Please enter a valid price and stock'
      )
      return
    }

    try {
      setUploading(true)

      setInfo(
        productImage
          ? 'Uploading product photo...'
          : 'Saving product...'
      )

      const imageURL =
        await uploadImageToCloudinary(
          productImage
        )

      const productData = {
        name,
        gender: productForm.gender,
        category,
        price,
        stock,
        sizes,
        image: imageURL,
        updatedAt: serverTimestamp(),
      }

      if (editingProductId) {
        await updateDoc(
          doc(
            db,
            'products',
            editingProductId
          ),
          productData
        )

        setInfo(
          'Product updated successfully'
        )
      } else {
        const productRef =
          await addDoc(
            collection(db, 'products'),
            {
              ...productData,
              createdAt:
                serverTimestamp(),
            }
          )

        await updateDoc(productRef, {
          id: productRef.id,
        })

        setInfo(
          'Product added successfully'
        )
      }

      closeProductForm()
    } catch (error) {
      console.error(error)

      setInfo(
        `Product save failed: ${
          error.message ||
          error.code ||
          'Unknown error'
        }`
      )
    } finally {
      setUploading(false)
    }
  }

  const removeProduct = async (product) => {
    const confirmed =
      window.confirm(
        `Delete "${product.name}" permanently?`
      )

    if (!confirmed) return

    try {
      await deleteDoc(
        doc(
          db,
          'products',
          product.documentId
        )
      )

      setInfo(
        'Product deleted successfully'
      )
    } catch (error) {
      setInfo(
        `Product delete failed: ${error.code}`
      )
    }
  }

  const totalRevenue =
    orders.reduce(
      (sum, order) =>
        sum +
        (Number(order.total) || 0),
      0
    )

  const totalItems =
    orders.reduce(
      (sum, order) =>
        sum +
        (
          Array.isArray(order.items)
            ? order.items.length
            : 0
        ),
      0
    )

  const lowStockProducts =
    adminProducts.filter(
      (product) =>
        Number(product.stock) > 0 &&
        Number(product.stock) <= 3
    ).length

  const outOfStockProducts =
    adminProducts.filter(
      (product) =>
        Number(product.stock) === 0
    ).length

  return (
    <section className="admin-section">

      <button
        className="admin-open-btn"
        onClick={toggleDashboard}
      >
        {showDashboard
          ? 'Close Dashboard'
          : 'Admin Dashboard'}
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
                Orders, products and inventory
                management
              </p>
            </div>

            <div
              style={{
                display: 'flex',
                gap: '10px',
                flexWrap: 'wrap',
              }}
            >
              <button
                className="admin-refresh"
                onClick={loadOrders}
              >
                Refresh
              </button>

              <button
                className="admin-refresh"
                onClick={openAddProduct}
              >
                + Add Product
              </button>
            </div>

          </div>

          <div className="admin-stats">

            <div className="admin-stat-card">
              <span>Total Orders</span>

              <strong>
                {orders.length}
              </strong>

              <small>
                Orders received
              </small>
            </div>

            <div className="admin-stat-card">
              <span>Total Revenue</span>

              <strong>
                ₹{totalRevenue}
              </strong>

              <small>
                Order value
              </small>
            </div>

            <div className="admin-stat-card">
              <span>Items Ordered</span>

              <strong>
                {totalItems}
              </strong>

              <small>
                Products sold
              </small>
            </div>

          </div>

          {showProductForm && (
            <div className="admin-product-manager">

              <div className="admin-orders-title">

                <div>
                  <span>
                    {editingProductId
                      ? 'Edit product'
                      : 'New product'}
                  </span>

                  <h3>
                    {editingProductId
                      ? 'Update Product'
                      : 'Add Product'}
                  </h3>
                </div>

                <button
                  type="button"
                  className="admin-refresh"
                  onClick={closeProductForm}
                  disabled={uploading}
                >
                  Cancel
                </button>

              </div>

              <form
                className="add-product-form"
                onSubmit={saveProduct}
              >

                <div
                  style={{
                    gridColumn: '1 / -1',
                  }}
                >
                  <label
                    style={{
                      display: 'block',
                      marginBottom: '8px',
                      fontSize: '12px',
                      fontWeight: '600',
                    }}
                  >
                    Product Photo
                  </label>

                  <input
                    type="file"
                    accept="image/*"
                    onChange={
                      handleImageSelect
                    }
                    disabled={uploading}
                  />

                  {imagePreview && (
                    <div
                      style={{
                        marginTop: '15px',
                      }}
                    >
                      <img
                        src={imagePreview}
                        alt="Product preview"
                        style={{
                          width: '160px',
                          height: '190px',
                          objectFit: 'contain',
                          borderRadius: '12px',
                          border:
                            '1px solid #eadde2',
                          background: '#faf7f8',
                        }}
                      />
                    </div>
                  )}
                </div>

                <input
                  type="text"
                  placeholder="Product name"
                  value={productForm.name}
                  disabled={uploading}
                  onChange={(event) =>
                    setProductForm({
                      ...productForm,
                      name:
                        event.target.value,
                    })
                  }
                />

                <select
                  value={productForm.gender}
                  disabled={uploading}
                  onChange={(event) =>
                    setProductForm({
                      ...productForm,
                      gender:
                        event.target.value,
                    })
                  }
                >
                  <option value="Women">
                    Women
                  </option>

                  <option value="Men">
                    Men
                  </option>
                </select>

                <input
                  type="text"
                  placeholder="Category - Jeans, Kurti, Shirt..."
                  value={
                    productForm.category
                  }
                  disabled={uploading}
                  onChange={(event) =>
                    setProductForm({
                      ...productForm,
                      category:
                        event.target.value,
                    })
                  }
                />

                <input
                  type="number"
                  min="0"
                  placeholder="Price"
                  value={productForm.price}
                  disabled={uploading}
                  onChange={(event) =>
                    setProductForm({
                      ...productForm,
                      price:
                        event.target.value,
                    })
                  }
                />

                <input
                  type="number"
                  min="0"
                  step="1"
                  placeholder="Stock"
                  value={productForm.stock}
                  disabled={uploading}
                  onChange={(event) =>
                    setProductForm({
                      ...productForm,
                      stock:
                        event.target.value,
                    })
                  }
                />

                <input
                  type="text"
                  placeholder="Sizes - S, M, L, XL or 28, 30, 32"
                  value={productForm.sizes}
                  disabled={uploading}
                  onChange={(event) =>
                    setProductForm({
                      ...productForm,
                      sizes:
                        event.target.value,
                    })
                  }
                />

                <button
                  className="admin-refresh"
                  type="submit"
                  disabled={uploading}
                >
                  {uploading
                    ? 'Uploading...'
                    : editingProductId
                      ? 'Save Changes'
                      : 'Publish Product'}
                </button>

              </form>

            </div>
          )}

          <div className="admin-inventory">

            <div className="admin-orders-title">

              <div>
                <span>Inventory</span>

                <h3>
                  Product Management
                </h3>
              </div>

              <span>
                {adminProducts.length}{' '}
                products
              </span>

            </div>

            <div
              style={{
                display: 'flex',
                gap: '12px',
                flexWrap: 'wrap',
                margin: '18px 0 4px',
                fontSize: '11px',
                color: '#8c1c4b',
              }}
            >
              <span>
                Low stock:{' '}
                {lowStockProducts}
              </span>

              <span>
                Out of stock:{' '}
                {outOfStockProducts}
              </span>
            </div>

            <div className="inventory-list">

              {adminProducts.length === 0 ? (
                <div className="admin-empty">
                  No products found.
                </div>
              ) : (
                adminProducts.map(
                  (product) => (

                    <div
                      className="inventory-item"
                      key={
                        product.documentId
                      }
                    >

                      <div
                        style={{
                          display: 'flex',
                          alignItems:
                            'center',
                          gap: '14px',
                        }}
                      >

                        {product.image && (
                          <img
                            src={
                              product.image
                            }
                            alt={
                              product.name
                            }
                            style={{
                              width: '55px',
                              height: '65px',
                              objectFit:
                                'contain',
                              borderRadius:
                                '8px',
                              background:
                                '#faf7f8',
                            }}
                          />
                        )}

                        <div className="inventory-product">

                          <strong>
                            {product.name}
                          </strong>

                          <span>
                            {
                              product.category
                            }
                            {' • '}
                            {
                              product.gender
                            }
                            {' • '}
                            ₹
                            {
                              product.price
                            }
                          </span>

                          <span>
                            Sizes:{' '}
                            {Array.isArray(
                              product.sizes
                            )
                              ? product.sizes.join(
                                  ', '
                                )
                              : 'N/A'}
                          </span>

                        </div>

                      </div>

                      <div
                        style={{
                          display: 'flex',
                          alignItems:
                            'center',
                          gap: '16px',
                          flexWrap: 'wrap',
                          justifyContent:
                            'flex-end',
                        }}
                      >

                        <div className="inventory-controls">

                          <button
                            type="button"
                            onClick={() =>
                              changeStock(
                                product,
                                -1
                              )
                            }
                            disabled={
                              Number(
                                product.stock
                              ) === 0
                            }
                          >
                            −
                          </button>

                          <strong>
                            {Number(
                              product.stock
                            ) || 0}
                          </strong>

                          <button
                            type="button"
                            onClick={() =>
                              changeStock(
                                product,
                                1
                              )
                            }
                          >
                            +
                          </button>

                        </div>

                        <button
                          type="button"
                          className="admin-refresh"
                          onClick={() =>
                            openEditProduct(
                              product
                            )
                          }
                        >
                          Edit
                        </button>

                        <button
                          type="button"
                          className="admin-refresh"
                          onClick={() =>
                            removeProduct(
                              product
                            )
                          }
                        >
                          Delete
                        </button>

                      </div>

                    </div>

                  )
                )
              )}

            </div>

          </div>

          <div className="admin-orders">

            <div className="admin-orders-title">

              <div>
                <span>
                  Recent activity
                </span>

                <h3>
                  Customer Orders
                </h3>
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
              orders.map(
                (order, index) => (

                  <article
                    className="admin-order-card"
                    key={order.id}
                  >

                    <div className="admin-order-number">
                      #
                      {String(
                        orders.length -
                          index
                      ).padStart(
                        3,
                        '0'
                      )}
                    </div>

                    <div className="admin-customer">

                      <strong>
                        {order.name ||
                          'Customer'}
                      </strong>

                      <span>
                        {order.email ||
                          'No email'}
                      </span>

                    </div>

                    <div className="admin-products">

                      {order.items?.map(
                        (
                          item,
                          itemIndex
                        ) => (

                          <div
                            className="admin-product"
                            key={
                              itemIndex
                            }
                          >
                            <span>
                              {
                                item.name
                              }
                            </span>

                            <small>
                              Size:{' '}
                              {item.size ||
                                'N/A'}
                            </small>
                          </div>

                        )
                      )}

                    </div>

                    <div className="admin-status">

                      <span>Status</span>

                      <select
                        value={
                          order.status ||
                          'Pending'
                        }
                        onChange={(
                          event
                        ) =>
                          updateOrderStatus(
                            order.id,
                            event.target
                              .value
                          )
                        }
                      >
                        <option value="Pending">
                          Pending
                        </option>

                        <option value="Confirmed">
                          Confirmed
                        </option>

                        <option value="Completed">
                          Completed
                        </option>
                      </select>

                    </div>

                    <div className="admin-order-total">

                      <span>Total</span>

                      <strong>
                        ₹
                        {order.total ||
                          0}
                      </strong>

                    </div>

                  </article>

                )
              )
            )}

          </div>

        </div>
      )}

    </section>
  )
}

export default Admin