export function getCartQuantity(item) {
  return Number.isSafeInteger(item.quantity) && item.quantity > 0 ? item.quantity : 1;
}

export function sameCode(item, code) {
  return String(item.Codigo).trim() === String(code).trim();
}

// The detail page toggles a single SKU. Explicit quantities from the chat are additive.
export function addCartItem(cart, product, amount = 1) {
  if (!Number.isSafeInteger(amount) || amount < 1) return cart;
  const existing = cart.find(item => sameCode(item, product.Codigo));
  if (!existing) return [...cart, { ...product, quantity: amount }];
  const quantity = getCartQuantity(existing) + amount;
  if (!Number.isSafeInteger(quantity)) return cart;
  return cart.map(item => item === existing ? { ...item, quantity } : item);
}

export function assistantItem(product, code) {
  const option = product.variants.find(variant => variant.code === code);
  if (!option) return null;
  return {
    Codigo: option.code, Descripcion: option.name, size: option.size, Url1: option.image,
    Familia: product.family, Marca: product.brand, Rubro: product.category,
  };
}
