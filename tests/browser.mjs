import assert from 'node:assert/strict';
import { mkdir, readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const origin = 'https://www.instagram.com';
const extension = fileURLToPath(new URL('../dist/', import.meta.url));
const reportPath = fileURLToPath(new URL('../test-results/fixture-report.pdf', import.meta.url));
const fixture = await readFile(new URL('./fixtures/profile-reels.simulated.html', import.meta.url), 'utf8');
const progressive = await readFile(new URL('./fixtures/progressive.simulated.html', import.meta.url), 'utf8');
const edgeFixture = await readFile(new URL('./fixtures/profile-reels-edge.simulated.html', import.meta.url), 'utf8');
const context = await chromium.launchPersistentContext('', {
  channel: 'chromium',
  headless: true,
  colorScheme: 'light',
  args: ['--disable-extensions-except=' + extension, '--load-extension=' + extension],
});
try {
  const page = context.pages()[0];
  page.setDefaultTimeout(10_000);
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await context.route('**/*', async (route) => {
    const url = new URL(route.request().url());
    if (url.origin !== origin) {
      await route.abort();
      return;
    }
    if (url.pathname === '/fixture.svg') {
      await route.fulfill({ contentType: 'image/svg+xml', body:
        '<svg xmlns="http://www.w3.org/2000/svg" width="36" height="36"><rect width="36" height="36" fill="#597c94"/></svg>' });
      return;
    }
    await route.fulfill({ contentType: 'text/html', body: fixture, headers: {
      'Content-Security-Policy': "default-src 'none'; img-src 'self'; style-src 'unsafe-inline'",
    } });
  });

  const host = page.locator('[data-instagram-sorter]');
  const analyze = host.getByRole('button', { name: 'Analizar Reels' });
  const orderButton = host.getByRole('button', { name: 'Ordenar' });
  const restore = host.getByRole('button', { name: 'Restaurar' });
  const exportButton = host.getByRole('button', { name: 'Exportar PDF' });
  const metric = host.getByLabel('Métrica');
  const direction = host.getByLabel('Dirección');
  const resultIds = () => host.getByRole('list').getByRole('link').evaluateAll((links) =>
    links.map((link) => link.getAttribute('href').split('/').at(-2)));
  const assertCount = (count) => host.getByText('Reels detectados: ' + count, { exact: true }).waitFor();

  await page.goto(origin + '/example/');
  assert.equal(await host.count(), 0);
  await page.evaluate(() => history.pushState({}, '', '/example/reels/?fixture=1#grid'));
  await analyze.waitFor();
  assert.equal(await host.count(), 1);
  assert.equal(await exportButton.isDisabled(), true);
  assert.equal(await host.evaluate((node) => node.nextElementSibling.id), 'native-grid');
  await assertCount(0);
  await analyze.focus();
  await page.keyboard.press('Enter');
  await assertCount(4);
  assert.equal(await metric.evaluate((select) => select.getRootNode().activeElement === select), true);
  assert.equal(await host.getByText('Visualizaciones: 3/4', { exact: true }).count(), 1);
  assert.equal(await host.getByText('Likes: 3/4', { exact: true }).count(), 1);
  assert.equal(await host.getByText('Comentarios: 3/4', { exact: true }).count(), 1);
  assert.deepEqual(await resultIds(), ['A001', 'B002', 'C003', 'D004']);

  const sorts = [
    ['views', 'desc', ['A001', 'B002', 'D004', 'C003']],
    ['views', 'asc', ['B002', 'D004', 'A001', 'C003']],
    ['likes', 'desc', ['B002', 'D004', 'A001', 'C003']],
    ['likes', 'asc', ['A001', 'B002', 'D004', 'C003']],
    ['comments', 'desc', ['D004', 'C003', 'B002', 'A001']],
    ['comments', 'asc', ['B002', 'C003', 'D004', 'A001']],
  ];
  for (const [key, sense, ids] of sorts) {
    await metric.selectOption(key);
    await direction.selectOption(sense);
    await orderButton.click();
    await host.getByRole('list').getByRole('link').first().getByText('Abrir Reel ' + ids[0]).waitFor();
    assert.deepEqual(await resultIds(), ids);
  }

  await page.evaluate((html) => {
    window.addEventListener('scroll', () => {
      const grid = document.querySelector('#native-grid');
      grid.insertAdjacentHTML('beforeend', html + html);
    }, { once: true });
  }, progressive);
  await page.mouse.move(25, 680);
  await page.mouse.wheel(0, 650);
  await assertCount(5);
  assert.deepEqual(await resultIds(), ['B002', 'C003', 'D004', 'A001', 'E005']);
  assert.equal(await host.count(), 1);
  await restore.click();
  await host.getByText('Orden original de detección', { exact: true }).waitFor();
  assert.deepEqual(await resultIds(), ['A001', 'B002', 'C003', 'D004', 'E005']);

  await page.evaluate(() => {
    const grid = document.querySelector('#native-grid');
    for (let index = 1; index <= 66; index++) {
      grid.insertAdjacentHTML('beforeend', '<article><a href="/reel/Extra' + index +
        '/"><span>' + index + ' views</span></a></article>');
    }
  });
  await assertCount(71);
  await metric.selectOption('views');
  await direction.selectOption('desc');
  await orderButton.click();
  await host.getByText('Visualizaciones · mayor a menor', { exact: true }).waitFor();
  const shown = await resultIds();
  const downloadEvent = page.waitForEvent('download');
  await exportButton.click();
  const download = await downloadEvent;
  assert.match(download.suggestedFilename(), /^instagram_report_example_\d{4}-\d{2}-\d{2}\.pdf$/);
  await mkdir(new URL('../test-results/', import.meta.url), { recursive: true });
  await download.saveAs(reportPath);
  const pdf = await readFile(reportPath, 'latin1');
  assert.ok((pdf.match(/\/Type \/Page\b/g) ?? []).length > 1);
  assert.deepEqual([...pdf.matchAll(/\/URI \(https:\/\/www\.instagram\.com\/reel\/([^/]+)\/\)/g)]
    .map((match) => match[1]), shown);

  const panel = host.getByRole('region', { name: 'Instagram Sorter V1' });
  const light = await panel.evaluate((node) => getComputedStyle(node).backgroundColor);
  await page.emulateMedia({ colorScheme: 'dark' });
  const dark = await panel.evaluate((node) => getComputedStyle(node).backgroundColor);
  assert.equal(light, 'rgb(255, 255, 255)');
  assert.equal(dark, 'rgb(24, 26, 30)');

  await page.evaluate(() => history.pushState({}, '', '/second/reels/'));
  await analyze.waitFor();
  await assertCount(0);
  await analyze.click();
  await host.getByText('Aún no se detectan Reels.', { exact: false }).waitFor();
  await page.evaluate(() => {
    document.querySelector('#native-grid').innerHTML =
      '<article><a href="/reel/Second01/"><span>2 views</span></a></article>';
  });
  await assertCount(1);
  assert.deepEqual(await resultIds(), ['Second01']);
  assert.equal(await host.count(), 1);
  await host.getByRole('link', { name: 'Abrir Reel Second01' }).click();
  await page.waitForURL(origin + '/reel/Second01/');
  await host.waitFor({ state: 'detached' });

  await page.evaluate(() => {
    document.querySelector('main').remove();
    history.pushState({}, '', '/unavailable/reels/');
  });
  await analyze.click();
  await host.getByText('No se encontró el área de Reels.', { exact: false }).waitFor();
  await page.evaluate(() => history.pushState({}, '', '/reels/'));
  await host.waitFor({ state: 'detached' });
  await page.evaluate((html) => {
    const main = document.createElement('main');
    main.innerHTML = html;
    document.body.append(main);
    history.pushState({}, '', '/example/reels/?hl=es');
  }, edgeFixture);
  await analyze.click();
  await assertCount(3);
  await host.getByText('Visualizaciones: 3/3', { exact: true }).waitFor();
  await orderButton.click();
  assert.deepEqual(await resultIds(), ['TileA', 'TileC', 'TileB']);
  const results = host.getByRole('list', { name: 'Reels en el orden aplicado' });
  assert.equal(await results.locator('img').count(), 2);
  await host.getByText('Likes: 0/3', { exact: true }).waitFor();
  await page.locator('a[data-hover-reel][href*="/TileA/"]').hover();
  await host.getByText('Likes: 1/3', { exact: true }).waitFor();
  await page.locator('a[data-hover-reel][href*="/TileC/"]').hover();
  await host.getByText('Comentarios: 2/3', { exact: true }).waitFor();
  await metric.selectOption('comments');
  await orderButton.click();
  await host.getByText('Comentarios · mayor a menor', { exact: true }).waitFor();
  assert.deepEqual(await resultIds(), ['TileC', 'TileA', 'TileB']);
  await metric.selectOption('likes');
  await direction.selectOption('asc');
  await orderButton.click();
  await host.getByText('Likes · menor a mayor', { exact: true }).waitFor();
  assert.deepEqual(await resultIds(), ['TileC', 'TileA', 'TileB']);
  assert.equal(await results.locator('img').count(), 2);

  await metric.selectOption('outlier');
  await host.getByText('Para calcular el Outlier hace falta', { exact: false }).waitFor();
  assert.equal(await orderButton.isDisabled(), true);
  await page.evaluate(() => {
    const main = document.querySelector('main');
    main.insertAdjacentHTML('afterbegin',
      '<header><h2>example</h2><a href="#"><span title="200.000">200 mil</span> seguidores</a></header>');
    main.querySelector('a[data-hover-reel][href*="/TileA/"]').insertAdjacentHTML('beforeend',
      '<span>1.000.000 visualizaciones</span>');
  });
  await host.getByText('Seguidores del perfil: 200,000.', { exact: false }).waitFor();
  await results.getByText('x5', { exact: true }).waitFor();
  await orderButton.click();
  await host.getByText('Outlier · menor a mayor', { exact: true }).waitFor();
  assert.deepEqual(await resultIds(), ['TileB', 'TileC', 'TileA']);
  await direction.selectOption('desc');
  await orderButton.click();
  await host.getByText('Outlier · mayor a menor', { exact: true }).waitFor();
  assert.deepEqual(await resultIds(), ['TileA', 'TileC', 'TileB']);
  const outlierDownload = page.waitForEvent('download');
  await exportButton.click();
  const outlierPath = await (await outlierDownload).path();
  const outlierPdf = await readFile(outlierPath, 'latin1');
  assert.match(outlierPdf, /\(x5\)/);
  assert.deepEqual([...outlierPdf.matchAll(/\/URI \(https:\/\/www\.instagram\.com\/reel\/([^/]+)\/\)/g)]
    .map((match) => match[1]), ['TileA', 'TileC', 'TileB']);

  await page.locator('header a').evaluate((element) => { element.innerHTML = '0 seguidores'; });
  await host.getByText('Para calcular el Outlier hace falta', { exact: false }).waitFor();
  assert.equal(await orderButton.isDisabled(), true);
  assert.deepEqual(errors, []);
  console.log('Chromium: extensión MV3, navegación SPA, ordenamiento, scroll, temas y descarga PDF verificados con fixtures.');
} finally {
  await context.close();
}
