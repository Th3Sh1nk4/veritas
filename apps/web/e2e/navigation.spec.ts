import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

const PAGES = [
  "/",
  "/verificar",
  "/actualidad",
  "/legislacion",
  "/historia",
  "/pensamiento-critico",
  "/biblioteca",
  "/datos",
  "/donaciones",
  "/ajustes",
  "/cuenta",
  "/acerca",
  "/verificar?modo=archivo",
  "/auditoria-estadistica",
  "/legislacion?id=BOE-A-1978-31229",
];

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
  await expect(page.getByLabel("Afirmación, noticia o enlace")).toHaveValue("Los salarios han subido un 20 %");
  await expect(page.getByText(/Revisa el texto y pulsa «Verificar»/)).toBeVisible();
});

test("sin sesión, verificar pide una cuenta gratuita en lugar de gastar recursos", async ({ page }) => {
  await page.goto("/verificar?q=" + encodeURIComponent("Los salarios han subido un 20 %"));
  await page.getByRole("button", { name: "Verificar", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Necesitas una cuenta gratuita" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Entrar o crear una cuenta" })).toHaveAttribute("href", "/cuenta");
});

test("una investigación ajena o inexistente no se muestra", async ({ page }) => {
  await page.goto("/investigacion/00000000-0000-4000-8000-000000000000");
  // Consulta el Supabase real a través de Internet: margen mayor que el predeterminado (5 s).
  await expect(page.getByRole("heading", { name: "No encontramos esta investigación" })).toBeVisible({ timeout: 15_000 });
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

test("la auditoría estadística calcula con el IPC real del INE", async ({ page }) => {
  await page.goto("/auditoria-estadistica");
  // Datos reales del INE a través de Internet: margen mayor que el predeterminado.
  await expect(page.getByText("Poder adquisitivo", { exact: true })).toBeVisible({ timeout: 20_000 });
  await expect(page.getByText(/serie IPC290751/)).toBeVisible();
  await expect(page.getByText("× 10,0")).toBeVisible();
});

test("el explorador de datos muestra la tasa de paro real del INE con su fuente", async ({ page }) => {
  await page.goto("/datos");
  await expect(page.getByText(/Último dato · T\d 20\d\d/)).toBeVisible({ timeout: 20_000 });
  await expect(page.getByText(/serie EPA423474/)).toBeVisible();
  // Se pulsa la etiqueta visible, como haría una persona (el botón de radio está oculto visualmente).
  await page.locator("label", { hasText: "Deuda pública" }).click();
  await expect(page.getByRole("radio", { name: /Deuda pública/ })).toBeChecked();
  await expect(page.getByText(/Actualizado por la fuente:/)).toBeVisible({ timeout: 20_000 });
});

test("el caso de estudio de los fijos discontinuos usa datos reales y separa lo pendiente", async ({ page }) => {
  await page.goto("/auditoria-estadistica#caso-fijos-discontinuos");
  await expect(page.getByText(/en el tercer trimestre de 2021 había unas [\d.]+ personas/)).toBeVisible({ timeout: 20_000 });
  await expect(page.getByRole("heading", { name: "Lo que no hemos podido verificar" })).toBeVisible();
  await expect(page.getByRole("link", { name: /BOE-A-1985-4112/ })).toBeVisible();
});

test("la Constitución se lee desde el BOE real con su situación y su texto", async ({ page }) => {
  await page.goto("/legislacion?id=BOE-A-1978-31229");
  await expect(page.getByRole("heading", { name: "Constitución Española." })).toBeVisible({ timeout: 20_000 });
  await expect(page.getByText("Vigente", { exact: true })).toBeVisible();
  await expect(page.getByText(/España se constituye en un Estado social y democrático de Derecho/)).toBeVisible({ timeout: 20_000 });
  await page.getByLabel("Ir a").selectOption("a14");
  await expect(page.getByText(/Los españoles son iguales ante la ley/)).toBeVisible({ timeout: 20_000 });
});

test("la búsqueda de legislación devuelve normas reales del BOE", async ({ page }) => {
  await page.goto("/legislacion");
  await page.getByLabel("Palabras del título").fill("vivienda");
  await page.getByRole("button", { name: /Buscar en el BOE/ }).click();
  await expect(page.getByText(/\d+ resultados, de más reciente a más antiguo/)).toBeVisible({ timeout: 20_000 });
});

test("actualidad muestra el BOE real y los últimos datos oficiales a través del intermediario", async ({ page }) => {
  const viaProxy: string[] = [];
  page.on("request", (r) => {
    if (/servicios\.ine\.es|ec\.europa\.eu|www\.boe\.es\/datosabiertos/.test(r.url())) viaProxy.push(`DIRECTA ${r.url()}`);
    if (r.url().includes("/api/fuentes/")) viaProxy.push("intermediario");
  });
  await page.goto("/actualidad");
  await expect(page.getByText(/\d+ disposiciones y anuncios\./)).toBeVisible({ timeout: 20_000 });
  await expect(page.getByText(/^(Lunes|Martes|Miércoles|Jueves|Viernes|Sábado|Domingo), \d{1,2} de [a-z]+ de 20\d\d$/)).toBeVisible();
  const paro = page.locator("li", { hasText: "Tasa de paro" });
  await expect(paro.getByText(/^\d{1,2},\d{1,2} %$/)).toBeVisible({ timeout: 20_000 });
  await expect(page.getByRole("link", { name: /El País/ })).toHaveAttribute("href", "https://elpais.com");
  expect(viaProxy.filter((r) => r.startsWith("DIRECTA"))).toEqual([]);
});

test("el intermediario de fuentes solo acepta consultas de la lista cerrada", async ({ request }) => {
  const ok = await request.get("/api/fuentes/ine/wstempus/js/ES/DATOS_SERIE/EPA423474?nult=1");
  expect(ok.status()).toBe(200);
  expect((await ok.json()).COD).toBe("EPA423474");
  for (const bad of ["/api/fuentes/ine/wstempus/js/ES/OPERACIONES_DISPONIBLES", "/api/fuentes/otra/x", "/api/fuentes/boe/..%2F..%2Fetc"]) {
    expect((await request.get(bad)).status(), bad).toBeGreaterThanOrEqual(400);
  }
});

test("pensamiento crítico: se abre una ficha y se resuelve un ejercicio con el teclado", async ({ page }) => {
  await page.goto("/pensamiento-critico");
  await page.getByText("Ver ejemplo y cómo reconocerlo").first().click();
  await expect(page.getByText("Cómo reconocerlo", { exact: true }).first()).toBeVisible();
  const practice = page.getByRole("region", { name: "Practica" });
  await practice.getByRole("radio", { name: /Ataque a la persona/ }).focus();
  await page.keyboard.press("Space");
  await practice.getByRole("button", { name: "Comprobar" }).press("Enter");
  await expect(practice.getByText("Correcto.")).toBeVisible();
  await practice.getByRole("link", { name: /Leer más sobre/ }).click();
  await expect(page.locator("#ad-hominem details")).toHaveAttribute("open", "");
});

test("biblioteca: la búsqueda filtra los libros y cada uno enlaza a catálogos", async ({ page }) => {
  await page.goto("/biblioteca");
  await page.getByLabel("Buscar por título o autor").fill("orwell");
  await expect(page.getByText("1 libro", { exact: true })).toBeVisible();
  const card = page.locator("li", { has: page.getByRole("heading", { level: 3, name: "1984" }) });
  await expect(card.getByText(/George Orwell · 1949/)).toBeVisible();
  await expect(card.getByRole("link", { name: /Biblioteca Nacional de España/ })).toHaveAttribute("href", /^https:\/\/catalogo\.bne\.es\//);
});

test("historia: la línea del tiempo filtra por ámbito y enlaza la Constitución al explorador jurídico", async ({ page }) => {
  await page.goto("/historia");
  await page.getByRole("button", { name: /^España/ }).click();
  await expect(page.getByRole("button", { name: /^España/ })).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByRole("heading", { level: 3, name: "Declaración Universal de Derechos Humanos" })).toHaveCount(0);
  const item = page.getByRole("listitem", { name: "Constitución de 1978" });
  await expect(item.getByText("29 de diciembre de 1978")).toBeVisible();
  await item.getByRole("link", { name: "Leer el texto vigente en VERITAS" }).click();
  await expect(page).toHaveURL(/\/legislacion\?id=BOE-A-1978-31229$/);
});

test("inicio: la reflexión del día se carga en el navegador con su autor o como pregunta", async ({ page }) => {
  await page.goto("/");
  const card = page.getByRole("region", { name: "Reflexión del día" });
  await expect(card).toBeVisible();
  await expect(card.getByText("Cargando la reflexión de hoy…")).toHaveCount(0);
  await expect(card.getByText(/Comprobada palabra por palabra en|Pregunta para pensar, escrita por VERITAS/)).toBeVisible();
});

test("verificar: lee el texto de una captura en el propio navegador y permite verificarlo", async ({ page }) => {
  test.setTimeout(90_000);
  // Se fabrica una «captura» con un texto conocido: así la prueba no depende de imágenes de terceros.
  await page.setContent(
    `<div id="captura" style="width:900px;padding:40px;background:#fff;color:#000;font:32px Arial,sans-serif">El paro bajó al 10,5 por ciento en el tercer trimestre</div>`,
  );
  const png = await page.locator("#captura").screenshot();
  const requests: string[] = [];
  page.on("request", (r) => requests.push(r.url()));

  await page.goto("/verificar?modo=archivo");
  await page.locator('input[type="file"]').setInputFiles({ name: "captura.png", mimeType: "image/png", buffer: png });
  await page.getByRole("button", { name: "Verificar archivo" }).click();
  await expect(page.getByRole("heading", { name: "Texto leído en la imagen" })).toBeVisible({ timeout: 60_000 });
  const text = page.getByLabel("Texto para verificar");
  await expect(text).toHaveValue(/paro baj[oó] al 10,5 por ciento/);

  // Todo sale del propio VERITAS: ni la imagen ni el motor pasan por otros servidores.
  const origin = new URL(page.url()).origin;
  expect(requests.filter((u) => !u.startsWith(origin) && !u.startsWith("data:") && !u.startsWith("blob:"))).toEqual([]);

  await page.getByRole("button", { name: "Verificar este texto" }).click();
  await expect(page).toHaveURL(/\/verificar\?q=El\+paro|\/verificar\?q=El%20paro/);
});
