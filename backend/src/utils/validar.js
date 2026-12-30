import { ErrorApp } from './errores.js';

export function entero(valor, nombre, { min, max } = {}) {
  const n = Number(valor);
  if (!Number.isInteger(n)) throw new ErrorApp(400, `${nombre} debe ser un número entero`);
  if (min !== undefined && n < min) throw new ErrorApp(400, `${nombre} debe ser al menos ${min}`);
  if (max !== undefined && n > max) throw new ErrorApp(400, `${nombre} debe ser como máximo ${max}`);
  return n;
}

export function texto(valor, nombre, { max = 500, opcional = false } = {}) {
  if (!valor && opcional) return undefined;
  if (!valor || typeof valor !== 'string' || !valor.trim()) throw new ErrorApp(400, `${nombre} es requerido`);
  if (valor.length > max) throw new ErrorApp(400, `${nombre} no puede superar ${max} caracteres`);
  return valor.trim();
}

export function opcion(valor, nombre, opciones) {
  if (!opciones.includes(valor)) throw new ErrorApp(400, `${nombre} debe ser uno de: ${opciones.join(', ')}`);
  return valor;
}

export function fecha(valor, nombre) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(valor)) throw new ErrorApp(400, `${nombre} debe tener formato AAAA-MM-DD`);
  return valor;
}

export function id(valor) {
  const n = Number(valor);
  if (!Number.isInteger(n) || n < 1) throw new ErrorApp(400, 'ID inválido');
  return n;
}

export function telefono(valor, nombre, { opcional = false } = {}) {
  if (!valor && opcional) return undefined;
  const limpio = String(valor).replace(/\D/g, '');
  if (limpio.length < 10 || limpio.length > 15) throw new ErrorApp(400, `${nombre}: formato de teléfono inválido (10-15 dígitos)`);
  return limpio;
}
