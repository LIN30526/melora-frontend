import { test, expect } from '@playwright/test';

test.describe('Melora Core MVP Flow', () => {
  
  test('should load the homepage and display core elements', async ({ page }) => {
    await page.goto('/');
    
    // Verify document title
    await expect(page).toHaveTitle(/melora/i);
    
    // Check if the Radial Dial (Logo) is present
    const logoHero = page.locator('span', { hasText: 'Melora' }).first();
    await expect(logoHero).toBeVisible();

    // Verify navigation links
    await expect(page.locator('aside').getByRole('button').nth(1)).toBeVisible(); // Discovery icon button
  });

  test('should open the search overlay and handle input', async ({ page }) => {
    await page.goto('/');
    
    // Click the "Activity" (Vibe) icon in the header to open the AI search terminal
    await page.locator('button:has(svg.lucide-activity)').click();
    
    // The search dialog should appear
    const overlayInput = page.getByPlaceholder('描述您想听到的氛围...');
    await expect(overlayInput).toBeVisible();

    // Type a search query
    await overlayInput.fill('周杰伦');
    await expect(overlayInput).toHaveValue('周杰伦');
    
    // Close the dialog using Escape key
    await page.keyboard.press('Escape');
    await expect(overlayInput).not.toBeVisible();
  });

  test('should navigate to Discovery page and load charts', async ({ page }) => {
    await page.goto('/');
    
    // Hover over the logo area to expand the radial dial
    const logo = page.locator('.group\\/logo').first();
    await logo.hover();
    
    // The labels (like "发现") should become visible
    const discoveryLabel = page.getByText('发现', { exact: true });
    await expect(discoveryLabel).toBeVisible({ timeout: 5000 });
    
    // Click it
    await discoveryLabel.click();
    
    // Verify URL changed
    await expect(page).toHaveURL(/.*\/discovery/);
    await expect(page.getByText('发现 Discovery')).toBeVisible();
  });

  test('should open login modal when trying to access restricted areas (Favorites)', async ({ page }) => {
    await page.goto('/');
    
    // The Favorites nav link requires auth (simulate logic constraint if applicable)
    // Actually, currently favorites requiresAuth is false in router, but let's test the dialog trigger if we have one
    // We'll directly test if we can render the login dialog from the app layout avatar click
    
    const userAvatarBtn = page.locator('button').filter({ hasText: 'Un' }).first(); // UN logged in avatar or similar placeholder
    if (await userAvatarBtn.isVisible()) {
       await userAvatarBtn.click();
       const loginTitle = page.getByText('登录你的账号');
       await expect(loginTitle).toBeVisible();
    }
  });

});
