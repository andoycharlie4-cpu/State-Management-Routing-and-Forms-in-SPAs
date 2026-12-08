// Small Redux-style store with localStorage persistence.
const STORAGE_KEY = "sari-sari-store-taluglog-v1";

const initialState = {
  users: [],
  session: null,
  cart: {},
  orders: []
};

function loadState() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
    return saved ? { ...initialState, ...saved } : initialState;
  } catch {
    return initialState;
  }
}

function reducer(state, action) {
  switch (action.type) {
    case "cart/add":
      return {
        ...state,
        cart: { ...state.cart, [action.id]: Math.min((state.cart[action.id] || 0) + 1, 20) }
      };
    case "cart/set": {
      const cart = { ...state.cart };
      if (action.qty <= 0) delete cart[action.id];
      else cart[action.id] = Math.min(action.qty, 20);
      return { ...state, cart };
    }
    case "cart/clear":
      return { ...state, cart: {} };
    case "auth/signup":
      return { ...state, users: [...state.users, action.user], session: action.user.email };
    case "auth/login":
      return { ...state, session: action.email };
    case "auth/logout":
      return { ...state, session: null };
    case "order/place":
      return { ...state, orders: [action.order, ...state.orders], cart: {} };
    default:
      return state;
  }
}

let state = loadState();
const subscribers = new Set();

export const store = {
  getState: () => state,
  dispatch(action) {
    state = reducer(state, action);
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch { /* storage may be unavailable */ }
    subscribers.forEach(callback => callback(state, action));
  },
  subscribe(callback) {
    subscribers.add(callback);
    return () => subscribers.delete(callback);
  }
};

export const getCartLines = currentState => Object.entries(currentState.cart)
  .map(([id, qty]) => ({ product: PRODUCTS_LOOKUP(Number(id)), qty }))
  .filter(line => line.product);

function PRODUCTS_LOOKUP(id) {
  // Imported lazily by lookup to keep this module independent of page rendering.
  return productList.find(product => product.id === id);
}
import { PRODUCTS as productList } from "./data.js";

export const getCartCount = currentState =>
  Object.values(currentState.cart).reduce((total, qty) => total + qty, 0);

export const getCartTotal = currentState =>
  getCartLines(currentState).reduce((total, line) => total + line.product.price * line.qty, 0);

export const getCurrentUser = currentState =>
  currentState.users.find(user => user.email === currentState.session) || null;
