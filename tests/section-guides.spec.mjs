import { expect } from '@playwright/test';
import { test } from './workspace-fixture.mjs';
import AxeBuilder from '@axe-core/playwright';

test('guides are visible in the sections they explain', async ({ page }) => {
 await page.setViewportSize({ width: 390, height: 844 });
 await page.goto('/#tour');
 const main = page.locator('main');
 const shortcutGuide=main.getByRole('note').filter({hasText:'Use the shortcuts below'});
 await expect(shortcutGuide.getByText(/Use the shortcuts below/)).toBeHidden();
 await shortcutGuide.locator('summary').click();
 await expect(shortcutGuide.getByText(/Use the shortcuts below/)).toBeVisible();
 const chartGuide=main.getByRole('note').filter({hasText:'Select any day on the chart'});
 await chartGuide.locator('summary').click();
 await expect(chartGuide.getByText(/Select any day on the chart/)).toBeVisible();
 await expect(page.getByRole('dialog')).toHaveCount(0);
 await expect(page.getByRole('button', { name: 'App tour' })).toHaveCount(0);
 expect((await new AxeBuilder({ page }).include('.section-note').analyze()).violations).toEqual([]);

 await page.goto('/#daily');
 const daily = main.getByRole('note', { name: 'How to use', exact: true });
 await expect(daily).toContainText('Leave unused activities and notes blank.');
 await main.getByText('Advanced fields and notes',{exact:true}).click();
 await expect(main.getByRole('button', { name: 'Save day' })).toBeEnabled();
});

test('the guide follows the active planner, focus, and study sections', async ({ page }) => {
 const note = page.locator('main').getByRole('note');
 await page.goto('/#planner');
 await expect(note).toContainText('Choose a date');
 await page.getByRole('button', { name: 'Japa plan', exact: true }).click();
 await expect(note).toContainText('portions of your daily round goal');

 await page.goto('/#focus');
 await expect(note).toContainText('Complete round');
 await page.getByRole('button', { name: 'Reading Focus', exact: true }).click();
 await expect(note).toContainText('Choose a book');

 await page.goto('/#study');
 await page.getByRole('button',{name:'Turn on Study Management'}).click();
 await expect(note).toContainText('Start by adding a subject.');
 await page.getByRole('button', { name: 'Class timetable', exact: true }).click();
 await expect(note).toContainText('import a timetable image or PDF');
 await page.getByRole('button', { name: 'Back to Study Hub', exact: true }).click();
 await page.getByRole('button', { name: 'Assignments', exact: true }).click();
 await expect(note).toContainText('Add deadlines');
});

test('the guide label and instructions follow the workspace language', async ({ page }) => {
 await page.goto('/#settings');
 await page.getByRole('button', { name: 'Appearance', exact: true }).click();
 await page.getByRole('combobox', { name: 'Language', exact: true }).selectOption('bn');
 await page.getByRole('button', { name: 'Save preferences' }).click();
 const note = page.getByRole('note', { name: 'ব্যবহারের নির্দেশনা' });
 await expect(note).toContainText('ভাষা, থিম');
 await page.goto('/#daily');
 await expect(note).toContainText('তারিখ বেছে নিয়ে');
});

test('the saved visibility preference hides or restores notes across the workspace', async ({ page }) => {
 await page.goto('/#settings');
 const appearance = page.getByRole('button', { name: 'Appearance', exact: true });
 const toggle = page.getByRole('checkbox', { name: 'Show usage notes', exact: true });
 const save = page.getByRole('button', { name: 'Save preferences' });
 const notes = page.locator('main').getByRole('note');
 await appearance.click();
 await expect(toggle).toBeChecked();
 await toggle.uncheck();
 await save.click();
 await expect(notes).toHaveCount(0);

 await page.goto('/#home');
 await expect(page.getByRole('heading', { name: 'Today’s Sadhana' })).toBeVisible();
 await expect(notes).toHaveCount(0);
 await page.goto('/#library');
 await page.reload();
 await page.getByRole('button', { name: 'Log reading', exact: true }).click();
 await expect(notes).toHaveCount(0);
 await expect(page.getByRole('dialog').locator('[data-label="Required"]')).toHaveCount(3);
 await page.keyboard.press('Escape');

 await page.goto('/#settings');
 await appearance.click();
 await expect(toggle).not.toBeChecked();
 await toggle.check();
 await save.click();
 await expect(notes).toBeVisible();
 await page.goto('/#daily');
 await expect(notes).toContainText('Leave unused activities and notes blank.');
});

test('required and optional labels match validation and sparse reading records persist', async ({ page }) => {
 await page.goto('/#library');
 await expect(page.getByRole('note')).toContainText('Book, date, and minutes are required.');
 await page.getByRole('button', { name: 'Log reading', exact: true }).click();
 const form = page.getByRole('dialog', { name: 'Log reading session' });
 await expect(form.locator('[data-label="Required"]')).toHaveCount(3);
 await expect(form.locator('[data-label="Optional"]')).toHaveCount(3);
 const book = form.getByRole('combobox', { name: 'Book', exact: true });
 await expect(book).toHaveJSProperty('required', true);
 await expect(form.getByLabel('Page reached', { exact: true })).toHaveJSProperty('required', false);
 await form.getByRole('button', { name: 'Save', exact: true }).click();
 await expect(form).toBeVisible();
 await expect(book).toBeFocused();
 await book.selectOption({ label: 'Bhagavad-gita' });
 await form.getByRole('button', { name: 'Save', exact: true }).click();
 await expect(page.getByText('Reading logged in your Daily Sadhana.')).toBeVisible();
 await page.reload();
 await expect(page.getByRole('listitem').filter({ hasText: 'Bhagavad-gita' }).filter({ hasText: '20 min' })).toBeVisible();
});
