import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

const PAGES = ["/", "/verificar", "/actualidad", "/legislacion", "/historia", "/pensamiento-critico", "/biblioteca", "/datos", "/donaciones", "/ajustes", "/cuenta", "/acerca", "/verificar?modo=archivo"];

async function expectAccessible(page: Page) {
  const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
  const summary = results.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(" | ")}`);
  expect(summary).toEqual([]);
}

for (const theme of ["light", "dark"] as const) {
  test.describe(`tema ${theme}`, () => {
    test.beforeEach(async ({ page }) => {
      await page.addInitScript((t) => localStorage.setItem("veritas.preferences.v1", JSON.stringify({ theme: t })), theme);
      await page.emulateMedia({ reducedMotion: "reduce" });
    });

    for (const path of PAGES) {
      test(`${path} carga y no tiene infracciones WCAG (incluido el contraste)`, async ({ page }) => {
        const response = await page.goto(path);
        expect(response?.status()).toBe(200);
        await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
        await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
        await expectAccessible(page);
      });
    }
  });
}

test("el buscador del inicio lleva al verificador sin simular un resultado", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("¿Qué quieres comprobar?").fill("Los salarios han subido un 20 %");
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/verificar\?q=/);
  await expect(page.getByRole("status")).toContainText("El motor de verificación aún no está activo");
  await expect(page.getByLabel("Afirmación, noticia o enlace")).toHaveValue("Los salarios han subido un 20 %");
});

test("el buscador muestra un error comprensible si está vacío", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Verificar", exact: true }).click();
  // Next.js añade su propio anunciador de rutas con role="alert"; se busca el del formulario.
  await expect(page.getByRole("search").getByRole("alert")).toContainText("Escribe al menos unas palabras");
});

test("las rutas desconocidas muestran la página de no encontrado", async ({ page }) => {
  const response = await page.goto("/no-existe");
  expect(response?.status()).toBe(404);
  await expect(page.getByRole("heading", { name: "Página no encontrada" })).toBeVisible();
});

test("los ajustes cambian el tamaño del texto y se conservan al recargar", async ({ page }) => {
  await page.goto("/ajustes");
  await page.getByText("Muy grande", { exact: true }).click();
  await expect(page.locator("html")).toHaveAttribute("data-text-size", "muy-grande");
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-text-size", "muy-grande");
  const fontSize = await page.evaluate(() => getComputedStyle(document.documentElement).fontSize);
  expect(parseFloat(fontSize)).toBeGreaterThan(20);
});

test("la navegación por teclado empieza por «Saltar al contenido»", async ({ page }) => {
  await page.goto("/historia");
  await page.keyboard.press("Tab");
  const skip = page.getByRole("link", { name: "Saltar al contenido" });
  await expect(skip).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/#contenido$/);
});

test("las cabeceras de seguridad están presentes", async ({ request }) => {
  const res = await request.get("/");
  expect(res.headers()["x-content-type-options"]).toBe("nosniff");
  expect(res.headers()["x-frame-options"]).toBe("DENY");
  expect(res.headers()["x-powered-by"]).toBeUndefined();
});
