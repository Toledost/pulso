import bcrypt from 'bcryptjs';

const COSTO = process.env.NODE_ENV === 'test' ? 4 : 10;

export async function hashear(texto) {
  return bcrypt.hash(texto, COSTO);
}

export async function coincide(texto, hash) {
  return bcrypt.compare(texto, hash);
}
