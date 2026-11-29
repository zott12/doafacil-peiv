import { describe, expect, it } from 'vitest';
import { diasRestantes, numero } from './formatadores';
import { cnpjValido, emailValido } from './validadores';

describe('formatadores', () => {
  it('formata números no padrão brasileiro', () => {
    expect(numero(1234)).toBe('1.234');
  });
  it('calcula os dias restantes da campanha', () => {
    expect(diasRestantes(null)).toBeNull();
    expect(diasRestantes(new Date(Date.now() - 86400000))).toBe('Encerrada');
    expect(diasRestantes(new Date(Date.now() + 3 * 86400000 - 1000))).toBe('Faltam 3 dias');
  });
});

describe('validadores', () => {
  it('valida e-mail', () => {
    expect(emailValido('ana@doafacil.app')).toBe(true);
    expect(emailValido('ana@')).toBe(false);
  });
  it('aceita CNPJ vazio ou com 14 dígitos', () => {
    expect(cnpjValido('')).toBe(true);
    expect(cnpjValido('12.345.678/0001-90')).toBe(true);
    expect(cnpjValido('123')).toBe(false);
  });
});
