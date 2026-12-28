// 29: un robot que revisa la accesibilidad de cada pantalla con axe
import AxeBuilder from '@axe-core/playwright';
import { expect, Page, test } from '@playwright/test';
import { crearCuenta } from './ayudas';

// axe revisa la página como está ahorita, y regresa lo que encontró:
// qué regla (por ejemplo color-contrast), qué tan grave, y en qué elementos
async function problemas(page: Page, donde: string): Promise<string[]> {
  const resultado = await new AxeBuilder({ page }).analyze();
  return resultado.violations.map(
    (v) => `${donde} → ${v.id} (${v.impact}): ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`,
  );
}

const PAGINAS = [
  '/',
  '/pendientes',
  '/gastos',
  '/habitos',
  '/inventario',
  '/buscar',
  '/dashboard',
  '/ajustes',
];

test('entrar, también con sus errores a la vista', async ({ page }) => {
  await page.goto('/entrar');
  const encontrados = await problemas(page, '/entrar');
  await page.getByRole('button', { name: 'Entrar', exact: true }).click();
  await expect(page.getByText('Escribe un correo válido.')).toBeVisible();
  encontrados.push(...(await problemas(page, '/entrar con errores')));
  expect(encontrados).toEqual([]);
});

for (const tema of ['claro', 'oscuro']) {
  test(`todas las páginas, en modo ${tema}`, async ({ page }) => {
    test.setTimeout(60_000);
    await page.goto('/entrar');
    await crearCuenta(page);
    if (tema === 'oscuro') {
      await page.getByRole('button', { name: 'Cambiar a modo oscuro' }).click();
    }
    // Revisa todas, y al final dice todo lo que encontró (no solo lo de la primera)
    const encontrados: string[] = [];
    for (const ruta of PAGINAS) {
      await page.goto(ruta);
      await expect(page.getByRole('heading', { level: 2 }).first()).toBeVisible();
      encontrados.push(...(await problemas(page, ruta)));
    }
    expect(encontrados).toEqual([]);
  });
}

// 29 E1: lo que oye un lector de pantalla enla caja del correo
test('en entrar, el error se oye junto con la caja, y el cursor va a ella', async ({ page }) => {
  await page.goto('/entrar');
  await page.getByRole('button', { name: 'Entrar', exact: true }).click();
  const correo = page.getByRole('textbox', { name: 'Correo' });
  await expect(correo).toBeFocused();
  await expect(correo).toHaveAccessibleName('Correo');
  await expect(correo).toHaveAccessibleDescription('Escribe un correo válido.');
  await expect(correo).toHaveAttribute('aria-invalid', 'true');
});

// 29 E2
test('con el menú colapsado, todo conserva su nombre', async ({ page }) => {
  await page.goto('/entrar');
  await crearCuenta(page);
  await page.getByRole('button', { name: 'Colapsar' }).click();
  await expect(page.getByRole('button', { name: 'Expandir menú' })).toHaveAttribute(
    'aria-expanded',
    'false',
  );
  await expect(page.getByRole('link', { name: 'Gastos' })).toHaveText('G');
  await expect(page.getByRole('button', { name: 'Salir' })).toBeVisible();
  expect(await problemas(page, 'menú colapsado')).toEqual([]);
});

// 29 E3: el calendario de un hábito, con el teclado y como lo oye el lector de pantalla
test('el calendario de un háito dice qué día es y si está hecho', async ({ page }) => {
  await page.goto('/entrar');
  await crearCuenta(page);
  await page.goto('/habitos');
  await page.getByPlaceholder('Nuevo hábito').fill('Leer');
  await page.getByRole('button', { name: 'Agregar' }).click();
  await page.getByRole('button', { name: 'Leer', exact: true }).click();

  const hoy = page
    .getByRole('group', { name: 'Últimos 28 días de Leer' })
    .getByRole('button', { name: /\(hoy\)/ });
  await expect(hoy).toHaveAttribute('aria-pressed', 'false');
  await hoy.focus();
  await page.keyboard.press('Enter'); // con el teclado, no con el mouse
  await expect(hoy).toHaveAttribute('aria-pressed', 'true');
  expect(await problemas(page, 'hábito con el calendario')).toEqual([]);
  await page.getByRole('button', { name: 'Cambiar a modo oscuro' }).click();
  expect(await problemas(page, 'hábito con calendario, oscuro')).toEqual([]);
});