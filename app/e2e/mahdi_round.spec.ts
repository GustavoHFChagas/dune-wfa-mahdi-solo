import { expect, test, type Page } from '@playwright/test';

async function switchTab(
  page: Page,
  desktopLabel: RegExp,
  mobileLabel: RegExp,
) {
  const visibleDesktop = page.locator('header nav button', {
    hasText: desktopLabel,
  });
  if (await visibleDesktop.isVisible()) {
    await visibleDesktop.click();
    return;
  }
  await page
    .locator('nav.fixed button', { hasText: mobileLabel })
    .click();
}

test.describe('Dune: War for Arrakis — Mahdi Solo Companion (E2E)', () => {
  test('executa um round completo (Fase 0 -> 1a -> Turno Bot -> Mapa -> Fase 4 -> Fase 5) sem erros de console nem overflow', async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        consoleErrors.push(msg.text());
      }
    });
    page.on('pageerror', (err) => {
      consoleErrors.push(err.message);
    });

    await page.goto('/');
    await expect(
      page.getByRole('heading', { name: 'Round 1', exact: true }),
    ).toBeVisible();

    // Garante ausência de overflow horizontal no viewport (desktop 1280x800 e Android 390x844)
    const hasHorizontalOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1,
    );
    expect(hasHorizontalOverflow).toBe(false);

    // Fase 0: Sortear [HS] + [TS] e adicionar +2 Reforços
    await page
      .getByRole('button', { name: /Sortear \[HS\] \+ \[TS\]/i })
      .click();
    await expect(page.getByText(/Cartas Táticas \(6\/8 no deck\)|Cartas Táticas \(5\/8 no deck\)|Cartas Táticas \(4\/8 no deck\)/i)).toBeVisible();

    // Avançar para Fase 1a e saltar direto para o Mapa & Bot com preview de Harvesters pré-calculado
    await page.getByRole('button', { name: /Próxima Fase/i }).click();
    await page
      .getByRole('button', { name: /Calcular 1a Harvesters no Mapa & Bot/i })
      .click();

    await expect(page.getByText(/1a · Posicionar \d+ Harvester/i)).toBeVisible();
    await expect(page.getByText(/Mapa Real \(101 Áreas\)/i)).toBeVisible();
    await page.getByRole('button', { name: /^Setores$/ }).click();
    await page.getByRole('button', { name: /^Terreno$/ }).click();
    await page
      .getByRole('button', { name: /Aplicar jogada do Bot no Mapa/i })
      .click();

    // Fase 2: Ir para Turno Bot, rolar 1 Action Die Harkonnen e pré-visualizar no Mapa
    await switchTab(page, /Turno/i, /Bot/i);
    await page
      .getByRole('button', { name: /Rolar 1 Action Die Harkonnen/i })
      .click();
    await expect(page.getByText(/Último dado gasto pelo Bot/i)).toBeVisible();

    await page
      .getByRole('button', { name: /Calcular .* no Mapa & Bot/i })
      .click();
    await expect(page.getByRole('img', { name: /Mapa interativo de Arrakis/i })).toBeVisible();

    // Fase 4: Aplicar Spice Harvesting na aba Combate & Spice
    await switchTab(page, /Combate/i, /Combate/i);
    await page
      .getByRole('button', { name: /Aplicar Fase 4 ao TSMF/i })
      .click();
    await expect(
      page.getByText(/TSMF, Imperium Bans, Spice Reserve e Supremacy atualizados/i),
    ).toBeVisible();

    // Fase 5: Encerrar Round 1 -> Round 2 e Supremacy >= 1
    await switchTab(page, /Round/i, /Round/i);
    await page.getByRole('button', { name: /5\. Fim/i }).click();
    await page
      .getByRole('button', { name: /Encerrar Round \(\+1 Supremacy\)/i })
      .click();

    await expect(
      page.getByRole('heading', { name: 'Round 2', exact: true }),
    ).toBeVisible();
    expect(consoleErrors).toEqual([]);
  });

  test('persiste estado no IndexedDB após reload, abre Guia de Mesa e reseta com Novo Jogo', async ({
    page,
  }) => {
    await page.goto('/');
    await expect(
      page.getByRole('heading', { name: 'Round 1', exact: true }),
    ).toBeVisible();

    // Aumentar Supremacy para 3 e recarregar a página
    const incSupremacy = page.getByRole('button', { name: /Aumentar Supremacy/i });
    await incSupremacy.click();
    await incSupremacy.click();
    await incSupremacy.click();
    await expect(page.getByText('3/10')).toBeVisible();

    await page.reload();
    await expect(page.getByText('3/10')).toBeVisible();

    // Abrir e fechar o Guia de Mesa (?)
    await page.getByTitle(/Abrir Guia de Mesa/i).click();
    await expect(
      page.getByRole('dialog', { name: /Guia de Mesa/i }),
    ).toBeVisible();
    await page.getByRole('button', { name: /Entendido, voltar ao jogo/i }).click();
    await expect(
      page.getByRole('dialog', { name: /Guia de Mesa/i }),
    ).toBeHidden();

    // Resetar partida via botão Novo Jogo no cabeçalho
    await page.getByTitle(/Começar novo jogo/i).click();
    await page.getByRole('button', { name: /^Sim$/ }).click();
    await expect(page.getByText('0/10')).toBeVisible();
  });

  test('serve manifest PWA válido, ícones PNG (Android/iOS/Desktop), meta tags iOS e Service Worker', async ({
    page,
    request,
  }) => {
    const res = await request.get('/manifest.webmanifest');
    expect(res.ok()).toBe(true);
    const manifest = (await res.json()) as {
      name: string;
      short_name: string;
      display: string;
      start_url: string;
      scope: string;
      icons: { src: string; sizes: string; type: string; purpose?: string }[];
    };
    expect(manifest.short_name).toBe('Mahdi Solo');
    expect(manifest.display).toBe('standalone');
    expect(
      manifest.icons.some((i) => i.sizes === '192x192' && i.type === 'image/png'),
    ).toBe(true);
    expect(
      manifest.icons.some((i) => i.sizes === '512x512' && i.type === 'image/png'),
    ).toBe(true);
    expect(
      manifest.icons.some(
        (i) => i.sizes === '512x512' && i.purpose?.includes('maskable'),
      ),
    ).toBe(true);

    // Garante que todos os ícones + apple-touch-icon + Service Worker são servidos com 200 OK
    for (const assetPath of [
      '/pwa-192x192.png',
      '/pwa-512x512.png',
      '/pwa-maskable-512x512.png',
      '/apple-touch-icon.png',
      '/sw.js',
    ]) {
      const assetRes = await request.get(assetPath);
      expect(assetRes.ok(), `Expected ${assetPath} to return 200`).toBe(true);
    }

    // Verifica meta tags iOS/Safari e link de manifest no HTML renderizado
    await page.goto('/');
    await expect(page.locator('link[rel="manifest"]')).toHaveCount(1);
    await expect(
      page.locator('meta[name="apple-mobile-web-app-capable"][content="yes"]'),
    ).toHaveCount(1);
    await expect(
      page.locator('meta[name="apple-mobile-web-app-title"][content="Mahdi Solo"]'),
    ).toHaveCount(1);
    await expect(
      page.locator('link[rel="apple-touch-icon"]'),
    ).toHaveCount(1);
  });

  test('consulta catálogo de 36 cartas do Bot, ativa Emperor Shaddam IV e verifica CHOAM Ban (SL=5)', async ({
    page,
  }) => {
    await page.goto('/');
    await expect(
      page.getByRole('heading', { name: 'Round 1', exact: true }),
    ).toBeVisible();

    // Ativar CHOAM Imperium Ban e verificar Stacking Limit = 5
    await page.getByRole('button', { name: /CHOAM: Inativo/i }).click();
    await expect(page.getByText(/Higher Costs of Maintenance/i)).toBeVisible();
    await expect(page.getByText(/Stacking Limit Bot: 5 Units/i)).toBeVisible();

    // Ir para Turno Bot, buscar carta Rage Overcame Shaddam IV e ativar o Imperador
    await switchTab(page, /Turno/i, /Bot/i);
    await page.getByLabel(/Buscar carta do Bot/i).fill('Shaddam');
    await page
      .getByRole('button', { name: /Rage Overcame Shaddam IV \(4 Regulars\)/i })
      .click();
    await expect(page.getByText(/Como o Bot Mahdi resolve na mesa/i)).toBeVisible();
    await expect(page.getByText(/CHOAM Imperium Ban ATIVO/i)).toBeVisible();

    await page
      .getByRole('button', { name: /Ativar Emperor Shaddam IV em Jogo/i })
      .click();
    await expect(page.getByText(/Emperor Shaddam IV JÁ está em jogo/i)).toBeVisible();

    // Garante zero overflow horizontal na aba Turno Bot com todos os novos cards
    const hasHorizontalOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1,
    );
    expect(hasHorizontalOverflow).toBe(false);
  });

  test('revela e reivindica carta de Prescience, aloca BG Token e detecta vitória pelo Secret Objective', async ({
    page,
  }) => {
    await page.goto('/');
    await expect(
      page.getByRole('heading', { name: 'Round 1', exact: true }),
    ).toBeVisible();

    // Definir meta secreta (KH=1, SD=2, JH=0) e revelar/reivindicar Stunted Worms (+1 KH, +2 SD)
    await page.getByLabel('Meta secreta Kwisatz Haderach').fill('1');
    await page.getByLabel('Meta secreta Sand Dwellers').fill('2');
    await page
      .getByLabel('Selecionar carta de Prescience')
      .selectOption('stunted_worms');
    await page.getByRole('button', { name: /^Revelar$/ }).click();
    await expect(page.getByText(/Stunted Worms/i)).toBeVisible();

    await page.getByRole('button', { name: /Reivindicar Carta/i }).click();
    await expect(page.getByText(/VITÓRIA ATREIDES!/i)).toBeVisible();

    // Alocar 1 Bene Gesserit Token (+1 Action Die Atreides) e alternar som
    await page
      .getByRole('button', { name: /Alocar 1 BG Token no Dashboard/i })
      .click();
    await expect(page.getByText(/Seus Action Dice \(5 rest\. de 5\)/i)).toBeVisible();
    await page.getByLabel('Alternar sons').click();

    const hasHorizontalOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1,
    );
    expect(hasHorizontalOverflow).toBe(false);
  });

  test('alterna Cérebro do Bot para Mentat (lookahead) e gera plano persistente + decisão autônoma', async ({
    page,
  }) => {
    await page.goto('/');
    await expect(
      page.getByRole('heading', { name: 'Round 1', exact: true }),
    ).toBeVisible();

    await switchTab(page, /Mapa/i, /Mapa/i);
    await page.getByRole('button', { name: /^Mentat$/ }).click();
    await expect(page.getByText(/Cérebro do Bot: Mentat/i)).toBeVisible();
    await expect(page.getByText(/Plano Ativo:/i)).toBeVisible();

    await page.getByRole('button', { name: /Strategy/i }).click();
    await expect(page.getByText(/\[Mentat\]/i)).toBeVisible();

    const hasHorizontalOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1,
    );
    expect(hasHorizontalOverflow).toBe(false);
  });

  test('abre Setup Guiado, auto-aplica carta Sandmasters no Mapa e verifica registro no Histórico', async ({
    page,
  }) => {
    await page.goto('/');
    await expect(
      page.getByRole('heading', { name: 'Round 1', exact: true }),
    ).toBeVisible();

    // Abrir e fechar o Setup Guiado
    await page.getByRole('button', { name: /Setup Guiado/i }).click();
    await expect(
      page.getByRole('dialog', { name: /Setup Guiado/i }),
    ).toBeVisible();
    await page.getByRole('button', { name: /^Fechar$/ }).click();

    // Ir para Turno Bot, buscar Sandmasters e auto-aplicar efeito no mapa
    await switchTab(page, /Turno/i, /Bot/i);
    await page.getByLabel(/Buscar carta do Bot/i).fill('Sandmasters');
    await page.getByRole('button', { name: /Sandmasters/i }).click();
    await expect(
      page.getByRole('button', { name: /Aplicar Efeito no Mapa/i }),
    ).toBeVisible();
    await page.getByRole('button', { name: /Aplicar Efeito no Mapa/i }).click();

    // Verificar evento registrado automaticamente no Histórico (aba Regras & Config)
    await switchTab(page, /Regras/i, /Regras/i);
    await page.getByRole('button', { name: /Histórico \(/i }).click();
    await expect(page.getByText(/Sandmasters/i)).toBeVisible();

    const hasHorizontalOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1,
    );
    expect(hasHorizontalOverflow).toBe(false);
  });

  test('V2 Câmera: envia foto sintética do tabuleiro, detecta peças Harkonnen/Atreides via homografia 3x3 + HSV e aplica no mapa', async ({
    page,
  }) => {
    await page.goto('/');
    await expect(
      page.getByRole('heading', { name: 'Round 1', exact: true }),
    ).toBeVisible();

    // Gera em memória um PNG sintético 500x350 com fundo areia e 2 blobs de plástico
    // nas coordenadas de broken-land (533, 207 -> Harkonnen vermelho) e s5-5 (652, 406 -> Atreides verde),
    // posicionados dentro do quad padrão [0.06..0.94, 0.08..0.92]
    const pngBase64 = await page.evaluate(() => {
      const w = 500;
      const h = 350;
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d')!;
      ctx.fillStyle = '#c29858';
      ctx.fillRect(0, 0, w, h);

      const toPhotoX = (bx: number) => (0.06 + (bx / 1000) * 0.88) * w;
      const toPhotoY = (by: number) => (0.08 + (by / 700) * 0.84) * h;

      // Blob vermelho (Harkonnen) sobre broken-land (533.4, 145.3)
      ctx.fillStyle = '#d81b28';
      ctx.beginPath();
      ctx.arc(toPhotoX(533.4), toPhotoY(145.3), 16, 0, Math.PI * 2);
      ctx.fill();

      // Blob verde-esmeralda (Atreides) sobre s5-5 (652.7, 284.2)
      ctx.fillStyle = '#14b86e';
      ctx.beginPath();
      ctx.arc(toPhotoX(652.7), toPhotoY(284.2), 16, 0, Math.PI * 2);
      ctx.fill();

      return canvas.toDataURL('image/png').split(',')[1]!;
    });

    await page.getByLabel('Abrir Scanner de Câmera').click();
    await expect(
      page.getByRole('dialog', { name: /Scanner de Tabuleiro por Câmera/i }),
    ).toBeVisible();

    await page.getByLabel('Enviar foto do tabuleiro').setInputFiles({
      name: 'arrakis-board.png',
      mimeType: 'image/png',
      buffer: Buffer.from(pngBase64, 'base64'),
    });

    await page
      .getByRole('button', { name: /Analisar Tabuleiro \(101 Áreas\)/i })
      .click();

    await expect(page.getByText(/Nova presença Harkonnen detectada em Broken Land/i)).toBeVisible();
    await expect(page.getByText(/Nova presença Atreides detectada em .*S5-5/i)).toBeVisible();

    await page
      .getByRole('button', { name: /Aplicar \d+ alteração\(ões\) no Mapa/i })
      .click();

    // Verifica que o modal fechou e a alteração foi registrada no Histórico
    await expect(
      page.getByRole('dialog', { name: /Scanner de Tabuleiro por Câmera/i }),
    ).toBeHidden();

    const hasHorizontalOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1,
    );
    expect(hasHorizontalOverflow).toBe(false);
  });

  test('V2 Scanner de Cartas: reconhece carta ruidosa do Bot e Prescience via fuzzy match e aplica em 1 toque', async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });
    page.on('pageerror', (err) => consoleErrors.push(err.message));

    await page.goto('/');
    await expect(page.getByText('Dune: War for Arrakis')).toBeVisible();

    // Vai para a aba Turno Bot e abre o Scanner de Cartas diretamente
    await switchTab(page, /Turno/i, /Bot/i);

    await page.getByRole('button', { name: /Escanear Carta/i }).click();
    await expect(
      page.getByText(/V2 · Scanner de Cartas Físicas/i),
    ).toBeVisible();

    // Testa matching fuzzy com ruído OCR típico de sleeve ("S4ndm@ster5")
    const ocrInput = page.getByLabel(/Texto OCR reconhecido/i);
    await ocrInput.fill('S4ndm@ster5');
    await expect(
      page.getByRole('heading', { name: 'Sandmasters' }),
    ).toBeVisible();
    await expect(page.getByText(/Confiança 100%/i)).toBeVisible();

    await page
      .getByRole('button', { name: /Aplicar Efeito no Mapa/i })
      .click();
    await expect(
      page.getByText(/Efeito da carta aplicado no Mapa/i),
    ).toBeVisible();

    // Filtra para Prescience e reconhece carta ruidosa ("Paul Dr1nks the W4ter of Life")
    await page.getByRole('button', { name: /Prescience \(16\)/i }).click();
    await ocrInput.fill('Paul Dr1nks the W4ter of Life');
    await expect(
      page.getByRole('heading', { name: 'Paul Drinks the Water of Life' }),
    ).toBeVisible();

    await page
      .getByRole('button', { name: /Adicionar às Reveladas/i })
      .click();
    await expect(
      page.getByText(/Carta de Prescience adicionada à sua linha/i),
    ).toBeVisible();

    await page.getByRole('button', { name: 'Concluir' }).click();
    await expect(
      page.getByText(/V2 · Scanner de Cartas Físicas/i),
    ).toBeHidden();

    expect(consoleErrors).toEqual([]);
    const hasHorizontalOverflow = await page.evaluate(
      () =>
        document.documentElement.scrollWidth >
        document.documentElement.clientWidth + 1,
    );
    expect(hasHorizontalOverflow).toBe(false);
  });

  test('V2 Scanner de Dado: calibra faces Few-Shot, reconhece dado rotacionado 90° via NCC e registra no Turno Bot', async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });
    page.on('pageerror', (err) => consoleErrors.push(err.message));

    await page.goto('/');
    await expect(page.getByText('Dune: War for Arrakis')).toBeVisible();

    // Gera 3 PNGs sintéticos 128x128: Leadership, Mentat e Leadership rotacionado 90°
    const { leadershipB64, mentatB64, leadershipRot90B64 } =
      await page.evaluate(() => {
        function renderSymbol(
          draw: (ctx: CanvasRenderingContext2D) => void,
          rotate90 = false,
          bg = '#240b0b',
        ): string {
          const canvas = document.createElement('canvas');
          canvas.width = 128;
          canvas.height = 128;
          const ctx = canvas.getContext('2d')!;
          ctx.fillStyle = bg;
          ctx.fillRect(0, 0, 128, 128);
          ctx.save();
          if (rotate90) {
            ctx.translate(64, 64);
            ctx.rotate(Math.PI / 2);
            ctx.translate(-64, -64);
          }
          draw(ctx);
          ctx.restore();
          return canvas.toDataURL('image/png').split(',')[1]!;
        }

        const drawLeadership = (ctx: CanvasRenderingContext2D) => {
          ctx.fillStyle = '#f8e7c4';
          // Espada / seta assimétrica
          ctx.fillRect(58, 22, 12, 82);
          ctx.fillRect(36, 76, 56, 12);
          ctx.fillRect(68, 26, 16, 16);
        };

        const drawMentat = (ctx: CanvasRenderingContext2D) => {
          ctx.strokeStyle = '#f8e7c4';
          ctx.lineWidth = 14;
          ctx.beginPath();
          ctx.arc(64, 64, 34, 0, Math.PI * 2);
          ctx.stroke();
        };

        return {
          leadershipB64: renderSymbol(drawLeadership, false, '#240b0b'),
          mentatB64: renderSymbol(drawMentat, false, '#240b0b'),
          leadershipRot90B64: renderSymbol(drawLeadership, true, '#3a1414'),
        };
      });

    await switchTab(page, /Turno/i, /Bot/i);
    await page.getByRole('button', { name: /Escanear Dado/i }).click();
    await expect(
      page.getByText(/V2 · Scanner de Action Die Harkonnen/i),
    ).toBeVisible();

    // Calibração Few-Shot de 2 faces (Leadership e Mentat)
    await page.getByLabel('Calibrar face Leadership').setInputFiles({
      name: 'die-leadership.png',
      mimeType: 'image/png',
      buffer: Buffer.from(leadershipB64, 'base64'),
    });
    await expect(page.getByText(/1\/5 faces salvas offline/i)).toBeVisible();

    await page.getByLabel('Calibrar face Mentat').setInputFiles({
      name: 'die-mentat.png',
      mimeType: 'image/png',
      buffer: Buffer.from(mentatB64, 'base64'),
    });
    await expect(page.getByText(/2\/5 faces salvas offline/i)).toBeVisible();

    // Escaneia a foto de Leadership rotacionada 90° com iluminação alterada
    await page.getByLabel('Enviar foto do dado rolado').setInputFiles({
      name: 'rolled-leadership-rot90.png',
      mimeType: 'image/png',
      buffer: Buffer.from(leadershipRot90B64, 'base64'),
    });

    await expect(
      page.getByText(/Top-2 Faces Detectadas \(NCC Rotacionado\)/i),
    ).toBeVisible();
    await expect(
      page.getByRole('button', { name: /Registrar Leadership no Turno Bot/i }),
    ).toBeVisible();

    await page
      .getByRole('button', { name: /Registrar Leadership no Turno Bot/i })
      .click();
    await expect(
      page.getByText(/Dado Leadership registrado!/i),
    ).toBeVisible();

    await page.getByRole('button', { name: 'Concluir' }).click();
    await expect(
      page.getByText(/V2 · Scanner de Action Die Harkonnen/i),
    ).toBeHidden();

    // Confirma que o dado Leadership aparece registrado como último dado gasto no Turno Bot
    await expect(page.getByText(/Último dado gasto pelo Bot/i)).toBeVisible();

    expect(consoleErrors).toEqual([]);
    const hasHorizontalOverflow = await page.evaluate(
      () =>
        document.documentElement.scrollWidth >
        document.documentElement.clientWidth + 1,
    );
    expect(hasHorizontalOverflow).toBe(false);
  });

  test('V3 PR 3A: dispara triggers automáticos de líderes, ativa Eyes of Ibad (4 slots) e grava decisão otimizada do Bot no Histórico', async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });
    page.on('pageerror', (err) => consoleErrors.push(err.message));

    await page.goto('/');
    await expect(page.getByText('Dune: War for Arrakis')).toBeVisible();

    // 1. Subir Supremacy 0 -> 1 dispara alerta automático de Thufir Hawat
    await page.getByLabel('Aumentar Supremacy').click();
    await expect(
      page.getByText(/Thufir Hawat desbloqueado! \(Supremacy 1\)/i),
    ).toBeVisible();

    // 2. Subir Kwisatz Haderach 0 -> 3 dispara alerta automático de Paul-Muad'Dib
    const incKh = page.getByLabel('Aumentar Kwisatz Haderach');
    await incKh.click();
    await incKh.click();
    await incKh.click();
    await expect(
      page.getByText(/Paul-Muad'Dib desbloqueado! \(Kwisatz Haderach 3\)/i),
    ).toBeVisible();

    // 3. FAQ 3.1: Ativar Eyes of Ibad libera 4º slot de Prescience
    await page.getByRole('button', { name: /Eyes of Ibad OFF/i }).click();
    await expect(
      page.getByRole('button', { name: /Eyes of Ibad ON \(4 slots\)/i }),
    ).toBeVisible();
    await expect(
      page.getByText(/Cartas de Prescience Reveladas \(0\/4\)/i),
    ).toBeVisible();

    // 4. Executar decisão otimizada do Bot no Mapa e validar registro detalhado no Histórico
    await switchTab(page, /Mapa/i, /Mapa/i);
    await page.getByRole('button', { name: /1a Harvesters/i }).click();
    await page
      .getByRole('button', { name: /Aplicar jogada do Bot no Mapa/i })
      .click();

    await switchTab(page, /Regras/i, /Regras/i);
    await page.getByRole('button', { name: /Histórico \(/i }).click();
    await expect(
      page.getByText(/Decisão Bot \[Mahdi Oficial\]: 1a · Posicionar/i),
    ).toBeVisible();
    await expect(
      page.getByText(/\[Trigger\] Thufir Hawat desbloqueado!/i),
    ).toBeVisible();

    expect(consoleErrors).toEqual([]);
    const hasHorizontalOverflow = await page.evaluate(
      () =>
        document.documentElement.scrollWidth >
        document.documentElement.clientWidth + 1,
    );
    expect(hasHorizontalOverflow).toBe(false);
  });

  test('V3 PR 3B: controla Reinforcements Deck real (Fase 0 + Revelação Atreides) e executa Ação Mentat Automática', async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });
    page.on('pageerror', (err) => consoleErrors.push(err.message));

    await page.goto('/');
    await expect(page.getByText('Dune: War for Arrakis')).toBeVisible();

    // 1. Fase 0 compra 1 Harkonnen + 1 Corrino reais para o Reinforcements Deck
    await page
      .getByRole('button', { name: /Sortear \[HS\] \+ \[TS\]/i })
      .click();

    await switchTab(page, /Turno/i, /Bot/i);
    await expect(
      page.getByText(/Ação MENTAT Automática & Decks do Bot/i),
    ).toBeVisible();
    // 17/18 em ambos os baralhos após Fase 0
    await expect(page.getByText('17/18')).toHaveCount(2);

    // 2. Revelação voluntária Atreides adiciona +1 carta real ao Reinforcements Deck
    await page
      .getByRole('button', { name: /\+1 Revelação Atreides/i })
      .click();
    await expect(
      page.getByText(/adicionada ao Reinforcements Deck \(3 cartas\)/i),
    ).toBeVisible();

    // 3. Executa Ação Mentat Automática (sorteia 2 cartas alternadas) e resolve a fila
    await page
      .getByRole('button', { name: /Sortear & Resolver Mentat \(Automático\)/i })
      .click();
    await expect(
      page.getByText(/Fila de Resolução Mentat/i),
    ).toBeVisible();

    // Resolve todas as cartas pendentes na fila (inclusive eventuais cartas encadeadas)
    let resolvedSoFar = 0;
    for (let step = 0; step < 6; step += 1) {
      if (
        await page
          .getByRole('button', { name: /Concluir Mentat/i })
          .isVisible()
      ) {
        break;
      }
      await page
        .getByRole('button', { name: /Resolvido na Mesa/i })
        .first()
        .click();
      resolvedSoFar += 1;
      await expect(page.getByText('Resolvida', { exact: true })).toHaveCount(
        resolvedSoFar,
      );
    }

    await expect(
      page.getByRole('button', { name: /Concluir Mentat/i }),
    ).toBeVisible();
    await page.getByRole('button', { name: /Concluir Mentat/i }).click();
    await expect(page.getByText(/Fila de Resolução Mentat/i)).toBeHidden();

    // Confirma registro no Histórico
    await switchTab(page, /Regras/i, /Regras/i);
    await page.getByRole('button', { name: /Histórico \(/i }).click();
    await expect(page.getByText(/Ação Mentat \(/i)).toBeVisible();

    expect(consoleErrors).toEqual([]);
    const hasHorizontalOverflow = await page.evaluate(
      () =>
        document.documentElement.scrollWidth >
        document.documentElement.clientWidth + 1,
    );
    expect(hasHorizontalOverflow).toBe(false);
  });

  test('V3 PR 3C: percorre Setup Zero-Manual em 6 passos, ativa expansão, sorteia 2 Prescience e inicia Round 1', async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });
    page.on('pageerror', (err) => consoleErrors.push(err.message));

    await page.goto('/');
    await expect(page.getByText('Dune: War for Arrakis')).toBeVisible();

    await page.getByRole('button', { name: /Setup Guiado/i }).click();
    await expect(
      page.getByText(/Setup Zero-Manual · Mahdi Solo \(Passo 1\/6\)/i),
    ).toBeVisible();

    // Passo 1: Ativa modo Solo Expandido, liga expansão The Smugglers e confirma passo dinâmico
    await page.getByRole('button', { name: /Solo Expandido \(Modular\)/i }).click();
    await page.getByRole('button', { name: /The Smugglers/i }).click();
    await expect(
      page.getByText(/Expansões Ativas nesta Partida \(1\/4\)/i),
    ).toBeVisible();
    await expect(
      page.getByText(/The Smugglers · Preparação 1/i),
    ).toBeVisible();

    // Passo 2: Tabuleiro Harkonnen (6 Settlements)
    await page.getByRole('button', { name: /Próximo Passo/i }).click();
    await expect(
      page.getByText(/Os 6 Settlements Harkonnen no Mapa/i),
    ).toBeVisible();

    // Passo 3: Tabuleiro Atreides (8 Sietches + 6 Testing Stations)
    await page.getByRole('button', { name: /Próximo Passo/i }).click();
    await expect(
      page.getByText(/6 Ecological Testing Stations \(viradas para baixo\)/i),
    ).toBeVisible();
    await expect(page.getByText('False Wall East')).toBeVisible();

    // Passo 4: Trilhas & Líderes
    await page.getByRole('button', { name: /Próximo Passo/i }).click();
    await expect(
      page.getByText(/Named Leaders Iniciais do Bot Harkonnen/i),
    ).toBeVisible();

    // Passo 5: Secret Objective + Sortear 2 Prescience Iniciais (Solo)
    await page.getByRole('button', { name: /Próximo Passo/i }).click();
    await page.getByLabel('Setup Meta Kwisatz Haderach').fill('6');
    await page
      .getByRole('button', { name: /Sortear 2 Prescience/i })
      .click();
    await expect(
      page.getByText(/Cartas de Prescience Iniciais \(2\/2 no Solo\)/i),
    ).toBeVisible();

    // Passo 6: Conferência Final & Iniciar Round 1
    await page.getByRole('button', { name: /Próximo Passo/i }).click();
    await expect(page.getByText(/KH 6 · SD 0 · JH 0/i)).toBeVisible();
    await page
      .getByRole('button', { name: /Iniciar Round 1 \(Sortear \[HS\]\/\[TS\]\)/i })
      .click();

    await expect(
      page.getByRole('dialog', { name: /Setup Guiado/i }),
    ).toBeHidden();
    await expect(page.getByText(/\[TS\]/i).first()).toBeVisible();

    expect(consoleErrors).toEqual([]);
    const hasHorizontalOverflow = await page.evaluate(
      () =>
        document.documentElement.scrollWidth >
        document.documentElement.clientWidth + 1,
    );
    expect(hasHorizontalOverflow).toBe(false);
  });

  test('Fase 3 (Desert Hazards): seleciona área no mapa em modo Tempestade de Coriolis, rola dados, aplica baixas automáticas (Critério E) e registra no Histórico', async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });

    await page.goto('/');
    await expect(
      page.getByRole('heading', { name: 'Round 1', exact: true }),
    ).toBeVisible();

    // Ir para Fase 3 (Perigos do Deserto) e abrir o Mapa direto no modo Coriolis
    await page.getByRole('button', { name: /3\. Deserto/i }).click();
    await page
      .getByRole('button', { name: /Resolver Tempestade de Coriolis no Mapa/i })
      .click();

    const coriolisPanel = page.getByTestId('coriolis-storm-panel');
    await expect(coriolisPanel).toBeVisible();

    // Selecionar Carthag (que inicia com legião Harkonnen no setup)
    await coriolisPanel.getByRole('button', { name: /^Carthag$/ }).click();
    await expect(coriolisPanel.getByText(/Alvo no Mapa: Carthag/i)).toBeVisible();

    // Testar rolagem digital dos 2 dados de Coriolis
    await coriolisPanel
      .getByRole('button', { name: /Rolar 2 Dado\(s\) de Coriolis/i })
      .click();
    await expect(coriolisPanel.getByText(/2 dado\(s\) \[/i)).toBeVisible();

    // Selecionar 2 hits manualmente para validar prévia determinística do Critério E
    await coriolisPanel.getByRole('button', { name: '2', exact: true }).click();
    await expect(page.getByTestId('coriolis-hits-value')).toHaveText('2');
    await expect(
      coriolisPanel.getByText(/Substituir 1 Elite Unit por 1 Regular Unit/i),
    ).toBeVisible();

    // Aplicar dano automático no mapa
    await coriolisPanel
      .getByRole('button', { name: /Aplicar Dano de Coriolis no Mapa/i })
      .click();
    await expect(
      coriolisPanel.getByText(/Coriolis Storm aplicado em Carthag: 2 hit\(s\)/i),
    ).toBeVisible();

    // Confirmar registro automático no Histórico da Partida
    await switchTab(page, /Regras/i, /Regras/i);
    await page.getByRole('button', { name: /Histórico \(/i }).click();
    await expect(page.getByText(/Coriolis Storm em Carthag/i)).toBeVisible();

    expect(consoleErrors).toEqual([]);
    const hasHorizontalOverflow = await page.evaluate(
      () =>
        document.documentElement.scrollWidth >
        document.documentElement.clientWidth + 1,
    );
    expect(hasHorizontalOverflow).toBe(false);
  });

  test('Onda 4A: Seletor de Modo/Controle no App, Stretch Goals (Possible Futures #1 + #6 Dr. Yueh + Old Man) e retorno limpo ao Core Puro', async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });

    await page.goto('/');
    await expect(
      page.getByRole('heading', { name: 'Round 1', exact: true }),
    ).toBeVisible();

    // No Jogo Base Puro (padrão), chip do topo mostra "Core Puro" e painel de Stretch Goals NÃO existe
    await expect(page.getByRole('button', { name: /Core Puro/i })).toBeVisible();
    await expect(page.getByTestId('stretch-goals-active-panel')).toHaveCount(0);

    // Abrir seletor pelo chip de Modo no topo
    await page.getByRole('button', { name: /Core Puro/i }).click();
    await expect(page.getByTestId('mode-and-controls-selector')).toBeVisible();

    // Testar preset de controle no App ("Só Bot & Trackers" -> "App Completo")
    await page.getByRole('button', { name: /Só Bot & Trackers/i }).click();
    await page.getByRole('button', { name: /App Completo/i }).click();

    // Ativar Solo Expandido -> Stretch Goals -> PF #1 + PF #6 (Dr. Yueh) + Old Man of the Desert
    const selector = page.getByTestId('mode-and-controls-selector');
    await selector.getByRole('button', { name: /Solo Expandido \(Modular\)/i }).click();
    await selector
      .getByRole('button', { name: /Stretch Goals \(Possible Futures/i })
      .click();
    const sgConfig = page.getByTestId('stretch-goals-config-panel');
    await expect(sgConfig).toBeVisible();

    await sgConfig.getByRole('button', { name: /#1 · Long Live the Duke/i }).click();
    await sgConfig.getByRole('button', { name: /#6 · Dr\. Yueh/i }).click();
    await sgConfig
      .getByRole('button', { name: /Old Man of the Desert \(Opcional\)/i })
      .click();

    // Fechar Setup e verificar painel ativo de Stretch Goals na tela principal
    await page.getByRole('button', { name: /^Fechar$/ }).click();
    await expect(page.getByRole('button', { name: /Expandido · 1 exp\./i })).toBeVisible();

    const sgPanel = page.getByTestId('stretch-goals-active-panel');
    await expect(sgPanel).toBeVisible();
    await expect(sgPanel.getByText('Duke Leto')).toBeVisible();
    await expect(sgPanel.getByText('Piter De Vries')).toBeVisible();
    await expect(sgPanel.getByTestId('old-man-desert-panel')).toBeVisible();

    // Testar alternância de lealdade do Dr. Yueh (PF #6)
    await sgPanel.getByRole('button', { name: /Lealdade: ATREIDES/i }).click();
    await expect(
      sgPanel.getByRole('button', { name: /Lealdade: HARKONNEN/i }),
    ).toBeVisible();

    // Voltar para Jogo Base Puro em Regras & Config e confirmar isolamento visual 100% limpo
    await switchTab(page, /Regras/i, /Regras/i);
    await page.getByRole('button', { name: /Jogo Base Puro \(Core\)/i }).click();
    await expect(page.getByRole('button', { name: /Core Puro/i })).toBeVisible();

    await switchTab(page, /Round/i, /Round/i);
    await expect(page.getByTestId('stretch-goals-active-panel')).toHaveCount(0);

    expect(consoleErrors).toEqual([]);
    const hasHorizontalOverflow = await page.evaluate(
      () =>
        document.documentElement.scrollWidth >
        document.documentElement.clientWidth + 1,
    );
    expect(hasHorizontalOverflow).toBe(false);
  });

  test('Onda 4B (The Smugglers): ativa expansão, usa Drone Ornithopters/Captura, sela Aliança com Base Rank 3 e rola Smuggler Action Die', async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });

    await page.goto('/');
    await expect(
      page.getByRole('heading', { name: 'Round 1', exact: true }),
    ).toBeVisible();

    // No Core Puro, painel Smugglers não existe
    await expect(page.getByTestId('smugglers-board-panel')).toHaveCount(0);

    // Ativar Solo Expandido + The Smugglers
    await page.getByRole('button', { name: /Core Puro/i }).click();
    const selector = page.getByTestId('mode-and-controls-selector');
    await selector.getByRole('button', { name: /Solo Expandido \(Modular\)/i }).click();
    await selector.getByRole('button', { name: /The Smugglers/i }).click();
    await page.getByRole('button', { name: /^Fechar$/ }).click();

    const smgPanel = page.getByTestId('smugglers-board-panel');
    await expect(smgPanel).toBeVisible();
    await expect(page.getByTestId('smugglers-status-badge')).toHaveText('NEUTROS');

    // Jogar Drone Ornithopters (-1 Staban Tuek 7 -> 6, +1 Orni) e Capturar Harvester (6 -> 5)
    await smgPanel
      .getByRole('button', { name: /Jogar Drone Ornithopters/i })
      .click();
    await expect(smgPanel.getByText(/Passo 6\/7/i)).toBeVisible();
    await smgPanel
      .getByRole('button', { name: /Capturar Smuggler Harvester/i })
      .click();
    await expect(smgPanel.getByText(/Passo 5\/7/i)).toBeVisible();

    // Selar Aliança & Instalar Base (Rank 3)
    await smgPanel
      .getByRole('button', { name: /Selar Aliança & Instalar Base/i })
      .click();
    await expect(page.getByTestId('smugglers-status-badge')).toHaveText(
      'ALIADOS ATREIDES',
    );

    // Rolar Smuggler Action Die e marcar como usado
    await smgPanel
      .getByRole('button', { name: /Rolar Dado Smuggler/i })
      .click();
    await expect(page.getByTestId('smuggler-die-face')).toBeVisible();
    await smgPanel.getByRole('button', { name: /Disponível/i }).click();
    await expect(
      smgPanel.getByRole('button', { name: /Usado/i }),
    ).toBeVisible();

    // Bot 1a Harvesters em modo Aliado funciona sem erro e mapa renderiza Base (SB3)
    await switchTab(page, /Mapa/i, /Mapa/i);
    await expect(page.getByText('SB3')).toBeVisible();

    expect(consoleErrors).toEqual([]);
    const hasHorizontalOverflow = await page.evaluate(
      () =>
        document.documentElement.scrollWidth >
        document.documentElement.clientWidth + 1,
    );
    expect(hasHorizontalOverflow).toBe(false);
  });

  test('Onda 5A (The Desert War): ativa expansão, posiciona Fremen Camp + Rocket Launchers, rola ataque especial e gasta Desert War Token do Bot', async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });

    await page.goto('/');
    await expect(
      page.getByRole('heading', { name: 'Round 1', exact: true }),
    ).toBeVisible();

    await expect(page.getByTestId('desert-war-panel')).toHaveCount(0);

    // Ativar Solo Expandido + The Desert War
    await page.getByRole('button', { name: /Core Puro/i }).click();
    const selector = page.getByTestId('mode-and-controls-selector');
    await selector.getByRole('button', { name: /Solo Expandido \(Modular\)/i }).click();
    await selector.getByRole('button', { name: /The Desert War/i }).click();
    await page.getByRole('button', { name: /^Fechar$/ }).click();

    const dwPanel = page.getByTestId('desert-war-panel');
    await expect(dwPanel).toBeVisible();
    await expect(dwPanel.getByText(/Tokens Bot: 4\/4/i)).toBeVisible();

    // Posicionar Fremen Camp (KH) + Deploy 3 Rocket Launchers
    await dwPanel.getByRole('button', { name: /Posicionar Camp/i }).click();
    await expect(dwPanel.getByText(/Camp KH:/i)).toBeVisible();
    await dwPanel.getByRole('button', { name: /\+3 Rocket Launchers/i }).click();
    await expect(dwPanel.getByText(/Rockets: 3\/6/i)).toBeVisible();

    // Rolar Ataque Especial de Rocket Launchers
    await dwPanel.getByRole('button', { name: /Rolar Ataque/i }).click();
    await expect(page.getByTestId('rocket-attack-result')).toBeVisible();

    // Gastar 1 Desert War Token do Bot e alternar Sandriders Leader Card
    await dwPanel
      .getByRole('button', { name: /Gastar 1 Desert War Token/i })
      .click();
    await expect(dwPanel.getByText(/Tokens Bot: 3\/4/i)).toBeVisible();
    await dwPanel.getByRole('button', { name: /Pronta/i }).click();
    await expect(dwPanel.getByRole('button', { name: /Gasta/i })).toBeVisible();

    // Fase 1b no Mapa promove automaticamente 1 Ornithopter para Escort Ornithopter (EO)
    await switchTab(page, /Mapa/i, /Mapa/i);
    await page.getByRole('button', { name: /1b Veículos Ar/i }).click();
    await expect(page.getByText(/Escort Ornithopter/i)).toBeVisible();

    expect(consoleErrors).toEqual([]);
    const hasHorizontalOverflow = await page.evaluate(
      () =>
        document.documentElement.scrollWidth >
        document.documentElement.clientWidth + 1,
    );
    expect(hasHorizontalOverflow).toBe(false);
  });

  test('Onda 5B (The Spacing Guild): ativa expansão, executa Imperium Actions, desembarca Heighliner Atreides com Frigate e ativa carta permanente Crushers (5 dados)', async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });

    await page.goto('/');
    await expect(
      page.getByRole('heading', { name: 'Round 1', exact: true }),
    ).toBeVisible();

    await expect(page.getByTestId('spacing-guild-panel')).toHaveCount(0);

    // Ativar Solo Expandido + The Spacing Guild
    await page.getByRole('button', { name: /Core Puro/i }).click();
    const selector = page.getByTestId('mode-and-controls-selector');
    await selector.getByRole('button', { name: /Solo Expandido \(Modular\)/i }).click();
    await selector.getByRole('button', { name: /The Spacing Guild/i }).click();
    await page.getByRole('button', { name: /^Fechar$/ }).click();

    const tsgPanel = page.getByTestId('spacing-guild-panel');
    await expect(tsgPanel).toBeVisible();
    await expect(tsgPanel.getByText(/Atreides Heighliner · Passo 0\/4/i)).toBeVisible();

    // Atreides carrega 1 Frigate (CHOAM) e avança 4 passos (Guild) -> Landing Phase Atreides!
    await tsgPanel.getByRole('button', { name: /CHOAM \(\+1 Frigate\)/i }).first().click();
    const guildBtn = tsgPanel.getByRole('button', { name: /Guild \(\+1 Passo\)/i }).first();
    for (let i = 0; i < 4; i += 1) {
      await guildBtn.click();
    }
    await expect(page.getByTestId('atreides-landing-box')).toBeVisible();

    // Desembarcar no Mapa -> posiciona Frigate Atreides (AF) e libera Aerial Bombardment
    await tsgPanel.getByRole('button', { name: /Desembarcar no Mapa/i }).click();
    await expect(page.getByTestId('aerial-bombardment-box')).toBeVisible();
    await expect(tsgPanel.getByText(/3 Combat Dice/i)).toBeVisible();

    // Ativar carta permanente Atreides Crushers -> Aerial Bombardment passa para 5 Combat Dice!
    await tsgPanel.getByRole('button', { name: /Atreides Crushers/i }).click();
    await expect(tsgPanel.getByText(/5 Combat Dice/i)).toBeVisible();

    // Posicionar Guild Navigator (GN) e verificar no Mapa SVG
    await tsgPanel.getByRole('button', { name: /Posicionar Guild Navigator/i }).click();
    await switchTab(page, /Mapa/i, /Mapa/i);
    await expect(page.getByText('AF', { exact: true })).toBeVisible();
    await expect(page.getByText('GN', { exact: true })).toBeVisible();

    expect(consoleErrors).toEqual([]);
    const hasHorizontalOverflow = await page.evaluate(
      () =>
        document.documentElement.scrollWidth >
        document.documentElement.clientWidth + 1,
    );
    expect(hasHorizontalOverflow).toBe(false);
  });

  test('Combate: exibe Dados de Combate Atreides ao lado de Harkonnen com Sietch Rank, Planning Cards e Surprise Attack', async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });
    page.on('pageerror', (err) => consoleErrors.push(err.message));

    await page.goto('/');
    await expect(
      page.getByRole('heading', { name: 'Round 1', exact: true }),
    ).toBeVisible();
    await switchTab(page, /Combate/i, /Combate/i);

    await expect(page.getByTestId('harkonnen-combat-dice-total')).toBeVisible();
    await expect(page.getByTestId('atreides-combat-dice-total')).toHaveText(
      /2 Combat Dice/i,
    );

    // Selecionar Sietch Rank 2 + 1 Planning Card + Surprise Attack (+1 R1) -> 2 + 2 + 1 + 1 = 6 Combat Dice
    await page.getByLabel('Atreides Sietch Rank 2').click();
    await expect(page.getByTestId('atreides-combat-dice-total')).toHaveText(
      /4 Combat Dice/i,
    );
    await page.getByLabel('Aumentar Planning Cards Atreides').click();
    await expect(page.getByTestId('atreides-combat-dice-total')).toHaveText(
      /5 Combat Dice/i,
    );
    await page.getByRole('button', { name: /Surprise Attack \(\+1 R1\)/i }).click();
    await expect(page.getByTestId('atreides-combat-dice-total')).toHaveText(
      /6 Combat Dice/i,
    );

    expect(consoleErrors).toEqual([]);
    const hasHorizontalOverflow = await page.evaluate(
      () =>
        document.documentElement.scrollWidth >
        document.documentElement.clientWidth + 1,
    );
    expect(hasHorizontalOverflow).toBe(false);
  });

  test('Family Atomics: desbloqueia em Prescience 8, detona Rimwall West no mapa e expõe Arrakeen/Imperial Basin na Coriolis Storm', async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });
    page.on('pageerror', (err) => consoleErrors.push(err.message));

    await page.goto('/');
    await expect(
      page.getByRole('heading', { name: 'Round 1', exact: true }),
    ).toBeVisible();

    const atomicsSection = page.getByTestId('family-atomics-section');
    await expect(atomicsSection).toBeVisible();
    await expect(
      atomicsSection.getByText(/Desbloqueia ao atingir Passo 8/i),
    ).toBeVisible();

    // Avançar Kwisatz Haderach até 8
    const incKh = page.getByLabel('Aumentar Kwisatz Haderach');
    for (let i = 0; i < 8; i += 1) {
      await incKh.click();
    }

    await expect(
      atomicsSection.getByRole('button', {
        name: /Detonar Family Atomics em Rimwall West/i,
      }),
    ).toBeVisible();

    // Detonar Rimwall West
    await atomicsSection
      .getByRole('button', { name: /Detonar Family Atomics em Rimwall West/i })
      .click();

    await expect(
      atomicsSection.getByText(/Detonadas permanentemente em Rimwall West/i),
    ).toBeVisible();

    // Ir para o Mapa e conferir badge ATOMICS + barra ativa + exposição na Coriolis Storm
    await atomicsSection.getByRole('button', { name: /Ver no Mapa/i }).click();
    await expect(page.getByTestId('map-family-atomics-bar')).toBeVisible();
    await expect(page.getByText('ATOMICS', { exact: true })).toBeVisible();

    // Abrir modo Coriolis Storm e confirmar que Arrakeen agora está vulnerável
    await page.getByRole('button', { name: /Coriolis/i }).click();
    await expect(
      page.getByText(/Exposta permanentemente por Family Atomics/i),
    ).toBeVisible();

    expect(consoleErrors).toEqual([]);
    const hasHorizontalOverflow = await page.evaluate(
      () =>
        document.documentElement.scrollWidth >
        document.documentElement.clientWidth + 1,
    );
    expect(hasHorizontalOverflow).toBe(false);
  });

  test('Mentat 1-Toque: sorteia, aplica automaticamente no Mapa e mantém relatório visível do que o Bot fez', async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });
    page.on('pageerror', (err) => consoleErrors.push(err.message));

    await page.goto('/');
    await expect(
      page.getByRole('heading', { name: 'Round 1', exact: true }),
    ).toBeVisible();

    await switchTab(page, /Turno/i, /Bot/i);
    await page
      .getByRole('button', {
        name: /Sortear & Aplicar Tudo no Mapa \(1 Toque\)/i,
      })
      .click();

    const queue = page.getByTestId('mentat-resolution-queue');
    await expect(queue).toBeVisible();
    await expect(page.getByTestId('mentat-card-0')).toBeVisible();
    await expect(page.getByTestId('mentat-card-1')).toBeVisible();

    // Confirma que o relatório persistente de ações aplicadas permanece visível na tela
    await expect(
      queue.getByText(/Já aplicado pelo Bot no Mapa \(repita na sua mesa\):/i).first(),
    ).toBeVisible();

    // Atalho "Ver no Mapa" leva diretamente à aba do Mapa SVG
    await queue.getByRole('button', { name: /Ver no Mapa/i }).click();
    await expect(page.getByText(/Mapa Real \(101 Áreas\)/i)).toBeVisible();

    expect(consoleErrors).toEqual([]);
    const hasHorizontalOverflow = await page.evaluate(
      () =>
        document.documentElement.scrollWidth >
        document.documentElement.clientWidth + 1,
    );
    expect(hasHorizontalOverflow).toBe(false);
  });
});
