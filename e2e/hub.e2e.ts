// 25: pruebas de punta a punta. El hub de verdad, en un navegador de verdad, contra tu API de verdad
import { expect, Page, test } from '@playwright/test';

const CONTRASENA = 'contrasena-de-prueba-123';

// Un correo que no existe todavía: así cada prueba empieza con una cuenta nueva y vacía
function correoNuevo(): string {
    return `e2e-${Date.now()}-${Math.floor(Math.random() * 10000)}@ejemplo.com`;
}

// Crea una cuenta desde la pantalla de entrar. Al crearla, el Hub entra solo
async function crearCuenta(page: Page, correo = correoNuevo()): Promise<string> {
    await page.getByRole('button', { name: '¿No tienes cuenta? Crea una' }).click();
    await page.getByLabel('Correo').fill(correo);
    await page.getByLabel('Contraseña', { exact: true }).fill(CONTRASENA); // 27 E3: exact, porque "Repite la contraseña" también la contiene
    await page.getByLabel('Repite la contraseña').fill(CONTRASENA); // 27 E3
    await page.getByRole('button', { name: 'Crear cuenta' }).click();
    await expect(page.getByRole('button', { name: 'Salir' })).toBeVisible();
    return correo;
}

test('sin sesión te manda a entrar, y al entrar te regresa a donde ibas', async ({ page }) => {
    await page.goto('/gastos');
    await expect(page).toHaveURL(/\/entrar\?volver=/);
    await crearCuenta(page);
    await expect(page).toHaveURL('/gastos');
});

test('un pendiente se agrega, se marca y sigue ahí después de recargar', async ({ page }) => {
    await page.goto('/entrar');
    await crearCuenta(page);
    await page.goto('/pendientes');

    await page.getByPlaceholder('Nuevo pendiente').fill('Pagar la luz');
    await page.getByRole('button', { name: 'Agregar' }).click();
    await page.getByRole('checkbox', { name: 'Marcar Pagar la luz' }).check();
    await expect(page.getByText('Por hacer: 0 · Hechos: 1')).toBeVisible();


    await page.reload();
    await expect(page.getByRole('checkbox', { name: 'Marcar Pagar la luz' })).toBeChecked();
});

test('un pendiente con HTML se ve como texto (XSS, módulo 24)', async ({ page }) => {
    let huboAlerta = false;
    page.on('dialog', async (dialogo) => {
        huboAlerta = true;
        await dialogo.dismiss();
    });
    await page.goto('/entrar');
    await crearCuenta(page);
    await page.goto('/pendientes');

    const malo = '<img src=x onerror=alert(1)>';
    await page.getByPlaceholder('Nuevo pendiente').fill(malo);
    await page.getByRole('button', { name: 'Agregar' }).click();
    await expect(page.getByText(malo)).toBeVisible(); // se ve el texto tal cual
    await expect(page.locator('main img')).toHaveCount(0); // y no hay ninguna imágen
    expect(huboAlerta).toBe(false);
});

test('cada quien ve solo lo suyo', async ({ browser }) => {
    // Dos navegadores separados, como dos personas en dos computadoras
    const fede = await browser.newPage();
    const ana = await browser.newPage();

    await fede.goto('/entrar');
    await crearCuenta(fede);
    await fede.goto('/pendientes');
    await fede.getByPlaceholder('Nuevo pendiente').fill('Secreto de Fede');
    await fede.getByRole('button', { name: 'Agregar' }).click();
    await expect(fede.getByText('Secreto de Fede')).toBeVisible();

    await ana.goto('/entrar');
    await crearCuenta(ana);
    await ana.goto('/pendientes');
    await expect(ana.getByText('No tienes pendientes. ¡Bien!')).toBeVisible();
    await expect(ana.getByText('Secreto de Fede')).toHaveCount(0);

    await fede.close();
    await ana.close();
});

// 25 E1: un gasto se guarda y suma al total del mes
test('un gasto se guarda y se suma al total del mes', async ({ page }) => {
    await page.goto('/entrar');
    await crearCuenta(page);
    await page.goto('/gastos');

    // En Gastos hay dos "Categoria"(la del formulario y la del filtro): buscamos solo en el formulario
    const formulario = page.locator('form');
    await formulario.getByLabel('Concepto').fill('Tacos');
    await formulario.getByLabel('Monto').fill('85.50');
    await formulario.getByLabel('Categoría').selectOption({ label: 'Alimentos' });
    await formulario.getByRole('button', { name: 'Guardar gasto' }).click();

    await expect(page.getByRole('button', { name: 'Tacos' })).toBeVisible();
    await expect(page.getByText('Este mes llevas')).toContainText('85.50');
});

// 25 E2: el inventario, de punta a punta (con ayuda de codegen)
test('un artículo nuevo te lleva a su detalle, y el +1 se queda al recargar', async ({ page }) => {
    await page.goto('/entrar');
    await crearCuenta(page);
    await page.goto('/inventario');

    await page.getByRole('link', { name: '+ Nuevo artículo' }).click();
    await page.getByLabel('Nombre').fill('Café');
    await page.getByLabel('Cantidad').fill('2');
    await page.getByLabel('Avísame cuando queden').fill('1');
    await page.getByRole('button', { name: 'Agregar al inventario' }).click();
    await expect(page.getByRole('heading', { name: 'Café' })).toBeVisible();

    await page.getByRole('link', { name: '← Todo el inventario' }).click();
    const fila = page.getByRole('listitem').filter({ hasText: 'Café' });
    await fila.getByRole('button', { name: '+' }).click();
    await expect(fila.locator('strong')).toHaveText('3');

    await page.reload();
    await expect(fila.locator('strong')).toHaveText('3');
});
// 25 E4: cerrar sesión en todos lados, con dos "dispositivos"
test('cerrar sesión en todos lados saca también al otro dispositivo', async ({ browser }) => {
    const mac = await browser.newPage();
    const celular = await browser.newPage();

    await mac.goto('/entrar');
    const correo = await crearCuenta(mac);

    // En el celular entras con la misma cuenta
    await celular.goto('/entrar');
    await celular.getByLabel('Correo').fill(correo);
    await celular.getByLabel('Contraseña').fill(CONTRASENA);
    await celular.getByRole('button', { name: 'Entrar', exact: true }).click();
    await expect(celular.getByRole('button', { name: 'Salir' })).toBeVisible();

    // En tu Mac: Ajustes → Cerrar sesión en todos lados
    await mac.goto('/ajustes');
    await mac.getByRole('button', { name: 'Cerrar sesión en todos lados' }).click();
    await expect(mac).toHaveURL(/\/entrar/);

    // El celular todavía tiene su token, pero ya no sirve: al pedir algo, la API dice 401
    await celular.goto('/pendientes');
    await expect(celular).toHaveURL(/\/entrar/);

    await mac.close();
    await celular.close();
});

// 26 E4: Ajustes dice qué version es tu Hub, y con qué Angular está hecho
test('Ajustes dice la versión del Hub y la de Angular', async ({ page }) => {
    await page.goto('/entrar');
    await crearCuenta(page);
    await page.goto('/ajustes');

    await expect(page.getByText(/Mi Hub 1\.0\.0 · hecho con Angular 22\./)).toBeVisible();
});

// 27 E4: la API dice 409 (ese correo ya tiene cuenta), y el Hub lo pone junto al correo
test('crear cuenta con un correo que ya existe lo dice junto al correo', async ({ page, browser}) => {
    await page.goto('/entrar');
    const correo = await crearCuenta(page);


    const otra = await browser.newPage(); // otro navegador, sin sesión
    await otra.goto('/entrar');
    await otra.getByRole('button', { name: '¿No tienes cuenta? Crea una' }).click();
    await otra.getByLabel('Correo').fill(correo);
    await otra.getByLabel('Contraseña', { exact: true }).fill(CONTRASENA);
    await otra.getByLabel('Repite la contraseña').fill(CONTRASENA);
    await otra.getByRole('button', { name: 'Crear cuenta' }).click();

    await expect(otra.getByText('Ya hay una cuenta con ese correo.')).toBeVisible();
    await expect(otra).toHaveURL(/\/entrar/);
});