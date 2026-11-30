import { expect, test } from "@playwright/test";

test("en móvil, la barra inferior y el menú dan acceso a todas las secciones", async ({ page, isMobile }) => {
  test.skip(!isMobile, "Solo en el proyecto móvil");
  await page.goto("/");
  const quick = page.getByRole("navigation", { name: "Accesos rápidos" });
  await expect(quick).toBeVisible();
  await quick.getByRole("button", { name: "Menú" }).click();
  const dialog = page.getByRole("dialog", { name: "Menú de secciones" });
  await expect(dialog).toBeVisible();
  await dialog.getByRole("link", { name: "Legislación" }).click();
  await expect(page).toHaveURL(/\/legislacion$/);
  await expect(dialog).toBeHidden();
  await expect(page.getByRole("heading", { level: 1, name: "Legislación" })).toBeVisible();
});

test("en escritorio, la barra lateral muestra la sección activa", async ({ page, isMobile }) => {
  test.skip(isMobile, "Solo en el proyecto de escritorio");
  await page.goto("/biblioteca");
  const sidebar = page.getByRole("navigation", { name: "Secciones" });
  await expect(sidebar.getByRole("link", { name: "Biblioteca" })).toHaveAttribute("aria-current", "page");
});

test("los elementos táctiles miden al menos 44 px", async ({ page, isMobile }) => {
  test.skip(!isMobile, "Solo en el proyecto móvil");
  await page.goto("/");
  const targets = page.locator("nav[aria-label='Accesos rápidos'] a, nav[aria-label='Accesos rápidos'] button, form[role='search'] button");
  const count = await targets.count();
  expect(count).toBeGreaterThan(0);
  for (let i = 0; i < count; i++) {
    const box = await targets.nth(i).boundingBox();
    expect(box!.height).toBeGreaterThanOrEqual(44);
    expect(box!.width).toBeGreaterThanOrEqual(44);
  }
});
