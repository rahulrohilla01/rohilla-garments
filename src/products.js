import womenJeans from './assets/women-jeans.png'
import womenKurti from './assets/women-kurti.png'
import womenSaree from './assets/women-saree.png'
import menJeans from './assets/men-jeans.png'
import menShirt from './assets/men-shirt.png'
import menJacket from './assets/men-jacket.png'

const products = [
  {
    id: 1,
    gender: 'Women',
    category: 'Jeans',
    name: 'High-waist jeans',
    price: 899,
    stock: 10,
    sizes: ['28', '30', '32', '34', '36'],
    image: womenJeans,
  },
  {
    id: 2,
    gender: 'Women',
    category: 'Kurti',
    name: 'Printed kurti',
    price: 549,
    stock: 10,
    sizes: ['S', 'M', 'L', 'XL'],
    image: womenKurti,
  },
  {
    id: 3,
    gender: 'Women',
    category: 'Saree',
    name: 'Georgette saree',
    price: 1199,
    stock: 10,
    sizes: ['Free Size'],
    image: womenSaree,
  },
  {
    id: 4,
    gender: 'Men',
    category: 'Jeans',
    name: 'Slim-fit jeans',
    price: 999,
    stock: 10,
    sizes: ['28', '30', '32', '34', '36'],
    image: menJeans,
  },
  {
    id: 5,
    gender: 'Men',
    category: 'Shirt',
    name: 'Check shirt',
    price: 649,
    stock: 10,
    sizes: ['S', 'M', 'L', 'XL'],
    image: menShirt,
  },
  {
    id: 6,
    gender: 'Men',
    category: 'Jacket',
    name: 'Winter jacket',
    price: 1599,
    stock: 10,
    sizes: ['M', 'L', 'XL', 'XXL'],
    image: menJacket,
  },
]

export default products