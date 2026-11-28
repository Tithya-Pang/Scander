import {fetchPublicRestaurantInfo} from '../services/publicRestaurantService';
import { createContext, useContext, useState, useEffect } from 'react';

const CartContext = createContext(null);

export function CartProvider({ children }) {
  const [business,setBusiness]=useState(null);
  const [businessError,setBusinessError]=useState('');
  useEffect(()=>{let active=true;const refresh=()=>fetchPublicRestaurantInfo().then(d=>{if(active){setBusiness(d);setBusinessError('');}}).catch(()=>{if(active)setBusinessError('Restaurant settings unavailable.');});refresh();const timer=setInterval(refresh,30000);return()=>{active=false;clearInterval(timer);};},[]);
  const taxRate=Number(business?.tax_rate ?? 8);
  const money=value=>business?.display_currency==='KHR' ? `៛${Math.round(value*Number(business.khr_per_usd)).toLocaleString('en-US')}` : `$${Number(value).toFixed(2)}`;
  const [items, setItems] = useState([]);
  const [instructions, setInstructions] = useState('');
  function addItem(item) {
    setItems(current => current.some(entry => entry.id === item.id)
      ? current.map(entry => entry.id === item.id ? { ...entry, quantity: entry.quantity + 1 } : entry)
      : [...current, { ...item, quantity: 1 }]);
  }
  function changeQuantity(id, change) {
    setItems(current => current.map(item => item.id === id
      ? { ...item, quantity: item.quantity + change } : item).filter(item => item.quantity > 0));
  }
  function clearCart() { setItems([]); setInstructions(''); }
  const subtotalCents = items.reduce((sum, item) => sum + Math.round(item.price * 100) * item.quantity, 0);
  const taxCents = Math.round(subtotalCents * taxRate / 100);
  const count = items.reduce((sum, item) => sum + item.quantity, 0);
  return <CartContext.Provider value={{ business,businessError,taxRate,money,items, instructions, setInstructions, addItem,
    changeQuantity, clearCart, count, subtotal: subtotalCents / 100,
    tax: taxCents / 100, total: (subtotalCents + taxCents) / 100 }}>{children}</CartContext.Provider>;
}

export function useCart() {
  const cart = useContext(CartContext);
  if (!cart) throw new Error('useCart must be used inside CartProvider');
  return cart;
}
