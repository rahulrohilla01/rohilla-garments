# Rohilla Garments

A modern full-stack e-commerce and order management web application built for a clothing store.

## Live Website

https://sweet-bird-53a1.rohillarahul462.workers.dev

## Overview

Rohilla Garments is a responsive e-commerce web application for browsing and ordering men's and women's clothing.

The application includes customer authentication, product filtering, wishlist and shopping bag functionality, WhatsApp ordering, order history, real-time inventory management and a protected admin dashboard.

## Features

### Customer Features

- Google authentication using Firebase
- Men's and women's product collections
- Product search and category filtering
- Price sorting
- Product-specific size selection
- Wishlist
- Shopping bag
- WhatsApp order integration
- Customer order history
- Real-time order status tracking
- Live stock availability
- Automatic out-of-stock handling

### Inventory Management

- Product inventory stored in Cloud Firestore
- Real-time stock updates
- Automatic stock deduction after successful orders
- Firestore transactions to prevent invalid stock updates
- Manual stock adjustment from the admin dashboard
- Automatic Add to Bag disabling when stock reaches zero

### Admin Dashboard

- Protected admin access
- View customer orders
- Total orders
- Revenue overview
- Items ordered
- Update order status
- Inventory management
- Real-time database integration

## Tech Stack

- JavaScript
- React.js
- Vite
- CSS
- Firebase Authentication
- Cloud Firestore
- Cloudflare Workers / Static Assets
- Git & GitHub

## Application Flow

Customer
→ Google Login
→ Browse Products
→ Select Size
→ Add to Bag
→ Place Order
→ Firestore
→ Automatic Inventory Update
→ Admin Dashboard
→ Order Status Update
→ Customer Order History

## Security

Firestore Security Rules are used to separate customer and administrator permissions.

Customers can create and view their own orders, while administrative operations such as order status and inventory updates are restricted to the authorized administrator account.

## Inventory System

Product inventory is synchronized with Cloud Firestore in real time.

When an order is placed, the application validates available stock using a Firestore transaction and automatically decreases inventory. Updated stock is reflected on the storefront without requiring a manual refresh.

## Project Structure

```text
src/
├── assets/
├── Admin.jsx
├── App.jsx
├── App.css
├── firebase.js
├── index.css
├── main.jsx
└── products.js