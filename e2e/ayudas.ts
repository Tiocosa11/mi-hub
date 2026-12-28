// 29: lo que usan varios archivos de pruebas de punta a punta (antes vivía en uhb.e2e.ts)
import { expect, Page } from '@playwright/test';

export const CONTRASENA = 'contrasena-de-prueba-123';

// Un correo que no existe todavía: así cada prueba empieza con una cuenta  nueva y vacía
export function correoNuevo(): string {
    return `e2e-${Date.now()}-${Math.floor(Math.random() * 10000)}@ejemplo.com`;
}

// Crea una cuenta desde la pantalla de entrar. Al crearla, el Hub entra solo
export async function crearCuenta(page: Page, correo = correoNuevo()): Promise<string> {
    await page.getByRole('button', { name: '¿No tienes cuenta? Crea una' }).click();
    await page.getByLabel('Correo').fill(correo);
    await page.getByLabel('Contraseña', { exact: true }).fill(CONTRASENA);
    await page.getByLabel('Repite la contraseña').fill(CONTRASENA);
    await page.getByRole('button', { name: 'Crear cuenta' }).click();
    await expect(page.getByRole('button', { name: 'Salir' })).toBeVisible();
    return correo;
}