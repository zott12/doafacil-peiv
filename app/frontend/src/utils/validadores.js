export const emailValido = (e) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e.trim());
export const somenteDigitos = (s) => (s || '').replace(/\D/g, '');
export const cnpjValido = (c) => !c || somenteDigitos(c).length === 14;
